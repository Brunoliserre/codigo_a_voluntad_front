import { claves } from '../../api/claves.js';
import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../catalogo/estadosDeConsulta.js';
import { ID } from '../../mocks/fixtures/ids.js';
import { usuarios } from '../../mocks/fixtures/usuarios.js';
import { db } from '../../mocks/estado.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import ProjectPage from '../ProjectPage.jsx';

/*
 * Vista de estados de la página de proyecto (N-203) para /catalogo.
 *
 * Cada variante es la pantalla real (ProjectPage, que lee :id de la ruta) dentro de MuestraDePantalla: un router, una
 * caché y una sesión propios, aislados de las demás variantes. La caché se precarga SIN RED con estadosDeConsulta.js
 * (datos, cargando o un ErrorDeApi de errorDeMuestra), así cada variante queda en su estado sin importar cuántas hay
 * en pantalla. La pantalla usa igual su hook real (useProyecto). Solo «Reintentar» del error de red sale a la red: ahí
 * responde MSW con los fixtures, que es justo el camino de vuelta.
 */

// El DTO sale de las tablas de los mocks (una copia de los fixtures). Solo se leen: no se reinician, para no
// borrarle la sesión simulada ni los datos a otra entrada del catálogo.
function dtoDe(proyectoId, cambiar = (dto) => dto) {
  const proyecto = db.proyectos.find((p) => p.id === proyectoId);
  return cambiar(proyectoDTO(proyecto));
}

/**
 * Una variante: la página de `id` con la consulta del detalle en el estado que deja `preparar(client, clave)`.
 */
function Vista({ id, preparar, usuario = null }) {
  return (
    <MuestraDePantalla
      ruta={`/proyectos/${id}`}
      patron="/proyectos/:id"
      usuario={usuario}
      preparar={(client) => preparar(client, claves.proyectos.detalle(id))}
    >
      <ProjectPage />
    </MuestraDePantalla>
  );
}

const conDatos = (dto) => (client, clave) => ponerDatos(client, clave, dto);
const nuncaLlega = () => (client, clave) => ponerCargando(client, clave);
const falla = (crearError) => (client, clave) => ponerError(client, clave, crearError());

const colectivoComedor = usuarios.find((u) => u.id === ID.usuario.colectivoComedor);
const colaboradoraAna = usuarios.find((u) => u.id === ID.usuario.colaboradoraAna);

export default {
  titulo: 'Página de proyecto',
  grupo: 'Pantallas',
  descripcion:
    'N-203, /proyectos/:id. Cabecera, perfiles con cupo y estado de la búsqueda, equipo (con «Persona anónima», D7) y avance. En escritorio se ven las tres secciones con el índice de anclas; en el celular, una por vez con el hash. Cada variante es la pantalla real en una muestra aislada, con su caché precargada y sin red.',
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
      descripcion:
        'La página de error de red (ErrorDePantalla) con «Reintentar» (que acá responde MSW con los fixtures).',
      render: () => <Vista id={ID.proyecto.turnos} preparar={falla(errorDeMuestra.red)} />,
    },
    {
      nombre: 'Sin permiso (403)',
      descripcion: 'La página de error con el texto para un proyecto y un camino de vuelta.',
      render: () => <Vista id={ID.proyecto.turnos} preparar={falla(errorDeMuestra.sinPermiso)} />,
    },
    {
      nombre: 'No existe (404)',
      render: () => <Vista id={ID.inexistente} preparar={falla(errorDeMuestra.noEncontrado)} />,
    },
  ],
};
