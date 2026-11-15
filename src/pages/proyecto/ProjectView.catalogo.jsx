import { useState } from 'react';
import ProveedorDeConsultas from '../../api/ProveedorDeConsultas.jsx';
import { claves } from '../../api/claves.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { crearQueryClient } from '../../api/queryClient.js';
import { CodigoDeError, FRASES, fraseDeCodigo } from '../../lib/errores.js';
import { ID } from '../../mocks/fixtures/ids.js';
import { usuarios } from '../../mocks/fixtures/usuarios.js';
import { db } from '../../mocks/estado.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import SesionProvider from '../../sesion/SesionProvider.jsx';
import ProjectView from './ProjectView.jsx';

/*
 * Vista de estados de la página de proyecto (N-203) para /catalogo.
 *
 * Cómo se arma cada estado: con un QueryClient PRECARGADO y sin red, no con worker.use(...) de MSW. /catalogo
 * dibuja todas las variantes de una entrada a la vez y los handlers de MSW son globales: un escenario de una
 * variante (por ejemplo, la red caída en GET /api/proyectos/:id) cambiaría también a las demás. Con una caché
 * propia por variante, cada una queda en su estado sin importar el orden en que se abren ni cuántas hay en pantalla:
 * - con datos: `setQueryData` con el DTO que arman los serializadores de los mocks a partir de los fixtures
 *   (el mismo que respondería MSW) y `staleTime: Infinity`, así no se vuelve a pedir;
 * - cargando: una consulta en curso que no termina nunca (el hook se suma a ella y no pide nada);
 * - errores: una consulta que falla con el mismo ErrorDeApi que armaría el cliente, y `retryOnMount: false`.
 * La pantalla usa igual su hook real (useProyecto). Solo «Reintentar» del error de red sale a la red: ahí responde
 * el worker de MSW con los fixtures, que es justo el camino de vuelta.
 *
 * Además, este archivo no importa src/mocks/browser.js: /catalogo y sus entradas también se cargan en Vitest, donde
 * msw/browser no arranca.
 */

const clienteSinRed = () =>
  crearQueryClient({
    defaultOptions: {
      queries: { retry: false, retryOnMount: false, staleTime: Infinity, gcTime: Infinity },
    },
  });

// El DTO sale de las tablas de los mocks (una copia de los fixtures). Solo se leen: no se reinician, para no
// borrarle la sesión simulada ni los datos a otra entrada del catálogo.
function dtoDe(proyectoId, cambiar = (dto) => dto) {
  const proyecto = db.proyectos.find((p) => p.id === proyectoId);
  return cambiar(proyectoDTO(proyecto));
}

const errorDeApi = (status, codigo) =>
  new ErrorDeApi({
    status,
    codigo,
    frase: fraseDeCodigo(codigo),
    sinRespuesta: false,
    cuerpo: null,
  });

const errorDeRed = () =>
  new ErrorDeApi({
    status: null,
    codigo: null,
    frase: FRASES.RED,
    sinRespuesta: true,
    cuerpo: null,
  });

/**
 * Una variante: arma su caché una sola vez (al montarse) y dibuja la pantalla como muestra.
 * `preparar(client, clave)` deja la consulta del detalle en el estado que se quiere ver.
 */
function Vista({ id, preparar, usuario = null }) {
  const [client] = useState(() => {
    const nuevo = clienteSinRed();
    preparar(nuevo, claves.proyectos.detalle(id));
    return nuevo;
  });
  return (
    <ProveedorDeConsultas client={client}>
      <SesionProvider usuario={usuario}>
        <ProjectView id={id} muestra />
      </SesionProvider>
    </ProveedorDeConsultas>
  );
}

const conDatos = (dto) => (client, clave) => client.setQueryData(clave, dto);
const nuncaLlega = () => (client, clave) => {
  client.prefetchQuery({ queryKey: clave, queryFn: () => new Promise(() => {}) });
};
const falla = (crearError) => (client, clave) => {
  client.prefetchQuery({ queryKey: clave, queryFn: () => Promise.reject(crearError()) });
};

const colectivoComedor = usuarios.find((u) => u.id === ID.usuario.colectivoComedor);
const colaboradoraAna = usuarios.find((u) => u.id === ID.usuario.colaboradoraAna);

