import { useId } from 'react';
import styles from './SkillList.module.css';

const TAMANOS = ['compacto', 'normal'];
const TIPOS = ['requerida', 'opcional'];

// Una habilidad puede llegar como texto o como el objeto del DTO ({ id, titulo }).
const tituloDe = (habilidad) => (typeof habilidad === 'string' ? habilidad : habilidad?.titulo);

/**
 * Habilidades como chips estáticos (no son filtros ni botones: no se tocan, no tienen hover ni cursor de mano).
 * Para elegir habilidades al filtrar se usa FilterChip. Lo usan ProjectCard (habilidades buscadas), PostulanteCard
 * (habilidades de quien se postula), la ficha de cada perfil del proyecto (requeridas y opcionales) y el resumen
 * del perfil al postularse.
 *
 * Es una lista semántica (<ul> con un <li> por habilidad) con nombre accesible. Sin habilidades no dibuja nada
 * (ni el rótulo): la pantalla decide si dice «Sin habilidades» con otro texto.
 *
 * Requeridas y opcionales se distinguen por la forma, no solo por el color: la requerida va con contorno continuo
 * y la opcional con contorno punteado. Además, cada lista lleva su rótulo en palabras («Habilidades que pide» y
 * «Suman, pero no son obligatorias»): el rótulo es lo que distingue una lista de la otra para quien usa lector de
 * pantalla.
 *
 * Con `max`, muestra hasta ese número de chips y cierra con «… y N más» (decisión 45: hasta 3 en la tarjeta de
 * Buscar personas, «… y 2 más»). Ese texto es un elemento más de la lista, sin contorno. Sin `max` va todo.
 *
 * Props
 * - `habilidades` (obligatorio) [{ id, titulo }] como las del DTO, o textos. null o vacío: no dibuja nada.
 * - `rotulo`   texto visible sobre la lista («Habilidades que busca»). Es también el nombre de la lista, salvo que
 *              pases `nombre`.
 * - `nombre`   nombre accesible de la lista cuando no hay rótulo visible («Habilidades de Ana Pérez»), o cuando
 *              tiene que decir más que el rótulo («Habilidades que pide para Back-end»; debe empezar con el texto
 *              visible). Sin `rotulo` ni `nombre`, la lista se llama «Habilidades».
 * - `tipo`     'requerida' (por defecto) | 'opcional'.
 * - `tamano`   'compacto' (por defecto, el de las tarjetas) | 'normal' (texto base y más aire, para una ficha).
 * - `max`      número entero mayor que 0: cuántos chips se muestran antes de «… y N más».
 * - `className` va al contenedor (la lista sola o, con rótulo, el bloque que la envuelve); el resto de las props,
 *              también.
 *
 * Ejemplos
 *   <SkillList rotulo="Habilidades que busca" habilidades={['React', 'Node']} />
 *   <SkillList nombre={`Habilidades de ${quien}`} habilidades={postulante.habilidades} />
 *   <SkillList rotulo="Suman, pero no son obligatorias" tipo="opcional" habilidades={perfil.habilidadesOpcionales} />
 *   <SkillList nombre="Habilidades de Ana Pérez" habilidades={habilidades} max={3} />
 */
export default function SkillList({
  habilidades,
  rotulo,
  nombre,
  tipo = 'requerida',
  tamano = 'compacto',
  max,
  className,
  ...rest
}) {
  const idRotulo = useId();
  const titulos = (Array.isArray(habilidades) ? habilidades : [])
    .map(tituloDe)
    .filter((titulo) => typeof titulo === 'string' && titulo.trim() !== '');
  if (titulos.length === 0) return null;

  const tope = Number.isInteger(max) && max > 0 ? max : titulos.length;
  const visibles = titulos.slice(0, tope);
  const ocultas = titulos.length - visibles.length;
  const tipoValido = TIPOS.includes(tipo) ? tipo : 'requerida';
  const tamanoValido = TAMANOS.includes(tamano) ? tamano : 'compacto';

  // El nombre de la lista: el que pasa la pantalla, el rótulo visible o, a falta de los dos, uno genérico.
  const nombreAccesible = nombre ?? (rotulo ? undefined : 'Habilidades');
  const referencias = nombre || !rotulo ? {} : { 'aria-labelledby': idRotulo };

  const claseLista = [styles.lista, styles[tamanoValido], !rotulo && className]
    .filter(Boolean)
    .join(' ');

  const lista = (
    <ul
      {...(rotulo ? {} : rest)}
      className={claseLista}
      data-tipo={tipoValido}
      aria-label={nombreAccesible}
      {...referencias}
    >
      {visibles.map((titulo, i) => (
        <li key={`${titulo}-${i}`} className={styles.chip}>
          {titulo}
        </li>
      ))}
      {ocultas > 0 ? <li className={styles.mas}>… y {ocultas} más</li> : null}
    </ul>
  );

  if (!rotulo) return lista;

  return (
    <div {...rest} className={[styles.bloque, className].filter(Boolean).join(' ')}>
      <p className={styles.rotulo} id={idRotulo}>
        {rotulo}
      </p>
      {lista}
    </div>
  );
}
