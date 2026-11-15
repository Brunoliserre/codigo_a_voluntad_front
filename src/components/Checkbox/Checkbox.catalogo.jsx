import { useState } from 'react';
import Checkbox from './Checkbox.jsx';
import styles from './Checkbox.catalogo.module.css';

/** Una casilla controlada con un error que se va al marcarla, como el «aceptar» de un formulario. */
function AceptarConError() {
  const [marcada, setMarcada] = useState(false);

  return (
    <Checkbox
      etiqueta="Acepto que el colectivo vea mis habilidades"
      required
      checked={marcada}
      onChange={(evento) => setMarcada(evento.target.checked)}
      error={marcada ? undefined : 'Marcá la casilla para poder seguir.'}
    />
  );
}

export default {
  titulo: 'Checkbox',
  grupo: 'Componentes',
  descripcion:
    '<input type="checkbox"> nativo con etiqueta clickeable, ayuda y error. La fila entera mide 44 px o más. Es el «Postularme de forma anónima» (D5, D8).',
  variantes: [
    {
      nombre: 'Por defecto',
      descripcion: 'Tocá el texto o la casilla; con el teclado, Espacio.',
      render: () => (
        <div className={styles.columna}>
          <Checkbox etiqueta="Postularme de forma anónima" />
        </div>
      ),
    },
    {
      nombre: 'Con ayuda: postulación anónima',
      descripcion: 'El caso de la pantalla de postulación (D5, D8).',
      render: () => (
        <div className={styles.columna}>
          <Checkbox
            etiqueta="Postularme de forma anónima"
            ayuda="Es opcional. Si la elegís, el colectivo no ve tu nombre hasta que te acepte y, si te aceptan, en la página pública del proyecto aparecés como «Persona anónima». Tus habilidades las ve igual."
          />
        </div>
      ),
    },
    {
      nombre: 'Marcada',
      render: () => (
        <div className={styles.columna}>
          <Checkbox
            etiqueta="Quiero recibir mensajes de los colectivos en la plataforma"
            defaultChecked
          />
        </div>
      ),
    },
    {
      nombre: 'Obligatoria y opcional',
      descripcion: '«(obligatorio)» y «(opcional)» van en la etiqueta, en palabras.',
      render: () => (
        <div className={styles.columna}>
          <Checkbox etiqueta="Acepto que el colectivo vea mis habilidades" required />
          <Checkbox
            etiqueta="Prefiero que los avisos también lleguen a mis medios de contacto"
            opcional
          />
        </div>
      ),
    },
    {
      nombre: 'Con error',
      descripcion:
        'Fila con contorno, y el mensaje con «✕» y «Error». Marcá la casilla y el error se va.',
      render: () => (
        <div className={styles.columna}>
          <AceptarConError />
        </div>
      ),
    },
    {
      nombre: 'Deshabilitada',
      render: () => (
        <div className={styles.columna}>
          <Checkbox
            etiqueta="Postularme de forma anónima"
            disabled
            ayuda="Ya te postulaste a este perfil."
          />
          <Checkbox etiqueta="Opción marcada y no editable" disabled defaultChecked />
        </div>
      ),
    },
    {
      nombre: 'Grupo de casillas',
      descripcion:
        'Un <fieldset> con su <legend> y las casillas en columnas que se acomodan al ancho.',
      render: () => (
        <fieldset className={styles.grupo}>
          <legend>Habilidades</legend>
          <div className={styles.opciones}>
            <Checkbox etiqueta="Frontend" name="habilidades" value="front" />
            <Checkbox etiqueta="Back-end" name="habilidades" value="back" />
            <Checkbox etiqueta="Datos" name="habilidades" value="datos" />
            <Checkbox etiqueta="Diseño" name="habilidades" value="diseno" />
          </div>
        </fieldset>
      ),
    },
    {
      nombre: 'Texto largo',
      descripcion: 'La casilla queda alineada con la primera línea y nada desborda a 320 px.',
      render: () => (
        <div className={styles.columna}>
          <Checkbox
            etiqueta="Quiero que el colectivo pueda escribirme dentro de la plataforma cuando mi postulación avance, y también que se muestre el nombre completo de mi organización"
            ayuda="SupercalifragilisticoespialidosoparaprobarqueunapalabramuylargaNoDesborde."
          />
        </div>
      ),
    },
  ],
};
