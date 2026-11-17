import { useState } from 'react';
import { EstadoProyecto, Modalidad, opciones } from '../../lib/enums.js';
import { habilidades } from '../../mocks/fixtures/index.js';
import Button from '../Button/Button.jsx';
import estilos from './FilterChip.catalogo.module.css';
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

function Barra({ limpiarEnCelular = true }) {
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
      limpiarEnCelular={limpiarEnCelular}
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

/** Como Explorar: «Limpiar filtros» de la barra solo desde 48em y otro debajo del contador solo en el celular. */
function BarraConLimpiarAparte() {
  const [elegidas, setElegidas] = useState([opcionesDeHabilidades[1].valor]);
  const hayFiltrosActivos = elegidas.length > 0;
  const limpiar = () => setElegidas([]);
  return (
    <div>
      <FilterBar
        hayFiltrosActivos={hayFiltrosActivos}
        limpiarEnCelular={false}
        onLimpiarFiltros={limpiar}
      >
        <FilterChip
          etiqueta="Habilidades"
          opciones={opcionesDeHabilidades}
          valores={elegidas}
          onAplicar={setElegidas}
        />
      </FilterBar>
      <p role="status">{elegidas.length} filtro(s) aplicado(s).</p>
      {hayFiltrosActivos && (
        <div className={estilos.soloCelular}>
          <Button variante="sutil" tamano="chico" onClick={limpiar}>
            Limpiar filtros
          </Button>
        </div>
      )}
    </div>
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
      nombre: 'Con ayuda',
      descripcion:
        'ayuda: una línea de contexto dentro del panel. En la hoja es la descripción debajo del título; en el desplegable, un párrafo bajo la leyenda. Abrilo en los dos modos.',
      render: () => (
        <div className={estilos.fila}>
          <FilterChip
            etiqueta="Provincia"
            leyenda="Provincia donde trabaja el colectivo"
            multiple={false}
            opciones={[
              { valor: 'cordoba', rotulo: 'Córdoba' },
              { valor: 'mendoza', rotulo: 'Mendoza' },
              { valor: 'salta', rotulo: 'Salta' },
            ]}
            ayuda="Incluye los proyectos de colectivos que trabajan en todo el país."
            modo="desplegable"
          />
          <FilterChip
            etiqueta="Provincia (hoja)"
            leyenda="Provincia donde trabaja el colectivo"
            multiple={false}
            opciones={[
              { valor: 'cordoba', rotulo: 'Córdoba' },
              { valor: 'mendoza', rotulo: 'Mendoza' },
              { valor: 'salta', rotulo: 'Salta' },
            ]}
            ayuda="Incluye los proyectos de colectivos que trabajan en todo el país."
            modo="hoja"
          />
        </div>
      ),
    },
    {
      nombre: 'Con atajo',
      descripcion:
        'atajo: un botón arriba de las opciones que marca de una vez un conjunto (en Explorar, las habilidades del perfil de la colaboradora con sesión). Deja marcados exactamente esos valores; con todos marcados dice «Quitar…». A la derecha, mientras carga (misma altura) y sin valores (el aviso que manda la pantalla). Al abrir, el foco va a la primera opción; el atajo está justo antes.',
      render: () => (
        <div className={estilos.fila}>
          <ConAviso>
            {(avisar) => (
              <FilterChip
                etiqueta="Habilidades"
                opciones={opcionesDeHabilidades}
                onAplicar={avisar}
                atajo={{
                  valores: [opcionesDeHabilidades[0].valor, opcionesDeHabilidades[3].valor],
                  textoMarcar: 'Marcar mis habilidades',
                  textoQuitar: 'Quitar mis habilidades',
                }}
              />
            )}
          </ConAviso>
          <FilterChip
            etiqueta="Habilidades (cargando)"
            opciones={opcionesDeHabilidades}
            atajo={{
              cargando: true,
              textoCargando: 'Buscando las habilidades de tu perfil…',
              textoMarcar: 'Marcar mis habilidades',
              textoQuitar: 'Quitar mis habilidades',
            }}
          />
          <FilterChip
            etiqueta="Habilidades (sin valores)"
            opciones={opcionesDeHabilidades}
            atajo={{
              valores: [],
              textoMarcar: 'Marcar mis habilidades',
              textoQuitar: 'Quitar mis habilidades',
              sinValores: <p>Todavía no cargaste habilidades en tu perfil.</p>,
            }}
          />
        </div>
      ),
    },
    {
      nombre: 'Barra sin «Limpiar» en el celular',
      descripcion:
        'limpiarEnCelular={false}: el botón de la barra se ve solo desde 48em. En el celular, la pantalla pone el suyo debajo del contador de resultados (decisión 10). Achicá la ventana por debajo de 48em: el botón desaparece de la fila y el de abajo toma su lugar.',
      render: () => <BarraConLimpiarAparte />,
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
