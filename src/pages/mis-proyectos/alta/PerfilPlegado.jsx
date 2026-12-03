import { useFormContext, useWatch } from 'react-hook-form';
import Button from '../../../components/Button/Button.jsx';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import { textoCompromiso } from '../../../lib/formato.js';
import { idDeEditarPerfil, idDeTituloDePerfil, useAlta } from './contextoAlta.js';
import { textoDelCupo, titulosDeHabilidades } from './resumenDePerfil.js';
import styles from './NewProject.module.css';

/**
 * Un perfil plegado del paso 2 (decisión 52): el resumen con el nombre, la dedicación, el cupo y las habilidades, y
 * «Editar el perfil …». Si tiene errores, lo dice en texto: «Tiene errores». El botón lleva el foco al volver de «Listo».
 */
export default function PerfilPlegado({ indice, onEditar }) {
  const {
    control,
    formState: { errors },
  } = useFormContext();
  const perfil = useWatch({ control, name: `perfiles.${indice}` });
  const { habilidades, idBase } = useAlta();
  const nombre = perfil?.nombre?.trim();
  const etiqueta = nombre ? `Perfil ${indice + 1}: ${nombre}` : `Perfil ${indice + 1}`;
  const requeridas = titulosDeHabilidades(habilidades.data, perfil?.habilidadesRequeridasIds ?? []);
  const dedicacion = textoCompromiso({
    cantidad: Number(perfil?.cantidad),
    unidad: perfil?.unidad,
  });

  return (
    <section className={styles.perfilPlegado} aria-labelledby={idDeTituloDePerfil(idBase, indice)}>
      <Encabezado
        nivel={3}
        id={idDeTituloDePerfil(idBase, indice)}
        tabIndex={-1}
        className={styles.perfilTitulo}
      >
        {etiqueta}
      </Encabezado>
      <p className={styles.perfilDatos}>
        {[dedicacion, textoDelCupo(perfil?.cupo)].filter(Boolean).join(' · ')}
      </p>
      {requeridas.length > 0 && (
        <p className={styles.perfilDatos}>Habilidades requeridas: {requeridas.join(', ')}</p>
      )}
      {errors.perfiles?.[indice] && <p className={styles.conErrores}>Tiene errores</p>}
      <Button
        id={idDeEditarPerfil(idBase, indice)}
        variante="contorno"
        tamano="chico"
        onClick={onEditar}
      >
        {nombre ? `Editar el perfil ${nombre}` : `Editar el perfil ${indice + 1}`}
      </Button>
    </section>
  );
}
