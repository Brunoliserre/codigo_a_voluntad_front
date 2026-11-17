import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useColaboradora } from '../../../api/colaboradoras.js';
import { useEnviarMensaje } from '../../../api/mensajes.js';
import { useProyectosDelColectivo } from '../../../api/proyectos.js';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import Banner from '../../../components/Banner/Banner.jsx';
import Breadcrumbs from '../../../components/Breadcrumbs/Breadcrumbs.jsx';
import Button from '../../../components/Button/Button.jsx';
import ConfirmDialog from '../../../components/ConfirmDialog/ConfirmDialog.jsx';
import Field from '../../../components/Field/Field.jsx';
import PersonaCard from '../../../components/PersonaCard/PersonaCard.jsx';
import Select from '../../../components/Select/Select.jsx';
import Skeleton from '../../../components/Skeleton/Skeleton.jsx';
import useToast from '../../../components/Toast/useToast.js';
import { CodigoDeError } from '../../../lib/errores.js';
import { cantidadDe, numero } from '../../../lib/formato.js';
import useSesion from '../../../sesion/useSesion.js';
import ErrorDePantalla from '../../errores/ErrorDePantalla.jsx';
import TituloDePestana from '../../errores/TituloDePestana.jsx';
import { FILTROS_PROYECTOS_ACTIVOS } from '../filtrosDeBuscarPersonas.js';
import { avisoDeEnvio } from './avisosDeMensaje.js';
import {
  borrarBorrador,
  claveDeBorrador,
  guardarBorrador,
  leerBorrador,
} from './borradorDeMensaje.js';
import {
  FRASES_DEL_MENSAJE,
  LARGO_MAXIMO,
  cuerpoDelMensaje,
  esquemaDeMensaje,
  largoDelMensaje,
  valoresIniciales,
} from './esquemaDeMensaje.js';
import styles from './SendMessage.module.css';

const TITULO_CARGANDO = 'Cargando el mensaje';
const CAMPOS = ['proyectoId', 'perfilId', 'contenido'];
// El contador avisa una vez al quedar estos caracteres (ficha, sección 6)
const AVISO_DE_RESTANTES = 100;

// Las frases de los campos que puede marcar el backend con un 400 (`errores[]`)
const FRASE_DEL_CAMPO = {
  proyectoId: FRASES_DEL_MENSAJE.sinProyecto,
  perfilId: 'Elegí uno de los perfiles de la lista, o «Ninguno en particular».',
  contenido: FRASES_DEL_MENSAJE.sinContenido,
};

/**
 * Enviar un mensaje a una persona (/colaboradoras/:id/mensaje, ficha bruno-enviar-mensaje.md). Patrón «contactar al
 * vendedor»: desde qué proyecto, para qué perfil y el mensaje, en ese orden (decisión 47). En escritorio, a la
 * derecha, la tarjeta de la persona sin acciones y lo que va a ver; en el celular, una sola columna sin tarjeta.
 *
 * De afuera hacia adentro:
 * - Cargando la persona o los proyectos activos: Skeleton.
 * - La persona no existe (o el id está mal formado): la 404 «No encontramos a esta persona». La red, un aviso con
 *   «Reintentar».
 * - No se puede escribir: la persona no recibe mensajes, o el colectivo no tiene un proyecto activo. Sin formulario,
 *   con el motivo y una salida («Volver al perfil» o «Nuevo proyecto»). A esto se llega solo por URL: los botones del
 *   perfil y de la búsqueda ya están deshabilitados.
 * - El formulario (Formulario, abajo).
 *
 * `id` sale de la ruta. Lo escrito se guarda en sessionStorage mientras se escribe (borradorDeMensaje.js, D9).
 */
