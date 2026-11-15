import { useId, useRef, useState } from 'react';
import AvanceProyecto from '../AvanceProyecto/AvanceProyecto.jsx';
import Button from '../Button/Button.jsx';
import Field from '../Field/Field.jsx';
import Icon from '../Icon/Icon.jsx';
import { fechaLarga } from '../../lib/formato.js';
import {
  avanceDeLogros,
  leerPorcentaje,
  ordenarLogros,
  textoPorcentaje,
  ultimoLogro,
} from './logros.js';
import styles from './LogroList.module.css';

const NIVELES = [2, 3, 4];

/**
 * Logros de un proyecto (ficha bruno-logros.md). Un logro es un hito que el equipo ya terminó: su descripción, la
 * fecha y el avance al que llevó el proyecto. La lista va del más nuevo al más viejo en orden de carga (el logro
 * recién cargado aparece arriba). Arriba, el avance total en texto y en barra (AvanceProyecto), que es el del último
 * logro cargado, igual que `porcentajeActual` del backend (sigue el orden de carga, no la fecha).
 *
 * El alta es opcional (modo edición del colectivo dueño): con `onAgregar` se dibuja el formulario «Cargar un
 * logro» con Field y Button. Valida al enviar, deja el error junto al campo y lleva el foco al primero que falla; el
 * error de un campo se quita apenas se lo corrige. Si el porcentaje es menor que el avance actual, avisa sin
 * bloquear (el aviso va enlazado al campo con aria-describedby y no es un error). Si está bien, llama a
 * `onAgregar({ descripcion, porcentajeConcrecion, fecha? })` (el cuerpo de POST /api/proyectos/:id/logros; `fecha`
 * solo va si se completó, como «AAAA-MM-DD»): la pantalla llama a la API y vuelve a pasar `logros`. El componente
 * no tiene estado de servidor propio. Si `onAgregar` devuelve una promesa, el botón queda ocupado hasta que se
 * resuelve (aunque la pantalla no pase `agregando`, así dos Enter seguidos no crean dos logros), y el formulario
 * se vacía cuando se cumple y conserva lo escrito si falla (la pantalla muestra el error). Si devuelve `false`,
 * también lo conserva.
 *
 * Props
 * - `logros` los logros del DTO del proyecto o de GET /api/proyectos/:id/logros, en el orden en que se cargaron:
 *            [{ id, descripcion, porcentajeConcrecion, fecha }]. null o undefined cuentan como sin logros.
 * - `porcentajeActual` el avance del proyecto si la pantalla ya lo tiene (DTO del proyecto). Si no viene, se
 *            calcula con el último logro cargado.
 * - `onAgregar(datos)` activa el modo edición. Sin él, la lista es de solo lectura (página pública).
 * - `accionesDe(logro)` opcional: devuelve lo que se dibuja al pie de cada logro (los botones «Corregir el logro
 *            ‹descripción›» y «Borrar el logro ‹descripción›» de la ficha). Los arma la pantalla.
 * - `agregando` el alta está en curso: el botón queda ocupado con «Agregando logro…».
 * - `nivelTitulo` 2 | 3 (por defecto) | 4: nivel del encabezado «Cargar un logro».
 * - `className` y el resto de las props van al contenedor.
 */
