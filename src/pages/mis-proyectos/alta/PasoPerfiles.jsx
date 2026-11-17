import { useFieldArray, useFormContext } from 'react-hook-form';
import Button from '../../../components/Button/Button.jsx';
import { PASOS, erroresDelPaso, perfilDeCampo, perfilVacio } from './esquemaDeAlta.js';
import {
  idDeAgregarPerfil,
  idDeEditarPerfil,
  idDeTituloDePerfil,
  useAlta,
} from './contextoAlta.js';
import PerfilAbierto from './PerfilAbierto.jsx';
import PerfilPlegado from './PerfilPlegado.jsx';
import styles from './NewProject.module.css';

/**
 * Paso 2 del alta: «Perfiles y cupo». Los perfiles se pliegan (decisión 52): hay uno abierto a la vez y, al terminarlo
 * con «Listo», queda como resumen con un botón «Editar». «Agregar otro perfil» abre uno nuevo.
 *
 * - «Listo» valida el perfil: si falla, no lo pliega y el foco va al primer error. Si es válido, lo pliega y el foco
 *   va a su botón «Editar».
 * - «Editar» de otro perfil, y «Agregar otro perfil», validan primero el abierto como «Listo»: si falla, lo dejan
 *   abierto con el foco en el primer error.
 * - «Quitar este perfil» aparece en los perfiles ya cargados, aunque sea el único (decisión 84); el que se está
 *   cargando por primera vez dice «Descartar este perfil». Lleva el foco al título del perfil anterior; si no queda ninguno, a «Agregar un perfil».
 */
export default function PasoPerfiles() {
  const {
    control,
    trigger,
    getValues,
    formState: { errors },
  } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name: 'perfiles' });
  const { abierto, nuevo, abrirPerfil, abrirPerfilNuevo, pedirFoco, hoy, idBase } = useAlta();
  const idAgregar = idDeAgregarPerfil(idBase);

  // Valida el perfil `indice`; si falla, el foco va a su primer error. Devuelve si es válido.
  async function validarPerfil(indice) {
    if (await trigger(`perfiles.${indice}`)) return true;
    const primero = erroresDelPaso(getValues(), PASOS.PERFILES, hoy).find(
      (error) => perfilDeCampo(error.campo) === indice
    );
    if (primero) pedirFoco({ campo: primero.campo });
    return false;
  }

  async function terminar(indice) {
    if (!(await validarPerfil(indice))) return;
    abrirPerfil(null);
    pedirFoco({ id: idDeEditarPerfil(idBase, indice) });
  }

  async function editar(indice) {
    if (abierto !== null && abierto !== indice && !(await validarPerfil(abierto))) return;
    abrirPerfil(indice);
    pedirFoco({ campo: `perfiles.${indice}.nombre` });
  }

  async function agregar() {
    if (abierto !== null && !(await validarPerfil(abierto))) return;
    const agregado = fields.length;
    append(perfilVacio());
    abrirPerfilNuevo(agregado);
    pedirFoco({ campo: `perfiles.${agregado}.nombre` });
  }

  function quitar(indice) {
    remove(indice);
    if (fields.length === 1) {
      abrirPerfil(null);
      pedirFoco({ id: idAgregar });
      return;
    }
    const anterior = Math.max(0, indice - 1);
    abrirPerfil(anterior);
    pedirFoco({ id: idDeTituloDePerfil(idBase, anterior) });
  }

  return (
    <div className={styles.paso}>
      {fields.map((campo, indice) => (
        <div key={campo.id}>
          {abierto === indice ? (
            <PerfilAbierto
              indice={indice}
              quitable={nuevo !== indice}
              onListo={() => terminar(indice)}
              onQuitar={() => quitar(indice)}
            />
          ) : (
            <PerfilPlegado indice={indice} onEditar={() => editar(indice)} />
          )}
        </div>
      ))}
      {(errors.perfiles?.root?.message ?? errors.perfiles?.message) && (
        <p role="alert" className={styles.conErrores}>
          {errors.perfiles?.root?.message ?? errors.perfiles?.message}
        </p>
      )}
      <Button id={idAgregar} variante="contorno" onClick={agregar}>
        {fields.length === 0 ? 'Agregar un perfil' : 'Agregar otro perfil'}
      </Button>
    </div>
  );
}
