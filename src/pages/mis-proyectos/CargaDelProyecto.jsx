import { Fragment, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useProyecto } from '../../api/proyectos.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import ErrorPage from '../../components/ErrorPage/ErrorPage.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import useSesion from '../../sesion/useSesion.js';
import ErrorDePantalla from '../errores/ErrorDePantalla.jsx';
import TituloDePestana from '../errores/TituloDePestana.jsx';
import styles from './CargaDelProyecto.module.css';

const IR_A_MIS_PROYECTOS = [{ texto: 'Volver a Mis proyectos', href: '/mis-proyectos' }];

/**
 * Lo que comparten las secciones de la gestión de un proyecto que lo cargan por el `:id` de la URL (Editar proyecto,
 * Perfiles y búsquedas): pedirlo, y mostrar cada estado en que NO se puede trabajar con él. Cuando sí se puede, dibuja
 * `children(proyecto, recargar)`.
 *
 * - Cargando: el título de la sección (`tituloMientrasCarga`) y un Skeleton.
 * - 401, 403 y 404 de la carga reemplazan la pantalla (ErrorDePantalla); la red y el servidor van con «Reintentar».
 * - Proyecto de otro colectivo: la página «Este proyecto es de otro colectivo». `GET /proyectos/:id` es público y no
 *   da 403: se compara el `colectivoId` del proyecto con el de la sesión. El 403 de una escritura queda de red de seguridad.
 * - `recargar()`: «Volver a cargar». Trae el proyecto como quedó y vuelve a armar todo lo de adentro con eso (lo escrito
 *   se descarta). Se usa cuando otro pedido cambió el proyecto.
 *
 * El proyecto finalizado lo resuelve cada sección: una no tiene formulario y otra queda de solo lectura.
 *
 * @param {object} props
 * @param {string} props.tituloMientrasCarga El <h1> mientras el proyecto carga: «Editar proyecto».
 * @param {boolean} [props.enfocar] Con false no mueve el foco (en /catalogo no hay que robárselo a la página).
 * @param {(proyecto: object, recargar: () => Promise<void>) => import('react').ReactNode} props.children
 */
export default function CargaDelProyecto({ tituloMientrasCarga, enfocar = true, children }) {
  const { id } = useParams();
  const proyecto = useProyecto(id);
  const { usuario } = useSesion();
  const nivelDePagina = useNivelDeTitulo(1);
  const [version, setVersion] = useState(0);

  async function recargar() {
    await proyecto.refetch();
    setVersion((n) => n + 1);
  }

  // 401, 403 y 404 de la carga reemplazan la pantalla; la página de error pone su <h1> y su pestaña
  if (proyecto.isError) {
    return (
      <ErrorDePantalla
        error={proyecto.error}
        recurso="este proyecto"
        tratar400ComoNoExiste
        onReintentar={() => proyecto.refetch()}
        reintentando={proyecto.isFetching}
        noExiste={{ titulo: 'No encontramos este proyecto', acciones: IR_A_MIS_PROYECTOS }}
        enfocar={enfocar}
      />
    );
  }

  if (proyecto.isPending) {
    return (
      <div className={styles.pantalla}>
        <TituloDePestana titulo={tituloMientrasCarga} />
        <Encabezado nivel={1} className={styles.titulo}>
          {tituloMientrasCarga}
        </Encabezado>
        <Skeleton etiqueta="Cargando el proyecto…" forma="lineas" cantidad={6} />
      </div>
    );
  }

  const datos = proyecto.data;
  if (usuario?.colectivoId && datos.colectivoId !== usuario.colectivoId) {
    return (
      <>
        <TituloDePestana titulo="Este proyecto es de otro colectivo" />
        <ErrorPage
          tipo="sin-permiso"
          titulo="Este proyecto es de otro colectivo"
          descripcion="Solo el colectivo que lo publicó puede cambiarlo."
          acciones={IR_A_MIS_PROYECTOS}
          nivelTitulo={nivelDePagina}
          enfocar={enfocar}
        />
      </>
    );
  }

  return <Fragment key={version}>{children(datos, recargar)}</Fragment>;
}
