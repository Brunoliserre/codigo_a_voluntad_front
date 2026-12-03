import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { FRASES } from '../../lib/errores.js';
import Button from '../Button/Button.jsx';
import styles from './ErrorPage.module.css';

// Lo que no encontramos, no se puede ver o no se pudo cargar. «esta página» deja los textos de siempre; una
// pantalla concreta pasa el suyo con el demostrativo («este proyecto», «esta bandeja»).
const RECURSO_POR_DEFECTO = 'esta página';

// Textos de cada tipo. Dicen qué pasó y cómo seguir, sin códigos ni jerga (lineamientos 5.2).
const TIPOS = {
  'no-existe': (recurso) => ({
    titulo: `No encontramos ${recurso}`,
    descripcion: `Puede que el enlace esté incompleto o que ${recurso} ya no exista.`,
  }),
  'sin-permiso': (recurso) => ({
    titulo: `No tenés permiso para ver ${recurso}`,
    descripcion: `Tu cuenta no tiene acceso a ${recurso}. Si creés que es un error, ingresá con otra cuenta o volvé al inicio.`,
  }),
  'sesion-vencida': () => ({
    titulo: 'Tu sesión venció',
    descripcion: 'Ingresá de nuevo para seguir. Cuando lo hagas, volvés a la página donde estabas.',
  }),
  red: (recurso) => ({ titulo: `No pudimos cargar ${recurso}`, descripcion: FRASES.RED }),
  servidor: (recurso) => ({
    titulo: `No pudimos cargar ${recurso}`,
    descripcion: FRASES.INESPERADO,
  }),
  inesperado: () => ({ titulo: 'Algo salió mal', descripcion: FRASES.INESPERADO }),
};

function accionesDelTipo(tipo, { rutaExplorar, rutaInicio, rutaIngreso }) {
  switch (tipo) {
    case 'sin-permiso':
      return [
        { texto: 'Ir al inicio', href: rutaInicio },
        { texto: 'Ingresar con otra cuenta', href: rutaIngreso },
      ];
    case 'sesion-vencida':
      return [
        { texto: 'Ingresar de nuevo', href: rutaIngreso },
        { texto: 'Ir al inicio', href: rutaInicio },
      ];
    case 'red':
    case 'servidor':
      return [{ texto: 'Ir al inicio', href: rutaInicio }];
    case 'inesperado':
      return [
        { texto: 'Ir al inicio', href: rutaInicio },
        { texto: 'Explorar proyectos', href: rutaExplorar },
      ];
    default:
      return [
        { texto: 'Explorar proyectos', href: rutaExplorar },
        { texto: 'Ir al inicio', href: rutaInicio },
      ];
  }
}

