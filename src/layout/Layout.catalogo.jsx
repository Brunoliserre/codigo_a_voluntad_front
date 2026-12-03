import { http, HttpResponse } from 'msw';
import MuestraDePantalla from '../catalogo/MuestraDePantalla.jsx';
import { Rol } from '../lib/enums.js';
import { escenarios } from '../mocks/escenarios.js';
import { crearId } from '../mocks/fixtures/ids.js';
import SesionProvider from '../sesion/SesionProvider.jsx';
import Layout from './Layout.jsx';
import { sesionColaboradora, sesionColectivo, sesionColectivoNombreLargo } from './muestras.js';

// En /catalogo el Layout va con `muestra`: el contenido en un <div> (la vista ya tiene su <main>) y la barra
// inferior en su lugar. Los enlaces navegan de verdad: para volver, «atrás» del navegador.
const Contenido = () => (
  <p>
    Acá va la página. En el celular, con y sin sesión, la cabecera queda con la marca y el
    interruptor de tema y los destinos bajan a la barra; desde 48em van arriba y la barra no está.
  </p>
);

/*
 * Las variantes «Contador…» piden el número a la API como en la app (GET /colaboradoras/:id/mensajes/no-leidos,
 * X-11), con MSW y <MuestraDePantalla>. Cada una usa su propia persona (un colaboradoraId distinto), así sus handlers
 * no se pisan con los de otra variante ni con los de la bandeja.
 */
const idDePersona = (numero) => crearId('colaboradora', 9100 + numero);
const rutaNoLeidos = (id) => `/api/colaboradoras/${id}/mensajes/no-leidos`;
const personaDeMuestra = (numero) => ({
  id: crearId('usuario', 9100 + numero),
  email: 'persona@mail.example',
  rol: Rol.COLABORADORA,
  colectivoId: null,
  colaboradoraId: idDePersona(numero),
  nombre: 'Ana',
});

/** El Layout de una persona colaboradora sin `sinLeer`: el contador sale de `handlers`. */
function ConContadorDeLaApi({ persona, handlers }) {
  return (
    <MuestraDePantalla ruta="/mensajes" usuario={personaDeMuestra(persona)} handlers={handlers}>
      <Layout muestra rutaActual="/mensajes">
        <Contenido />
      </Layout>
    </MuestraDePantalla>
  );
}

export default {
  titulo: 'Layout',
  grupo: 'Componentes',
  descripcion:
    'Marco de todas las páginas: enlace de salto, cabecera, contenido, pie y la barra inferior del celular, ' +
    'con y sin sesión. Lee la sesión con useSesion() y monta los avisos (Toast).',
  variantes: [
    {
      nombre: 'Sin sesión',
      descripcion:
        'Explorar, Ingresar y Crear cuenta: en la barra inferior en el celular y en la cabecera desde 48em.',
      render: () => (
        <SesionProvider usuario={null}>
          <Layout muestra rutaActual="/proyectos">
            <Contenido />
          </Layout>
        </SesionProvider>
      ),
    },
    {
      nombre: 'Persona colaboradora',
      descripcion:
        'Explorar, Mi actividad, Mensajes con 3 sin leer y Cuenta. Se está en Mi actividad.',
      render: () => (
        <SesionProvider usuario={sesionColaboradora}>
          <Layout muestra sinLeer={3} rutaActual="/mi-actividad/postulaciones">
            <Contenido />
          </Layout>
        </SesionProvider>
      ),
    },
    {
      nombre: 'Colectivo',
      descripcion:
        'Mis proyectos, Personas y Cuenta. Sin Mensajes hasta que exista el endpoint de enviados.',
      render: () => (
        <SesionProvider usuario={sesionColectivo}>
          <Layout muestra rutaActual="/mis-proyectos">
            <Contenido />
          </Layout>
        </SesionProvider>
      ),
    },
    {
      nombre: 'Nombre de cuenta largo',
      descripcion: 'El nombre se corta con puntos suspensivos en la cabecera y entero en el menú.',
      render: () => (
        <SesionProvider usuario={sesionColectivoNombreLargo}>
          <Layout muestra rutaActual="/colaboradoras">
            <Contenido />
          </Layout>
        </SesionProvider>
      ),
    },
    {
      nombre: 'Contador desde la API',
      descripcion:
        'Sin la prop sinLeer, el Layout pide GET /colaboradoras/:id/mensajes/no-leidos: «Mensajes» con la insignia 3, que se lee «Mensajes, 3 sin leer» (no solo el color). Se actualiza solo al marcar un mensaje leído o no leído en la bandeja.',
      render: () => (
        <ConContadorDeLaApi
          persona={1}
          handlers={[http.get(rutaNoLeidos(idDePersona(1)), () => HttpResponse.json({ total: 3 }))]}
        />
      ),
    },
    {
      nombre: 'Contador sin mensajes sin leer',
      descripcion: 'La API responde { total: 0 }: «Mensajes» sin insignia ni texto de más.',
      render: () => (
        <ConContadorDeLaApi
          persona={2}
          handlers={[http.get(rutaNoLeidos(idDePersona(2)), () => HttpResponse.json({ total: 0 }))]}
        />
      ),
    },
    {
      nombre: 'Contador con error',
      descripcion:
        'El pedido del contador falla (500): «Mensajes» queda sin insignia y el resto del marco sigue igual. El error de la bandeja lo muestra la bandeja.',
      render: () => (
        <ConContadorDeLaApi
          persona={3}
          handlers={[escenarios.errorDelServidor(rutaNoLeidos(idDePersona(3)))]}
        />
      ),
    },
  ],
};
