import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import Banner from '../components/Banner/Banner.jsx';
import Button from '../components/Button/Button.jsx';
import Field from '../components/Field/Field.jsx';
import { CodigoDeError, FRASES, FRASES_POR_CODIGO } from '../lib/errores.js';
import styles from './LoginPage.module.css';

const esquema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Escribí tu email.')
    .pipe(z.email('Escribí el email completo, por ejemplo nombre@ejemplo.com.')),
  password: z.string().min(1, 'Escribí tu contraseña.'),
});

// Orden de los campos en la pantalla: el del resumen de errores
const CAMPOS = ['email', 'password'];

/** Qué Banner mostrar para un error de `entrar()` (un ErrorDeApi). */
function avisoDeError(error) {
  if (error?.status === 401)
    return { titulo: FRASES_POR_CODIGO[CodigoDeError.CREDENCIALES_INVALIDAS] };
  if (error?.sinRespuesta)
    return { titulo: FRASES.RED, detalle: 'Lo que escribiste sigue acá.', reintentar: true };
  return { titulo: error?.frase ?? FRASES.INESPERADO };
}

/**
 * Formulario de Ingresar (ficha docs/ux/flujos/tomas-login-registro.md). Lo usa LoginPage con la sesión real y
 * /catalogo para mostrar cada estado sin backend.
 *
 * Errores (lineamientos, sección 4, y ficha, sección 6):
 * - De un campo: junto al campo. Con uno solo, el foco va a ese campo; con dos o más, aparece el resumen «Revisá
 *   estos datos antes de seguir» con un enlace a cada campo, y el foco va al resumen.
 * - 401: Banner de datos que no coinciden; se borra la contraseña y el foco va a ella. Sin conexión: Banner con
 *   «Reintentar». En los dos casos lo demás que se escribió queda.
 *
 * @param {object} props
 * @param {(credenciales: { email: string, password: string }) => Promise<unknown>} props.entrar
 * @param {1 | 2 | 3} [props.nivelTitulo] 1 en la página; 3 en /catalogo, donde la vista ya tiene su <h1> y <h2>.
 * @param {boolean} [props.enfocar] Si mueve el foco al resumen de errores. En /catalogo, `false`.
 * @param {{ email?: string, password?: string }} [props.valoresIniciales]
 * @param {unknown} [props.errorInicial] Un error de `entrar()` para mostrar de entrada (solo /catalogo).
 * @param {boolean} [props.validarAlMontar] Valida al montar, para ver los errores de campo (solo /catalogo).
 */
export default function FormularioIngreso({
  entrar,
  nivelTitulo = 1,
  enfocar = true,
  valoresIniciales = { email: '', password: '' },
  errorInicial = null,
  validarAlMontar = false,
}) {
  const Titulo = `h${nivelTitulo}`;
  // Ids únicos: en /catalogo hay varios formularios en la misma página
  const base = useId();
  const idDe = (nombre) => `${base}-${nombre}`;
  const [aviso, setAviso] = useState(() => (errorInicial ? avisoDeError(errorInicial) : null));
  // Cada envío con varios errores vuelve a montar el resumen, así recibe el foco otra vez
  const [envioConErrores, setEnvioConErrores] = useState(0);
  const formularioRef = useRef(null);

  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(esquema),
    defaultValues: valoresIniciales,
    shouldFocusError: false,
  });

  const conError = CAMPOS.filter((nombre) => errors[nombre]);

  const ingresar = handleSubmit(
    async (datos) => {
      setAviso(null);
      setEnvioConErrores(0);
      try {
        await entrar(datos);
      } catch (error) {
        setAviso(avisoDeError(error));
        if (error?.status === 401) {
          setValue('password', '');
          setFocus('password');
        }
      }
    },
    (errores) => {
      setAviso(null);
      const campos = CAMPOS.filter((nombre) => errores[nombre]);
      if (campos.length === 1) {
        setEnvioConErrores(0);
        if (enfocar) setFocus(campos[0]);
      } else {
        setEnvioConErrores((n) => n + 1);
      }
    }
  );

  useEffect(() => {
    if (validarAlMontar) formularioRef.current?.requestSubmit();
  }, [validarAlMontar]);

  const irAlCampo = (nombre) => (evento) => {
    evento.preventDefault();
    setFocus(nombre);
  };

  return (
    <div className={styles.pagina}>
      <Titulo className={styles.titulo}>Ingresar</Titulo>
      <p>Con el email y la contraseña de tu cuenta.</p>

      {envioConErrores > 0 && conError.length >= 2 && (
        <Banner
          key={envioConErrores}
          titulo="Revisá estos datos antes de seguir"
          anuncio="ninguno"
          enfocar={enfocar}
        >
          <ul>
            {conError.map((nombre) => (
              <li key={nombre}>
                <a href={`#${idDe(nombre)}`} onClick={irAlCampo(nombre)}>
                  {errors[nombre].message}
                </a>
              </li>
            ))}
          </ul>
        </Banner>
      )}

      {aviso && (
        <Banner titulo={aviso.titulo} onReintentar={aviso.reintentar ? ingresar : undefined}>
          {aviso.detalle}
        </Banner>
      )}

      <form ref={formularioRef} className={styles.formulario} onSubmit={ingresar} noValidate>
        <Field
          id={idDe('email')}
          etiqueta="Email"
          type="email"
          autoComplete="email"
          required
          {...register('email')}
          error={errors.email?.message}
        />
        <Field
          id={idDe('password')}
          etiqueta="Contraseña"
          type="password"
          autoComplete="current-password"
          required
          {...register('password')}
          error={errors.password?.message}
        />
        <Button
          type="submit"
          variante="principal"
          cargando={isSubmitting}
          textoCargando="Ingresando…"
          anchoCompleto
        >
          Ingresar
        </Button>
      </form>

      <p>
        ¿Todavía no tenés cuenta? <Link to="/registro">Crear cuenta</Link>
      </p>
    </div>
  );
}
