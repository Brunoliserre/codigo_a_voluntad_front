import { useFormContext } from 'react-hook-form';
import Banner from '../../../components/Banner/Banner.jsx';
import Field from '../../../components/Field/Field.jsx';
import Select from '../../../components/Select/Select.jsx';
import Skeleton from '../../../components/Skeleton/Skeleton.jsx';
import { Modalidad, UnidadCompromiso, opciones } from '../../../lib/enums.js';
import GrupoDeCasillas from './GrupoDeCasillas.jsx';
import styles from './NewProject.module.css';

const opcionesDeModalidad = opciones(Modalidad);
const opcionesDeUnidad = opciones(UnidadCompromiso);

/**
 * Los campos de un perfil: nombre, dedicación, modalidad, habilidades requeridas y opcionales, y cupo. Los comparten el
 * alta (paso 2) y «Perfiles y búsquedas» (agregar y editar un perfil). Va dentro de un <FormProvider>.
 *
 * - `base`: el prefijo de los nombres de campo. En el alta es `perfiles.0` (hay varios perfiles en un formulario); en
 *   «Perfiles y búsquedas» el formulario es de un solo perfil y va vacío.
 * - `errores`: los errores de este perfil (`errors.perfiles[0]` o `errors`), para dibujar cada frase junto a su campo.
 * - `habilidades`: la consulta de useHabilidades. Mientras carga, un esqueleto; si falla, un aviso con «Reintentar».
 * - `cupoPrimero`: pone «Cupo» como primer campo. Al editar un perfil es lo que más se toca (decisión 48); al agregar
 *   uno va último, como en el alta.
 */
export default function CamposDePerfil({
  base = '',
  errores = {},
  habilidades,
  cupoPrimero = false,
}) {
  const { register } = useFormContext();
  const nombre = (campo) => (base ? `${base}.${campo}` : campo);
  const opcionesDeHabilidad = (habilidades.data ?? []).map((h) => ({
    valor: h.id,
    rotulo: h.titulo,
  }));

  const cupo = (
    <Field
      key="cupo"
      etiqueta="Cupo"
      opcional
      type="number"
      inputMode="numeric"
      min="1"
      step="1"
      ayuda="Cuántas personas podés aceptar en este perfil. Vacío, sin límite."
      {...register(nombre('cupo'))}
      error={errores.cupo?.message}
    />
  );

  return (
    <>
      {cupoPrimero && cupo}

      <Field
        etiqueta="Nombre del perfil"
        required
        ayuda="Por ejemplo, Back-end o Diseño UX/UI."
        autoComplete="off"
        {...register(nombre('nombre'))}
        error={errores.nombre?.message}
      />

      <div className={styles.dedicacion}>
        <Field
          etiqueta="Dedicación"
          required
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          {...register(nombre('cantidad'))}
          error={errores.cantidad?.message}
        />
        <Select
          etiqueta="Unidad de la dedicación"
          opciones={opcionesDeUnidad}
          {...register(nombre('unidad'))}
          error={errores.unidad?.message}
        />
      </div>

      <GrupoDeCasillas
        name={nombre('modalidades')}
        leyenda="Modalidad"
        required
        opciones={opcionesDeModalidad}
        error={errores.modalidades?.message}
      />

      {habilidades.isError ? (
        <Banner
          titulo="No pudimos cargar las habilidades."
          onReintentar={() => habilidades.refetch()}
          reintentando={habilidades.isFetching}
        >
          <p>Las necesitás para elegir qué busca este perfil. Lo que escribiste sigue acá.</p>
        </Banner>
      ) : (
        <Skeleton
          cargando={habilidades.isPending}
          etiqueta="Cargando las habilidades…"
          forma="lineas"
          cantidad={4}
        >
          <GrupoDeCasillas
            name={nombre('habilidadesRequeridasIds')}
            leyenda="Habilidades requeridas"
            required
            opciones={opcionesDeHabilidad}
            error={errores.habilidadesRequeridasIds?.message}
          />
          <GrupoDeCasillas
            name={nombre('habilidadesOpcionalesIds')}
            leyenda="Habilidades opcionales"
            ayuda="Suman, pero no hacen falta para postularse."
            opciones={opcionesDeHabilidad}
            error={errores.habilidadesOpcionalesIds?.message}
          />
        </Skeleton>
      )}

      {!cupoPrimero && cupo}
    </>
  );
}