export default function SendMessage() {
  const { id } = useParams();
  const { usuario } = useSesion();
  const persona = useColaboradora(id);
  const proyectos = useProyectosDelColectivo(usuario?.colectivoId, FILTROS_PROYECTOS_ACTIVOS);

  if (persona.isError) {
    return (
      <ErrorDePantalla
        error={persona.error}
        recurso="este perfil"
        tratar400ComoNoExiste
        onReintentar={() => persona.refetch()}
        reintentando={persona.isFetching}
        noExiste={{
          titulo: 'No encontramos a esta persona',
          descripcion: 'Puede que haya dado de baja su cuenta o que el enlace esté incompleto.',
          acciones: [{ texto: 'Volver a Buscar personas', href: '/colaboradoras' }],
        }}
      />
    );
  }
  if (proyectos.isError) {
    return (
      <ErrorDePantalla
        error={proyectos.error}
        recurso="tus proyectos"
        onReintentar={() => proyectos.refetch()}
        reintentando={proyectos.isFetching}
      />
    );
  }
  if (persona.isPending || proyectos.isPending) {
    return (
      <>
        <TituloDePestana titulo={TITULO_CARGANDO} />
        <div className={styles.pantalla}>
          <Encabezado nivel={1} className="visually-hidden">
            {TITULO_CARGANDO}
          </Encabezado>
          <Skeleton cargando etiqueta={`${TITULO_CARGANDO}…`} forma="lineas" cantidad={6} />
        </div>
      </>
    );
  }

  const datos = persona.data;
  const activos = proyectos.data.resultados ?? [];
  const titulo = `Escribirle a ${datos.nombreVisible}`;

  if (!datos.aceptaMensajesInternos || activos.length === 0) {
    return (
      <div className={styles.pantalla}>
        <TituloDePestana titulo={titulo} />
        <Migas persona={datos} />
        <Encabezado nivel={1} className={styles.titulo}>
          {titulo}
        </Encabezado>
        {!datos.aceptaMensajesInternos ? (
          <Banner
            tipo="aviso"
            anuncio="ninguno"
            titulo={`${datos.nombreVisible} no recibe mensajes por la plataforma.`}
            acciones={
              <Button as={Link} to={`/colaboradoras/${datos.id}`} variante="sutil" tamano="chico">
                Volver al perfil
              </Button>
            }
          />
        ) : (
          <Banner
            tipo="aviso"
            anuncio="ninguno"
            titulo="Todavía no tenés proyectos activos"
            acciones={
              <Button as={Link} to="/mis-proyectos/nuevo" variante="sutil" tamano="chico">
                Nuevo proyecto
              </Button>
            }
          >
            <p>
              Para escribirle necesitás un proyecto activo: el mensaje sale desde uno de tus
              proyectos.
            </p>
          </Banner>
        )}
      </div>
    );
  }

  return (
    <Formulario
      // Otra persona u otra sesión es otro formulario, con su propio borrador
      key={`${usuario?.colectivoId}:${datos.id}`}
      persona={datos}
      proyectos={activos}
      colectivoId={usuario?.colectivoId}
      titulo={titulo}
    />
  );
}

function Migas({ persona }) {
  return (
    <Breadcrumbs
      items={[
        { texto: 'Personas', href: '/colaboradoras' },
        { texto: persona.nombreVisible, href: `/colaboradoras/${persona.id}` },
        { texto: 'Escribir un mensaje' },
      ]}
    />
  );
}

/**
 * El formulario. Lo que hace cada parte:
 * - «Desde qué proyecto»: los proyectos activos del colectivo; si hay uno solo, viene elegido. Al cambiarlo, «Para qué
 *   perfil» se rearma, vuelve a «Ninguno en particular» y se anuncia cuántos perfiles tiene (aria-live).
 * - «Mensaje»: el contador «N de 1.000 caracteres» va enlazado al campo y no anuncia cada tecla: un aviso para
 *   lectores dice una vez cuando quedan 100 y otra al pasarse del máximo.
 * - Validación al enviar (esquemaDeMensaje.js): un error lleva el foco a su campo; dos o más, a un resumen arriba.
 * - Errores del envío (avisosDeMensaje.js) en un Banner con role="alert". Lo escrito no se pierde.
 * - «Cancelar» con texto escrito pregunta «¿Descartar el mensaje?»; sin texto, sale directo.
 * - Éxito: borra el borrador, toast «Le enviaste el mensaje a ‹nombre›.» y vuelve al origen (el perfil o la búsqueda
 *   con sus filtros); si se entró directo por la URL, al perfil. El foco lo pone el Layout en el <h1> de esa página.
 */
