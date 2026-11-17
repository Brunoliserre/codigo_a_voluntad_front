import { useFormContext, useWatch } from 'react-hook-form';
import Banner from '../../components/Banner/Banner.jsx';
import Checkbox from '../../components/Checkbox/Checkbox.jsx';
import Field from '../../components/Field/Field.jsx';
import Select from '../../components/Select/Select.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import { opciones, TipoMedioDeContacto, TipoPronombre } from '../../lib/enums.js';
import { FRASES } from '../../lib/errores.js';
import { useRegistro } from './contexto.js';
import ResumenDeErrores from './ResumenDeErrores.jsx';
import { comoLista } from './reglas.js';
import styles from './Registro.module.css';

const AYUDA_CUENTA = 'Solo tu usuario, sin la dirección.';
const AYUDA_TELEFONO = 'Con código de área, por ejemplo +54 9 11 2332-4212.';

// Lo que cambia entre el registro y Mi perfil (ficha tomas-mi-perfil.md)
const TEXTOS = {
  registro: {
    leyendaPerfil: 'Cómo te ven',
    habilidadesSinCargar: 'Podés seguir y sumarlas después desde Mi perfil.',
  },
  edicion: {
    leyendaPerfil: 'Tu perfil público',
    habilidadesSinCargar: 'Las que ya tenías quedan como están.',
  },
};

// Una ayuda y, si hay, la nota de un medio repetido que se quita al guardar: las dos se leen con el campo
const conNota = (ayuda, nota) => [ayuda, nota].filter(Boolean).join(' ') || undefined;

/**
 * Paso 2 de 3 de quien colabora, «Tu perfil»: cómo la ven, habilidades, GitHub y GitLab, y mensajes y contacto. Los
 * medios son tres campos fijos, uno por tipo (decisión 58). Mi perfil dibuja este mismo paso (`modo: 'edicion'`).
 */
