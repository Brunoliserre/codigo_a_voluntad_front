import { z } from 'zod';
import { numero } from '../../../lib/formato.js';

/**
 * Validación del mensaje (ficha bruno-enviar-mensaje.md, «Validación»). Replica `enviarMensajeSchema` del backend
 * (src/schemas/mensaje-interno.schema.js): `contenido` se recorta y va de 1 a 1.000 caracteres; `proyectoId` es
 * obligatorio y `perfilId`, opcional. Ante la duda manda el backend.
 *
 * En el formulario los dos Select arrancan en '' («sin elegir»): acá '' en el perfil significa «Ninguno en
 * particular» y no se manda.
 */

export const LARGO_MAXIMO = 1000;

export const FRASES_DEL_MENSAJE = Object.freeze({
  sinProyecto: 'Elegí desde qué proyecto le escribís.',
  sinContenido: 'Escribí el mensaje antes de enviarlo.',
  largo: (sobran) =>
    `El mensaje puede tener hasta ${numero(LARGO_MAXIMO)} caracteres. Sacale ${numero(sobran)}.`,
});

/** Lo que cuenta el backend: el texto recortado. */
export const largoDelMensaje = (contenido) => (contenido ?? '').trim().length;

export const esquemaDeMensaje = z.object({
  proyectoId: z.string().min(1, FRASES_DEL_MENSAJE.sinProyecto),
  perfilId: z.string(),
  contenido: z.string().superRefine((valor, contexto) => {
    const largo = largoDelMensaje(valor);
    if (largo === 0) {
      contexto.addIssue({ code: 'custom', message: FRASES_DEL_MENSAJE.sinContenido });
    } else if (largo > LARGO_MAXIMO) {
      contexto.addIssue({
        code: 'custom',
        message: FRASES_DEL_MENSAJE.largo(largo - LARGO_MAXIMO),
      });
    }
  }),
});

export const valoresVacios = () => ({ proyectoId: '', perfilId: '', contenido: '' });

/** El cuerpo de POST /colaboradoras/:id/mensajes a partir de lo validado. */
export const cuerpoDelMensaje = ({ proyectoId, perfilId, contenido }) => ({
  proyectoId,
  perfilId: perfilId || undefined,
  contenido: contenido.trim(),
});

/**
 * Los valores con que arranca el formulario: el borrador (si hay) depurado contra los proyectos activos de hoy, y si
 * hay un solo proyecto, viene elegido (ficha, «Recorrido»). Un proyecto o un perfil del borrador que ya no están (el
 * proyecto se finalizó, el perfil se quitó) vuelven a «sin elegir»; el texto se conserva.
 *
 * @param {{ proyectoId?: string, perfilId?: string, contenido?: string } | null} borrador
 * @param {{ id: string, perfiles: { id: string }[] }[]} proyectos los activos del colectivo
 */
export function valoresIniciales(borrador, proyectos) {
  const base = { ...valoresVacios(), ...(borrador ?? {}) };
  const proyecto = proyectos.find((p) => p.id === base.proyectoId);
  if (!proyecto) {
    return {
      ...base,
      proyectoId: proyectos.length === 1 ? proyectos[0].id : '',
      perfilId: '',
    };
  }
  const perfilValido = proyecto.perfiles.some((perfil) => perfil.id === base.perfilId);
  return { ...base, perfilId: perfilValido ? base.perfilId : '' };
}
