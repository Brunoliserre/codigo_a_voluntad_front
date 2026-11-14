import { useId, useRef, useState } from 'react';
import AvanceProyecto from '../AvanceProyecto/AvanceProyecto.jsx';
import Button from '../Button/Button.jsx';
import Field from '../Field/Field.jsx';
import Icon from '../Icon/Icon.jsx';
import { fechaLarga } from '../../lib/formato.js';
import { avanceDeLogros, leerPorcentaje, ordenarLogros, textoPorcentaje } from './logros.js';
import styles from './LogroList.module.css';

const NIVELES = [2, 3, 4];

/**
 * Logros de un proyecto (lineamientos, sección 3: Checklist). Cada logro es algo que el equipo ya terminó: va con
 * una tilde, su descripción, el avance al que llevó el proyecto y la fecha. Arriba, el progreso total en texto y
 * en barra (AvanceProyecto con el porcentaje del último logro, igual que `porcentajeActual` del backend).
 *
 * El alta es opcional (modo edición del colectivo dueño): con `onAgregar` se dibuja el formulario «Cargar un
 * logro» con Field y Button. Valida al enviar, deja el error junto al campo y lleva el foco al primero que falla.
 * Si está bien, llama a `onAgregar({ descripcion, porcentajeConcrecion })` (el cuerpo de POST
 * /api/proyectos/:id/logros): la pantalla llama a la API y vuelve a pasar `logros`. El componente no tiene estado
 * de servidor propio. Si `onAgregar` devuelve una promesa, el formulario se vacía cuando se cumple y conserva lo
 * escrito si falla (la pantalla muestra el error). Si devuelve `false`, también lo conserva.
 *
 * Props
 * - `logros` (obligatorio) el arreglo `logros` del DTO del proyecto o de GET /api/proyectos/:id/logros:
 *            [{ id, descripcion, porcentajeConcrecion, fecha }].
 * - `porcentajeActual` el avance del proyecto si la pantalla ya lo tiene (DTO del proyecto). Si no viene, se
 *            calcula con el último logro.
 * - `onAgregar(datos)` activa el modo edición. Sin él, la lista es de solo lectura (página pública).
 * - `agregando` el alta está en curso: el botón queda ocupado con «Agregando logro…».
 * - `nivelTitulo` 2 | 3 (por defecto) | 4: nivel del encabezado «Cargar un logro».
 * - `className` y el resto de las props van al contenedor.
 */
export default function LogroList({
  logros,
  porcentajeActual,
  onAgregar,
  agregando = false,
  nivelTitulo = 3,
  className,
  ...rest
}) {
  const idBase = useId();
  const idLista = `${idBase}-lista`;
  const idAlta = `${idBase}-alta`;
  const Titulo = `h${NIVELES.includes(nivelTitulo) ? nivelTitulo : 3}`;

  const ordenados = ordenarLogros(logros);
  const avance = porcentajeActual ?? avanceDeLogros(logros);

  const [descripcion, setDescripcion] = useState('');
  const [porcentaje, setPorcentaje] = useState('');
  const [errores, setErrores] = useState({});
  const refDescripcion = useRef(null);
  const refPorcentaje = useRef(null);

  function validar() {
    const nuevos = {};
    if (!descripcion.trim()) nuevos.descripcion = 'Escribí qué se logró.';
    const valor = leerPorcentaje(porcentaje);
    if (valor === null || valor > 100) {
      nuevos.porcentaje = 'Escribí el avance con un número de 0 a 100, sin el signo %.';
    }
    return { nuevos, valor };
  }

  async function enviar(evento) {
    evento.preventDefault();
    if (agregando) return;
    const { nuevos, valor } = validar();
    setErrores(nuevos);
    if (nuevos.descripcion) {
      refDescripcion.current?.focus();
      return;
    }
    if (nuevos.porcentaje) {
      refPorcentaje.current?.focus();
      return;
    }
    try {
      const resultado = await onAgregar({
        descripcion: descripcion.trim(),
        porcentajeConcrecion: valor,
      });
      if (resultado === false) return;
      setDescripcion('');
      setPorcentaje('');
    } catch {
      // La pantalla muestra el error; lo escrito no se pierde.
    }
  }

  const clases = [styles.logros, className].filter(Boolean).join(' ');

  return (
    <div {...rest} className={clases}>
      {ordenados.length === 0 ? (
        <AvanceProyecto total={0} />
      ) : (
        <AvanceProyecto porcentaje={avance} />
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
                    <span>Avance al {textoPorcentaje(logro.porcentajeConcrecion)}</span>
                    {logro.fecha ? (
                      <time dateTime={logro.fecha}>{fechaLarga(logro.fecha)}</time>
                    ) : null}
                  </span>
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
            ayuda="Algo concreto que el equipo ya terminó. Ej.: «Probar la carga con dos personas del equipo de cocina»."
            error={errores.descripcion}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            autoComplete="off"
            name="descripcion"
          />
          <Field
            ref={refPorcentaje}
            etiqueta="Avance del proyecto con este logro"
            required
            ayuda={`Un número de 0 a 100. Hoy el avance es ${textoPorcentaje(avance)}. El logro se guarda con la fecha de hoy.`}
            error={errores.porcentaje}
            value={porcentaje}
            onChange={(e) => setPorcentaje(e.target.value)}
            inputMode="decimal"
            autoComplete="off"
            name="porcentajeConcrecion"
          />
          <div>
            <Button
              type="submit"
              variante="principal"
              cargando={agregando}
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
