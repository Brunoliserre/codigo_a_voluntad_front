import { useId, useRef, useState } from 'react';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx';
import Disclosure from '../../components/Disclosure/Disclosure.jsx';
import Field from '../../components/Field/Field.jsx';
import { FRASES } from '../../lib/errores.js';

/**
 * El diálogo de la baja, el mismo de los dos lados (ficha de equipo y bajas): el colectivo desasocia a alguien en
 * Equipo y contactos y la persona se da de baja en Mis colaboraciones. Cambian los textos; el comportamiento es uno:
 *
 * - ConfirmDialog (D18): foco inicial en la opción segura, Esc cierra, tocar afuera no.
 * - El motivo es opcional y va dentro de un Disclosure «Agregar un motivo», cerrado al abrir (decisión 56). Al
 *   abrirlo, el foco va al campo. Plegarlo no descarta lo escrito; cerrar el diálogo sí (vuelve a abrirse limpio).
 *   Un motivo de solo espacios no se manda.
 * - Error al confirmar: queda adentro del diálogo. Un 409 (la otra parte ya dio la baja, o el proyecto se finalizó)
 *   saca el botón de baja y deja «Volver a la lista», que cierra y vuelve a pedir la lista. Un corte deja volver a
 *   intentar y cambia la opción segura por el texto de `textoRecargar`, que también vuelve a pedir la lista.
 *
 * @param {object} props
 * @param {boolean} props.abierto
 * @param {() => void} props.onCerrar Se cerró. `recargar` dice si hay que volver a pedir la lista (409 o corte).
 * @param {(motivo: string) => Promise<unknown>} props.onConfirmar La baja. Si rechaza, el diálogo queda abierto.
 * @param {string} props.titulo «¿Desasociar a Federico Paz de «Turnos»?»
 * @param {string} props.descripcion Las consecuencias, enteras: se leen al abrir.
 * @param {string} props.ayudaMotivo Quién lee el motivo: «Lo lee la persona. No se publica.»
 * @param {string} props.textoCancelar La opción segura: «Mantener en el equipo».
 * @param {string} props.textoConfirmar «Desasociar a Federico Paz».
 * @param {string} props.textoConfirmando «Desasociando…».
 * @param {string} props.textoRecargar «Volver a cargar el equipo».
 * @param {import('react').RefObject<HTMLElement>} [props.focoAlCerrar] Adónde va el foco si el botón ya no existe.
 */
export default function DialogoDeBaja({
  abierto,
  onCerrar,
  onConfirmar,
  titulo,
  descripcion,
  ayudaMotivo,
  textoCancelar,
  textoConfirmar,
  textoConfirmando,
  textoRecargar,
  focoAlCerrar,
}) {
  const idMotivo = useId();
  const campo = useRef(null);
  const [motivo, setMotivo] = useState('');
  const [fallo, setFallo] = useState(null);

  async function confirmar() {
    setFallo(null);
    try {
      await onConfirmar(motivo.trim());
    } catch (error) {
      setFallo({
        frase: error?.frase ?? FRASES.INESPERADO,
        conflicto: error?.status === 409,
        corte: Boolean(error?.sinRespuesta),
      });
      throw error;
    }
  }

  return (
    <ConfirmDialog
      abierto={abierto}
      onAbiertoChange={(siguiente) => {
        if (siguiente) return;
        const recargar = Boolean(fallo?.conflicto || fallo?.corte);
        // Al cerrarse se descarta lo escrito: vuelve a abrirse limpio
        setMotivo('');
        setFallo(null);
        onCerrar({ recargar });
      }}
      titulo={titulo}
      descripcion={descripcion}
      textoCancelar={
        fallo?.conflicto ? 'Volver a la lista' : fallo?.corte ? textoRecargar : textoCancelar
      }
      textoConfirmar={textoConfirmar}
      textoConfirmando={textoConfirmando}
      peligro
      onConfirmar={confirmar}
      error={fallo?.frase}
      sinConfirmar={Boolean(fallo?.conflicto)}
      focoAlCerrar={focoAlCerrar}
    >
      {fallo?.conflicto ? null : (
        <Disclosure
          titulo="Agregar un motivo"
          onToggle={(abierta) => {
            if (abierta) campo.current?.focus();
          }}
        >
          <Field
            ref={campo}
            id={idMotivo}
            etiqueta="Motivo"
            opcional
            multilinea
            rows={3}
            ayuda={ayudaMotivo}
            value={motivo}
            onChange={(evento) => setMotivo(evento.target.value)}
          />
        </Disclosure>
      )}
    </ConfirmDialog>
  );
}
