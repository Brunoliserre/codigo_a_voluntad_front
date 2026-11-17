import { useEffect, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import Field from '../../components/Field/Field.jsx';
import Select from '../../components/Select/Select.jsx';
import { opciones, TipoColectivo } from '../../lib/enums.js';
import { useRegistro } from './contexto.js';
import ResumenDeErrores from './ResumenDeErrores.jsx';
import { AVISO_SIN_UBICACION, AVISO_SIN_UBICACION_AL_EDITAR } from './textos.js';
import styles from './Registro.module.css';

/**
 * Paso 2 de 3 del colectivo, «El colectivo»: nombre, tipo de organización, qué hace y la ubicación opcional. Mi
 * organización dibuja este mismo paso (`modo: 'edicion'`).
 */
export default function PasoColectivo() {
  const { idDe, provincias, localidades, modo = 'registro' } = useRegistro();
  const {
    register,
    setValue,
    getValues,
    control,
    formState: { errors },
  } = useFormContext();
  const provinciaId = useWatch({ control, name: 'provinciaId' });

  // Una provincia o una localidad que ya venía elegida (el borrador, o lo guardado en Mi organización) se marca en
  // el Select recién cuando llegan sus opciones: antes el navegador no tiene la opción y lo muestra sin elegir
  const cuantasProvincias = provincias.datos.length;
  const cuantasLocalidades = localidades.datos.length;
  useEffect(() => {
    if (cuantasProvincias > 0) setValue('provinciaId', getValues('provinciaId'));
  }, [cuantasProvincias, setValue, getValues]);
  useEffect(() => {
    if (cuantasLocalidades > 0) setValue('localidadId', getValues('localidadId'));
  }, [cuantasLocalidades, setValue, getValues]);

  // Cuando la persona elige una provincia y llegan sus localidades, el lector de pantalla dice que ya puede elegir
  // (ficha de Mi organización). Solo después de elegirla a mano: al abrir la pantalla con una ubicación guardada no
  // hay nada que anunciar. La key con la provincia arma un nodo nuevo, así se vuelve a anunciar al cambiarla
  const [eligioProvincia, setEligioProvincia] = useState(false);
  const localidadesListas =
    eligioProvincia &&
    Boolean(provinciaId) &&
    !localidades.cargando &&
    !localidades.error &&
    cuantasLocalidades > 0;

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
          {!sinGeo
            ? 'Si no elegís una localidad, el colectivo figura con alcance nacional.'
            : modo === 'edicion'
              ? AVISO_SIN_UBICACION_AL_EDITAR
              : AVISO_SIN_UBICACION}
        </p>
        <Select
          id={idDe('provinciaId')}
          etiqueta="Provincia"
          placeholder="Sin elegir"
          disabled={provincias.cargando || Boolean(provincias.error)}
          opciones={provincias.datos.map((p) => ({ valor: p.id, rotulo: p.nombre }))}
          {...register('provinciaId', {
            onChange: () => {
              setValue('localidadId', '');
              setEligioProvincia(true);
            },
          })}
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
        <p className="visually-hidden" aria-live="polite">
          {localidadesListas ? <span key={provinciaId}>Ya podés elegir la localidad.</span> : null}
        </p>
      </fieldset>
    </div>
  );
}
