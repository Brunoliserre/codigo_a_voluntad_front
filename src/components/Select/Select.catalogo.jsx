import { useState } from 'react';
import { TipoColectivo, opciones } from '../../lib/enums.js';
import Select from './Select.jsx';
import styles from './Select.catalogo.module.css';

const provincias = [
  { valor: 'BA', rotulo: 'Buenos Aires' },
  { valor: 'CABA', rotulo: 'Ciudad de Buenos Aires' },
  { valor: 'CB', rotulo: 'Córdoba' },
  { valor: 'SF', rotulo: 'Santa Fe' },
];

/** Un select controlado, para ver cómo cambia el valor. */
function SelectControlado() {
  const [valor, setValor] = useState('');

  return (
    <div className={styles.columna}>
      <Select
        etiqueta="Provincia"
        placeholder="Elegí una provincia"
        opciones={provincias}
        value={valor}
        onChange={(evento) => setValor(evento.target.value)}
      />
      <p>
        Elegiste: <strong>{valor || 'nada todavía'}</strong>
      </p>
    </div>
  );
}

export default {
  titulo: 'Select',
  grupo: 'Componentes',
  descripcion:
    '<select> nativo con la misma anatomía que Field: etiqueta, ayuda y error enlazados. El teclado y el selector del celular son los del navegador.',
  variantes: [
    {
      nombre: 'Por defecto',
      descripcion: 'Opciones por la prop `opciones`.',
      render: () => (
        <div className={styles.columna}>
          <Select etiqueta="Provincia" opciones={provincias} defaultValue="SF" />
        </div>
      ),
    },
    {
      nombre: 'Con las opciones de un enum',
      descripcion:
        '`opciones(TipoColectivo)` de lib/enums.js se pasa tal cual: la forma es { valor, rotulo }. También vale { valor, etiqueta }.',
      render: () => (
        <div className={styles.columna}>
          <Select
            etiqueta="Tipo de colectivo"
            placeholder="Elegí el tipo"
            opciones={opciones(TipoColectivo)}
          />
        </div>
      ),
    },
    {
      nombre: 'Con texto inicial',
      descripcion: 'Con `placeholder` arranca sin elegir. No reemplaza a la etiqueta.',
      render: () => (
        <div className={styles.columna}>
          <Select etiqueta="Provincia" placeholder="Elegí una provincia" opciones={provincias} />
        </div>
      ),
    },
    {
      nombre: 'Con ayuda',
      render: () => (
        <div className={styles.columna}>
          <Select
            etiqueta="Medio preferido"
            opcional
            placeholder="Sin preferencia"
            ayuda="Queda guardado como preferencia de tu cuenta."
          >
            <option value="EMAIL">Email</option>
            <option value="WHATSAPP">WhatsApp</option>
            <option value="SMS">SMS</option>
          </Select>
        </div>
      ),
    },
    {
      nombre: 'Obligatorio',
      descripcion: 'Con `required` la etiqueta dice «(obligatorio)» y la primera opción no vale.',
      render: () => (
        <div className={styles.columna}>
          <Select
            etiqueta="Provincia"
            required
            placeholder="Elegí una provincia"
            opciones={provincias}
          />
        </div>
      ),
    },
    {
      nombre: 'Con error',
      descripcion:
        'Borde y fondo de error, y el mensaje con «✕» y «Error». El select queda aria-invalid.',
      render: () => (
        <div className={styles.columna}>
          <Select
            etiqueta="Provincia"
            required
            placeholder="Elegí una provincia"
            opciones={provincias}
            ayuda="Es donde queda el colectivo."
            error="Elegí una provincia para seguir."
          />
        </div>
      ),
    },
    {
      nombre: 'Deshabilitado',
      descripcion: 'Por ejemplo, la localidad hasta que se elige la provincia.',
      render: () => (
        <div className={styles.columna}>
          <Select
            etiqueta="Localidad"
            disabled
            placeholder="Primero elegí una provincia"
            ayuda="Cuando elijas la provincia se cargan las localidades."
          />
        </div>
      ),
    },
    {
      nombre: 'Opciones agrupadas y deshabilitadas',
      descripcion: 'Con `children` valen <option> y <optgroup>; con `opciones`, `deshabilitada`.',
      render: () => (
        <div className={styles.columna}>
          <Select etiqueta="Perfil" placeholder="Elegí un perfil">
            <optgroup label="Desarrollo">
              <option value="front">Frontend</option>
              <option value="back">Back-end</option>
            </optgroup>
            <optgroup label="Otros">
              <option value="datos">Datos</option>
              <option value="qa" disabled>
                QA (sin lugares)
              </option>
            </optgroup>
          </Select>
        </div>
      ),
    },
    {
      nombre: 'Controlado',
      render: () => <SelectControlado />,
    },
    {
      nombre: 'Textos largos',
      descripcion: 'Etiqueta, opciones y ayuda largas no desbordan a 320 px.',
      render: () => (
        <div className={styles.columna}>
          <Select
            etiqueta="Provincia donde el colectivo desarrolla la mayor parte de sus actividades"
            ayuda="Elegí la provincia de la sede principal; si trabajan en varias, la que concentra más actividad."
            opciones={[
              {
                valor: 'x',
                rotulo:
                  'Isla Grande de Tierra del Fuego, Antártida e Islas del Atlántico Sur, Argentina',
              },
            ]}
          />
        </div>
      ),
    },
  ],
};
