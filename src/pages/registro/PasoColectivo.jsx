import { useFormContext, useWatch } from 'react-hook-form';
import Field from '../../components/Field/Field.jsx';
import Select from '../../components/Select/Select.jsx';
import { opciones, TipoColectivo } from '../../lib/enums.js';
import { useRegistro } from './contexto.js';
import ResumenDeErrores from './ResumenDeErrores.jsx';
import { AVISO_SIN_UBICACION } from './textos.js';
import styles from './Registro.module.css';

/** Paso 2 de 3 del colectivo, «El colectivo»: nombre, tipo de organización, qué hace y la ubicación opcional. */
export default function PasoColectivo() {
  const { idDe, provincias, localidades } = useRegistro();
  const {
    register,
    setValue,
    control,
    formState: { errors },
  } = useFormContext();
  const provinciaId = useWatch({ control, name: 'provinciaId' });

  const sinGeo = Boolean(provincias.error || localidades.error);
  const ayudaLocalidad = !provinciaId
    ? 'Primero elegí la provincia'
    : localidades.cargando
      ? 'Cargando localidades…'
      : undefined;

  return (
    <div className={styles.paso}>
      <ResumenDeErrores paso={2} />
      <Field
        id={idDe('nombre')}
        etiqueta="Nombre del colectivo"
        required
        autoComplete="organization"
        {...register('nombre')}
        error={errors.nombre?.message}
      />
      <Select
        id={idDe('tipoColectivo')}
        etiqueta="Tipo de organización"
        required
        placeholder="Elegí un tipo"
        opciones={opciones(TipoColectivo)}
        {...register('tipoColectivo')}
        error={errors.tipoColectivo?.message}
      />
      <Field
        id={idDe('descripcion')}
        etiqueta="Qué hace el colectivo"
        multilinea
        rows={4}
        required
        ayuda="Contalo en pocas palabras: lo van a leer las personas que quieran sumarse."
        {...register('descripcion')}
        error={errors.descripcion?.message}
      />

      <fieldset className={styles.bloque}>
        <legend className={styles.leyenda}>Ubicación (opcional)</legend>
        <p className={styles.bajada}>
          {sinGeo
            ? AVISO_SIN_UBICACION
            : 'Si no elegís una localidad, el colectivo figura con alcance nacional.'}
        </p>
        <Select
          id={idDe('provinciaId')}
          etiqueta="Provincia"
          placeholder="Sin elegir"
          disabled={provincias.cargando || Boolean(provincias.error)}
          opciones={provincias.datos.map((p) => ({ valor: p.id, rotulo: p.nombre }))}
          {...register('provinciaId', { onChange: () => setValue('localidadId', '') })}
          error={errors.provinciaId?.message}
        />
        <Select
          id={idDe('localidadId')}
          etiqueta="Localidad"
          placeholder="Sin elegir"
          disabled={!provinciaId || localidades.cargando || Boolean(localidades.error)}
          ayuda={ayudaLocalidad}
          opciones={localidades.datos.map((l) => ({ valor: l.id, rotulo: l.nombre }))}
          {...register('localidadId')}
          error={errors.localidadId?.message}
        />
      </fieldset>
    </div>
  );
}
