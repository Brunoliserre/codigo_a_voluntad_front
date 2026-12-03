import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useEffectEvent, useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useActualizarLogro } from '../../../api/proyectos.js';
import Banner from '../../../components/Banner/Banner.jsx';
import Button from '../../../components/Button/Button.jsx';
import ConfirmDialog from '../../../components/ConfirmDialog/ConfirmDialog.jsx';
import Field from '../../../components/Field/Field.jsx';
import useToast from '../../../components/Toast/useToast.js';
import {
  aCambiosDeLogro,
  avisoDePorcentajeMenor,
  esElUltimo,
  esquemaDeLogro,
  hayCambiosDeLogro,
  valoresDeLogro,
} from './avance.js';
import { clasificarErrorDeLogro } from './avisosDeLogros.js';
import styles from './AvanceYLogros.module.css';

/**
 * El formulario para corregir un logro, en el lugar donde está el logro (ficha bruno-logros.md, «Corregir»). Los mismos
 * tres campos que «Cargar un logro»: «Qué se logró», «Avance del proyecto con este logro (%)» y «Fecha».
 *
 * - Al abrirse el foco va a «Qué se logró»; al cerrarse (guardar, Cancelar o Esc), la pantalla lo devuelve al botón que lo abrió.
 * - Manda solo lo que cambió. «Guardar cambios» queda con aria-disabled y la nota «No hay cambios para guardar.» mientras
 *   no haya nada distinto. Una fecha vaciada no se manda: la API no sabe «sin fecha» en un logro.
 * - Si es el último logro cargado y el porcentaje queda menor que el avance actual, avisa sin bloquear («Es menos que el
 *   avance actual…»): el aviso va enlazado al campo y no es un error. Corregir cualquier otro logro no cambia el avance.
 * - «Cancelar» con cambios pregunta «¿Descartar los cambios?».
 * - Si algo falla, el aviso va dentro del formulario (avisosDeLogros.js) y lo escrito sigue.
 *
 * Props: `proyecto`, `logro`, `alTerminar`, `alCancelar`, `alRecargar` («Volver a cargar» de un conflicto), y para /catalogo y
 * los tests `valoresIniciales`, `validarAlMontar`, `avisoInicial` y `enfocar` (con false no mueve el foco).
 */
export default function FormularioDeLogro({
  proyecto,
  logro,
  alTerminar,
  alCancelar,
  alRecargar,
  valoresIniciales,
  validarAlMontar = false,
  avisoInicial = null,
  enfocar = true,
}) {
  const { mostrar } = useToast();
  const actualizar = useActualizarLogro(proyecto.id);
  const idBase = useId();
  const idNota = `${idBase}-nota`;
  const idAviso = `${idBase}-aviso`;

  const metodos = useForm({
    resolver: zodResolver(esquemaDeLogro),
    defaultValues: valoresIniciales ?? valoresDeLogro(logro),
    shouldFocusError: false,
  });
  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = metodos;

  const [aviso, setAviso] = useState(avisoInicial);
  const [confirmando, setConfirmando] = useState(false);

  const valores = useWatch({ control });
  const conCambios = hayCambiosDeLogro({ ...valoresDeLogro(logro), ...valores }, logro);
  const avisoDeMenor = esElUltimo(proyecto.logros, logro)
    ? avisoDePorcentajeMenor(valores.porcentaje, proyecto.porcentajeActual)
    : null;

  useEffect(() => {
    if (enfocar) setFocus('descripcion');
  }, [enfocar, setFocus]);

  const alFaltarDatos = (fallos) => {
    const primero = ['descripcion', 'porcentaje', 'fecha'].find((campo) => fallos[campo]);
    if (enfocar && primero) setFocus(primero);
  };

  async function guardar(completos) {
    if (!conCambios) return;
    setAviso(null);
    try {
      await actualizar.mutateAsync({
        logroId: logro.id,
        cambios: aCambiosDeLogro(completos, logro),
      });
      mostrar('Guardaste los cambios del logro.');
      alTerminar();
    } catch (error) {
      const clasificado = clasificarErrorDeLogro(error);
      if (clasificado.tipo === 'campos') {
        for (const { campo, mensaje } of clasificado.campos) {
          setError(campo, { type: 'server', message: mensaje });
        }
        if (enfocar) setFocus(clasificado.campos[0].campo);
      } else {
        setAviso(clasificado.aviso);
      }
    }
  }

  // Para /catalogo: muestra los errores sin que nadie toque el botón
  const validarElFormulario = useEffectEvent(() => handleSubmit(() => {}, alFaltarDatos)());
  useEffect(() => {
    if (!validarAlMontar) return undefined;
    const espera = setTimeout(validarElFormulario, 0);
    return () => clearTimeout(espera);
  }, [validarAlMontar]);

  const accionDelAviso = aviso?.accion;
  const titulo = `Corregir el logro ${logro.descripcion}`;

  return (
    <section className={styles.formularioDeLogro} aria-label={titulo}>
      {aviso && (
        <Banner
          titulo={aviso.titulo}
          onReintentar={
            accionDelAviso === 'recargar'
              ? alRecargar
              : accionDelAviso === 'reintentar'
                ? handleSubmit(guardar, alFaltarDatos)
                : undefined
          }
          textoReintentar={accionDelAviso === 'recargar' ? 'Volver a cargar' : 'Reintentar'}
        >
          {(aviso.detalle ?? []).map((parrafo) => (
            <p key={parrafo}>{parrafo}</p>
          ))}
        </Banner>
      )}

      <form className={styles.campos} noValidate onSubmit={handleSubmit(guardar, alFaltarDatos)}>
        <Field
          etiqueta="Qué se logró"
          required
          ayuda="Algo concreto que se pueda ver terminado. Por ejemplo, «Carga de donaciones desde el celular»."
          autoComplete="off"
          {...register('descripcion')}
          error={errors.descripcion?.message}
        />
        <Field
          etiqueta="Avance del proyecto con este logro (%)"
          required
          ayuda="De 0 a 100. Pasa a ser el avance del proyecto."
          inputMode="decimal"
          autoComplete="off"
          aria-describedby={avisoDeMenor ? idAviso : undefined}
          {...register('porcentaje')}
          error={errors.porcentaje?.message}
        />
        {avisoDeMenor && (
          <p id={idAviso} className={styles.avisoDePorcentaje}>
            {avisoDeMenor}
          </p>
        )}
        <Field
          type="date"
          etiqueta="Fecha"
          opcional
          ayuda="Si la dejás vacía, se mantiene la que tenía."
          {...register('fecha')}
          error={errors.fecha?.message}
        />
        <div className={styles.acciones}>
          <Button
            type="submit"
            variante="principal"
            cargando={isSubmitting}
            textoCargando="Guardando cambios…"
            aria-disabled={conCambios ? undefined : 'true'}
            aria-describedby={conCambios ? undefined : idNota}
          >
            Guardar cambios
          </Button>
          <Button
            variante="contorno"
            onClick={() => (conCambios ? setConfirmando(true) : alCancelar())}
          >
            Cancelar
          </Button>
        </div>
        {!conCambios && (
          <p id={idNota} className={styles.notaChica}>
            No hay cambios para guardar.
          </p>
        )}
      </form>

      <ConfirmDialog
        abierto={confirmando}
        onAbiertoChange={setConfirmando}
        titulo="¿Descartar los cambios?"
        descripcion="Lo que cambiaste en este logro no se guarda."
        textoConfirmar="Descartar los cambios"
        textoCancelar="Seguir editando"
        peligro
        onConfirmar={alCancelar}
      />
    </section>
  );
}
