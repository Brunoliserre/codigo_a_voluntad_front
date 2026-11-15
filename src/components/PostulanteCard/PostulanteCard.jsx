import { useId } from 'react';
import { Link } from 'react-router-dom';
import Button from '../Button/Button.jsx';
import StatusPill from '../StatusPill/StatusPill.jsx';
import { EstadoColaboracion, TipoMedioDeContacto, rotulo, tono } from '../../lib/enums.js';
import { fechaCorta } from '../../lib/formato.js';
import { nombreAnonima, nombrePostulacion } from './nombreAnonima.js';
import styles from './PostulanteCard.module.css';

const NIVELES = [3, 4, 5];

// Cómo se ofrece cada medio (decisión 33, 14/11). EMAIL: la dirección es el enlace. WhatsApp y SMS: un enlace que
// dice qué hace («Abrir WhatsApp», «Mandar un SMS») y el número al lado como texto común, para poder copiarlo si
// el enlace no abre la app. Devuelve { href, texto, numeroAparte } o null si no hay enlace posible (el valor se ve como texto).
const enlaceDeContacto = (medio) => {
  const valor = medio.valor ?? '';
  if (medio.tipo === TipoMedioDeContacto.EMAIL) {
    return { href: `mailto:${valor}`, texto: valor, numeroAparte: false };
  }
  if (medio.tipo === TipoMedioDeContacto.WHATSAPP) {
    // wa.me pide solo dígitos: sin «+», espacios ni guiones.
    const digitos = valor.replace(/\D/g, '');
    return digitos
      ? { href: `https://wa.me/${digitos}`, texto: 'Abrir WhatsApp', numeroAparte: true }
      : null;
  }
  if (medio.tipo === TipoMedioDeContacto.SMS) {
    const numero = valor.replace(/[^\d+]/g, '');
    return numero ? { href: `sms:${numero}`, texto: 'Mandar un SMS', numeroAparte: true } : null;
  }
  return null;
};

/**
 * Tarjeta de una postulación, vista por el colectivo dueño del proyecto (Postulaciones recibidas, N-005).
 * Patrón Card + acciones (lineamientos, sección 3).
 *
 * Quién se postuló (D5, D6, D7). La persona elige al postularse si es anónima (casilla, D5):
 * - No anónima: el nombre es un enlace al perfil público (/colaboradoras/:id), ya en la postulación pendiente.
 *   (Hoy el backend oculta la identidad de toda pendiente; mostrarla en las no anónimas es la dependencia nueva
 *   «identidad de la pendiente no anónima». Mientras llegue `colaboradora` null no hay nombre que mostrar y la
 *   tarjeta dice «Postulación N», con el número de `numeroAnonima`, sin la palabra «anónima». Ese rótulo es decisión
 *   de Nico del 14/11 (decisión 27), no una propuesta.)
 * - Anónima pendiente: «Postulación anónima N», sin nombre ni enlace, aunque el DTO trajera `colaboradora`: la
 *   tarjeta no lo muestra, así un cambio del backend para las no anónimas no filtra el nombre de una anónima.
 *   N es la numeración propia de cada perfil (decisión 34, ver nombreAnonima.js); las que tienen nombre no llevan.
 * - Anónima ya aceptada: el colectivo dueño ve el nombre (el backend lo devuelve en `colaboradora`) y una nota
 *   dice que en la página pública aparece como «Persona anónima».
 * - El contacto se muestra solo si la postulación está ACEPTADA y la pantalla pasa `contacto`.
 *
 * Acciones: solo con la postulación PENDIENTE y si la pantalla pasa los callbacks. La tarjeta no decide nada ni
 * abre diálogos: «Aceptar» llama a `onAceptar` y «Rechazar» a `onRechazar`. Cómo las usa la pantalla (decisión 12
 * de la maqueta, confirmada el 14/11): «Aceptar» es directo, sin diálogo: llama a la API y avisa con un toast;
 * «Rechazar» confirma antes con ConfirmDialog. «Aceptar» va con la variante principal (verde, decisión 24) y
 * «Rechazar» con contorno. Los dos dicen a quién: «Aceptar a Ana», «Rechazar postulación anónima 1».
 *
 * Props
 * - `postulacion` (obligatorio) el DTO de GET /api/proyectos/:id/postulaciones (colaboracionParaElColectivoDTO en
 *                 src/mocks/serializadores.js): id, estado, anonima, fechaPostulacion, fechaInicio,
 *                 perfil { descripcion }, colaboradora { id, nombreVisible } | null,
 *                 postulante { habilidades, presentacion }.
 * - `numeroAnonima` el N de «Postulación anónima N». Lo calcula la pantalla: numeración propia de cada perfil,
 *                 por orden de llegada (decisiones 34 y 17). Solo para las anónimas.
 * - `contacto`    el DTO de GET /api/colaboradoras/:id/contacto ({ medioPreferido, mediosDeContacto }). Solo se
 *                 muestra con la postulación aceptada.
 * - `onAceptar(postulacion)`, `onRechazar(postulacion)` callbacks de las acciones. Sin callback no hay botón.
 * - `motivoSinAceptar` texto que explica por qué no se puede aceptar (cupo completo, decisión 20). Con él,
 *                 «Aceptar» queda con aria-disabled, sigue alcanzable con Tab y la nota se lee junto al botón.
 * - `accionEnCurso` 'aceptar' | 'rechazar' | null: muestra el botón ocupado mientras la API responde y deja el
 *                 otro con aria-disabled (sigue con foco, no llama a su callback): no se acepta y rechaza a la vez.
 * - `nivelTitulo` 3 | 4 (por defecto) | 5.
 * - `className` y el resto de las props van al <article>.
 */