export default function PasoColaboradora() {
  const {
    idDe,
    habilidades,
    modo = 'registro',
    avisosDeMedios = {},
    sinHabilidades = false,
    sinMedios = false,
  } = useRegistro();
  const textos = TEXTOS[modo];
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext();
  const pronombres = comoLista(useWatch({ control, name: 'pronombres' }));

  return (
    <div className={styles.paso}>
      <ResumenDeErrores paso={2} />

      <fieldset className={styles.bloque}>
        <legend className={styles.leyenda}>{textos.leyendaPerfil}</legend>
        <p className={styles.bajada}>
          Esto es público: lo puede ver cualquier persona que entre a tu perfil. Completá un alias,
          o tu nombre y tu apellido.
        </p>
        <Field
          id={idDe('nickname')}
          etiqueta="Alias"
          autoComplete="nickname"
          ayuda="Si lo completás, es el nombre que se ve."
          {...register('nickname')}
          error={errors.nickname?.message}
        />
        <Field
          id={idDe('nombre')}
          etiqueta="Nombre"
          autoComplete="given-name"
          {...register('nombre')}
          error={errors.nombre?.message}
        />
        <Field
          id={idDe('apellido')}
          etiqueta="Apellido"
          autoComplete="family-name"
          {...register('apellido')}
          error={errors.apellido?.message}
        />
        <fieldset className={styles.grupo}>
          <legend className={styles.leyendaChica}>Pronombres (opcional)</legend>
          {opciones(TipoPronombre).map((opcion, indice) => (
            <Checkbox
              key={opcion.valor}
              id={indice === 0 ? idDe('pronombres') : undefined}
              etiqueta={opcion.rotulo}
              value={opcion.valor}
              {...register('pronombres')}
            />
          ))}
          {errors.pronombres?.message && (
            <p className={styles.errorDeGrupo}>{errors.pronombres.message}</p>
          )}
          {pronombres.includes(TipoPronombre.OTRO) && (
            <Field
              id={idDe('otroPronombre')}
              etiqueta="¿Qué pronombre usás?"
              opcional
              {...register('otroPronombre')}
              error={errors.otroPronombre?.message}
            />
          )}
        </fieldset>
        <Field
          id={idDe('presentacion')}
          etiqueta="Presentación"
          multilinea
          rows={4}
          opcional
          ayuda="La ven los colectivos cuando te postulás."
          {...register('presentacion')}
          error={errors.presentacion?.message}
        />
      </fieldset>

      <fieldset className={styles.bloque}>
        <legend className={styles.leyenda}>Habilidades (opcional)</legend>
        <p className={styles.bajada}>
          {sinHabilidades
            ? 'Todavía no marcaste habilidades. Ayudan a los colectivos a encontrarte.'
            : 'Ayudan a los colectivos a encontrarte.'}
        </p>
        {habilidades.error ? (
          <Banner
            titulo="No pudimos cargar las habilidades"
            onReintentar={habilidades.reintentar}
            anuncio="estado"
          >
            <p>
              {FRASES.RED} {textos.habilidadesSinCargar}
            </p>
          </Banner>
        ) : (
          <Skeleton cargando={habilidades.cargando} etiqueta="Cargando habilidades…" forma="lineas">
            <div className={styles.opciones}>
              {habilidades.datos.map((habilidad, indice) => (
                <Checkbox
                  key={habilidad.id}
                  id={indice === 0 ? idDe('habilidadIds') : undefined}
                  etiqueta={habilidad.titulo}
                  value={habilidad.id}
                  {...register('habilidadIds')}
                />
              ))}
            </div>
            {errors.habilidadIds?.message && (
              <p className={styles.errorDeGrupo}>{errors.habilidadIds.message}</p>
            )}
          </Skeleton>
        )}
      </fieldset>

      <fieldset className={styles.bloque}>
        <legend className={styles.leyenda}>GitHub y GitLab (opcional)</legend>
        <Field
          id={idDe('cuentaGithub')}
          etiqueta="Usuario de GitHub"
          opcional
          autoComplete="off"
          ayuda={AYUDA_CUENTA}
          {...register('cuentaGithub')}
          error={errors.cuentaGithub?.message}
        />
        <Field
          id={idDe('cuentaGitlab')}
          etiqueta="Usuario de GitLab"
          opcional
          autoComplete="off"
          ayuda={AYUDA_CUENTA}
          {...register('cuentaGitlab')}
          error={errors.cuentaGitlab?.message}
        />
      </fieldset>

      <fieldset className={styles.bloque}>
        <legend className={styles.leyenda}>Mensajes y contacto</legend>
        <p className={styles.bajada}>
          Tus medios de contacto los ve un colectivo solo mientras formás parte del equipo de uno de
          sus proyectos.
        </p>
        {sinMedios && <p className={styles.bajada}>Todavía no cargaste medios de contacto.</p>}
        <Field
          id={idDe('medioEmail')}
          etiqueta="Email de contacto"
          type="email"
          opcional
          autoComplete="email"
          ayuda={conNota(undefined, avisosDeMedios.medioEmail)}
          {...register('medioEmail')}
          error={errors.medioEmail?.message}
        />
        <Field
          id={idDe('medioWhatsapp')}
          etiqueta="WhatsApp"
          type="tel"
          inputMode="tel"
          opcional
          autoComplete="tel"
          ayuda={conNota(AYUDA_TELEFONO, avisosDeMedios.medioWhatsapp)}
          {...register('medioWhatsapp')}
          error={errors.medioWhatsapp?.message}
        />
        <Field
          id={idDe('medioSms')}
          etiqueta="Teléfono para SMS"
          type="tel"
          inputMode="tel"
          opcional
          autoComplete="tel"
          ayuda={conNota(AYUDA_TELEFONO, avisosDeMedios.medioSms)}
          {...register('medioSms')}
          error={errors.medioSms?.message}
        />
        <Checkbox
          id={idDe('aceptaMensajesInternos')}
          etiqueta="Quiero recibir mensajes de los colectivos en la plataforma"
          {...register('aceptaMensajesInternos')}
          error={errors.aceptaMensajesInternos?.message}
        />
        <Checkbox
          id={idDe('aceptaNotificacionesExternas')}
          etiqueta="Prefiero que los avisos también lleguen a mis medios de contacto"
          ayuda="Para esto hace falta aceptar los mensajes en la plataforma y cargar al menos un medio."
          {...register('aceptaNotificacionesExternas')}
          error={errors.aceptaNotificacionesExternas?.message}
        />
        <Select
          id={idDe('medioPreferido')}
          etiqueta="Medio preferido"
          opcional
          placeholder="Sin preferencia"
          opciones={opciones(TipoMedioDeContacto)}
          {...register('medioPreferido')}
          error={errors.medioPreferido?.message}
        />
      </fieldset>
    </div>
  );
}
