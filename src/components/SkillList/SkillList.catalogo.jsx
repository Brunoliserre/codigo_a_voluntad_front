import { habilidades } from '../../mocks/fixtures/index.js';
import SkillList from './SkillList.jsx';
import styles from './SkillList.catalogo.module.css';

// Habilidades con la forma del DTO ({ id, titulo, … }), las mismas que devuelve la API.
const dto = habilidades.slice(0, 5);

export default {
  titulo: 'SkillList',
  grupo: 'Componentes',
  descripcion:
    'Habilidades como chips estáticos: no son filtros ni botones. Es una lista (ul y li) con nombre accesible. Las requeridas llevan contorno continuo y las opcionales, punteado, además del rótulo en palabras.',
  variantes: [
    {
      nombre: 'Con rótulo',
      descripcion:
        'El caso de ProjectCard: `rotulo` es el texto visible sobre la lista y también su nombre accesible.',
      render: () => (
        <SkillList rotulo="Habilidades que busca" habilidades={dto.map((h) => h.titulo)} />
      ),
    },
    {
      nombre: 'Con el nombre accesible',
      descripcion:
        'El caso de PostulanteCard: sin rótulo visible, `nombre` le da nombre a la lista («Habilidades de Ana Pérez»). Recibe las habilidades tal cual vienen del DTO ({ id, titulo }).',
      render: () => <SkillList nombre="Habilidades de Ana Pérez" habilidades={dto} />,
    },
    {
      nombre: 'Requeridas y opcionales',
      descripcion:
        'El caso de la ficha de un perfil. La requerida va con contorno continuo y la opcional con contorno punteado: se distinguen por la forma y por el rótulo, no solo por el color. `nombre` empieza con el texto visible y agrega el perfil.',
      render: () => (
        <div className={styles.pila}>
          <SkillList
            rotulo="Habilidades que pide"
            nombre="Habilidades que pide para Back-end"
            habilidades={dto.slice(0, 3)}
          />
          <SkillList
            rotulo="Suman, pero no son obligatorias"
            nombre="Suman, pero no son obligatorias para Back-end"
            tipo="opcional"
            habilidades={dto.slice(3)}
          />
        </div>
      ),
    },
    {
      nombre: 'Tamaño normal',
      descripcion:
        '`tamano="normal"`: texto base y más aire, para una ficha o un resumen. El compacto (por defecto) es el de las tarjetas.',
      render: () => (
        <div className={styles.pila}>
          <SkillList rotulo="Habilidades que pide" tamano="normal" habilidades={dto.slice(0, 3)} />
          <SkillList
            rotulo="Habilidades que suman"
            tamano="normal"
            tipo="opcional"
            habilidades={dto.slice(3)}
          />
        </div>
      ),
    },
    {
      nombre: 'Con tope',
      descripcion:
        '`max={3}`: hasta tres chips y «… y N más» (decisión 45, tarjeta de Buscar personas). Con tantas habilidades como el tope, o menos, no dice nada de más.',
      render: () => (
        <div className={styles.pila}>
          <SkillList nombre="Habilidades de Ana Pérez" habilidades={habilidades} max={3} />
          <SkillList nombre="Habilidades de Luis Gómez" habilidades={dto.slice(0, 3)} max={3} />
        </div>
      ),
    },
    {
      nombre: 'Una sola habilidad',
      render: () => <SkillList rotulo="Habilidades que busca" habilidades={['React']} />,
    },
    {
      nombre: 'Títulos largos en una columna angosta',
      descripcion: 'El texto se parte en vez de desbordar. Con una palabra muy larga también.',
      render: () => (
        <div className={styles.columna}>
          <SkillList
            rotulo="Habilidades que busca"
            habilidades={[
              'Desarrollo de aplicaciones web accesibles con React y componentes reutilizables',
              'Administración de bases de datos relacionales y no relacionales',
              'Electroencefalografíaelectromiografíaultralarga',
              'Git',
            ]}
          />
        </div>
      ),
    },
    {
      nombre: 'Muchas habilidades',
      descripcion: 'Los chips pasan a la línea siguiente.',
      render: () => (
        <div className={styles.columna}>
          <SkillList nombre="Habilidades del equipo" habilidades={habilidades} />
        </div>
      ),
    },
    {
      nombre: 'Sin habilidades',
      descripcion:
        'No dibuja nada, ni el rótulo: debajo de este texto no hay lista. La pantalla decide si dice «Sin habilidades» con su propio texto.',
      render: () => (
        <div className={styles.pila}>
          <SkillList rotulo="Habilidades que busca" habilidades={[]} />
          <SkillList rotulo="Habilidades que busca" habilidades={null} />
        </div>
      ),
    },
  ],
};
