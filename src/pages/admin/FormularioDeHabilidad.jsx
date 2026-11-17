import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useEffectEvent, useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useCrearHabilidad } from '../../api/admin.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useEnMuestra } from '../../catalogo/enMuestra.js';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import Field from '../../components/Field/Field.jsx';
import useToast from '../../components/Toast/useToast.js';
import {
  CAMPOS,
  VALORES_INICIALES,
  aHabilidadNueva,
  clasificarErrorDeHabilidad,
  esquemaDeHabilidad,
} from './habilidad.js';
import styles from './Admin.module.css';

/**
 * El alta de una habilidad en Administración (N-404). Dos campos, «Nombre» y «Qué abarca», y «Agregar habilidad».
 *
 * - Valida al enviar con las reglas del backend (habilidad.js); el error va junto a su campo y el foco al primero.
 * - Al crearla: el aviso breve «Agregaste la habilidad «…».» (Toast, sin mover el foco), el formulario queda vacío y
 *   el listado se actualiza solo (useCrearHabilidad invalida la lista de habilidades).
 * - Si ya existe (409), el error va en «Nombre» con qué hacer. Si falla otra cosa, un aviso dentro del formulario y lo
 *   escrito sigue (sin respuesta no se afirma si se guardó).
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
  const idTitulo = `${useId()}-alta`;
  const [aviso, setAviso] = useState(avisoInicial);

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

  async function agregar(valores) {
    setAviso(null);
    try {
      const creada = await crear.mutateAsync(aHabilidadNueva(valores));
      mostrar(`Agregaste la habilidad «${creada.titulo}».`);
      reset(VALORES_INICIALES);
    } catch (error) {
      const clasificado = clasificarErrorDeHabilidad(error);
      if (clasificado.tipo === 'campos') {
        for (const { campo, mensaje } of clasificado.campos) {
          setError(campo, { type: 'server', message: mensaje });
        }
        enfocar(clasificado.campos[0].campo);
      } else {
        setAviso(clasificado.aviso);
      }
    }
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

  const enviar = handleSubmit(agregar, alFaltarDatos);

  return (
    <section className={styles.alta} aria-labelledby={idTitulo}>
      <Encabezado nivel={3} id={idTitulo} className={styles.tituloDeBloque}>
        Agregar una habilidad
      </Encabezado>
      <p className={styles.nota}>
        Queda para elegir en los perfiles de un proyecto y en el de cada persona registrada para
        colaborar. Desde acá no se puede cambiar ni borrar: revisá el nombre antes de agregarla.
      </p>

      {aviso && (
        <Banner
          titulo={aviso.titulo}
          onReintentar={aviso.accion === 'reintentar' ? enviar : undefined}
          reintentando={isSubmitting}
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
          ayuda="No puede repetir el de otra habilidad: «React» y «react» cuentan como el mismo."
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
            type="submit"
            variante="principal"
            cargando={isSubmitting}
            textoCargando="Agregando la habilidad…"
          >
            Agregar habilidad
          </Button>
        </div>
      </form>
    </section>
  );
}
