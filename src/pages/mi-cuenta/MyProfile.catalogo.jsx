import { claves } from '../../api/claves.js';
import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../catalogo/estadosDeConsulta.js';
import { sesionColaboradora } from '../../layout/muestras.js';
import { FRASES } from '../../lib/errores.js';
import { db } from '../../mocks/estado.js';
import { ID } from '../../mocks/fixtures/index.js';
import { colaboradoraDTO, contactoDTO, habilidadDTO } from '../../mocks/serializadores.js';
import { avisoDeCorte, avisoDeReglas, avisoDeServidor } from './avisos.js';
import { valoresDeColaboradora } from './cambios.js';
import MyProfile from './MyProfile.jsx';

/*
 * Vista de estados de Mi perfil (ficha tomas-mi-perfil.md, N-108). Cada variante es la pantalla real dentro de
 * <MuestraDePantalla>, con su caché precargada SIN RED (el perfil de Ana, su contacto y las habilidades) y la sesión de
 * Ana. Para mostrar los errores al guardar sin provocarlos, la pantalla acepta props de arranque (valoresDeArranque,
 * validarAlMontar, avisoInicial). Ninguna muestra guarda borrador ni mueve el foco.
 */

const ana = () => db.colaboradoras.find((c) => c.id === ID.colaboradora.ana);
const habilidades = () => db.habilidades.map(habilidadDTO);

function Estado({ persona = ana(), cargando = false, error = null, ...props }) {
  const id = persona.id;
  return (
    <MuestraDePantalla
      ruta="/perfil"
      patron="/perfil"
      usuario={sesionColaboradora}
      preparar={(client) => {
        ponerDatos(client, claves.catalogos.habilidades(), habilidades());
        if (cargando) {
          ponerCargando(client, claves.colaboradoras.detalle(id));
          ponerCargando(client, claves.colaboradoras.contacto(id));
        } else if (error) {
          ponerError(client, claves.colaboradoras.detalle(id), error);
          ponerDatos(client, claves.colaboradoras.contacto(id), contactoDTO(persona));
        } else {
          ponerDatos(client, claves.colaboradoras.detalle(id), colaboradoraDTO(persona));
          ponerDatos(client, claves.colaboradoras.contacto(id), contactoDTO(persona));
        }
      }}
    >
      <MyProfile enfocar={false} conBorrador={false} {...props} />
    </MuestraDePantalla>
  );
}

const valoresDeAna = () => valoresDeColaboradora(colaboradoraDTO(ana()), contactoDTO(ana()));
const conCambio = () => ({ ...valoresDeAna(), presentacion: 'Frontend y accesibilidad.' });

export default {
  titulo: 'Mi perfil',
  grupo: 'Pantallas',
  descripcion:
    'Edición del perfil de quien colabora (/perfil, ficha de Tomás): los campos del paso 2 del registro y un solo «Guardar cambios». Lo que escribas en las muestras no se guarda.',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'El email de la cuenta, los cuatro bloques con lo guardado y «Guardar cambios» deshabilitado: «Todavía no cambiaste nada.»',
      render: () => <Estado />,
    },
    {
      nombre: 'Con cambios sin guardar',
      descripcion: '«Guardar cambios» se habilita.',
      render: () => <Estado valoresDeArranque={conCambio()} />,
    },
    {
      nombre: 'Con errores',
      descripcion:
        'Sin alias ni nombre y un WhatsApp con letras: el resumen «Revisá estos datos antes de guardar» y la frase junto a cada campo.',
      render: () => (
        <Estado
          valoresDeArranque={{ ...valoresDeAna(), nickname: '', medioWhatsapp: '11 abcd' }}
          validarAlMontar
        />
      ),
    },
    {
      nombre: 'Medios repetidos',
      descripcion:
        'Un perfil guardado antes de la decisión 58 con dos emails: el campo muestra el primero y avisa que el otro se quita al guardar.',
      render: () => (
        <Estado
          persona={{
            ...ana(),
            mediosDeContacto: [
              ...ana().mediosDeContacto,
              { tipo: 'EMAIL', valor: 'ana.trabajo@mail.com' },
            ],
          }}
        />
      ),
    },
    {
      nombre: 'Sin habilidades ni medios',
      descripcion:
        '«Todavía no marcaste habilidades.» y «Todavía no cargaste medios de contacto.» sobre los campos vacíos.',
      render: () => (
        <Estado
          persona={{
            ...ana(),
            habilidadIds: [],
            mediosDeContacto: [],
            aceptaNotificacionesExternas: false,
            medioPreferido: null,
          }}
        />
      ),
    },
    {
      nombre: 'Cargando',
      descripcion: 'La respuesta no llega: esqueleto después de 300 ms, con el título a la vista.',
      render: () => <Estado cargando />,
    },
    {
      nombre: 'Error de red al cargar',
      descripcion: '«No pudimos cargar tu perfil», la frase de la red y «Reintentar».',
      render: () => <Estado error={errorDeMuestra.red()} />,
    },
    {
      nombre: 'Corte al guardar',
      descripcion:
        'Sin respuesta: no se afirma que se guardó, los cambios siguen y se puede volver a guardar o cargar lo guardado.',
      render: () => <Estado valoresDeArranque={conCambio()} avisoInicial={avisoDeCorte()} />,
    },
    {
      nombre: 'Error del servidor al guardar',
      descripcion:
        'No se pudo guardar; los cambios siguen y «Reintentar» vuelve a mandar lo mismo.',
      render: () => (
        <Estado valoresDeArranque={conCambio()} avisoInicial={avisoDeServidor(FRASES.INESPERADO)} />
      ),
    },
    {
      nombre: 'Regla del perfil (422)',
      descripcion:
        'Un 422 sin código que se escapó a la validación del formulario: la frase general de la ficha.',
      render: () => <Estado valoresDeArranque={conCambio()} avisoInicial={avisoDeReglas()} />,
    },
  ],
};