export default {
  titulo: 'Página de proyecto',
  grupo: 'Pantallas',
  descripcion:
    'N-203, /proyectos/:id. Cabecera, perfiles con cupo y estado de la búsqueda, equipo (con «Persona anónima», D7) y avance. En escritorio se ven las tres secciones con el índice de anclas; en el celular, una por vez con el hash. Cada variante tiene su caché precargada, sin red.',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Búsqueda abierta: un perfil con lugar libre (botón «Postularme a ‹perfil›»), uno con el cupo completo (sin botón, con el motivo) y uno sin límite de lugares. Sin sesión.',
      render: () => (
        <Vista id={ID.proyecto.turnos} preparar={conDatos(dtoDe(ID.proyecto.turnos))} />
      ),
    },
    {
      nombre: 'Con sesión de una persona colaboradora',
      descripcion: 'El botón y qué se comparte al postularse.',
      render: () => (
        <Vista
          id={ID.proyecto.mapaHuertas}
          usuario={colaboradoraAna}
          preparar={conDatos(dtoDe(ID.proyecto.mapaHuertas))}
        />
      ),
    },
    {
      nombre: 'Búsqueda cerrada',
      descripcion:
        'Ningún perfil ofrece postularse: cada uno dice «Búsqueda cerrada» y el motivo. Colectivo de alcance nacional.',
      render: () => (
        <Vista
          id={ID.proyecto.catalogoBibliotecas}
          preparar={conDatos(dtoDe(ID.proyecto.catalogoBibliotecas))}
        />
      ),
    },
    {
      nombre: 'Búsqueda vencida',
      descripcion: 'La convocatoria tenía fecha de cierre y ya pasó: lo dice con la fecha.',
      render: () => (
        <Vista id={ID.proyecto.donaciones} preparar={conDatos(dtoDe(ID.proyecto.donaciones))} />
      ),
    },
    {
      nombre: 'Proyecto finalizado',
      descripcion:
        'Sin botones; el equipo pasa a «Participaron». Con enlaces al repositorio y al sitio.',
      render: () => (
        <Vista
          id={ID.proyecto.portalCooperativas}
          preparar={conDatos(dtoDe(ID.proyecto.portalCooperativas))}
        />
      ),
    },
    {
      nombre: 'Proyecto pausado',
      render: () => (
        <Vista
          id={ID.proyecto.calidadDelAgua}
          preparar={conDatos(dtoDe(ID.proyecto.calidadDelAgua))}
        />
      ),
    },
    {
      nombre: 'Vista del colectivo dueño',
      descripcion:
        'Con la sesión del colectivo que publicó el proyecto: «Gestionar el proyecto» y sin botones de postulación.',
      render: () => (
        <Vista
          id={ID.proyecto.turnos}
          usuario={colectivoComedor}
          preparar={conDatos(dtoDe(ID.proyecto.turnos))}
        />
      ),
    },
    {
      nombre: 'Vacío',
      descripcion:
        'Sin perfiles, sin equipo y sin logros (el proyecto de la feria con los perfiles quitados): cada sección dice qué significa.',
      render: () => (
        <Vista
          id={ID.proyecto.feriaVendimia}
          preparar={conDatos(dtoDe(ID.proyecto.feriaVendimia, (dto) => ({ ...dto, perfiles: [] })))}
        />
      ),
    },
    {
      nombre: 'Datos incompletos',
      descripcion:
        'El colectivo y las personas llegan sin nombre: no queda un hueco ni se muestra «null».',
      render: () => (
        <Vista
          id={ID.proyecto.turnos}
          preparar={conDatos(
            dtoDe(ID.proyecto.turnos, (dto) => ({
              ...dto,
              colectivo: dto.colectivo ? { ...dto.colectivo, nombre: null } : null,
              colaboraciones: dto.colaboraciones.map((c) =>
                c.colaboradora
                  ? { ...c, colaboradora: { ...c.colaboradora, nombreVisible: null } }
                  : c
              ),
            }))
          )}
        />
      ),
    },
    {
      nombre: 'Cargando',
      descripcion: 'El <h1> está desde el primer dibujo; el esqueleto aparece pasados 300 ms.',
      render: () => <Vista id={ID.proyecto.turnos} preparar={nuncaLlega()} />,
    },
    {
      nombre: 'Error de red',
      descripcion: 'Banner con «Reintentar» (que acá responde MSW con los fixtures).',
      render: () => <Vista id={ID.proyecto.turnos} preparar={falla(errorDeRed)} />,
    },
    {
      nombre: 'Sin permiso (403)',
      render: () => (
        <Vista
          id={ID.proyecto.turnos}
          preparar={falla(() => errorDeApi(403, CodigoDeError.SIN_PERMISO))}
        />
      ),
    },
    {
      nombre: 'No existe (404)',
      render: () => (
        <Vista
          id={ID.inexistente}
          preparar={falla(() => errorDeApi(404, CodigoDeError.NO_ENCONTRADO))}
        />
      ),
    },
  ],
};
