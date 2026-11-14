import { useForm } from 'react-hook-form';
import Button from '../Button/Button.jsx';
import Field from './Field.jsx';
import styles from './Field.catalogo.module.css';

/** Un formulario de verdad con react-hook-form: el error aparece al enviar y se va al corregirlo. */
function IngresoConFormulario() {
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm({ defaultValues: { email: '', clave: '' } });

  return (
    <form
      className={styles.columna}
      noValidate
      onSubmit={handleSubmit(
        () => {},
        (fallos) => setFocus(Object.keys(fallos)[0])
      )}
    >
      <Field
        etiqueta="Email"
        type="email"
        autoComplete="username"
        required
        ayuda="Con este email vas a ingresar."
        error={errors.email?.message}
        {...register('email', { required: 'Escribí tu email para poder ingresar.' })}
      />
      <Field
        etiqueta="Contraseña"
        type="password"
        autoComplete="current-password"
        required
        error={errors.clave?.message}
        {...register('clave', { required: 'Escribí tu contraseña.' })}
      />
      <div>
        <Button type="submit" variante="principal">
          Ingresar
        </Button>
      </div>
    </form>
  );
}

export default {
  titulo: 'Field',
  grupo: 'Componentes',
  descripcion:
    'Campo de texto con etiqueta visible arriba, ayuda debajo y error junto al campo, enlazados con aria-describedby. Funciona con react-hook-form: `ref` y `register` van directo.',
  variantes: [
    {
      nombre: 'Texto',
      descripcion: 'Etiqueta arriba. El placeholder acompaña, no reemplaza a la etiqueta.',
      render: () => (
        <div className={styles.columna}>
          <Field etiqueta="Nombre del colectivo" autoComplete="organization" />
          <Field etiqueta="Localidad" placeholder="Por ejemplo, Villa Lugano" />
        </div>
      ),
    },
    {
      nombre: 'Con ayuda',
      descripcion: 'La ayuda va debajo y queda enlazada al campo: el lector de pantalla la lee.',
      render: () => (
        <div className={styles.columna}>
          <Field
            etiqueta="Email"
            type="email"
            ayuda="Con este email vas a ingresar."
            autoComplete="email"
            inputMode="email"
          />
        </div>
      ),
    },
    {
      nombre: 'Obligatorio y opcional',
      descripcion:
        '«(obligatorio)» y «(opcional)» van en la etiqueta, en palabras. `required` pone además el atributo nativo.',
      render: () => (
        <div className={styles.columna}>
          <Field etiqueta="Nombre del colectivo" required />
          <Field etiqueta="Usuario de GitHub" opcional />
        </div>
      ),
    },
    {
      nombre: 'Con error',
      descripcion:
        'Borde y fondo de error, y el mensaje con «✕» y la palabra «Error» además del color. El campo queda aria-invalid y el error, en su descripción.',
      render: () => (
        <div className={styles.columna}>
          <Field
            etiqueta="Email"
            type="email"
            required
            defaultValue="lucia.benitez@ejemplo"
            ayuda="Con este email vas a ingresar."
            error="Revisá el email: falta el dominio, por ejemplo @ejemplo.org."
          />
          <Field
            etiqueta="Presentación"
            multilinea
            rows={4}
            defaultValue="Hola"
            error="Contanos un poco más: escribí al menos 20 caracteres."
          />
        </div>
      ),
    },
    {
      nombre: 'Contraseña',
      descripcion:
        'Con el botón «Mostrar contraseña»: dice su estado con aria-pressed y con un tilde. `conBotonMostrar={false}` lo quita.',
      render: () => (
        <div className={styles.columna}>
          <Field
            etiqueta="Contraseña"
            type="password"
            required
            autoComplete="new-password"
            ayuda="Al menos 8 caracteres."
          />
          <Field
            etiqueta="Contraseña"
            type="password"
            conBotonMostrar={false}
            autoComplete="current-password"
          />
        </div>
      ),
    },
    {
      nombre: 'Número',
      render: () => (
        <div className={styles.columna}>
          <Field
            etiqueta="Lugares disponibles"
            type="number"
            min={1}
            max={20}
            defaultValue={3}
            inputMode="numeric"
            ayuda="Entre 1 y 20."
          />
        </div>
      ),
    },
    {
      nombre: 'Texto largo',
      descripcion: 'Con `multilinea` es un <textarea>. El alto inicial lo da `rows`.',
      render: () => (
        <div className={styles.columna}>
          <Field
            etiqueta="Presentación"
            multilinea
            rows={4}
            opcional
            ayuda="Contá en pocas líneas qué sabés hacer y qué te interesa."
          />
        </div>
      ),
    },
    {
      nombre: 'Deshabilitado y solo lectura',
      descripcion: 'Deshabilitado no se envía y no recibe foco; solo lectura se lee y se enfoca.',
      render: () => (
        <div className={styles.columna}>
          <Field etiqueta="Provincia" disabled defaultValue="Santa Fe" />
          <Field etiqueta="Email de la cuenta" readOnly defaultValue="lucia.benitez@ejemplo.org" />
        </div>
      ),
    },
    {
      nombre: 'Textos largos',
      descripcion: 'Etiqueta, ayuda, error y valor largos se parten y no desbordan a 320 px.',
      render: () => (
        <div className={styles.columna}>
          <Field
            etiqueta="Descripción del problema que el colectivo quiere resolver con el sistema, en sus propias palabras"
            required
            ayuda="Escribí con detalle qué hacen hoy a mano, cuántas personas lo usan y qué es lo que más tiempo les lleva, para que quien colabore lo entienda sin tener que preguntar."
            error="Esta descripción es demasiado corta: contanos al menos qué hacen hoy y qué quieren lograr con el sistema."
            defaultValue="SupercalifragilisticoespialidosoparaprobarqueunapalabramuylargaNoDesborde"
          />
        </div>
      ),
    },
    {
      nombre: 'Con react-hook-form',
      descripcion:
        'Ejemplo de uso: `{...register("email", { required: "…" })}` y `error={errors.email?.message}`. Enviá vacío: el foco va al primer campo con error.',
      render: () => <IngresoConFormulario />,
    },
  ],
};
