import { useMemo, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { useLocalidades, useProvincias } from '../../api/catalogos.js';
import { useActualizarColectivo, useColectivo } from '../../api/colectivos.js';
import { Rol } from '../../lib/enums.js';
import useSesion from '../../sesion/useSesion.js';
import { ContextoRegistro, useRegistro } from '../registro/contexto.js';
import PasoColectivo from '../registro/PasoColectivo.jsx';
import PantallaDeCuenta from './PantallaDeCuenta.jsx';
import { guardadoDeColectivo, valoresDeColectivo } from './cambios.js';
import FormularioDeCuenta from './FormularioDeCuenta.jsx';
import { listaDeConsulta } from './listas.js';

const TITULO = 'Mi organización';

/**
 * El paso del colectivo del registro, con las localidades de la provincia elegida. La provincia es un valor del
 * formulario, así que las localidades se piden acá adentro (useLocalidades) y se suman al contexto del paso.
 */
function PasoDelColectivo() {
  const contexto = useRegistro();
  const { control } = useFormContext();
  const provinciaId = useWatch({ control, name: 'provinciaId' });
  const localidades = useLocalidades(provinciaId || null);
  return (
    <ContextoRegistro.Provider value={{ ...contexto, localidades: listaDeConsulta(localidades) }}>
      <PasoColectivo />
    </ContextoRegistro.Provider>
  );
}

/**
 * Mi organización (/organizacion, ficha tomas-mi-organizacion.md): quien administra el colectivo consulta y edita sus
 * datos públicos en la misma pantalla, con un solo «Guardar cambios», igual que Mi perfil.
 *
 * Pide el colectivo y las provincias; las localidades, las de la provincia elegida. Los campos son los del paso 2 del
 * registro (PasoColectivo); el formulario, FormularioDeCuenta, que comparte con Mi perfil. Sin provincia ni localidad
 * el colectivo pasa a alcance nacional (`localidadId: null`).
 *
 * Props: todas opcionales y para /catalogo y los tests (la ruta no pasa ninguna). Ver FormularioDeCuenta.
 */
export default function MyOrganization({ conBorrador = true, enfocar = true, ...props }) {
  const { usuario } = useSesion();
  const id = usuario?.colectivoId ?? null;
  const colectivo = useColectivo(id);
  const provincias = useProvincias();
  const actualizar = useActualizarColectivo(id);
  const [version, setVersion] = useState(0);

  const contexto = useMemo(() => ({ provincias: listaDeConsulta(provincias) }), [provincias]);

  async function recargar() {
    await colectivo.refetch();
    setVersion((n) => n + 1);
  }

  return (
    <PantallaDeCuenta
      titulo={TITULO}
      bajada="Estos datos son públicos: los puede ver cualquier persona."
      recurso="los datos del colectivo"
      error={colectivo.error}
      reintentar={() => colectivo.refetch()}
      reintentando={colectivo.isFetching}
      enfocar={enfocar}
    >
      {colectivo.data && (
        <FormularioDeCuenta
          key={version}
          rol={Rol.COLECTIVO}
          email={usuario?.email}
          valoresIniciales={valoresDeColectivo(colectivo.data)}
          guardado={guardadoDeColectivo(colectivo.data)}
          guardar={actualizar.mutateAsync}
          mensajeDeExito={(valores) => `Guardaste los cambios de ${valores.nombre.trim()}.`}
          recargar={recargar}
          textoRecargar="Volver a cargar los datos"
          Paso={PasoDelColectivo}
          contexto={contexto}
          ambitoDelBorrador={conBorrador ? `mi-cuenta:${id}` : undefined}
          enfocar={enfocar}
          {...props}
        />
      )}
    </PantallaDeCuenta>
  );
}
