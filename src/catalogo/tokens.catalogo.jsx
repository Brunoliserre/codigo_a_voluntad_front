import styles from './tokens.module.css';

// Muestras de los tokens de src/styles/tokens.css. Si se agrega un color o un paso de la escala, va también acá.

const colores = [
  '--color-fondo',
  '--color-superficie',
  '--color-superficie-alt',
  '--color-superficie-fuerte',
  '--color-texto',
  '--color-texto-suave',
  '--color-placeholder',
  '--color-accion',
  '--color-accion-hover',
  '--color-accion-texto',
  '--color-apoyo',
  '--color-apoyo-texto',
  '--color-resalte',
  '--color-resalte-texto',
  '--color-borde',
  '--color-borde-control',
  '--color-foco',
  '--color-exito',
  '--color-exito-fondo',
  '--color-advertencia',
  '--color-advertencia-fondo',
  '--color-error',
  '--color-error-fondo',
  '--color-peligro-fondo',
  '--color-peligro-texto',
  '--color-velo',
  '--color-mapa-tierra',
  '--color-mapa-borde',
];

const escala = [
  ['--escala-1', '13 px', '--texto-mini'],
  ['--escala-2', '15 px', '--texto-chico'],
  ['--escala-3', '17 px', '--texto-base'],
  ['--escala-4', '19 px', '--texto-grande'],
  ['--escala-5', '21 px', '--titulo-3'],
  ['--escala-6', '24 px', null],
  ['--escala-7', '27 px', null],
];

function Colores() {
  return (
    <ul className={styles.colores}>
      {colores.map((nombre) => (
        <li key={nombre} className={styles.color}>
          <span className={styles.muestra} style={{ background: `var(${nombre})` }} />
          <code className={styles.nombre}>{nombre}</code>
        </li>
      ))}
    </ul>
  );
}

function Escala() {
  return (
    <ul className={styles.escala}>
      {escala.map(([nombre, medida, alias]) => (
        <li key={nombre}>
          <code className={styles.nombre}>
            {nombre} · {medida}
            {alias && ` · ${alias}`}
          </code>
          <span className={styles.ejemplo} style={{ fontSize: `var(${nombre})` }}>
            Proyectos que buscan quien programe
          </span>
        </li>
      ))}
    </ul>
  );
}

export default {
  titulo: 'Tokens',
  grupo: 'Fundamentos',
  descripcion: 'Colores y escala tipográfica de tokens.css. Cambian con el tema del sistema.',
  variantes: [
    { nombre: 'Colores', render: Colores },
    {
      nombre: 'Escala tipográfica',
      descripcion: 'Razón 1,125 sobre 17 px (decisión 4).',
      render: Escala,
    },
  ],
};
