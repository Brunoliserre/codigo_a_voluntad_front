import { useFormContext, useWatch } from 'react-hook-form';
import Button from '../../../components/Button/Button.jsx';
import Checkbox from '../../../components/Checkbox/Checkbox.jsx';
import Field from '../../../components/Field/Field.jsx';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import { Modalidad, rotulo } from '../../../lib/enums.js';
import { textoCompromiso } from '../../../lib/formato.js';
import { PASOS } from './esquemaDeAlta.js';
import { useAlta } from './contextoAlta.js';
import { textoDelCupo, titulosDeHabilidades } from './resumenDePerfil.js';
import styles from './NewProject.module.css';

function Dato({ etiqueta, children }) {
  return (
    <div className={styles.dato}>
      <dt>{etiqueta}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/**
 * Paso 3 del alta: «Convocatoria y revisión» (la convocatoria va en este paso, junto a la revisión: decisión 52).
 * La casilla «Recibir postulaciones apenas se publique», la fecha de cierre opcional y el resumen de los pasos 1 y 2
 * con «Cambiar», que vuelve a ese paso. El botón «Publicar proyecto» es el del Stepper.
 */
export default function PasoRevision({ irAPaso }) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext();
  const { habilidades, hoy } = useAlta();
  const valores = useWatch({ control });

  return (
    <div className={styles.paso}>
      <div className={styles.convocatoria}>
        <Checkbox
          etiqueta="Recibir postulaciones apenas se publique"
          ayuda="Vale para todos los perfiles. Si la desmarcás, se publica con la búsqueda cerrada y la abrís después, perfil por perfil, en Perfiles y búsquedas."
          {...register('busquedaAbierta')}
          error={errors.busquedaAbierta?.message}
        />
        <Field
          etiqueta="Fecha de cierre"
          opcional
          type="date"
          min={hoy}
          ayuda="Después de esa fecha no se reciben postulaciones nuevas en ningún perfil. Después podés cambiarla en cada uno."
          {...register('busquedaHasta')}
          error={errors.busquedaHasta?.message}
        />
      </div>

      <section className={styles.resumen} aria-label="Resumen de los datos del proyecto">
        <div className={styles.resumenCabeza}>
          <Encabezado nivel={3} className={styles.resumenTitulo}>
            Datos del proyecto
          </Encabezado>
          <Button variante="sutil" tamano="chico" onClick={() => irAPaso(PASOS.DATOS)}>
            Cambiar los datos del proyecto
          </Button>
        </div>
        <dl className={styles.datos}>
          <Dato etiqueta="Título">{valores.titulo}</Dato>
          <Dato etiqueta="Descripción">{valores.descripcion}</Dato>
          {valores.enlaceSistema?.trim() && (
            <Dato etiqueta="Enlace al sistema">{valores.enlaceSistema.trim()}</Dato>
          )}
          {valores.enlaceCodigoFuente?.trim() && (
            <Dato etiqueta="Enlace al código fuente">{valores.enlaceCodigoFuente.trim()}</Dato>
          )}
        </dl>
      </section>

      <section className={styles.resumen} aria-label="Resumen de los perfiles">
        <div className={styles.resumenCabeza}>
          <Encabezado nivel={3} className={styles.resumenTitulo}>
            Perfiles y cupo
          </Encabezado>
          <Button variante="sutil" tamano="chico" onClick={() => irAPaso(PASOS.PERFILES)}>
            Cambiar los perfiles
          </Button>
        </div>
        <ul className={styles.perfilesResumen}>
          {(valores.perfiles ?? []).map((perfil, indice) => {
            const requeridas = titulosDeHabilidades(
              habilidades.data,
              perfil.habilidadesRequeridasIds ?? []
            );
            const modalidades = (perfil.modalidades ?? []).map((m) => rotulo(Modalidad, m));
            return (
              <li key={indice} className={styles.perfilResumen}>
                <p className={styles.perfilResumenNombre}>
                  {perfil.nombre?.trim() || `Perfil ${indice + 1}`}
                </p>
                <p className={styles.perfilDatos}>
                  {[
                    textoCompromiso({ cantidad: Number(perfil.cantidad), unidad: perfil.unidad }),
                    modalidades.join(', '),
                    textoDelCupo(perfil.cupo),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {requeridas.length > 0 && (
                  <p className={styles.perfilDatos}>
                    Habilidades requeridas: {requeridas.join(', ')}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
