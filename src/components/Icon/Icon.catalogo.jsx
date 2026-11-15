import Icon from './Icon.jsx';
import { ICONOS } from './iconos.jsx';
import styles from './Icon.catalogo.module.css';

export default {
  titulo: 'Icon',
  grupo: 'Componentes',
  descripcion:
    'Los íconos del sprite propio de la maqueta (D21). Heredan el color y el tamaño del texto. Decorativos por defecto: si un ícono dice algo por sí solo, lleva `titulo`.',
  variantes: [
    {
      nombre: 'Todos los íconos',
      descripcion: 'El nombre de abajo es el que va en `nombre`.',
      render: () => (
        <ul className={styles.grilla}>
          {Object.keys(ICONOS).map((nombre) => (
            <li key={nombre} className={styles.celda}>
              <Icon nombre={nombre} />
              <code className={styles.nombre}>{nombre}</code>
            </li>
          ))}
        </ul>
      ),
    },
    {
      nombre: 'Decorativo, junto a un texto',
      descripcion: 'Sin `titulo`: el lector de pantalla lo ignora y lee solo el texto.',
      render: () => (
        <p>
          <Icon nombre="pin" /> Villa Lugano, Ciudad de Buenos Aires
        </p>
      ),
    },
    {
      nombre: 'Con nombre accesible',
      descripcion: 'Con `titulo` es una imagen con ese nombre. Solo si no hay texto al lado.',
      render: () => <Icon nombre="mensajes" titulo="Mensajes" />,
    },
    {
      nombre: 'Tamaños',
      descripcion: '«texto» sigue al tamaño de la letra; «nav» es el de la barra de navegación.',
      render: () => (
        <div className={styles.fila}>
          <span>
            <Icon nombre="explorar" /> texto
          </span>
          <span>
            <Icon nombre="explorar" tamano="nav" /> nav
          </span>
        </div>
      ),
    },
    {
      nombre: 'Desplegar, abajo y menú',
      descripcion:
        '«desplegar» es el chevrón de un control que abre una lista o un panel (FilterChip) y gira al abrir; «abajo» es una flecha con asta. «menu» es la hamburguesa de tres líneas.',
      render: () => (
        <div className={styles.fila}>
          <span>
            <Icon nombre="desplegar" /> desplegar
          </span>
          <span>
            <Icon nombre="abajo" /> abajo
          </span>
          <span>
            <Icon nombre="menu" /> menu
          </span>
        </div>
      ),
    },
    {
      nombre: 'Color',
      descripcion: 'Usan currentColor: cambian con el color del texto, también en el tema oscuro.',
      render: () => (
        <div className={styles.fila}>
          <span className={styles.accion}>
            <Icon nombre="check" /> Acción
          </span>
          <span className={styles.error}>
            <Icon nombre="check" /> Error
          </span>
          <span className={styles.suave}>
            <Icon nombre="check" /> Suave
          </span>
        </div>
      ),
    },
  ],
};