export default function PostulanteCard({
  postulacion,
  numeroAnonima,
  contacto,
  onAceptar,
  onRechazar,
  motivoSinAceptar,
  accionEnCurso = null,
  nivelTitulo = 4,
  className,
  ...rest
}) {
  const idBase = useId();
  const idTitulo = `${idBase}-titulo`;
  const idMotivo = `${idBase}-motivo`;
  const Titulo = `h${NIVELES.includes(nivelTitulo) ? nivelTitulo : 4}`;

  const { estado, colaboradora, anonima, perfil, postulante } = postulacion;
  const pendiente = estado === EstadoColaboracion.PENDIENTE;
  const aceptada = estado === EstadoColaboracion.ACEPTADA;
  // D6: una anónima pendiente nunca muestra el nombre, aunque el DTO lo traiga.
  const nombre = anonima && pendiente ? null : (colaboradora?.nombreVisible ?? null);
  // Una no anónima sin nombre (hoy el backend oculta toda pendiente) no se rotula «anónima»: sería falso.
  const quien =
    nombre ?? (anonima ? nombreAnonima(numeroAnonima) : nombrePostulacion(numeroAnonima));
  const textoAceptar = nombre ? `Aceptar a ${nombre}` : `Aceptar ${quien.toLowerCase()}`;
  const textoRechazar = nombre ? `Rechazar a ${nombre}` : `Rechazar ${quien.toLowerCase()}`;
  const textoAceptando = textoAceptar.replace(/^Aceptar/, 'Aceptando') + '…';
  const textoRechazando = textoRechazar.replace(/^Rechazar/, 'Rechazando') + '…';
  const habilidades = postulante?.habilidades ?? [];
  const presentacion = postulante?.presentacion?.trim();
  const conAcciones = pendiente && (onAceptar || onRechazar);

  const clases = [styles.tarjeta, styles[estado?.toLowerCase()], className]
    .filter(Boolean)
    .join(' ');

  return (
    <article {...rest} className={clases} aria-labelledby={idTitulo} data-estado={estado}>
      <div className={styles.cabeza}>
        <Titulo id={idTitulo} className={styles.nombre}>
          {nombre ? (
            <Link to={`/colaboradoras/${colaboradora.id}`} className={styles.enlace}>
              {nombre}
            </Link>
          ) : (
            quien
          )}
        </Titulo>
        <StatusPill
          texto={rotulo(EstadoColaboracion, estado)}
          tono={tono(EstadoColaboracion, estado)}
        />
      </div>

      <p className={styles.meta}>
        {perfil?.descripcion ? <span>{perfil.descripcion}</span> : null}
        {aceptada && postulacion.fechaInicio ? (
          <span>En el equipo desde el {fechaCorta(postulacion.fechaInicio)}</span>
        ) : postulacion.fechaPostulacion ? (
          <span>Se postuló el {fechaCorta(postulacion.fechaPostulacion)}</span>
        ) : null}
      </p>

      {anonima && nombre ? (
        <p className={styles.nota}>
          Se postuló de forma anónima. Su nombre lo ve solo tu colectivo; en la página pública del
          proyecto aparece como «Persona anónima».
        </p>
      ) : null}

      {habilidades.length > 0 ? (
        <ul className={styles.habilidades} aria-label={`Habilidades de ${quien}`}>
          {habilidades.map((habilidad) => (
            <li key={habilidad.id} className={styles.habilidad}>
              {habilidad.titulo}
            </li>
          ))}
        </ul>
      ) : null}

      {presentacion ? (
        <blockquote className={styles.presentacion}>
          <p>{presentacion}</p>
        </blockquote>
      ) : (
        <p className={styles.meta}>No escribió una presentación.</p>
      )}

      {aceptada && contacto ? (
        <div className={styles.contacto}>
          <p className={styles.contactoTitulo}>Contacto</p>
          {contacto.mediosDeContacto?.length ? (
            <ul className={styles.medios}>
              {contacto.mediosDeContacto.map((medio) => {
                const enlace = enlaceDeContacto(medio);
                const preferido = medio.tipo === contacto.medioPreferido;
                return (
                  <li key={`${medio.tipo}-${medio.valor}`}>
                    {rotulo(TipoMedioDeContacto, medio.tipo)}:{' '}
                    {enlace ? <a href={enlace.href}>{enlace.texto}</a> : medio.valor}
                    {enlace?.numeroAparte ? (
                      <>
                        {' '}
                        <span>{medio.valor}</span>
                      </>
                    ) : null}
                    {preferido ? ' · Prefiere este medio' : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={styles.meta}>No cargó medios de contacto.</p>
          )}
        </div>
      ) : null}

      {conAcciones ? (
        <div className={styles.acciones}>
          {onAceptar ? (
            <Button
              variante="principal"
              tamano="chico"
              aria-disabled={motivoSinAceptar || accionEnCurso === 'rechazar' ? 'true' : undefined}
              aria-describedby={motivoSinAceptar ? idMotivo : undefined}
              cargando={accionEnCurso === 'aceptar'}
              textoCargando={textoAceptando}
              onClick={() => onAceptar(postulacion)}
            >
              {textoAceptar}
            </Button>
          ) : null}
          {onRechazar ? (
            <Button
              variante="contorno"
              tamano="chico"
              aria-disabled={accionEnCurso === 'aceptar' ? 'true' : undefined}
              cargando={accionEnCurso === 'rechazar'}
              textoCargando={textoRechazando}
              onClick={() => onRechazar(postulacion)}
            >
              {textoRechazar}
            </Button>
          ) : null}
          {motivoSinAceptar && onAceptar ? (
            <p id={idMotivo} className={styles.motivo}>
              {motivoSinAceptar}
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
