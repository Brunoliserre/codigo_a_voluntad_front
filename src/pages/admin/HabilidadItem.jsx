import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router-dom';
import { useActualizarHabilidad } from '../../api/admin.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx';
import Field from '../../components/Field/Field.jsx';
import useToast from '../../components/Toast/useToast.js';
import {
  AccionDeAvisoDeNombre,
  LARGO_MAXIMO_DEL_NOMBRE,
  aNombreNuevo,
  MENSAJES,
  clasificarErrorDeNombre,
  esMismoNombre,
  esquemaDeNombre,
} from './habilidad.js';
import { Seccion, rutaDeSeccion } from './secciones.js';
import styles from './Admin.module.css';

/**
 * Una habilidad del listado de Administración y, para la cuenta de administración, el cambio de su nombre (N-404,
 * decisión 91; PATCH /habilidades/:id). Lo que abarca no se edita y la habilidad no se borra: la API no lo permite.
 *
 * - «Editar el nombre» (su nombre accesible es «Editar el nombre de «…»») abre, en el mismo ítem, un campo «Nombre
 *   nuevo» con el nombre actual, «Guardar el nombre» y «Cancelar». El foco va al campo.
 * - Valida al enviar con las mismas reglas que el alta (obligatorio, hasta 100 caracteres) y, además, que sea otro
 *   nombre. Con un nombre válido, el diálogo de confirmación del alta (decisión 68): «¿Cambiar el nombre de «A» a
 *   «B»?», que avisa que el nombre nuevo se ve en todos lados. «Volver a revisar» lo cierra y lo escrito sigue.
 * - Al guardar: el Toast «Cambiaste el nombre de «A» a «B».», el formulario se cierra, el listado se reordena y el
 *   foco vuelve a «Editar el nombre» de esta habilidad. «Cancelar» (o Esc en el formulario) cierra sin pedir nada y
 *   el foco también vuelve a ese botón.
 * - Si falla, el diálogo se cierra y el error va al formulario, como en el alta: el nombre repetido (409) junto al
 *   campo, con el foco ahí; 401 con «Ingresar de nuevo»; 403 con «Ir al inicio»; 404 con «Actualizar la lista»; un
 *   corte de red, un 5xx o un 400 sin campos, con «Reintentar», que no vuelve a preguntar si el texto es el mismo.
 *   Si al reintentar la habilidad ya tiene ese nombre (el corte lo había guardado y la lista volvió a pedirse), no
 *   manda nada: cierra con el Toast «El nombre ya es «…».» y el foco vuelve a «Editar el nombre».
 *
 * Props: `habilidad`, `editable` (la sesión es de administración), `nivel` del título, `alActualizarLista` (para el
 * 404) y, solo para /catalogo y los tests, `edicionInicial` (`{ titulo, error }`: el formulario ya abierto con ese
 * texto y, si se pasa, el error que habría devuelto el backend).
 */
