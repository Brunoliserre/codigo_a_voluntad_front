import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router-dom';
import { useCrearHabilidad } from '../../api/admin.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useEnMuestra } from '../../catalogo/enMuestra.js';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx';
import Field from '../../components/Field/Field.jsx';
import useToast from '../../components/Toast/useToast.js';
import {
  AccionDeAviso,
  CAMPOS,
  LARGO_MAXIMO_DEL_NOMBRE,
  MENSAJES,
  VALORES_INICIALES,
  aHabilidadNueva,
  clasificarErrorDeHabilidad,
  esquemaDeHabilidad,
  mismaHabilidad,
} from './habilidad.js';
import { Seccion, rutaDeSeccion } from './secciones.js';
import styles from './Admin.module.css';

/**
 * El alta de una habilidad en Administración (N-404). Dos campos, «Nombre» y «Qué abarca», y «Agregar habilidad».
 *
 * - Valida al enviar con las reglas del backend (habilidad.js); el error va junto a su campo y el foco al primero.
 *   Si falta algo, no se pregunta nada.
 * - Con los datos completos, un diálogo de confirmación (ConfirmDialog) con el nombre: después solo se le puede
 *   cambiar el nombre (decisión 91); lo que abarca no se edita y la API no deja borrarla, así que se confirma antes.
 *   «Volver a revisar» cierra, el foco vuelve a «Agregar habilidad» y lo escrito sigue. «Agregar la habilidad» la crea con el diálogo abierto («Agregando la habilidad…»).
 * - Al crearla: el aviso breve «Agregaste la habilidad «…».» (Toast, sin mover el foco), el formulario queda vacío y
 *   el listado se actualiza solo (useCrearHabilidad invalida la lista de habilidades).
 * - Si falla, el diálogo se cierra y el error va al formulario. Ya existe (409): en «Nombre», con qué hacer, y el
 *   foco va ahí. Sesión vencida (401): un aviso con «Ingresar de nuevo», que vuelve a esta sección (lo escrito no
 *   se guarda y el aviso lo dice). Sin permiso (403): un aviso con «Ir al inicio». Otro error: un aviso dentro del
 *   formulario con «Reintentar» y lo escrito sigue: un 5xx, un corte de red (no se afirma si se guardó; si se había
 *   guardado, el reintento termina en el 409) o un 400 sin campos que marcar. «Reintentar» no vuelve a preguntar si
 *   el texto es el mismo que ya se confirmó, y el foco pasa a «Agregar habilidad» mientras el aviso se va.
 *
 * Props, solo para /catalogo y los tests: `valoresIniciales`, `erroresIniciales` (`{ titulo: 'mensaje' }`, como si
 * el backend los hubiera devuelto) y `avisoInicial`.
 */
