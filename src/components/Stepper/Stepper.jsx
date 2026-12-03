import { useEffect, useId, useRef, useState } from 'react';
import Banner from '../Banner/Banner.jsx';
import Button from '../Button/Button.jsx';
import Icon from '../Icon/Icon.jsx';
import styles from './Stepper.module.css';

const MAXIMO_DE_PASOS = 3;

const FALLO = {
  siguiente: {
    titulo: 'No pudimos pasar al paso siguiente',
    detalle: 'Revisá tu conexión y probá de nuevo. Lo que completaste sigue acá.',
  },
  terminar: {
    titulo: 'No sabemos si se completó',
    detalle:
      'Se cortó la conexión mientras se enviaba. Lo que completaste sigue acá. Antes de volver a intentar, fijate si el cambio ya figura.',
  },
};

const TEXTO_ESTADO = { hecho: ', completo', actual: ', paso actual', pendiente: ', pendiente' };

function esPromesa(valor) {
  return Boolean(valor) && typeof valor.then === 'function';
}

/**
 * Formulario por pasos para el registro (D20) y el alta o la edición de un proyecto. La postulación no lleva pasos
 * (D8). Máximo 3 pasos y el último es el resumen, con el botón final que dice qué pasa («Crear la cuenta»).
 *
 * Qué dibuja:
 * - La lista de pasos (<ol> con nombre): número en un círculo, rótulo y, solo para lectores, «completo», «paso actual»
 *   o «pendiente». El actual lleva aria-current="step", negrita y relleno; los completos cambian el número por un ✓.
 *   Nunca es solo el color.
 * - El título del paso con «Paso N de M: …» en texto visible. Al cambiar de paso, el foco va a ese título
 *   (tabindex="-1"); al montarse, no se mueve.
 * - Un <form noValidate> con el contenido de todos los pasos: el actual se ve y los demás quedan con `hidden`, así lo
 *   escrito no se pierde al ir y volver.
 * - La barra de acciones (pegada abajo mientras el paso es más alto que la pantalla): «Atrás» desde el paso 2,
 *   `accionesExtra` y el botón principal, que dice `textoSiguiente` del paso o, en el último, `textoTerminar`.
 *   Enter en un campo es lo mismo que tocar el botón principal.
 *
 * No valida por su cuenta. La pantalla elige cómo:
 * - `puedeAvanzar={false}`: el botón principal queda con aria-disabled (sigue con foco, el toque no hace nada) y, si
 *   viene, `motivoNoAvanza` queda a la vista y enlazado con aria-describedby (decisión 20).
 * - `onSiguiente(paso)`: se llama al avanzar desde los pasos que no son el último. Si devuelve `false` (o una
 *   promesa que se cumple con `false`), no avanza: la pantalla ya mostró los errores y movió el foco al campo. Si tira
 *   un error o la promesa se rechaza, no avanza y aparece un aviso de que no se pudo pasar. Mientras la promesa está
 *   pendiente, el botón dice `textoComprobando`.
 * - `onTerminar()`: el botón del último paso. Si devuelve una promesa, el botón dice `textoTerminando` hasta que
 *   termina; si se rechaza, aparece «No sabemos si se completó» (nunca se afirma que se guardó ni que no). Un error con
 *   frase propia (un 409, por ejemplo) lo muestra la pantalla con `error`.
 *
 * Con react-hook-form: el Stepper ya dibuja el <form> (no lo envuelvas en otro). Registrá los campos adentro y pasá
 * `onSiguiente={() => trigger(camposDelPaso, { shouldFocus: true })}` y `onTerminar={handleSubmit(enviar)}`.
 *
 * Controlado o no:
 * - No controlado: arranca en `pasoInicial` (1 por defecto) y avanza solo; `onPasoChange` avisa cada cambio.
 * - Controlado: con `paso`, manda la pantalla. El Stepper pide cada cambio con `onPasoChange(n)` y la pantalla tiene
 *   que actualizar `paso`. El foco igual va al título cuando `paso` cambia.
 *
 * El contenido de un paso puede ser un nodo o un componente que recibe `{ paso, irAPaso }`. `irAPaso(n, { foco })` vuelve
 * a un paso anterior (los «Editar» del resumen); con `foco` (el id de un campo) el foco va a ese campo y no al título.
 * No salta hacia adelante: para eso está el botón principal, que pasa por la validación.
 *
 * @param {object} props
 * @param {{ titulo: string, rotulo?: string, contenido: import('react').ReactNode | Function, textoSiguiente?: string }[]} props.pasos
 *   De 2 a 3 pasos. `titulo` va en el título («Paso 1 de 3: Tu cuenta»); `rotulo`, en la lista (por defecto, el
 *   título). `textoSiguiente` dice adónde lleva el botón: «Siguiente: tu perfil».
 * @param {number} [props.paso] Controlado: el paso actual, desde 1.
 * @param {number} [props.pasoInicial] No controlado: el paso con que arranca. Por defecto, 1.
 * @param {(paso: number) => void} [props.onPasoChange]
 * @param {boolean} [props.puedeAvanzar] Por defecto, true.
 * @param {string} [props.motivoNoAvanza] Por qué no se puede avanzar, cuando `puedeAvanzar` es false.
 * @param {(paso: number) => (boolean | void | Promise<boolean | void>)} [props.onSiguiente]
 * @param {() => (unknown | Promise<unknown>)} [props.onTerminar]
 * @param {string} props.textoTerminar El botón del último paso: «Crear la cuenta», «Publicar el proyecto».
 * @param {string} [props.textoTerminando] Mientras se envía: «Creando la cuenta…». Por defecto, «Enviando…».
 * @param {string} [props.textoSiguiente] Por defecto del botón en los pasos sin `textoSiguiente`: «Siguiente».
 * @param {string} [props.textoComprobando] Mientras espera a `onSiguiente`. Por defecto, «Revisando los datos…».
 * @param {string} [props.textoAtras] Por defecto, «Atrás».
 * @param {string} [props.error] Título de un aviso de error que decide la pantalla (se muestra arriba del contenido).
 * @param {import('react').ReactNode} [props.detalleError] Qué hacer, debajo de ese título.
 * @param {string} props.etiqueta Nombre de la lista de pasos: «Pasos para crear la cuenta».
 * @param {2 | 3 | 4} [props.nivelTitulo] Nivel del título del paso. Por defecto, 2 (debajo del <h1> de la pantalla).
 * @param {import('react').ReactNode} [props.accionesExtra] Otra salida en la barra: «Elegir otro rol».
 * @param {string} [props.className] Va al contenedor.
 */
