import { http } from 'msw';
import { consultaDeColectivos } from '../../api/admin.js';
import { claves } from '../../api/claves.js';
import { consultaDeColaboradoras } from '../../api/colaboradoras.js';
import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../catalogo/estadosDeConsulta.js';
import { enCantidad } from '../../mocks/escenarios.js';
import { db } from '../../mocks/estado.js';
import { ID } from '../../mocks/fixtures/ids.js';
import { entrarComo } from '../../mocks/sesion.js';
import { usuarios } from '../../mocks/fixtures/usuarios.js';
import { paginar } from '../../mocks/respuestas.js';
import { colaboradoraDTO, colectivoDTO, habilidadDTO } from '../../mocks/serializadores.js';
import Admin from './Admin.jsx';
import {
  MENSAJES,
  avisoDeServidorDeHabilidad,
  avisoDeSesionVencidaDeHabilidad,
  avisoSinPermisoDeHabilidad,
} from './habilidad.js';
import { LIMITE, Seccion } from './secciones.js';

/*
 * Vista de estados de Administración (N-404, decisión 62). Como Buscar personas: cada variante es la pantalla real
 * dentro de <MuestraDePantalla>, con su URL (`?seccion=` y `?pagina=`), su caché precargada SIN RED y la sesión de
 * administración. Si en una variante se cambia de página o de sección, esa consulta la responde MSW.
 *
 * Los datos salen de los fixtures pasados por los mismos serializadores que usan los handlers de MSW, y las claves
 * son la misma cuenta que hace la pantalla.
 */

/** La cuenta de administración de los fixtures. No tiene nombre: el layout muestra el email. */
const sesionAdmin = usuarios.find((usuario) => usuario.id === ID.usuario.admin);

const colectivos = () => db.colectivos.map(colectivoDTO);
const personas = () => db.colaboradoras.map(colaboradoraDTO);
const habilidades = () => db.habilidades.map(habilidadDTO);

const claveDe = {
  [Seccion.COLECTIVOS]: (pagina) =>
    claves.colectivos.listado(consultaDeColectivos({ pagina, limite: LIMITE })),
  [Seccion.PERSONAS]: (pagina) =>
    claves.colaboradoras.listado(consultaDeColaboradoras({ pagina, limite: LIMITE })),
};

/**
 * La función `preparar` de una variante. `estado` es 'datos' (por defecto), 'cargando' o un ErrorDeApi; `lista`
 * reemplaza a la de los fixtures y `paginas` son las páginas que se precargan (la 1 por defecto).
 */
function precargar(seccion, { estado = 'datos', lista, paginas = [1] } = {}) {
  return (client) => {
    const poner = (clave, datos) => {
      if (estado === 'cargando') ponerCargando(client, clave);
      else if (estado !== 'datos') ponerError(client, clave, estado);
      else ponerDatos(client, clave, datos);
    };
    if (seccion === Seccion.HABILIDADES) {
      poner(claves.catalogos.habilidades(), lista ?? habilidades());
      return;
    }
    const datos = lista ?? (seccion === Seccion.COLECTIVOS ? colectivos() : personas());
    for (const pagina of paginas) {
      poner(claveDe[seccion](pagina), paginar(datos, { pagina, limite: LIMITE }));
    }
  };
}

/*
 * La sesión de MSW es global en /catalogo (MuestraDePantalla): `sesionMock` la pone una sola vez, al montarse la
 * muestra, y cualquier cosa que pase después la pisa para todas: otra muestra con `sesionMock` (de esta entrada o de
 * otra visitada antes de volver), un POST /api/auth/logout, /auth/login o /auth/registro de otra muestra, o el
 * reinicio de los datos de los mocks. Así POST /api/habilidades podía responder 401 (o 403) aunque la variante dijera
 * tener la sesión de administración. Este handler vuelve a poner esa sesión en cada alta de la variante y deja pasar
 * el pedido al handler de base (no responde nada), que valida, guarda y contesta 201 o 409 como siempre. Además, con
 * `handlers` la muestra se dibuja recién cuando el worker de MSW está andando (mocksDeMuestra.js).
 */
const altaConSesionDeAdmin = http.post('/api/habilidades', () => {
  entrarComo('admin');
});

/** Lo mismo para el cambio de nombre (PATCH /api/habilidades/:id). */
const cambioDeNombreConSesionDeAdmin = http.patch('/api/habilidades/:id', () => {
  entrarComo('admin');
});

/** La habilidad con el cambio de nombre abierto en las variantes: la primera en orden alfabético de los fixtures. */
const habilidadEnEdicion = () => db.habilidades.find((h) => h.id === ID.habilidad.accesibilidad);

