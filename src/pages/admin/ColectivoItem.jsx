import { useId } from 'react';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { textoUbicacion } from '../../components/ProjectCard/proyecto.js';
import { TipoColectivo, rotulo } from '../../lib/enums.js';
import styles from './Admin.module.css';

/**
 * Un colectivo en el listado de Administración (N-404): el nombre, qué tipo de colectivo es, dónde está («Alcance
 * nacional» si no tiene ubicación) y su descripción. Sin acciones: la API no tiene alta ni edición administrativa de
 * colectivos (decisión 62) y no hay página pública del colectivo.
 *
 * Props: `colectivo`, el DTO de GET /colectivos.
 */
export default function ColectivoItem({ colectivo }) {
  const idTitulo = `${useId()}-titulo`;
  return (
    <article className={styles.item} aria-labelledby={idTitulo}>
      <Encabezado nivel={3} id={idTitulo} className={styles.nombre}>
        {colectivo.nombre}
      </Encabezado>
      <p className={styles.meta}>
        <span>{rotulo(TipoColectivo, colectivo.tipoColectivo)}</span>
        <span aria-hidden="true"> · </span>
        <span className="visually-hidden">, </span>
        <span>{textoUbicacion(colectivo.ubicacion)}</span>
      </p>
      {colectivo.descripcion && <p className={styles.texto}>{colectivo.descripcion}</p>}
    </article>
  );
}