export default function Stepper({
  pasos,
  paso,
  pasoInicial = 1,
  onPasoChange,
  puedeAvanzar = true,
  motivoNoAvanza,
  onSiguiente,
  onTerminar,
  textoTerminar,
  textoTerminando = 'Enviando…',
  textoSiguiente = 'Siguiente',
  textoComprobando = 'Revisando los datos…',
  textoAtras = 'Atrás',
  error,
  detalleError,
  etiqueta,
  nivelTitulo = 2,
  accionesExtra,
  className,
}) {
  const total = pasos.length;
  const controlado = paso !== undefined;
  const [pasoPropio, setPasoPropio] = useState(pasoInicial);
  const [ocupado, setOcupado] = useState(null);
  const [fallo, setFallo] = useState(null);
  const tituloRef = useRef(null);
  const focoPendienteRef = useRef(null);
  // El paso con el que se corrió el efecto por última vez: el foco se mueve solo cuando el paso cambió de verdad.
  const pasoAnteriorRef = useRef(null);
  const tituloId = useId();
  const motivoId = useId();

  if (import.meta.env.DEV && (total < 2 || total > MAXIMO_DE_PASOS)) {
    console.warn(`Stepper: lleva de 2 a ${MAXIMO_DE_PASOS} pasos y recibió ${total}.`);
  }

  const actual = Math.min(Math.max(controlado ? paso : pasoPropio, 1), total);
  const ultimo = actual === total;
  const datosDelPaso = pasos[actual - 1];
  const Titulo = `h${nivelTitulo}`;

  // Al cambiar de paso (no al montarse), el foco va al título o al campo que pidió irAPaso. Se compara con el paso
  // anterior y no con «ya se montó»: en desarrollo, StrictMode corre el efecto dos veces en el primer montaje.
  useEffect(() => {
    if (pasoAnteriorRef.current === null) pasoAnteriorRef.current = actual;
    if (pasoAnteriorRef.current === actual) return;
    pasoAnteriorRef.current = actual;
    const idCampo = focoPendienteRef.current;
    focoPendienteRef.current = null;
    const campo = idCampo ? document.getElementById(idCampo) : null;
    (campo ?? tituloRef.current)?.focus();
  }, [actual]);

  function irA(n, foco) {
    if (n === actual || n < 1 || n > total) return;
    focoPendienteRef.current = foco ?? null;
    setFallo(null);
    if (!controlado) setPasoPropio(n);
    onPasoChange?.(n);
  }

  function irAPaso(n, { foco } = {}) {
    if (ocupado || n > actual) return;
    irA(n, foco);
  }

  async function avanzar() {
    if (ocupado || !puedeAvanzar) return;
    const tipo = ultimo ? 'terminar' : 'siguiente';
    setFallo(null);
    let resultado;
    try {
      resultado = ultimo ? onTerminar?.() : onSiguiente?.(actual);
      if (esPromesa(resultado)) {
        setOcupado(tipo);
        try {
          resultado = await resultado;
        } finally {
          setOcupado(null);
        }
      }
    } catch {
      setFallo(tipo);
      return;
    }
    if (ultimo || resultado === false) return;
    irA(actual + 1);
  }

  const aviso = error ? { titulo: error, detalle: detalleError } : fallo ? FALLO[fallo] : null;
  const bloqueado = !puedeAvanzar;

  return (
    <div className={[styles.stepper, className].filter(Boolean).join(' ')}>
      <ol className={styles.pasos} aria-label={etiqueta}>
        {pasos.map((p, indice) => {
          const numero = indice + 1;
          const estado = numero < actual ? 'hecho' : numero === actual ? 'actual' : 'pendiente';
          return (
            <li
              key={numero}
              className={styles.pasoIndicador}
              data-estado={estado}
              aria-current={estado === 'actual' ? 'step' : undefined}
            >
              <span className={styles.numero} aria-hidden="true">
                {estado === 'hecho' ? <Icon nombre="check" /> : numero}
              </span>
              <span className={styles.rotulo}>{p.rotulo ?? p.titulo}</span>
              <span className="visually-hidden">{TEXTO_ESTADO[estado]}</span>
            </li>
          );
        })}
      </ol>

      <form
        className={styles.formulario}
        noValidate
        aria-labelledby={tituloId}
        onSubmit={(evento) => {
          evento.preventDefault();
          avanzar();
        }}
      >
        <Titulo id={tituloId} ref={tituloRef} tabIndex={-1} className={styles.titulo}>
          Paso {actual} de {total}: {datosDelPaso.titulo}
        </Titulo>

        {aviso && (
          <Banner titulo={aviso.titulo} anuncio="alerta">
            {aviso.detalle && <p>{aviso.detalle}</p>}
          </Banner>
        )}

        {pasos.map((p, indice) => {
          const numero = indice + 1;
          const Contenido = typeof p.contenido === 'function' ? p.contenido : null;
          return (
            <div key={numero} className={styles.contenido} hidden={numero !== actual}>
              {Contenido ? <Contenido paso={actual} irAPaso={irAPaso} /> : p.contenido}
            </div>
          );
        })}

        <div className={styles.acciones} data-barra-pegada>
          {bloqueado && motivoNoAvanza && (
            <p id={motivoId} className={styles.motivo}>
              {motivoNoAvanza}
            </p>
          )}
          {actual > 1 && (
            <Button
              variante="contorno"
              aria-disabled={ocupado ? 'true' : undefined}
              onClick={() => {
                if (!ocupado) irA(actual - 1);
              }}
            >
              {textoAtras}
            </Button>
          )}
          {accionesExtra}
          <Button
            type="submit"
            variante="principal"
            className={styles.principal}
            cargando={ocupado !== null}
            textoCargando={ultimo ? textoTerminando : textoComprobando}
            aria-disabled={bloqueado ? 'true' : undefined}
            aria-describedby={bloqueado && motivoNoAvanza ? motivoId : undefined}
          >
            {ultimo ? textoTerminar : (datosDelPaso.textoSiguiente ?? textoSiguiente)}
          </Button>
        </div>
      </form>
    </div>
  );
}
