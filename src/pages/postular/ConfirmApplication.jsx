import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePostular } from '../../api/postulaciones.js';
import { useProyecto } from '../../api/proyectos.js';
import Banner from '../../components/Banner/Banner.jsx';
import Breadcrumbs from '../../components/Breadcrumbs/Breadcrumbs.jsx';
import Button from '../../components/Button/Button.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import ErrorPage from '../../components/ErrorPage/ErrorPage.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useEnMuestra, useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import { inicioDe } from '../../layout/destinos.js';
import useSesion from '../../sesion/useSesion.js';
import ApplicationSent from './ApplicationSent.jsx';
import ApplicationSummary from './ApplicationSummary.jsx';
import SharingNotice from './SharingNotice.jsx';
import {
  motivoDeBloqueo,
  rutaDeIngreso,
  rutaDelFormulario,
  rutaDelProyecto,
  salidaDeError,
} from './motivos.js';
import styles from './ConfirmApplication.module.css';

/** Los enlaces de un aviso: el primero es el principal. */
function Acciones({ lista }) {
  if (!lista?.length) return null;
  return (
    <>
      {lista.map(({ texto, href }, i) => (
        <Button
          key={`${href}-${texto}`}
          as={Link}
          to={href}
          tamano="chico"
          variante={i === 0 ? 'principal' : 'contorno'}
        >
          {texto}
        </Button>
      ))}
    </>
  );
}

/**
 * Confirmación de postulación (N-204, D8): una sola pantalla, sin pasos. Resumen del perfil, qué se comparte y
 * cuándo, casilla de postulación anónima (D5) y el botón «Postularme a ‹perfil›».
 *
 * Datos: `useProyecto` (src/api/proyectos.js) y `usePostular` (src/api/postulaciones.js). Nada más llama a la API.
 * Estados: sin sesión, cuenta que no es de una persona que colabora, cargando (Skeleton), 401, 403, 404 o enlace
 * mal formado, error de red o del servidor (con «Reintentar»), perfil que no existe, perfil que ya no recibe
 * postulaciones (se dice por qué y no hay botón), con datos, enviando, error al enviar (cada código con su frase,
 * ver motivos.js) y postulación enviada.
 *
 * El <h1> está desde el primer dibujo, también mientras carga y en cada error (el Layout lleva el foco ahí al
 * navegar).
 *
 * Los niveles de encabezado son los de la app (<h1> y secciones <h2>); dentro de una muestra de /catalogo bajan solos
 * (src/catalogo/enMuestra.js). Ahí tampoco se mueve el foco al aparecer un aviso y la barra del botón no se pega
 * sobre la barra inferior, que en /catalogo no está.
 *
 * Props
 * - `proyectoId`, `perfilId`  los de la ruta /proyectos/:id/postular/:perfilId.
 */
