import { useState } from 'react';
import { Modalidad, opciones } from '../../lib/enums.js';
import Button from '../Button/Button.jsx';
import Checkbox from '../Checkbox/Checkbox.jsx';
import BottomSheet from './BottomSheet.jsx';

function Opciones() {
  return (
    <fieldset>
      <legend className="visually-hidden">Modalidad</legend>
      {opciones(Modalidad).map((opcion) => (
        <Checkbox key={opcion.valor} etiqueta={opcion.rotulo} value={opcion.valor} />
      ))}
    </fieldset>
  );
}

function ConPie() {
  const [abierta, setAbierta] = useState(false);
  return (
    <BottomSheet
      abierta={abierta}
      onAbiertaChange={setAbierta}
      disparador={<Button variante="contorno">Elegir la modalidad</Button>}
      titulo="Modalidad"
      pie={
        <Button variante="principal" tamano="chico" onClick={() => setAbierta(false)}>
          Listo
        </Button>
      }
    >
      <Opciones />
    </BottomSheet>
  );
}

export default {
  titulo: 'BottomSheet',
  grupo: 'Componentes',
  descripcion:
    'Hoja inferior del celular (Radix Dialog): velo, Esc cierra, foco atrapado y de vuelta en lo que la abrió. La usa FilterChip por debajo de 48em.',
  variantes: [
    {
      nombre: 'Con opciones y pie',
      descripcion: 'Controlada: «Listo» cierra la hoja y el foco vuelve al botón.',
      render: () => <ConPie />,
    },
    {
      nombre: 'Textos largos',
      descripcion: 'Título y descripción largos para probar el desborde a 320 px.',
      render: () => (
        <BottomSheet
          disparador={<Button variante="contorno">Ver las modalidades de colaboración</Button>}
          titulo="Modalidades de colaboración que ofrecen los colectivos en sus proyectos"
          descripcion="Elegí una o varias para ver solo los proyectos que las ofrecen."
        >
          <Opciones />
        </BottomSheet>
      ),
    },
  ],
};