/**
 * Página de error: qué pasó y un camino de vuelta (lineamientos, secciones 3 y 4).
 * Es una página: ErrorPage pone el `<h1>` y, al montarse, le da el foco (con tabindex="-1") para que cambiar a
 * esta pantalla se anuncie y quien navega con teclado siga desde el título. No incluye el `<main>`: va dentro del
 * `<main>` de la página. Los enlaces son de react-router-dom: tiene que estar dentro de un Router.
 *
 * Props:
 * - `tipo`: qué pasó.
 *   - `'no-existe'` (404, por defecto): sugiere ir a Explorar y al inicio.
 *   - `'sin-permiso'` (403): ofrece volver al inicio o ingresar con otra cuenta.
 *   - `'sesion-vencida'` (401): lleva al login y dice que después se vuelve a la página de origen.
 *   - `'red'`: no hubo conexión (FRASES.RED). Ofrece «Ir al inicio» y, con `onReintentar`, «Reintentar».
 *   - `'servidor'`: el servidor falló (FRASES.INESPERADO). Mismas acciones que `'red'`.
 *   - `'inesperado'`: la página falló al dibujarse. «Ir al inicio» y «Explorar proyectos».
 *   Un tipo desconocido cae en `'no-existe'`.
 * - `recurso`: lo que no se encontró, no se puede ver o no se pudo cargar, con su demostrativo: «este proyecto»,
 *   «esta bandeja». Por defecto «esta página». Cambia el título y la descripción de `'no-existe'`,
 *   `'sin-permiso'`, `'red'` y `'servidor'` («No tenés permiso para ver este proyecto»).
 * - `rutaIngreso`: href del login para `'sesion-vencida'` y `'sin-permiso'`. Por defecto `/ingresar`.
 *   Quien conecta la sesión (X-09) pasa acá la ruta ya armada con el origen, por ejemplo
 *   `/ingresar?volver=%2Fproyectos%2F7`. ErrorPage no guarda ni lee la sesión.
 * - `rutaExplorar`: href de Explorar proyectos. Por defecto `/proyectos`.
 * - `rutaInicio`: href del inicio. Por defecto `/`.
 * - `titulo`, `descripcion`: reemplazan el texto del tipo (y el de `recurso`), para un caso que no entra en la
 *   plantilla («No encontramos tu bandeja»).
 * - `acciones`: reemplaza las acciones del tipo. Cada una es un enlace o un botón:
 *   - enlace: `{ texto, href }`.
 *   - botón: `{ texto, onClick, cargando?, textoCargando? }`. Con `cargando` el botón sigue en su lugar, no
 *     responde y dice `textoCargando` (en gerundio: «Reintentando…»).
 *   - cualquiera puede llevar `principal: true`. La principal es la primera marcada; si ninguna lo está, la
 *     primera de la lista. Es la única de relleno verde: las demás van de contorno.
 * - `onReintentar`: suma al principio un botón «Reintentar», que pasa a ser la acción principal. Sirve con las
 *   acciones del tipo o con `acciones`.
 * - `reintentando`: mientras se reintenta (`isFetching` del hook). El botón dice «Reintentando…» y no responde.
 * - `textoReintentar`: por defecto «Reintentar».
 * - `nivelTitulo`: 1 por defecto. En /catalogo (la vista ya tiene su `<h1>` y un `<h2>` por variante) va 3; dentro
 *   de una sección de una pantalla, el nivel que le toque.
 * - `sinEncabezado`: para una pantalla que ya tiene su título y no quiere otro encabezado (el error ocupa el
 *   cuerpo, debajo del `<h1>` de la pantalla). El título del error va en un párrafo destacado, más chico que un
 *   encabezado; sigue recibiendo el foco si `enfocar`. `nivelTitulo` no se usa.
 * - `enfocar`: si es `false`, no se mueve el foco al montar. Por defecto `true`.
 * - `tituloRef`: ref opcional al título (encabezado o párrafo), para que la pantalla gestione el foco ella misma.
 *
 * @example
 * <ErrorPage tipo="sesion-vencida" rutaIngreso="/ingresar?volver=%2Fmis-proyectos" />
 * <ErrorPage tipo="sin-permiso" recurso="este proyecto" />
 * <ErrorPage tipo="red" onReintentar={refetch} reintentando={isFetching} rutaInicio={inicioDe(usuario?.rol)} />
 * <ErrorPage
 *   tipo="servidor"
 *   acciones={[
 *     { texto: 'Volver a cargar', onClick: refetch, cargando: isFetching, textoCargando: 'Volviendo a cargar…' },
 *     { texto: 'Ir al inicio', href: '/' },
 *   ]}
 * />
 */
export default function ErrorPage({
  tipo = 'no-existe',
  recurso = RECURSO_POR_DEFECTO,
  rutaIngreso = '/ingresar',
  rutaExplorar = '/proyectos',
  rutaInicio = '/',
  titulo,
  descripcion,
  acciones,
  onReintentar,
  reintentando = false,
  textoReintentar = 'Reintentar',
  nivelTitulo = 1,
  sinEncabezado = false,
  enfocar = true,
  tituloRef,
}) {
  const refInterno = useRef(null);
  const ref = tituloRef ?? refInterno;
  const tipoValido = TIPOS[tipo] ? tipo : 'no-existe';
  const base = TIPOS[tipoValido](recurso || RECURSO_POR_DEFECTO);
  const Titulo = sinEncabezado ? 'p' : `h${Math.min(6, Math.max(1, nivelTitulo))}`;

  useEffect(() => {
    if (enfocar) ref.current?.focus();
  }, [enfocar, ref]);

  const lista = [
    ...(onReintentar
      ? [
          {
            texto: textoReintentar,
            onClick: onReintentar,
            cargando: reintentando,
            textoCargando: 'Reintentando…',
            principal: true,
          },
        ]
      : []),
    ...(acciones ?? accionesDelTipo(tipoValido, { rutaExplorar, rutaInicio, rutaIngreso })),
  ];
  const marcada = lista.findIndex((accion) => accion.principal);
  const indicePrincipal = marcada === -1 ? 0 : marcada;

  return (
    <div className={styles.pagina}>
      <Titulo
        ref={ref}
        tabIndex={-1}
        className={sinEncabezado ? `${styles.titulo} ${styles.tituloPlano}` : styles.titulo}
      >
        {titulo ?? base.titulo}
      </Titulo>
      <p className={styles.descripcion}>{descripcion ?? base.descripcion}</p>
      {lista.length > 0 && (
        <div className={styles.acciones}>
          {lista.map((accion, i) => {
            const variante = i === indicePrincipal ? 'principal' : 'contorno';
            if (accion.href !== undefined) {
              return (
                <Button
                  key={`enlace-${accion.href}-${accion.texto}`}
                  as={Link}
                  to={accion.href}
                  variante={variante}
                >
                  {accion.texto}
                </Button>
              );
            }
            return (
              <Button
                key={`boton-${accion.texto}`}
                variante={variante}
                onClick={accion.onClick}
                cargando={Boolean(accion.cargando)}
                textoCargando={accion.textoCargando}
              >
                {accion.texto}
              </Button>
            );
          })}
        </div>
      )}
    </div>
  );
}