export default function HabilidadItem({
  habilidad,
  editable,
  nivel = 4,
  alActualizarLista,
  edicionInicial,
}) {
  const { mostrar } = useToast();
  const actualizar = useActualizarHabilidad();
  const { pathname } = useLocation();
  const [editando, setEditando] = useState(Boolean(edicionInicial));
  const [aviso, setAviso] = useState(null);
  const [confirmando, setConfirmando] = useState(false);
  // `{ anterior, titulo }` para el diálogo. Queda aunque se cierre, para que el título no cambie mientras se va (al
  // guardar, la lista ya trae el nombre nuevo antes de que el diálogo termine de cerrarse)
  const [porGuardar, setPorGuardar] = useState(null);
  // El último nombre que se confirmó: «Reintentar» lo vuelve a mandar sin preguntar si el texto es el mismo
  const confirmado = useRef(null);
  const botonEditar = useRef(null);
  const botonGuardar = useRef(null);
  // A dónde va el foco después de abrir o cerrar el formulario: solo cuando lo pidió la persona, no en /catalogo
  const focoPendiente = useRef(null);
  // El campo con error del servidor: recibe el foco cuando el diálogo, al cerrarse, lo devuelve a «Guardar el nombre»
  const campoAlCerrar = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(esquemaDeNombre),
    defaultValues: { titulo: edicionInicial?.titulo ?? habilidad.titulo },
    shouldFocusError: false,
  });

  const llevarElFoco = useEffectEvent(() => {
    const destino = focoPendiente.current;
    focoPendiente.current = null;
    if (destino === 'campo') setFocus('titulo');
    if (destino === 'boton') botonEditar.current?.focus();
  });
  useEffect(() => {
    llevarElFoco();
  }, [editando]);

  // Para /catalogo y los tests: el formulario ya trae el error que habría devuelto el backend
  const ponerErrorInicial = useEffectEvent(() => {
    if (edicionInicial?.error)
      setError('titulo', { type: 'server', message: edicionInicial.error });
  });
  useEffect(() => {
    ponerErrorInicial();
  }, []);

  function abrir() {
    reset({ titulo: habilidad.titulo });
    setAviso(null);
    confirmado.current = null;
    focoPendiente.current = 'campo';
    setEditando(true);
  }

  function cerrar() {
    setAviso(null);
    confirmado.current = null;
    focoPendiente.current = 'boton';
    setEditando(false);
  }

  /** PATCH /habilidades/:id. Devuelve el campo con error del servidor, si hay uno, para darle el foco. */
  async function guardar(nombre) {
    setAviso(null);
    const anterior = habilidad.titulo;
    try {
      const actualizada = await actualizar.mutateAsync({ id: habilidad.id, ...nombre });
      mostrar(`Cambiaste el nombre de «${anterior}» a «${actualizada.titulo}».`);
      cerrar();
      return null;
    } catch (error) {
      const clasificado = clasificarErrorDeNombre(error);
      if (clasificado.tipo === 'campos') {
        for (const { campo, mensaje } of clasificado.campos) {
          setError(campo, { type: 'server', message: mensaje });
        }
        return clasificado.campos[0].campo;
      }
      setAviso(clasificado.aviso);
      return null;
    }
  }

  function pedirConfirmacion(valores) {
    const nombre = aNombreNuevo(valores);
    // Mandar el mismo texto no cambia nada: se dice junto al campo y no se pregunta
    if (esMismoNombre(nombre.titulo, habilidad.titulo)) {
      setError('titulo', { type: 'validate', message: MENSAJES.mismoNombre });
      setFocus('titulo');
      return;
    }
    // Con Enter desde el campo, el foco está en el campo: el diálogo lo devuelve al botón que lo abrió
    botonGuardar.current?.focus();
    setPorGuardar({ anterior: habilidad.titulo, ...nombre });
    setConfirmando(true);
  }

  async function confirmar() {
    const nombre = { titulo: porGuardar.titulo };
    confirmado.current = nombre;
    campoAlCerrar.current = await guardar(nombre);
  }

  async function reintentar(valores) {
    const nombre = aNombreNuevo(valores);
    // Después de un corte la lista se vuelve a pedir: si el cambio se había guardado, ya no hay nada que mandar
    if (esMismoNombre(nombre.titulo, habilidad.titulo)) {
      mostrar(`El nombre ya es «${habilidad.titulo}».`);
      cerrar();
      return;
    }
    if (nombre.titulo !== confirmado.current?.titulo) {
      pedirConfirmacion(valores);
      return;
    }
    // El aviso se va al reintentar y se llevaría el foco de su botón: queda en «Guardar el nombre»
    botonGuardar.current?.focus();
    const campo = await guardar(nombre);
    if (campo) setFocus(campo);
  }

  function alEnfocarGuardar() {
    const campo = campoAlCerrar.current;
    campoAlCerrar.current = null;
    if (campo) setFocus(campo);
  }

  function actualizarLista() {
    setAviso(null);
    setEditando(false);
    alActualizarLista?.();
  }

  // handleSubmit se arma al tocar, no al dibujar: las acciones leen refs (la regla react-hooks/refs)
  const alFaltarDatos = () => setFocus('titulo');
  const enviar = (evento) => handleSubmit(pedirConfirmacion, alFaltarDatos)(evento);
  const alReintentar = () => handleSubmit(reintentar, alFaltarDatos)();
  const alApretarTecla = (evento) => {
    if (evento.key === 'Escape' && !isSubmitting && !confirmando) {
      evento.preventDefault();
      cerrar();
    }
  };

  const salidas = {
    [AccionDeAvisoDeNombre.INGRESAR]: (
      <Button
        as={Link}
        to={`/ingresar?volver=${encodeURIComponent(rutaDeSeccion(pathname, Seccion.HABILIDADES))}`}
        variante="contorno"
        tamano="chico"
      >
        Ingresar de nuevo
      </Button>
    ),
    [AccionDeAvisoDeNombre.INICIO]: (
      <Button as={Link} to="/" variante="contorno" tamano="chico">
        Ir al inicio
      </Button>
    ),
    [AccionDeAvisoDeNombre.ACTUALIZAR]: (
      <Button variante="contorno" tamano="chico" onClick={actualizarLista}>
        Actualizar la lista
      </Button>
    ),
  };

  return (
    <>
      <Encabezado nivel={nivel} className={styles.nombre}>
        {habilidad.titulo}
      </Encabezado>
      <p className={styles.texto}>{habilidad.descripcion}</p>

      {editable && !editando && (
        <div className={styles.acciones}>
          <Button
            ref={botonEditar}
            variante="contorno"
            tamano="chico"
            aria-label={`Editar el nombre de «${habilidad.titulo}»`}
            onClick={abrir}
          >
            Editar el nombre
          </Button>
        </div>
      )}

      {editable && editando && (
        <div className={styles.edicion}>
          {aviso && (
            <Banner
              titulo={aviso.titulo}
              onReintentar={
                aviso.accion === AccionDeAvisoDeNombre.REINTENTAR ? alReintentar : undefined
              }
              reintentando={isSubmitting}
              acciones={salidas[aviso.accion]}
            >
              {(aviso.detalle ?? []).map((parrafo) => (
                <p key={parrafo}>{parrafo}</p>
              ))}
            </Banner>
          )}
          <form className={styles.campos} noValidate onSubmit={enviar} onKeyDown={alApretarTecla}>
            <Field
              etiqueta="Nombre nuevo"
              required
              ayuda={`Hasta ${LARGO_MAXIMO_DEL_NOMBRE} caracteres. No puede ser el de otra habilidad: «React» y «react» cuentan como el mismo. Lo que abarca no cambia.`}
              autoComplete="off"
              {...register('titulo')}
              error={errors.titulo?.message}
            />
            <div className={styles.acciones}>
              <Button
                ref={botonGuardar}
                type="submit"
                variante="principal"
                tamano="chico"
                cargando={isSubmitting}
                textoCargando="Cambiando el nombre…"
                onFocus={alEnfocarGuardar}
              >
                Guardar el nombre
              </Button>
              <Button
                variante="secundario"
                tamano="chico"
                aria-disabled={isSubmitting || undefined}
                onClick={() => {
                  if (!isSubmitting) cerrar();
                }}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </div>
      )}

      {editable && (
        <ConfirmDialog
          abierto={confirmando}
          onAbiertoChange={setConfirmando}
          titulo={`¿Cambiar el nombre de «${porGuardar?.anterior ?? ''}» a «${porGuardar?.titulo ?? ''}»?`}
          descripcion="El nombre nuevo se ve en todos los proyectos, perfiles y filtros que usan esta habilidad. Lo que abarca no cambia, y el nombre se puede volver a cambiar."
          textoConfirmar="Cambiar el nombre"
          textoConfirmando="Cambiando el nombre…"
          textoCancelar="Volver a revisar"
          focoAlCerrar={botonEditar}
          onConfirmar={confirmar}
        />
      )}
    </>
  );
}
