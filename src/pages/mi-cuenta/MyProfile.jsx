import { useMemo, useState } from 'react';
import { useHabilidades } from '../../api/catalogos.js';
import {
  useActualizarColaboradora,
  useColaboradora,
  useContactoDeColaboradora,
} from '../../api/colaboradoras.js';
import { Rol } from '../../lib/enums.js';
import useSesion from '../../sesion/useSesion.js';
import PasoColaboradora from '../registro/PasoColaboradora.jsx';
import PantallaDeCuenta from './PantallaDeCuenta.jsx';
import {
  avisosDeMediosRepetidos,
  guardadoDeColaboradora,
  valoresDeColaboradora,
} from './cambios.js';
import FormularioDeCuenta from './FormularioDeCuenta.jsx';
import { listaDeConsulta } from './listas.js';

const TITULO = 'Mi perfil';

/**
 * Mi perfil (/perfil, ficha tomas-mi-perfil.md): la persona que colabora consulta y edita sus datos en la misma
 * pantalla, con un solo «Guardar cambios» (decisión 57) y los medios de contacto como tres campos fijos (decisión 58).
 *
 * Pide el perfil público, su contacto (los valores de los medios) y las habilidades. Los campos son los del paso 2 del
 * registro (PasoColaboradora); el formulario, FormularioDeCuenta, que comparte con Mi organización.
 *
 * Props: todas opcionales y para /catalogo y los tests (la ruta no pasa ninguna): `valoresDeArranque`, `avisoInicial`,
 * `validarAlMontar`, `enfocar` y `conBorrador` (por defecto sí). Ver FormularioDeCuenta.
 */
export default function MyProfile({ conBorrador = true, enfocar = true, ...props }) {
  const { usuario } = useSesion();
  const id = usuario?.colaboradoraId ?? null;
  const perfil = useColaboradora(id);
  const contacto = useContactoDeColaboradora(id);
  const habilidades = useHabilidades();
  const actualizar = useActualizarColaboradora(id);
  // «Volver a cargar el perfil» arma el formulario de nuevo con lo guardado
  const [version, setVersion] = useState(0);

  const contexto = useMemo(
    () =>
      perfil.data && contacto.data
        ? {
            habilidades: listaDeConsulta(habilidades),
            avisosDeMedios: avisosDeMediosRepetidos(contacto.data),
            sinHabilidades: perfil.data.habilidades.length === 0,
            sinMedios: contacto.data.mediosDeContacto.length === 0,
          }
        : null,
    [perfil.data, contacto.data, habilidades]
  );

  const error = perfil.error ?? contacto.error;

  async function recargar() {
    await Promise.all([perfil.refetch(), contacto.refetch()]);
    setVersion((n) => n + 1);
  }

  return (
    <PantallaDeCuenta
      titulo={TITULO}
      recurso="tu perfil"
      error={error}
      reintentar={() => Promise.all([perfil.refetch(), contacto.refetch()])}
      reintentando={perfil.isFetching || contacto.isFetching}
      enfocar={enfocar}
    >
      {contexto && (
        <FormularioDeCuenta
          key={version}
          rol={Rol.COLABORADORA}
          email={usuario?.email}
          valoresIniciales={valoresDeColaboradora(perfil.data, contacto.data)}
          guardado={guardadoDeColaboradora(perfil.data, contacto.data)}
          guardar={actualizar.mutateAsync}
          mensajeDeExito={() => 'Guardaste los cambios de tu perfil.'}
          recargar={recargar}
          textoRecargar="Volver a cargar el perfil"
          Paso={PasoColaboradora}
          contexto={contexto}
          ambitoDelBorrador={conBorrador ? `mi-cuenta:${id}` : undefined}
          enfocar={enfocar}
          {...props}
        />
      )}
    </PantallaDeCuenta>
  );
}
