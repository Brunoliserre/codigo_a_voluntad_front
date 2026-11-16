import { useId } from 'react';
import { useFormContext } from 'react-hook-form';
import Banner from '../../../components/Banner/Banner.jsx';
import Button from '../../../components/Button/Button.jsx';
import Field from '../../../components/Field/Field.jsx';
import Select from '../../../components/Select/Select.jsx';
import Skeleton from '../../../components/Skeleton/Skeleton.jsx';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import { Modalidad, UnidadCompromiso, opciones } from '../../../lib/enums.js';
import { idDeTituloDePerfil, useAlta } from './contextoAlta.js';
import GrupoDeCasillas from './GrupoDeCasillas.jsx';
import styles from './NewProject.module.css';

const opcionesDeModalidad = opciones(Modalidad);
const opcionesDeUnidad = opciones(UnidadCompromiso);

/**
 * Un perfil desplegado del paso 2: todos sus campos, «Listo» (valida y pliega) y «Quitar este perfil». Con un solo
 * perfil, «Quitar» queda con aria-disabled y la nota enlazada: es una regla del front (el backend hoy deja quitar el
 * último perfil después del alta). El título es un encabezado enfocable: ahí cae el foco al quitar el perfil de abajo.
 *
 * Va dentro de <FormProvider> y de <ContextoAlta>.
 */
export default function PerfilAbierto({ indice, unico, onListo, onQuitar }) {
  const {
    register,
    watch,
    formState: { errors },
  } = useFormContext();
  const { habilidades, idBase } = useAlta();
  const idNota = useId();
  const base = `perfiles.${indice}`;
  const errorDe = errors.perfiles?.[indice] ?? {};
  const nombre = watch(`${base}.nombre`)?.trim();
  const opcionesDeHabilidad = (habilidades.data ?? []).map((h) => ({
    valor: h.id,
    rotulo: h.titulo,
  }));

  return (
    <section className={styles.perfil} aria-labelledby={idDeTituloDePerfil(idBase, indice)}>
      <Encabezado
        nivel={3}
        id={idDeTituloDePerfil(idBase, indice)}
        tabIndex={-1}
        className={styles.perfilTitulo}
      >
        {nombre ? `Perfil ${indice + 1}: ${nombre}` : `Perfil ${indice + 1}`}
      </Encabezado>

      <Field
        etiqueta="Nombre del perfil"
        required
        ayuda="Por ejemplo, Back-end o Diseño UX/UI."
        autoComplete="off"
        {...register(`${base}.nombre`)}
        error={errorDe.nombre?.message}
      />

      <div className={styles.dedicacion}>
        <Field
          etiqueta="Dedicación"
          required
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          {...register(`${base}.cantidad`)}
          error={errorDe.cantidad?.message}
        />
        <Select
          etiqueta="Unidad de la dedicación"
          opciones={opcionesDeUnidad}
          {...register(`${base}.unidad`)}
          error={errorDe.unidad?.message}
        />
      </div>

      <GrupoDeCasillas
        name={`${base}.modalidades`}
        leyenda="Modalidad"
        required
        opciones={opcionesDeModalidad}
        error={errorDe.modalidades?.message}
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
            name={`${base}.habilidadesRequeridasIds`}
            leyenda="Habilidades requeridas"
            required
            opciones={opcionesDeHabilidad}
            error={errorDe.habilidadesRequeridasIds?.message}
          />
          <GrupoDeCasillas
            name={`${base}.habilidadesOpcionalesIds`}
            leyenda="Habilidades opcionales"
            ayuda="Suman, pero no hacen falta para postularse."
            opciones={opcionesDeHabilidad}
            error={errorDe.habilidadesOpcionalesIds?.message}
          />
        </Skeleton>
      )}

      <Field
        etiqueta="Cupo"
        opcional
        type="number"
        inputMode="numeric"
        min="1"
        step="1"
        ayuda="Cuántas personas podés aceptar en este perfil. Vacío, sin límite."
        {...register(`${base}.cupo`)}
        error={errorDe.cupo?.message}
      />

      <div className={styles.accionesDelPerfil}>
        <Button variante="principal" tamano="chico" onClick={onListo}>
          Listo
        </Button>
        <Button
          variante="sutil"
          tamano="chico"
          aria-disabled={unico ? 'true' : undefined}
          aria-describedby={unico ? idNota : undefined}
          onClick={unico ? undefined : onQuitar}
        >
          Quitar este perfil
        </Button>
      </div>
      {unico && (
        <p id={idNota} className={styles.nota}>
          Un proyecto necesita al menos un perfil.
        </p>
      )}
    </section>
  );
}
