import { useId } from 'react';
import { useFormContext } from 'react-hook-form';
import Button from '../../../components/Button/Button.jsx';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import CamposDePerfil from './CamposDePerfil.jsx';
import { idDeTituloDePerfil, useAlta } from './contextoAlta.js';
import styles from './NewProject.module.css';

/**
 * Un perfil desplegado del paso 2: todos sus campos (CamposDePerfil), «Listo» (valida y pliega) y «Quitar este perfil».
 * Con un solo perfil, «Quitar» queda con aria-disabled y la nota enlazada: es una regla del front (el backend hoy deja
 * quitar el último perfil después del alta). El título es un encabezado enfocable: ahí cae el foco al quitar el perfil
 * de abajo.
 *
 * Va dentro de <FormProvider> y de <ContextoAlta>.
 */
export default function PerfilAbierto({ indice, unico, onListo, onQuitar }) {
  const {
    watch,
    formState: { errors },
  } = useFormContext();
  const { habilidades, idBase } = useAlta();
  const idNota = useId();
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