export default function FormularioDeHabilidad({
  valoresIniciales = VALORES_INICIALES,
  erroresIniciales,
  avisoInicial = null,
}) {
  const enMuestra = useEnMuestra();
  const { mostrar } = useToast();
  const crear = useCrearHabilidad();
  const { pathname } = useLocation();
  const idTitulo = `${useId()}-alta`;
  const [aviso, setAviso] = useState(avisoInicial);
  const [confirmando, setConfirmando] = useState(false);
  // La que se muestra en el diálogo. Queda aunque se cierre, para que el título no cambie mientras se va
  const [porAgregar, setPorAgregar] = useState(null);
  // La última que se confirmó: «Reintentar» la vuelve a mandar sin preguntar de nuevo si el texto es el mismo
  const confirmada = useRef(null);
  const boton = useRef(null);
  // El campo con error del servidor: recibe el foco cuando el diálogo, al cerrarse, lo devuelve al botón
  const campoAlCerrar = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(esquemaDeHabilidad),
    defaultValues: valoresIniciales,
    shouldFocusError: false,
  });

  const enfocar = (campo) => {
    if (!enMuestra && campo) setFocus(campo);
  };
  const alFaltarDatos = (fallos) => enfocar(CAMPOS.find((campo) => fallos[campo]));

  /** POST /habilidades. Devuelve el campo con error del servidor, si hay uno, para darle el foco. */
  async function agregar(habilidad) {
    setAviso(null);
    try {
      const creada = await crear.mutateAsync(habilidad);
      mostrar(`Agregaste la habilidad «${creada.titulo}».`);
      reset(VALORES_INICIALES);
      confirmada.current = null;
      return null;
    } catch (error) {
      const clasificado = clasificarErrorDeHabilidad(error);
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
    // Con Enter desde un campo, el foco está en el campo: el diálogo lo devuelve al botón que lo abrió
    boton.current?.focus();
    setPorAgregar(aHabilidadNueva(valores));
    setConfirmando(true);
  }

  async function confirmar() {
    confirmada.current = porAgregar;
    campoAlCerrar.current = await agregar(porAgregar);
  }

  async function reintentar(valores) {
    const habilidad = aHabilidadNueva(valores);
    if (!mismaHabilidad(habilidad, confirmada.current)) {
      pedirConfirmacion(valores);
      return;
    }
    // El aviso se va al reintentar y se llevaría el foco de su botón: queda en «Agregar habilidad», que lo conserva
    // mientras se agrega
    boton.current?.focus();
    enfocar(await agregar(habilidad));
  }

  function alEnfocarElBoton() {
    const campo = campoAlCerrar.current;
    campoAlCerrar.current = null;
    enfocar(campo);
  }

  // Para /catalogo y los tests: el formulario ya trae los errores que habría devuelto el backend
  const ponerErroresIniciales = useEffectEvent(() => {
    for (const [campo, mensaje] of Object.entries(erroresIniciales ?? {})) {
      setError(campo, { type: 'server', message: mensaje });
    }
  });
  useEffect(() => {
    ponerErroresIniciales();
  }, []);

  // handleSubmit se arma al tocar, no al dibujar: las dos acciones leen refs (la regla react-hooks/refs)
  const enviar = (evento) => handleSubmit(pedirConfirmacion, alFaltarDatos)(evento);
  const alReintentar = () => handleSubmit(reintentar, alFaltarDatos)();

  const salidas = {
    [AccionDeAviso.INGRESAR]: (
      <Button
        as={Link}
        to={`/ingresar?volver=${encodeURIComponent(rutaDeSeccion(pathname, Seccion.HABILIDADES))}`}
        variante="contorno"
        tamano="chico"
      >
        Ingresar de nuevo
      </Button>
    ),
    [AccionDeAviso.INICIO]: (
      <Button as={Link} to="/" variante="contorno" tamano="chico">
        Ir al inicio
      </Button>
    ),
  };

  return (
    <section className={styles.alta} aria-labelledby={idTitulo}>
      <Encabezado nivel={3} id={idTitulo} className={styles.tituloDeBloque}>
        Agregar una habilidad
      </Encabezado>
      <p className={styles.nota}>
        Se elige en los perfiles de los proyectos y de las personas registradas para colaborar.
      </p>

      {aviso && (
        <Banner
          titulo={aviso.titulo}
          onReintentar={aviso.accion === AccionDeAviso.REINTENTAR ? alReintentar : undefined}
          reintentando={isSubmitting}
          acciones={salidas[aviso.accion]}
        >
          {(aviso.detalle ?? []).map((parrafo) => (
            <p key={parrafo}>{parrafo}</p>
          ))}
        </Banner>
      )}

      <form className={styles.campos} noValidate onSubmit={enviar}>
        <Field
          etiqueta="Nombre"
          required
          ayuda={`Hasta ${LARGO_MAXIMO_DEL_NOMBRE} caracteres. No puede repetirse: «React» y «react» son el mismo.`}
          autoComplete="off"
          {...register('titulo')}
          error={errors.titulo?.message}
        />
        <Field
          etiqueta="Qué abarca"
          required
          multilinea
          rows={3}
          ayuda="En una o dos oraciones."
          {...register('descripcion')}
          error={errors.descripcion?.message}
        />
        <div className={styles.acciones}>
          <Button
            ref={boton}
            type="submit"
            variante="principal"
            cargando={isSubmitting}
            textoCargando="Agregando la habilidad…"
            onFocus={alEnfocarElBoton}
          >
            Agregar habilidad
          </Button>
        </div>
      </form>

      <ConfirmDialog
        abierto={confirmando}
        onAbiertoChange={setConfirmando}
        titulo={`¿Agregar la habilidad «${porAgregar?.titulo ?? ''}»?`}
        descripcion={MENSAJES.despuesDelAlta}
        textoConfirmar="Agregar la habilidad"
        textoConfirmando="Agregando la habilidad…"
        textoCancelar="Volver a revisar"
        onConfirmar={confirmar}
      />
    </section>
  );
}
