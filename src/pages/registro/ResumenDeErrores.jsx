import { useFormContext } from 'react-hook-form';
import Banner from '../../components/Banner/Banner.jsx';
import { CAMPOS_POR_PASO } from './reglas.js';
import { useRegistro } from './contexto.js';

/**
 * Con dos o más errores en un paso, el resumen arriba: «Revisá estos datos antes de seguir», con un enlace a cada
 * campo (lineamientos, sección 3; ficha, sección 6). Recibe el foco al aparecer, salvo en /catalogo. Con un solo error
 * no se muestra: el foco va directo a ese campo.
 */
export default function ResumenDeErrores({ paso }) {
  const { rol, idDe, resumen, enfocar, modo } = useRegistro();
  const {
    setFocus,
    formState: { errors },
  } = useFormContext();
  if (resumen?.paso !== paso) return null;

  const conError = CAMPOS_POR_PASO[rol][paso].filter((campo) => errors[campo]?.message);
  if (conError.length < 2) return null;

  return (
    <Banner
      key={resumen.vez}
      titulo={
        modo === 'edicion'
          ? 'Revisá estos datos antes de guardar'
          : 'Revisá estos datos antes de seguir'
      }
      anuncio="ninguno"
      enfocar={enfocar}
    >
      <ul>
        {conError.map((campo) => (
          <li key={campo}>
            <a
              href={`#${idDe(campo)}`}
              onClick={(evento) => {
                evento.preventDefault();
                setFocus(campo);
              }}
            >
              {errors[campo].message}
            </a>
          </li>
        ))}
      </ul>
    </Banner>
  );
}
