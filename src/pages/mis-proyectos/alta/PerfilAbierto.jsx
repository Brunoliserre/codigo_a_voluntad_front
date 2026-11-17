import { useFormContext } from 'react-hook-form';
import Button from '../../../components/Button/Button.jsx';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import CamposDePerfil from './CamposDePerfil.jsx';
import { idDeTituloDePerfil, useAlta } from './contextoAlta.js';
import styles from './NewProject.module.css';

/**
 * Un perfil desplegado del paso 2: todos sus campos (CamposDePerfil), «Listo» (valida y pliega) y «Quitar este perfil».
 * Mientras el perfil se carga por primera vez (`quitable` false, decisión 84) el botón dice «Descartar este perfil»:
 * todavía no es un perfil cargado. Hace lo mismo que «Quitar este perfil». Un perfil ya cargado se puede quitar aunque
 * sea el único: publicar sin perfiles lo frena la validación del paso. El título es un encabezado enfocable: ahí cae el foco al quitar el perfil
 * de abajo.
 *
 * Va dentro de <FormProvider> y de <ContextoAlta>.
 */
export default function PerfilAbierto({ indice, quitable, onListo, onQuitar }) {
  const {
    watch,
    formState: { errors },
  } = useFormContext();
  const { habilidades, idBase } = useAlta();
  const base = `perfiles.${indice}`;
  const nombre = watch(`${base}.nombre`)?.trim();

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

      <CamposDePerfil
        base={base}
        errores={errors.perfiles?.[indice] ?? {}}
        habilidades={habilidades}
      />

      <div className={styles.accionesDelPerfil}>
        <Button variante="principal" tamano="chico" onClick={onListo}>
          Listo
        </Button>
        <Button variante="sutil" tamano="chico" onClick={onQuitar}>
          {quitable ? 'Quitar este perfil' : 'Descartar este perfil'}
        </Button>
      </div>
    </section>
  );
}
