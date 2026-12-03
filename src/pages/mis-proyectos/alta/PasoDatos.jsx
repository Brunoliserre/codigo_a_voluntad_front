import { useFormContext } from 'react-hook-form';
import Field from '../../../components/Field/Field.jsx';
import styles from './NewProject.module.css';

/** Paso 1 del alta: «Datos del proyecto». Los textos son los de la ficha bruno-mis-proyectos.md. */
export default function PasoDatos() {
  const {
    register,
    formState: { errors },
  } = useFormContext();

  return (
    <div className={styles.paso}>
      <Field
        etiqueta="Título"
        required
        autoComplete="off"
        {...register('titulo')}
        error={errors.titulo?.message}
      />
      <Field
        etiqueta="Descripción"
        required
        multilinea
        rows={5}
        ayuda="Qué problema resuelve y para quién. La leen las personas antes de postularse."
        {...register('descripcion')}
        error={errors.descripcion?.message}
      />
      <Field
        etiqueta="Enlace al sistema"
        opcional
        type="url"
        inputMode="url"
        autoComplete="off"
        ayuda="Dónde se puede ver el sistema funcionando, si ya existe."
        {...register('enlaceSistema')}
        error={errors.enlaceSistema?.message}
      />
      <Field
        etiqueta="Enlace al código fuente"
        opcional
        type="url"
        inputMode="url"
        autoComplete="off"
        ayuda="El repositorio donde está el código, si es público."
        {...register('enlaceCodigoFuente')}
        error={errors.enlaceCodigoFuente?.message}
      />
    </div>
  );
}
