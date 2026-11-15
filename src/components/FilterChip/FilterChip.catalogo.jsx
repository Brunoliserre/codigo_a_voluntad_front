import { useState } from 'react';
import { EstadoProyecto, Modalidad, opciones } from '../../lib/enums.js';
import { habilidades } from '../../mocks/fixtures/index.js';
import FilterBar from './FilterBar.jsx';
import FilterChip from './FilterChip.jsx';

const opcionesDeHabilidades = habilidades.map((habilidad) => ({
  valor: habilidad.codigo,
  rotulo: habilidad.titulo,
}));

/** Muestra lo último que avisó `onAplicar`, como lo haría la pantalla con ?filtros. */
function ConAviso({ children }) {
  const [aplicado, setAplicado] = useState(null);
  return (
    <div>
      {children(setAplicado)}
      <p role="status">
        {aplicado === null
          ? 'Todavía no se aplicó nada.'
          : aplicado.length === 0
            ? 'Se quitó el filtro.'
            : `Valores aplicados: ${aplicado.join(', ')}.`}
      </p>
    </div>
  );
}

function Barra() {
  const [habilidadesElegidas, setHabilidadesElegidas] = useState([
    opcionesDeHabilidades[0].valor,
    opcionesDeHabilidades[2].valor,
  ]);
  const [estado, setEstado] = useState([]);
  const [modalidades, setModalidades] = useState([]);
  const hayFiltrosActivos = habilidadesElegidas.length + estado.length + modalidades.length > 0;
  return (
    <FilterBar
      hayFiltrosActivos={hayFiltrosActivos}
      onLimpiarFiltros={() => {
        setHabilidadesElegidas([]);
        setEstado([]);
        setModalidades([]);
      }}
    >
      <FilterChip
        etiqueta="Habilidades"
        opciones={opcionesDeHabilidades}
        valores={habilidadesElegidas}
        onAplicar={setHabilidadesElegidas}
      />
      <FilterChip
        etiqueta="Estado"
        multiple={false}
        opciones={opciones(EstadoProyecto)}
        valores={estado}
        onAplicar={setEstado}
      />
      <FilterChip
        etiqueta="Modalidad"
        opciones={opciones(Modalidad)}
        valores={modalidades}
        onAplicar={setModalidades}
      />
    </FilterBar>
  );
}

export default {
  titulo: 'FilterChip',
  grupo: 'Componentes',
  descripcion:
    'Chip de filtro con sus opciones: desplegable desde 48em y hoja inferior en el celular. Los filtros se aplican al elegir (sin «Aplicar», decisiones 7 y 11) y el pie dice «Limpiar» y «Listo». No toca la URL: avisa onAplicar(valores).',
  variantes: [
    {
      nombre: 'Sin filtro',
      descripcion:
        'Cada opción que marcás se aplica en el momento (mirá el aviso de abajo). El modo se elige por el ancho de la ventana: achicala por debajo de 48em para ver la hoja.',
      render: () => (
        <ConAviso>
          {(avisar) => (
            <FilterChip
              etiqueta="Habilidades"
              opciones={opcionesDeHabilidades}
              onAplicar={avisar}
            />
          )}
        </ConAviso>
      ),
    },
    {
      nombre: 'Con una opción aplicada',
      descripcion: 'El chip muestra la opción; el lector oye «Habilidades: Diseño UX/UI».',
      render: () => (
        <FilterChip
          etiqueta="Habilidades"
          opciones={opcionesDeHabilidades}
          valoresIniciales={[opcionesDeHabilidades[2].valor]}
        />
      ),
    },
    {
      nombre: 'Con varias opciones aplicadas',
      descripcion: '«Habilidades · 2»: la cantidad en texto, no solo el color.',
      render: () => (
        <FilterChip
          etiqueta="Habilidades"
          opciones={opcionesDeHabilidades}
          valoresIniciales={[opcionesDeHabilidades[0].valor, opcionesDeHabilidades[3].valor]}
        />
      ),
    },
    {
      nombre: 'Una sola opción',
      descripcion: 'multiple en false: botones de opción.',
      render: () => (
        <ConAviso>
          {(avisar) => (
            <FilterChip
              etiqueta="Estado"
              multiple={false}
              opciones={opciones(EstadoProyecto)}
              onAplicar={avisar}
            />
          )}
        </ConAviso>
      ),
    },
    {
      nombre: 'Desplegable (forzado)',
      descripcion: 'modo="desplegable": Radix Popover debajo del chip, no modal.',
      render: () => (
        <FilterChip etiqueta="Modalidad" opciones={opciones(Modalidad)} modo="desplegable" />
      ),
    },
    {
      nombre: 'Hoja inferior (forzada)',
      descripcion: 'modo="hoja": Radix Dialog con velo, foco atrapado y título visible.',
      render: () => (
        <FilterChip etiqueta="Habilidades" opciones={opcionesDeHabilidades} modo="hoja" />
      ),
    },
    {
      nombre: 'Con borrador (excepción)',
      descripcion:
        'aplicarAlElegir={false}: lo elegido es un borrador hasta apretar «Aplicar»; Esc o tocar afuera lo descartan. Ninguna pantalla lo usa hoy: por defecto los filtros se aplican al elegir.',
      render: () => (
        <ConAviso>
          {(avisar) => (
            <FilterChip
              etiqueta="Habilidades"
              opciones={opcionesDeHabilidades}
              aplicarAlElegir={false}
              onAplicar={avisar}
            />
          )}
        </ConAviso>
      ),
    },
    {
      nombre: 'Barra de filtros',
      descripcion:
        'FilterBar: «Limpiar filtros» solo con algún filtro activo. En el celular la fila se desliza de costado.',
      render: () => <Barra />,
    },
    {
      nombre: 'Textos largos',
      descripcion: 'Filtro y opciones largos para probar el desborde a 320 px.',
      render: () => (
        <FilterChip
          etiqueta="Habilidades que buscan los colectivos para sus proyectos"
          opciones={[
            {
              valor: 'larga-1',
              rotulo:
                'Desarrollo de aplicaciones web accesibles con React y pruebas automatizadas de punta a punta',
            },
            {
              valor: 'larga-2',
              rotulo:
                'Diseño de experiencia de usuario e investigación con personas de la comunidad',
            },
            ...opcionesDeHabilidades,
          ]}
          valoresIniciales={['larga-1']}
        />
      ),
    },
  ],
};
