import { claves } from '../../api/claves.js';
import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../catalogo/estadosDeConsulta.js';
import { sesionColectivo } from '../../layout/muestras.js';
import { FRASES } from '../../lib/errores.js';
import { db } from '../../mocks/estado.js';
import { ID } from '../../mocks/fixtures/index.js';
import { colectivoDTO, localidadDTO, provinciaDTO } from '../../mocks/serializadores.js';
import { avisoDeCorte, avisoDeServidor } from './avisos.js';
import { valoresDeColectivo } from './cambios.js';
import MyOrganization from './MyOrganization.jsx';

/*
 * Vista de estados de Mi organización (ficha tomas-mi-organizacion.md, N-108). Cada variante es la pantalla real dentro
 * de <MuestraDePantalla>, con su caché precargada SIN RED (el Comedor Alegre, las provincias y las localidades de su
 * provincia) y la sesión del colectivo. Ninguna muestra guarda borrador ni mueve el foco.
 */

const comedor = () => db.colectivos.find((c) => c.id === ID.colectivo.comedor);
const PROVINCIA = '02';

function Estado({
  colectivo = comedor(),
  cargando = false,
  error = null,
  sinGeo = false,
  ...props
}) {
  return (
    <MuestraDePantalla
      ruta="/organizacion"
      patron="/organizacion"
      usuario={sesionColectivo}
      preparar={(client) => {
        if (sinGeo) {
          ponerError(client, claves.catalogos.provincias(), errorDeMuestra.red());
        } else {
          ponerDatos(client, claves.catalogos.provincias(), db.provincias.map(provinciaDTO));
        }
        ponerDatos(
          client,
          claves.catalogos.localidades(PROVINCIA),
          db.localidadesPorProvincia[PROVINCIA].map(localidadDTO)
        );
        const clave = claves.colectivos.detalle(colectivo.id);
        if (cargando) ponerCargando(client, clave);
        else if (error) ponerError(client, clave, error);
        else ponerDatos(client, clave, colectivoDTO(colectivo));
      }}
    >
      <MyOrganization enfocar={false} conBorrador={false} {...props} />
    </MuestraDePantalla>
  );
}

const conCambio = () => ({
  ...valoresDeColectivo(colectivoDTO(comedor())),
  descripcion: 'Comedor y merendero del barrio de Liniers.',
});

export default {
  titulo: 'Mi organización',
  grupo: 'Pantallas',
  descripcion:
    'Edición del colectivo (/organizacion, ficha de Tomás): los campos del paso 2 del registro y un solo «Guardar cambios». Lo que escribas en las muestras no se guarda.',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'El email de la cuenta, los datos públicos y la ubicación elegida. «Guardar cambios» deshabilitado: «Todavía no cambiaste nada.»',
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
        'Sin nombre y una provincia sin localidad: el resumen y la frase junto a cada campo.',
      render: () => (
        <Estado
          valoresDeArranque={{ ...conCambio(), nombre: '', localidadId: '' }}
          validarAlMontar
        />
      ),
    },
    {
      nombre: 'Alcance nacional',
      descripcion: 'Un colectivo sin ubicación: provincia y localidad sin elegir.',
      render: () => <Estado colectivo={{ ...comedor(), ubicacion: null }} />,
    },
    {
      nombre: 'Sin datos de Geo',
      descripcion:
        'Las provincias no cargan: el aviso junto a Ubicación y el resto de los datos se puede guardar igual.',
      render: () => <Estado sinGeo />,
    },
    {
      nombre: 'Cargando',
      descripcion: 'La respuesta no llega: esqueleto después de 300 ms, con el título a la vista.',
      render: () => <Estado cargando />,
    },
    {
      nombre: 'Error de red al cargar',
      descripcion:
        '«No pudimos cargar los datos del colectivo», la frase de la red y «Reintentar».',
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
  ],
};
