import { useFormContext } from 'react-hook-form';
import { Link } from 'react-router-dom';
import Field from '../../components/Field/Field.jsx';
import { useRegistro } from './contexto.js';
import ResumenDeErrores from './ResumenDeErrores.jsx';
import styles from './Registro.module.css';

/** Paso 1 de 3, «Tu cuenta»: email y contraseña. Igual para los dos roles. */
export default function PasoCuenta() {
  const { idDe } = useRegistro();
  const {
    register,
    formState: { errors },
  } = useFormContext();

  return (
    <div className={styles.paso}>
      <ResumenDeErrores paso={1} />
      <Field
        id={idDe('email')}
        etiqueta="Email"
        type="email"
        autoComplete="email"
        required
        ayuda="Con este email vas a ingresar."
        {...register('email')}
        error={errors.email?.message}
      />
      {errors.email?.type === 'enUso' && (
        <p>
          <Link to="/ingresar" className={styles.enlaceSuelto}>
            Ingresar con ese email
          </Link>
        </p>
      )}
      <Field
        id={idDe('password')}
        etiqueta="Contraseña"
        type="password"
        autoComplete="new-password"
        required
        ayuda="Al menos 8 caracteres."
        {...register('password')}
        error={errors.password?.message}
      />
    </div>
  );
}