export default function LogroList({
  logros,
  porcentajeActual,
  onAgregar,
  accionesDe,
  agregando = false,
  nivelTitulo = 3,
  className,
  ...rest
}) {
  const idBase = useId();
  const idLista = `${idBase}-lista`;
  const idAlta = `${idBase}-alta`;
  const idAviso = `${idBase}-aviso`;
  const Titulo = `h${NIVELES.includes(nivelTitulo) ? nivelTitulo : 3}`;

  const ordenados = ordenarLogros(logros);
  const ultimo = ultimoLogro(logros);
  const avance = porcentajeActual ?? avanceDeLogros(logros);

  const [descripcion, setDescripcion] = useState('');
  const [porcentaje, setPorcentaje] = useState('');
  const [fecha, setFecha] = useState('');
  const [errores, setErrores] = useState({});
  const [enviandoPropio, setEnviandoPropio] = useState(false);
  const refDescripcion = useRef(null);
  const refPorcentaje = useRef(null);
  const refFecha = useRef(null);
  const ocupado = agregando || enviandoPropio;

  // Aviso (no error) cuando el porcentaje escrito es menor que el avance actual.
  const valorEscrito = leerPorcentaje(porcentaje);
  const hayAviso = valorEscrito !== null && valorEscrito <= 100 && valorEscrito < avance;

  function quitarError(campo) {
    setErrores((actuales) => {
      if (!actuales[campo]) return actuales;
      const resto = { ...actuales };
      delete resto[campo];
      return resto;
    });
  }

  function validar() {
    const nuevos = {};
    if (!descripcion.trim()) nuevos.descripcion = 'Escribí qué se logró.';
    const valor = leerPorcentaje(porcentaje);
    if (valor === null || valor > 100) {
      nuevos.porcentaje = 'Indicá el avance con un número de 0 a 100.';
    }
    if (refFecha.current?.validity?.badInput) nuevos.fecha = 'Revisá la fecha.';
    return { nuevos, valor };
  }

  async function enviar(evento) {
    evento.preventDefault();
    if (ocupado) return;
    const { nuevos, valor } = validar();
    setErrores(nuevos);
    const primero = [
      ['descripcion', refDescripcion],
      ['porcentaje', refPorcentaje],
      ['fecha', refFecha],
    ].find(([campo]) => nuevos[campo]);
    if (primero) {
      primero[1].current?.focus();
      return;
    }
    setEnviandoPropio(true);
    try {
      const resultado = await onAgregar({
        descripcion: descripcion.trim(),
        porcentajeConcrecion: valor,
        ...(fecha ? { fecha } : {}),
      });
      if (resultado === false) return;
      setDescripcion('');
      setPorcentaje('');
      setFecha('');
    } catch {
      // La pantalla muestra el error; lo escrito no se pierde.
    } finally {
      setEnviandoPropio(false);
    }
  }

  const clases = [styles.logros, className].filter(Boolean).join(' ');

  return (
    <div {...rest} className={clases}>
      {ordenados.length === 0 ? (
        <AvanceProyecto total={0} />
      ) : (
        <div className={styles.avance}>
          <AvanceProyecto porcentaje={avance} />
          {ultimo?.fecha ? (
            <p className={styles.segun}>
              Según el último logro, del{' '}
              <time dateTime={ultimo.fecha}>{fechaLarga(ultimo.fecha)}</time>.
            </p>
          ) : null}
        </div>
      )}

      {ordenados.length > 0 ? (
        <>
          <p id={idLista} className={styles.rotulo}>
            {ordenados.length === 1 ? 'Logro cumplido' : `${ordenados.length} logros cumplidos`}
          </p>
          <ol className={styles.lista} aria-labelledby={idLista}>
            {ordenados.map((logro) => (
              <li key={logro.id} className={styles.logro}>
                <Icon nombre="check" className={styles.tilde} />
                <span className={styles.texto}>
                  <span className={styles.descripcion}>{logro.descripcion}</span>
                  <span className={styles.datos}>
                    {logro.fecha ? (
                      <time dateTime={logro.fecha}>{fechaLarga(logro.fecha)}</time>
                    ) : null}
                    <span>El proyecto llegó al {textoPorcentaje(logro.porcentajeConcrecion)}</span>
                  </span>
                  {accionesDe ? <span className={styles.acciones}>{accionesDe(logro)}</span> : null}
                </span>
              </li>
            ))}
          </ol>
        </>
      ) : null}

      {onAgregar ? (
        <form className={styles.alta} aria-labelledby={idAlta} noValidate onSubmit={enviar}>
          <Titulo id={idAlta} className={styles.tituloAlta}>
            Cargar un logro
          </Titulo>
          <Field
            ref={refDescripcion}
            etiqueta="Qué se logró"
            required
            ayuda="Algo concreto que se pueda ver terminado. Por ejemplo, «Carga de donaciones desde el celular»."
            error={errores.descripcion}
            value={descripcion}
            onChange={(e) => {
              setDescripcion(e.target.value);
              quitarError('descripcion');
            }}
            autoComplete="off"
            name="descripcion"
          />
          <Field
            ref={refPorcentaje}
            etiqueta="Avance del proyecto con este logro (%)"
            required
            ayuda="De 0 a 100. Pasa a ser el avance del proyecto."
            error={errores.porcentaje}
            aria-describedby={hayAviso ? idAviso : undefined}
            value={porcentaje}
            onChange={(e) => {
              setPorcentaje(e.target.value);
              quitarError('porcentaje');
            }}
            inputMode="decimal"
            autoComplete="off"
            name="porcentajeConcrecion"
          />
          {hayAviso ? (
            <p id={idAviso} className={styles.aviso}>
              Es menos que el avance actual ({textoPorcentaje(avance)}). Si lo guardás, el avance
              del proyecto baja a {textoPorcentaje(valorEscrito)}.
            </p>
          ) : null}
          <Field
            ref={refFecha}
            type="date"
            etiqueta="Fecha"
            opcional
            ayuda="Si la dejás vacía, se usa la de hoy."
            error={errores.fecha}
            value={fecha}
            onChange={(e) => {
              setFecha(e.target.value);
              quitarError('fecha');
            }}
            name="fecha"
          />
          <div>
            <Button
              type="submit"
              variante="principal"
              cargando={ocupado}
              textoCargando="Agregando logro…"
            >
              Agregar logro
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