function Formulario({ persona, proyectos, colectivoId, titulo }) {
  const navigate = useNavigate();
  const ubicacion = useLocation();
  const { mostrar } = useToast();
  const enviar = useEnviarMensaje(persona.id);
  const idBase = useId();
  const idContador = `${idBase}-contador`;
  // El campo del mensaje no puede llamarse «contenido»: ese id es el del <main> del Layout (destino de
  // «Saltar al contenido» y de «Volver arriba»). El resumen de errores enlaza con este mapa, no con el nombre.
  const idDelCampo = {
    proyectoId: 'proyectoId',
    perfilId: 'perfilId',
    contenido: `${idBase}-mensaje`,
  };
  const nombre = persona.nombreVisible;
  const clave = claveDeBorrador(colectivoId, persona.id);

  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(esquemaDeMensaje),
    defaultValues: valoresIniciales(leerBorrador(clave), proyectos),
    shouldFocusError: false,
  });

  const [aviso, setAviso] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [confirmando, setConfirmando] = useState(false);
  const [anuncioDePerfiles, setAnuncioDePerfiles] = useState('');
  const [anuncioDelContador, setAnuncioDelContador] = useState('');

  const valores = useWatch({ control });
  const proyecto = proyectos.find((p) => p.id === valores.proyectoId) ?? null;
  const perfil = proyecto?.perfiles.find((p) => p.id === valores.perfilId) ?? null;
  const largo = (valores.contenido ?? '').length;
  const pasado = largoDelMensaje(valores.contenido) > LARGO_MAXIMO;

  // El borrador sigue a lo escrito (D9)
  useEffect(() => {
    guardarBorrador(clave, {
      proyectoId: valores.proyectoId ?? '',
      perfilId: valores.perfilId ?? '',
      contenido: valores.contenido ?? '',
    });
  }, [clave, valores.proyectoId, valores.perfilId, valores.contenido]);

  // El contador se anuncia al cruzar los umbrales, no en cada tecla
  const largoAnterior = useRef(largo);
  useEffect(() => {
    const antes = largoAnterior.current;
    largoAnterior.current = largo;
    const limite = LARGO_MAXIMO - AVISO_DE_RESTANTES;
    if (antes <= LARGO_MAXIMO && largo > LARGO_MAXIMO) {
      setAnuncioDelContador(`Te pasaste del máximo de ${numero(LARGO_MAXIMO)} caracteres.`);
    } else if (antes < limite && largo >= limite && largo <= LARGO_MAXIMO) {
      setAnuncioDelContador(`Te quedan ${numero(AVISO_DE_RESTANTES)} caracteres.`);
    }
  }, [largo]);

  const campoProyecto = register('proyectoId');
  function alCambiarDeProyecto(evento) {
    campoProyecto.onChange(evento);
    setValue('perfilId', '');
    const elegido = proyectos.find((p) => p.id === evento.target.value);
    setAnuncioDePerfiles(
      elegido
        ? `${cantidadDe(elegido.perfiles.length, 'perfil', 'perfiles')} en ${elegido.titulo}`
        : ''
    );
  }

  function salir() {
    if (ubicacion.key !== 'default') navigate(-1);
    else navigate(`/colaboradoras/${persona.id}`, { replace: true });
  }

  function descartar() {
    borrarBorrador(clave);
    salir();
  }

  function avisarDeLosErrores(campos) {
    if (campos.length === 1) {
      setResumen(null);
      setFocus(campos[0]);
    } else {
      setResumen((anterior) => ({ campos, intento: (anterior?.intento ?? 0) + 1 }));
    }
  }
  const alFaltarDatos = (fallos) => avisarDeLosErrores(CAMPOS.filter((campo) => fallos[campo]));

  function contarElError(error) {
    const marcados =
      error?.status === 400 && error?.codigo === CodigoDeError.DATOS_INVALIDOS
        ? (error.cuerpo?.errores ?? []).map((e) => e?.campo).filter((c) => CAMPOS.includes(c))
        : [];
    if (marcados.length > 0) {
      for (const campo of marcados)
        setError(campo, { type: 'server', message: FRASE_DEL_CAMPO[campo] });
      setAviso(null);
      avisarDeLosErrores(marcados);
      return;
    }
    setAviso(avisoDeEnvio(error, nombre));
  }

  async function alEnviar(completos) {
    setAviso(null);
    setResumen(null);
    try {
      await enviar.mutateAsync(cuerpoDelMensaje(completos));
      borrarBorrador(clave);
      mostrar(`Le enviaste el mensaje a ${nombre}.`);
      salir();
    } catch (error) {
      contarElError(error);
    }
  }
  const intentarEnviar = handleSubmit(alEnviar, alFaltarDatos);

  const opcionesDeProyecto = proyectos.map((p) => ({ valor: p.id, rotulo: p.titulo }));
  const opcionesDePerfil = (proyecto?.perfiles ?? []).map((p) => ({
    valor: p.id,
    rotulo: p.descripcion,
  }));

  return (
    <div className={styles.pantalla}>
      <TituloDePestana titulo={titulo} />
      <Migas persona={persona} />
      <div className={styles.cabeza}>
        <Encabezado nivel={1} className={styles.titulo}>
          {titulo}
        </Encabezado>
        <p className={styles.bajada}>
          Lo lee en su bandeja de Código a Voluntad. No puede responderte por la plataforma: si
          querés que te contacte, contale cómo en el mensaje.
        </p>
      </div>

      <div className={styles.columnas}>
        <div className={styles.principal}>
          {resumen && (
            <Banner
              key={resumen.intento}
              titulo={`Revisá ${resumen.campos.length} campos antes de enviar.`}
              anuncio="ninguno"
              enfocar
            >
              <ul>
                {resumen.campos.map((campo) => (
                  <li key={campo}>
                    <a
                      href={`#${idDelCampo[campo]}`}
                      onClick={(evento) => {
                        evento.preventDefault();
                        setFocus(campo);
                      }}
                    >
                      {errors[campo]?.message}
                    </a>
                  </li>
                ))}
              </ul>
            </Banner>
          )}

          {aviso && (
            <Banner
              titulo={aviso.titulo}
              onReintentar={aviso.accion ? intentarEnviar : undefined}
              textoReintentar={aviso.accion === 'corte' ? 'Enviar de nuevo' : 'Reintentar'}
              reintentando={isSubmitting}
              acciones={
                aviso.accion === 'corte' ? (
                  <Button
                    as={Link}
                    to={`/colaboradoras/${persona.id}`}
                    variante="contorno"
                    tamano="chico"
                  >
                    Volver al perfil
                  </Button>
                ) : undefined
              }
            >
              {(aviso.detalle ?? []).map((parrafo) => (
                <p key={parrafo}>{parrafo}</p>
              ))}
            </Banner>
          )}

          <form className={styles.formulario} noValidate onSubmit={intentarEnviar}>
            <Select
              etiqueta="Desde qué proyecto"
              id="proyectoId"
              required
              placeholder="Elegí un proyecto"
              opciones={opcionesDeProyecto}
              {...campoProyecto}
              onChange={alCambiarDeProyecto}
              error={errors.proyectoId?.message}
            />
            <Select
              etiqueta="Para qué perfil"
              id="perfilId"
              opcional
              opciones={[{ valor: '', rotulo: 'Ninguno en particular' }, ...opcionesDePerfil]}
              {...register('perfilId')}
              error={errors.perfilId?.message}
            />
            <p className="visually-hidden" aria-live="polite">
              {anuncioDePerfiles}
            </p>

            <div className={styles.mensaje}>
              <Field
                etiqueta="Mensaje"
                id={idDelCampo.contenido}
                multilinea
                rows={8}
                required
                ayuda="Contale qué hace el proyecto y por qué pensaste en esta persona."
                aria-describedby={idContador}
                {...register('contenido')}
                error={errors.contenido?.message}
              />
              <p
                id={idContador}
                className={[styles.contador, pasado && styles.contadorPasado]
                  .filter(Boolean)
                  .join(' ')}
              >
                {`${numero(largo)} de ${numero(LARGO_MAXIMO)} caracteres`}
                {pasado ? ' · Te pasaste del máximo' : ''}
              </p>
              <p className="visually-hidden" aria-live="polite">
                {anuncioDelContador}
              </p>
            </div>

            <div className={styles.acciones}>
              <Button
                type="submit"
                variante="principal"
                cargando={isSubmitting}
                textoCargando="Enviando mensaje…"
              >
                Enviar mensaje a {nombre}
              </Button>
              <Button
                variante="contorno"
                onClick={() =>
                  (valores.contenido ?? '').trim() ? setConfirmando(true) : descartar()
                }
              >
                Cancelar
              </Button>
            </div>
          </form>
        </div>

        <aside className={styles.lateral} aria-labelledby={`${idBase}-vista`}>
          <PersonaCard persona={persona} acciones={false} nivelTitulo={3} />
          <section className={styles.vista} aria-labelledby={`${idBase}-vista`}>
            <Encabezado nivel={2} id={`${idBase}-vista`} className={styles.subtitulo}>
              Esto es lo que va a ver {nombre}
            </Encabezado>
            <dl className={styles.datos}>
              <dt>Desde</dt>
              <dd>{proyecto?.titulo ?? 'Todavía no elegiste el proyecto.'}</dd>
              <dt>Para</dt>
              <dd>{perfil?.descripcion ?? 'Ningún perfil en particular'}</dd>
            </dl>
            <p className={styles.textoVista}>
              {(valores.contenido ?? '').trim() || 'Todavía no escribiste el mensaje.'}
            </p>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        abierto={confirmando}
        onAbiertoChange={setConfirmando}
        titulo="¿Descartar el mensaje?"
        descripcion="Lo que escribiste no se envía."
        textoConfirmar="Descartar el mensaje"
        textoCancelar="Seguir escribiendo"
        peligro
        onConfirmar={descartar}
      />
    </div>
  );
}
