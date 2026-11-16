import { Link } from 'react-router-dom';
import Button from '../../../components/Button/Button.jsx';
import { FRASES } from '../../../lib/errores.js';
import { FRASES_DEL_ALTA } from './erroresDelAlta.js';

/**
 * Los avisos de error del Stepper al publicar (`{ titulo, detalle }`, lo que recibe `error` y `detalleError`): los arma
 * NewProject.jsx según qué pasó (clasificarErrorDeEnvio) y /catalogo los muestra sin tener que provocar el error.
 */

/** Una habilidad elegida ya no existe (400 sin `errores[]`): hay que volver a elegirlas en el paso 2. */
export const avisoDeHabilidadInexistente = () => ({
  titulo: FRASES_DEL_ALTA.habilidadInexistente,
});

/** Sin respuesta al enviar: no se sabe si se guardó. Se manda a Mis proyectos a comprobarlo antes de reintentar. */
export const avisoDeCorte = () => ({
  titulo: FRASES.CORTE_AL_ENVIAR,
  detalle: (
    <>
      <p>{FRASES_DEL_ALTA.revisarMisProyectos}</p>
      <Button as={Link} to="/mis-proyectos" variante="contorno" tamano="chico">
        Ir a Mis proyectos
      </Button>
    </>
  ),
});

/** El servidor respondió con un error sin campos (un 5xx, un 409…): la frase del error y que lo escrito sigue. */
export const avisoDeServidor = (frase) => ({
  titulo: 'No pudimos publicar el proyecto',
  detalle: (
    <>
      <p>{frase}</p>
      <p>{FRASES_DEL_ALTA.sigueAca}</p>
    </>
  ),
});