function Estado({ seccion, url, formulario, edicion, sesionMock, handlers, ...opciones }) {
  const ruta = url ?? `/admin?seccion=${seccion}`;
  return (
    <MuestraDePantalla
      ruta={ruta}
      patron="/admin"
      usuario={sesionAdmin}
      sesionMock={sesionMock}
      handlers={handlers}
      preparar={precargar(seccion, opciones)}
    >
      <Admin formularioDeHabilidad={formulario} edicionDeHabilidad={edicion} />
    </MuestraDePantalla>
  );
}

const VEINTICINCO_COLECTIVOS = enCantidad(colectivos(), 25);
const VEINTICINCO_PERSONAS = enCantidad(personas(), 25);

export default {
  titulo: 'Administración',
  grupo: 'Pantallas',
  descripcion:
    'Pantalla de /admin (N-404, decisión 62) en cada estado: colectivos, personas registradas para colaborar y habilidades con su alta y el cambio de nombre (decisión 91). La sección y la página van en la URL de cada muestra; si cambiás de sección o de página, la muestra pide los datos a MSW.',
  variantes: [
    // ---------- Colectivos ----------
    {
      nombre: 'Colectivos con datos',
      descripcion: 'La sección que se abre sin ?seccion=: los colectivos de los fixtures.',
      render: () => <Estado seccion={Seccion.COLECTIVOS} url="/admin" />,
    },
    {
      nombre: 'Colectivos en varias páginas',
      descripcion: '25 colectivos, página 2 de 3: contador de tramo y paginador.',
      render: () => (
        <Estado
          seccion={Seccion.COLECTIVOS}
          url="/admin?seccion=colectivos&pagina=2"
          lista={VEINTICINCO_COLECTIVOS}
          paginas={[1, 2, 3]}
        />
      ),
    },
    {
      nombre: 'Colectivos vacío',
      descripcion: 'Sin colectivos registrados.',
      render: () => <Estado seccion={Seccion.COLECTIVOS} lista={[]} />,
    },
    {
      nombre: 'Colectivos cargando',
      descripcion: 'Esqueleto de 4 tarjetas; el contador dice «Buscando…».',
      render: () => <Estado seccion={Seccion.COLECTIVOS} estado="cargando" />,
    },
    {
      nombre: 'Colectivos con error de red',
      descripcion:
        'Aviso con «Reintentar» en el lugar de la lista; la navegación sigue a la vista.',
      render: () => <Estado seccion={Seccion.COLECTIVOS} estado={errorDeMuestra.red()} />,
    },
    // ---------- Personas ----------
    {
      nombre: 'Personas con datos',
      descripcion: 'La tarjeta de Buscar personas, sin acciones.',
      render: () => <Estado seccion={Seccion.PERSONAS} />,
    },
    {
      nombre: 'Personas en varias páginas',
      descripcion: '25 personas, página 3 de 3.',
      render: () => (
        <Estado
          seccion={Seccion.PERSONAS}
          url="/admin?seccion=personas&pagina=3"
          lista={VEINTICINCO_PERSONAS}
          paginas={[1, 2, 3]}
        />
      ),
    },
    {
      nombre: 'Personas vacío',
      descripcion: 'Sin personas registradas para colaborar.',
      render: () => <Estado seccion={Seccion.PERSONAS} lista={[]} />,
    },
    {
      nombre: 'Personas cargando',
      render: () => <Estado seccion={Seccion.PERSONAS} estado="cargando" />,
    },
    {
      nombre: 'Personas con error del servidor',
      descripcion: 'Un 5xx se cuenta como la red: aviso con «Reintentar».',
      render: () => <Estado seccion={Seccion.PERSONAS} estado={errorDeMuestra.delServidor()} />,
    },
    // ---------- Habilidades ----------
    {
      nombre: 'Habilidades con datos',
      descripcion: 'El alta arriba y la lista completa en orden alfabético (la API no la pagina).',
      render: () => <Estado seccion={Seccion.HABILIDADES} />,
    },
    {
      nombre: 'Habilidades vacío',
      descripcion: 'Sin habilidades: el vacío invita a usar el formulario.',
      render: () => <Estado seccion={Seccion.HABILIDADES} lista={[]} />,
    },
    {
      nombre: 'Habilidades cargando',
      descripcion: 'El formulario ya se puede usar mientras carga la lista.',
      render: () => <Estado seccion={Seccion.HABILIDADES} estado="cargando" />,
    },
    {
      nombre: 'Habilidades con error de red',
      render: () => <Estado seccion={Seccion.HABILIDADES} estado={errorDeMuestra.red()} />,
    },
    {
      nombre: 'Alta con datos incompletos',
      descripcion: 'Lo que dice cada campo vacío al tocar «Agregar habilidad».',
      render: () => (
        <Estado
          seccion={Seccion.HABILIDADES}
          formulario={{
            erroresIniciales: { titulo: MENSAJES.titulo, descripcion: MENSAJES.descripcion },
          }}
        />
      ),
    },
    {
      nombre: 'Alta de una habilidad que ya existe',
      descripcion: 'El 409 del backend, en palabras y junto al nombre.',
      render: () => (
        <Estado
          seccion={Seccion.HABILIDADES}
          formulario={{
            valoresIniciales: {
              titulo: 'desarrollo web con react',
              descripcion: 'Interfaces con React.',
            },
            erroresIniciales: { titulo: MENSAJES.duplicada },
          }}
        />
      ),
    },
    {
      nombre: 'Alta con error del servidor',
      descripcion: 'No se guardó: aviso con «Reintentar» y lo escrito sigue.',
      render: () => (
        <Estado
          seccion={Seccion.HABILIDADES}
          formulario={{
            valoresIniciales: { titulo: 'Rust', descripcion: 'Programación de sistemas.' },
            avisoInicial: avisoDeServidorDeHabilidad(errorDeMuestra.delServidor().frase),
          }}
        />
      ),
    },
    {
      nombre: 'Alta con la sesión vencida',
      descripcion:
        'El 401 al agregar: no se agregó, «Ingresar de nuevo» vuelve a esta sección y el aviso dice que lo escrito no se guarda.',
      render: () => (
        <Estado
          seccion={Seccion.HABILIDADES}
          formulario={{
            valoresIniciales: { titulo: 'Rust', descripcion: 'Programación de sistemas.' },
            avisoInicial: avisoDeSesionVencidaDeHabilidad(),
          }}
        />
      ),
    },
    {
      nombre: 'Alta sin permiso',
      descripcion:
        'La sesión dejó de ser de administración: el 403 al agregar, con «Ir al inicio».',
      render: () => (
        <Estado
          seccion={Seccion.HABILIDADES}
          formulario={{
            valoresIniciales: { titulo: 'Rust', descripcion: 'Programación de sistemas.' },
            avisoInicial: avisoSinPermisoDeHabilidad(),
          }}
        />
      ),
    },
    {
      nombre: 'Cambio de nombre abierto',
      descripcion:
        'Decisión 91: «Editar el nombre» abre el campo en el mismo ítem, con el nombre actual, «Guardar el nombre» y «Cancelar». Lo que abarca no se edita.',
      render: () => (
        <Estado
          seccion={Seccion.HABILIDADES}
          edicion={{ id: ID.habilidad.accesibilidad, titulo: habilidadEnEdicion().titulo }}
        />
      ),
    },
    {
      nombre: 'Cambio de nombre a uno que ya existe',
      descripcion:
        'El 409 del backend: el nombre normalizado ya es el de otra habilidad. El error va junto al campo y lo escrito sigue.',
      render: () => (
        <Estado
          seccion={Seccion.HABILIDADES}
          edicion={{
            id: ID.habilidad.accesibilidad,
            titulo: 'testing  AUTOMATIZADO',
            error: MENSAJES.duplicadaAlRenombrar,
          }}
        />
      ),
    },
    {
      nombre: 'Cambio de nombre que se puede probar',
      descripcion:
        'Con la sesión de administración de MSW: tocá «Editar el nombre» en una habilidad, escribí otro nombre, guardá y confirmá para ver el aviso y la lista reordenada.',
      render: () => (
        <Estado
          seccion={Seccion.HABILIDADES}
          sesionMock="admin"
          handlers={[cambioDeNombreConSesionDeAdmin]}
        />
      ),
    },
    {
      nombre: 'Alta que se puede probar',
      descripcion:
        'Con la sesión de administración de MSW: escribí un nombre nuevo, tocá «Agregar habilidad» y confirmá en el diálogo para ver el aviso de confirmación y la lista actualizada.',
      render: () => (
        <Estado
          seccion={Seccion.HABILIDADES}
          sesionMock="admin"
          handlers={[altaConSesionDeAdmin]}
        />
      ),
    },
    // ---------- Toda la pantalla ----------
    {
      nombre: 'Sin permiso',
      descripcion: 'Un 403 al pedir la lista reemplaza la pantalla entera.',
      render: () => <Estado seccion={Seccion.COLECTIVOS} estado={errorDeMuestra.sinPermiso()} />,
    },
    {
      nombre: 'Sesión vencida',
      descripcion: 'Un 401 lleva a ingresar de nuevo y volver acá.',
      render: () => <Estado seccion={Seccion.PERSONAS} estado={errorDeMuestra.sinSesion()} />,
    },
    {
      nombre: 'Sección que no existe',
      descripcion:
        '?seccion=otra (un enlace viejo o mal copiado): se abre la primera sección, Colectivos, con la navegación a la vista.',
      render: () => <Estado seccion={Seccion.COLECTIVOS} url="/admin?seccion=otra" />,
    },
  ],
};
