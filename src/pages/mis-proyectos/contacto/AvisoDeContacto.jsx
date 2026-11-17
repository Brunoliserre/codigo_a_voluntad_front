import Banner from '../../../components/Banner/Banner.jsx';
import Button from '../../../components/Button/Button.jsx';
import { FRASES } from '../../../lib/errores.js';

/**
 * Lo que va en lugar del contacto de una persona cuando no se pudo traer (ficha de contacto restringido, decisión 53):
 * falla solo ese bloque y el resto de la pantalla se sigue viendo. Lo usan la tarjeta aceptada de Postulaciones
 * recibidas y cada integrante de Equipo y contactos.
 *
 * - 403: «No tenés acceso a este contacto.», por qué, y el botón para volver a pedir la lista (la persona pudo darse de
 *   baja recién o el proyecto finalizarse).
 * - 404: «No encontramos a esta persona.» y el mismo botón.
 * - Red o servidor: «No pudimos cargar el contacto.» y «Reintentar», que vuelve a pedir solo el contacto.
 *
 * Se anuncia en su propia región (`anuncio="estado"`): el foco no se mueve.
 *
 * @param {object} props
 * @param {{ status?: number | null }} props.error El de useContactoDeColaboradora.
 * @param {() => void} props.onReintentar Vuelve a pedir el contacto.
 * @param {boolean} [props.reintentando]
 * @param {() => void} props.onRecargar Vuelve a pedir la lista de la pantalla.
 * @param {string} props.textoRecargar «Volver a cargar la lista» o «Volver a cargar el equipo».
 */
export default function AvisoDeContacto({
  error,
  onReintentar,
  reintentando,
  onRecargar,
  textoRecargar,
}) {
  if (error?.status === 403 || error?.status === 404) {
    const sinAcceso = error.status === 403;
    return (
      <Banner
        tipo="aviso"
        anuncio="estado"
        titulo={sinAcceso ? 'No tenés acceso a este contacto.' : 'No encontramos a esta persona.'}
        acciones={
          <Button variante="contorno" tamano="chico" onClick={onRecargar}>
            {textoRecargar}
          </Button>
        }
      >
        {sinAcceso ? (
          <p>
            Un colectivo ve el contacto de una persona solo mientras está en el equipo de uno de sus
            proyectos activos.
          </p>
        ) : null}
      </Banner>
    );
  }
  return (
    <Banner
      anuncio="estado"
      titulo="No pudimos cargar el contacto."
      onReintentar={onReintentar}
      reintentando={reintentando}
    >
      <p>{FRASES.RED}</p>
    </Banner>
  );
}