export default function ConfirmApplication({ proyectoId, perfilId }) {
  const enMuestra = useEnMuestra();
  // Las secciones de la pantalla (resumen, qué se comparte, avisos) son <h2> en la app
  const nivelSeccion = useNivelDeTitulo(2);
  const { usuario } = useSesion();
  const colaboradoraId = usuario?.colaboradoraId ?? null;
  const [anonima, setAnonima] = useState(false);
  // Sin persona que colabora con sesión no hay nada que pedir: la pantalla lleva a ingresar
  const consulta = useProyecto(proyectoId, { enabled: Boolean(proyectoId && colaboradoraId) });
  const postular = usePostular();

  const volver = rutaDelFormulario(proyectoId, perfilId);
  const rutaIngreso = rutaDeIngreso(volver);
  const proyecto = consulta.data;

  function enviar(evento) {
    evento.preventDefault();
    if (postular.isPending) return;
    postular.mutate({ proyectoId, perfilId, anonima });
  }

  function cuerpo() {
    if (!usuario) {
      return (
        <EmptyState
          titulo="Para postularte, ingresá con tu cuenta"
          descripcion="Las postulaciones las envían las personas que colaboran. Ingresá o sumate para colaborar."
          nivel={nivelSeccion}
        >
          <Button as={Link} to={rutaIngreso} variante="principal">
            Ingresar
          </Button>
          <Button as={Link} to="/registro/colaboradora" variante="contorno">
            Sumarme para colaborar
          </Button>
        </EmptyState>
      );
    }
    if (!colaboradoraId) {
      return (
        <EmptyState
          titulo="Esta cuenta no puede postularse"
          descripcion="Las postulaciones las envían las personas que colaboran, y esta cuenta es de otro tipo. Ingresá con una cuenta de persona que colabora."
          nivel={nivelSeccion}
        >
          <Button as={Link} to={rutaIngreso} variante="principal">
            Ingresar con otra cuenta
          </Button>
          <Button as={Link} to={inicioDe(usuario.rol)} variante="contorno">
            Ir al inicio
          </Button>
        </EmptyState>
      );
    }

    return (
      <Skeleton cargando={consulta.isPending} etiqueta="Cargando el perfil…" forma="tarjeta">
        {resultado()}
      </Skeleton>
    );
  }

  function resultado() {
    if (consulta.isError) {
      const { status, frase } = consulta.error;
      if (status === 404 || status === 400) {
        // 400: el id del enlace no es un id (un enlace incompleto). Para la persona es lo mismo que un 404
        return (
          <ErrorPage
            tipo="no-existe"
            recurso="este proyecto"
            descripcion="Puede que el proyecto ya no exista o que el enlace esté incompleto."
            nivelTitulo={nivelSeccion}
            enfocar={!enMuestra}
          />
        );
      }
      if (status === 403) {
        return (
          <ErrorPage
            tipo="sin-permiso"
            rutaIngreso={rutaIngreso}
            nivelTitulo={nivelSeccion}
            enfocar={!enMuestra}
          />
        );
      }
      if (status === 401) {
        return (
          <ErrorPage
            tipo="sesion-vencida"
            rutaIngreso={rutaIngreso}
            nivelTitulo={nivelSeccion}
            enfocar={!enMuestra}
          />
        );
      }
      return (
        <Banner
          titulo="No pudimos cargar el perfil"
          onReintentar={() => consulta.refetch()}
          reintentando={consulta.isFetching}
        >
          <p className={styles.textoAviso}>{frase}</p>
        </Banner>
      );
    }
    if (!proyecto) return null;

    const perfil = proyecto.perfiles.find((candidato) => candidato.id === perfilId);
    if (!perfil) {
      return (
        <EmptyState
          titulo="No encontramos ese perfil"
          descripcion="El perfil no está en este proyecto o ya no existe. Volvé al proyecto para ver los perfiles disponibles."
          nivel={nivelSeccion}
        >
          <Button as={Link} to={rutaDelProyecto(proyecto.id)} variante="principal">
            Volver al proyecto
          </Button>
        </EmptyState>
      );
    }

    if (postular.isSuccess) {
      return <ApplicationSent proyecto={proyecto} perfil={perfil} colaboracion={postular.data} />;
    }

    const bloqueo = motivoDeBloqueo(proyecto, perfil);
    const salida = postular.isError
      ? salidaDeError(postular.error, { proyectoId: proyecto.id, volver })
      : null;
    const sinEnvio = Boolean(bloqueo) || Boolean(salida?.definitivo);

    // Un error del envío manda sobre el motivo calculado: dice lo que acaba de pasar
    let aviso = null;
    if (salida) {
      aviso = (
        <Banner
          tipo="error"
          anuncio="ninguno"
          enfocar={!enMuestra}
          titulo={salida.titulo}
          acciones={<Acciones lista={salida.acciones} />}
        >
          <p className={styles.textoAviso}>{salida.texto}</p>
        </Banner>
      );
    } else if (bloqueo) {
      aviso = (
        <Banner
          tipo="aviso"
          anuncio="ninguno"
          titulo={bloqueo.titulo}
          acciones={<Acciones lista={bloqueo.acciones} />}
        >
          <p className={styles.textoAviso}>{bloqueo.texto}</p>
        </Banner>
      );
    }

    const Marco = sinEnvio ? 'div' : 'form';
    const propsDelMarco = sinEnvio ? {} : { onSubmit: enviar, noValidate: true };

    return (
      <div className={styles.contenido}>
        {aviso}
        <Marco
          {...propsDelMarco}
          className={sinEnvio ? styles.sinEnvio : styles.formulario}
          aria-label={sinEnvio ? undefined : `Postularme a ${perfil.descripcion}`}
        >
          <div className={styles.resumen}>
            <ApplicationSummary proyecto={proyecto} perfil={perfil} />
          </div>
          {!sinEnvio && (
            <>
              <div className={styles.compartir}>
                <SharingNotice
                  anonima={anonima}
                  onCambiar={setAnonima}
                  deshabilitada={postular.isPending}
                />
              </div>
              <div className={enMuestra ? styles.acciones : `${styles.acciones} ${styles.fijas}`}>
                <Button
                  type="submit"
                  variante="principal"
                  cargando={postular.isPending}
                  textoCargando="Enviando postulación…"
                >
                  {`Postularme a ${perfil.descripcion}`}
                </Button>
              </div>
            </>
          )}
        </Marco>
      </div>
    );
  }

  return (
    <div className={styles.pagina}>
      {colaboradoraId && (
        <Breadcrumbs
          items={[
            { texto: 'Explorar proyectos', href: '/proyectos' },
            ...(proyecto ? [{ texto: proyecto.titulo, href: rutaDelProyecto(proyecto.id) }] : []),
            { texto: 'Confirmación de postulación' },
          ]}
        />
      )}
      <Encabezado nivel={1} className={styles.titulo}>
        Confirmación de postulación
      </Encabezado>
      {colaboradoraId && (
        <p className={styles.bajada}>
          Revisá el perfil y lo que se comparte. Es un solo paso: al confirmar, tu postulación queda
          pendiente hasta que el colectivo responda.
        </p>
      )}
      {cuerpo()}
    </div>
  );
}
