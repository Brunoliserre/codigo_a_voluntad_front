import { useId, useState } from 'react';
import { useActualizarPerfil } from '../../../api/proyectos.js';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import Banner from '../../../components/Banner/Banner.jsx';
import Button from '../../../components/Button/Button.jsx';
import Field from '../../../components/Field/Field.jsx';
import StatusPill from '../../../components/StatusPill/StatusPill.jsx';
import useToast from '../../../components/Toast/useToast.js';
import { Tono } from '../../../lib/enums.js';
import { fechaLarga } from '../../../lib/formato.js';
import { hoyComoFecha } from '../alta/esquemaDeAlta.js';
import { clasificarErrorDePerfil } from './avisosDePerfiles.js';
import {
  cuerpoParaAbrirLaBusqueda,
  cuerpoParaCerrarLaBusqueda,
  estadoDeBusqueda,
} from './perfiles.js';
import styles from './PerfilesYBusquedas.module.css';

const FECHA_PASADA = 'La fecha de cierre tiene que ser hoy o después.';

/** Lo que dice el bloque sobre la búsqueda: el rótulo del estado, su tono y la frase que lo explica. */
function descripcionDeLaBusqueda({ recibe, vencida, hasta }) {
  if (recibe) {
    return {
      rotulo: 'Búsqueda abierta',
      tono: Tono.POSITIVO,
      frase: hasta ? `Recibe postulaciones hasta el ${fechaLarga(hasta)}` : 'Sin fecha de cierre',
    };
  }
  return {
    rotulo: 'Búsqueda cerrada',
    tono: Tono.NEUTRO,
    frase: vencida
      ? `La fecha de cierre pasó el ${fechaLarga(hasta)}`
      : 'No recibe postulaciones nuevas. Las que ya llegaron siguen esperando tu respuesta.',
  };
}

/**
 * La búsqueda de UN perfil, dentro de su tarjeta en Perfiles y búsquedas (ficha bruno-perfiles-y-cupo.md): si el perfil
 * recibe postulaciones y hasta cuándo, y el botón para cerrar la búsqueda o para abrirla. La búsqueda es de cada perfil:
 * un proyecto puede buscar Backend y tener cerrada la búsqueda de Diseño.
 *
 * - Cerrar es reversible, así que no lleva diálogo: «Cerrar la búsqueda de …» y un toast. Las postulaciones pendientes
 *   siguen esperando respuesta (`aceptar` no mira la búsqueda).
 * - Abrir lleva una fecha de cierre opcional. Sin fecha se manda `busquedaHasta: null` explícito: el backend conserva la fecha
 *   anterior si no se manda, y si esa ya pasó responde 422. Con una fecha vieja cargada, el campo arranca vacío.
 * - Los botones nombran el perfil («Cerrar la búsqueda de Diseño…»), como «Editar el perfil …».
 * - Un proyecto finalizado queda de solo lectura: se ve el estado, sin botones.
 * - Si algo falla, el aviso va dentro del bloque, con las mismas frases que los perfiles (avisosDePerfiles.js).
 *
 * Props: `proyecto`, `perfil`, `soloLectura`, `alRecargar` («Volver a cargar» de un conflicto) y, para /catalogo y los
 * tests, `avisoInicial`.
 */
export default function BloqueDeBusqueda({
  proyecto,
  perfil,
  soloLectura = false,
  alRecargar,
  avisoInicial = null,
}) {
  const { mostrar } = useToast();
  const actualizar = useActualizarPerfil(proyecto.id);
  const idBase = useId();
  const idTitulo = `${idBase}-titulo`;
  const [hoy] = useState(() => hoyComoFecha());
  const [fecha, setFecha] = useState('');
  const [errorDeFecha, setErrorDeFecha] = useState(null);
  const [aviso, setAviso] = useState(avisoInicial);
  const [ocupado, setOcupado] = useState(null);

  const estado = estadoDeBusqueda(perfil);
  const { rotulo, tono, frase } = descripcionDeLaBusqueda(estado);

  async function guardar(cambios, accion, textoDelToast) {
    setAviso(null);
    setOcupado(accion);
    try {
      await actualizar.mutateAsync({ perfilId: perfil.id, cambios });
      mostrar(textoDelToast);
      setFecha('');
    } catch (error) {
      const clasificado = clasificarErrorDePerfil(error);
      setAviso(clasificado.tipo === 'aviso' ? clasificado.aviso : { titulo: error.frase });
    } finally {
      setOcupado(null);
    }
  }

  const cerrar = () =>
    guardar(
      cuerpoParaCerrarLaBusqueda(),
      'cerrar',
      `Cerraste la búsqueda de ${perfil.descripcion}. Ya no recibe postulaciones nuevas; las pendientes siguen esperando tu respuesta.`
    );

  function abrir(evento) {
    evento.preventDefault();
    if (fecha && fecha < hoy) {
      setErrorDeFecha(FECHA_PASADA);
      return;
    }
    setErrorDeFecha(null);
    guardar(
      cuerpoParaAbrirLaBusqueda(fecha),
      'abrir',
      `Abriste la búsqueda de ${perfil.descripcion}. Ya recibe postulaciones.`
    );
  }

  const accionDelAviso = aviso?.accion;

  return (
    <section className={styles.busqueda} aria-labelledby={idTitulo}>
      <Encabezado nivel={4} id={idTitulo} className={styles.subtituloDeBusqueda}>
        Búsqueda
      </Encabezado>
      <div className={styles.estadoDeBusqueda}>
        <StatusPill texto={rotulo} tono={tono} />
        <p className={styles.fraseDeBusqueda}>{frase}</p>
      </div>

      {aviso && (
        <Banner
          titulo={aviso.titulo}
          onReintentar={accionDelAviso === 'recargar' ? alRecargar : undefined}
          textoReintentar="Volver a cargar"
        >
          {(aviso.detalle ?? []).map((parrafo) => (
            <p key={parrafo}>{parrafo}</p>
          ))}
        </Banner>
      )}

      {!soloLectura && estado.recibe && (
        <div>
          <Button
            variante="contorno"
            tamano="chico"
            cargando={ocupado === 'cerrar'}
            textoCargando="Cerrando la búsqueda…"
            onClick={cerrar}
          >
            {`Cerrar la búsqueda de ${perfil.descripcion}`}
          </Button>
        </div>
      )}

      {!soloLectura && !estado.recibe && (
        <form className={styles.abrirBusqueda} noValidate onSubmit={abrir}>
          <Field
            etiqueta="Fecha de cierre"
            opcional
            type="date"
            min={hoy}
            ayuda="Después de esa fecha no se reciben postulaciones nuevas. Vacía, sin fecha de cierre."
            value={fecha}
            onChange={(evento) => {
              setFecha(evento.target.value);
              setErrorDeFecha(null);
            }}
            error={errorDeFecha}
          />
          <div>
            <Button
              type="submit"
              variante="principal"
              tamano="chico"
              cargando={ocupado === 'abrir'}
              textoCargando="Abriendo la búsqueda…"
            >
              {`Abrir la búsqueda de ${perfil.descripcion}`}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
