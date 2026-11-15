import { useId } from 'react';
import { Link } from 'react-router-dom';
import Button from '../Button/Button.jsx';
import StatusPill from '../StatusPill/StatusPill.jsx';
import {
  EstadoColaboracion,
  TipoMedioDeContacto,
  rotulo,
  rotuloDeColaboracion,
  tonoDeColaboracion,
} from '../../lib/enums.js';
import { fechaCorta } from '../../lib/formato.js';
import { nombreAnonima, nombrePostulacion } from './nombreAnonima.js';
import styles from './PostulanteCard.module.css';

const NIVELES = [3, 4, 5];

// El email llega tal cual lo cargó la persona y el backend no valida su formato (decisión 33). Solo se arma el
// enlace si tiene una sola «@» con algo de cada lado y sin espacios, y cada parte va codificada: así un valor como
// «x@y.com?bcc=otro@z.com» no agrega destinatarios ni texto al correo. Si no pasa, se muestra como texto.
const hrefDeEmail = (valor) => {
  const partes = valor.split('@');
  if (partes.length !== 2 || !partes[0] || !partes[1] || /\s/.test(valor)) return null;
  return `mailto:${partes.map(encodeURIComponent).join('@')}`;
};

// Cómo se ofrece cada medio (decisión 33, 14/11). EMAIL: la dirección es el enlace, con el nombre completo
// «Escribir a ‹nombre› por email: ‹valor›» (ficha de contacto restringido). WhatsApp y SMS: un enlace que dice qué
// hace («Abrir WhatsApp», «Mandar un SMS») y el número al lado como texto común, para poder copiarlo si el enlace
// no abre la app. Devuelve { href, texto, nombre, numeroAparte } o null si no hay enlace posible (el valor se ve
// como texto). `nombre` es el nombre accesible cuando el texto visible no alcanza; contiene el texto visible.
const enlaceDeContacto = (medio, quien) => {
  const valor = medio.valor ?? '';
  if (medio.tipo === TipoMedioDeContacto.EMAIL) {
    const href = hrefDeEmail(valor);
    return href
      ? {
          href,
          texto: valor,
          nombre: `Escribir a ${quien} por email: ${valor}`,
          numeroAparte: false,
        }
      : null;
  }
  if (medio.tipo === TipoMedioDeContacto.WHATSAPP) {
    // wa.me pide solo dígitos: sin «+», espacios ni guiones.
    const digitos = valor.replace(/\D/g, '');
    return digitos
      ? {
          href: `https://wa.me/${digitos}`,
          texto: 'Abrir WhatsApp',
          nombre: `Abrir WhatsApp para escribirle a ${quien} (abre otra app o sitio)`,
          numeroAparte: true,
        }
      : null;
  }
  if (medio.tipo === TipoMedioDeContacto.SMS) {
    const numero = valor.replace(/[^\d+]/g, '');
    return numero
      ? {
          href: `sms:${numero}`,
          texto: 'Mandar un SMS',
          nombre: `Mandar un SMS a ${quien}`,
          numeroAparte: true,
        }
      : null;
  }
  return null;
};

// El medio preferido va primero (ficha de contacto restringido); los demás, en el orden de la API.
const preferidoPrimero = (medios, preferido) => [
  ...medios.filter((medio) => medio.tipo === preferido),
  ...medios.filter((medio) => medio.tipo !== preferido),
];

// Lo que sigue al verbo en el nombre accesible de los botones (decisión 41, 14/11):
// «la postulación de Ana Pérez a Back-end», «la postulación anónima 2 a Diseño», «la postulación 3 a Back-end».
// Va en el aria-label del botón (empieza con el texto visible, así la orden por voz «Aceptar» lo encuentra) y,
// oculto a la vista, en el aviso del botón ocupado.
const deQuien = ({ nombre, anonima, numero, perfil }) => {
  const postulacion = nombre
    ? `la postulación de ${nombre}`
    : `la postulación${anonima ? ' anónima' : ''}${numero ? ` ${numero}` : ''}`;
  return `${postulacion}${perfil ? ` a ${perfil}` : ''}`;
};

/**
 * Tarjeta de una postulación, vista por el colectivo dueño del proyecto (Postulaciones recibidas, N-005).
 * Patrón Card + acciones (lineamientos, sección 3). Postulaciones recibidas la usa tal cual (decisión 41, 14/11).
 *
 * Quién se postuló (D5, D6, D7). La persona elige al postularse si es anónima (casilla, D5):
 * - No anónima: el nombre es un enlace al perfil público (/colaboradoras/:id), ya en la postulación pendiente.
 *   (Hoy el backend oculta la identidad de toda pendiente; mostrarla en las no anónimas es la dependencia nueva
 *   «identidad de la pendiente no anónima». Mientras llegue `colaboradora` null no hay nombre que mostrar y la
 *   tarjeta dice «Postulación N», sin la palabra «anónima». Ese rótulo es decisión de Nico del 14/11 (decisión
 *   27), no una propuesta.)
 * - Anónima pendiente: «Postulación anónima N», sin nombre ni enlace, aunque el DTO trajera `colaboradora`: la
 *   tarjeta no lo muestra, así un cambio del backend para las no anónimas no filtra el nombre de una anónima.
 * - Anónima ya aceptada: el colectivo dueño ve el nombre (el backend lo devuelve en `colaboradora`) y una nota
 *   dice que en la página pública aparece como «Persona anónima».
 * - El contacto se muestra solo si la postulación está ACEPTADA y la pantalla pasa `contacto`: un bloque con su
 *   título «Contacto de ‹nombre›», el medio preferido primero y el enlace de email con nombre completo
 *   («Escribir a ‹nombre› por email: ‹valor›»). La `<dl>` de la ficha de contacto restringido es para Equipo y
 *   Mi perfil; acá va este bloque.
 *
 * Estado: la píldora sale de `rotuloDeColaboracion(estado, bajaPor)` de lib/enums.js (decisión 38): «Retirada»,
 * «Dada de baja», «Cerrada al finalizar el proyecto», «Finalizó con el proyecto», y el resto como en EstadoColaboracion.
 *
 * Acciones: solo con la postulación PENDIENTE y si la pantalla pasa los callbacks. La tarjeta no decide nada ni
 * abre diálogos: «Aceptar» llama a `onAceptar` y «Rechazar» a `onRechazar`. Cómo las usa la pantalla (decisión 12
 * de la maqueta, confirmada el 14/11): «Aceptar» es directo, sin diálogo: llama a la API y avisa con un toast;
 * «Rechazar» confirma antes con ConfirmDialog. «Aceptar» va con la variante principal (verde, decisión 24) y
 * «Rechazar» con contorno. Se ven cortos («Aceptar», «Rechazar», «Aceptando…»), pero su nombre accesible
 * (aria-label, que empieza con el texto visible) y el aviso del botón ocupado dicen a quién y a qué perfil
 * (decisión 41): «Aceptar la postulación de Ana Pérez a Back-end», «Rechazar la postulación
 * anónima 2 a Diseño UX/UI», «Aceptar la postulación 3 a Back-end», «Aceptando la postulación de Ana Pérez a
 * Back-end…».
 *
 * Foco: el título de la tarjeta tiene tabIndex -1, para que la pantalla le pase el foco después de aceptar o
 * rechazar (por ejemplo, a la tarjeta en «Recién resueltas», decisión 39). La pantalla lo alcanza con `tituloRef`:
 *   const titulos = useRef(new Map());
 *   <PostulanteCard tituloRef={(el) => titulos.current.set(p.id, el)} … />
 *   titulos.current.get(p.id)?.focus();
 *
 * Props
 * - `postulacion` (obligatorio) el DTO de GET /api/proyectos/:id/postulaciones (colaboracionParaElColectivoDTO en
 *                 src/mocks/serializadores.js): id, estado, bajaPor, anonima, fechaPostulacion, fechaInicio,
 *                 perfil { descripcion }, colaboradora { id, nombreVisible } | null,
 *                 postulante { habilidades, presentacion }.
 * - `numero`      el N de «Postulación anónima N» y de «Postulación N». Lo calcula la pantalla: la numeración es
 *                 propia de cada perfil (1, 2, 3 dentro de Back-end; 1, 2 dentro de Diseño), por orden de llegada
 *                 (decisión 17), se fija al cargar y no se renumera, y cuenta todas las postulaciones sin
 *                 nombre de ese perfil, anónimas y no anónimas sin `colaboradora` (backend de hoy), en una
 *                 sola serie: así ningún par de tarjetas del mismo perfil se llama igual. Las que tienen nombre no llevan número ni se cuentan.
 * - `numeroAnonima` nombre viejo de `numero`; se acepta por compatibilidad (si llegan los dos, manda `numero`).
 * - `contacto`    el DTO de GET /api/colaboradoras/:id/contacto ({ medioPreferido, mediosDeContacto }). Solo se
 *                 muestra con la postulación aceptada.
 * - `onAceptar(postulacion)`, `onRechazar(postulacion)` callbacks de las acciones. Sin callback no hay botón.
 * - `motivoSinAceptar` texto que explica por qué no se puede aceptar (cupo completo, decisión 20). Con él,
 *                 «Aceptar» queda con aria-disabled, sigue alcanzable con Tab y la nota se lee junto al botón.
 * - `accionEnCurso` 'aceptar' | 'rechazar' | null: muestra el botón ocupado mientras la API responde y deja el
 *                 otro con aria-disabled (sigue con foco, no llama a su callback) y una nota que dice por qué: no
 *                 se acepta y rechaza a la vez.
 * - `tituloRef`   ref (objeto o función) al título de la tarjeta, para pasarle el foco.
 * - `nivelTitulo` 3 | 4 (por defecto) | 5. El título del contacto va un nivel más abajo.
 * - `className` y el resto de las props van al <article>.
 */
export default function PostulanteCard({
  postulacion,
  numero: numeroPedido,
  numeroAnonima,
  contacto,
  onAceptar,
  onRechazar,
  motivoSinAceptar,
  accionEnCurso = null,
  tituloRef,
  nivelTitulo = 4,
  className,
  ...rest
}) {
  const idBase = useId();
  const idTitulo = `${idBase}-titulo`;
  const idMotivo = `${idBase}-motivo`;
  const idEspera = `${idBase}-espera`;
  const idContacto = `${idBase}-contacto`;
  const nivel = NIVELES.includes(nivelTitulo) ? nivelTitulo : 4;
  const Titulo = `h${nivel}`;
  const TituloContacto = `h${nivel + 1}`;
  const numero = numeroPedido ?? numeroAnonima;

  const { estado, bajaPor, colaboradora, anonima, perfil, postulante } = postulacion;
  const pendiente = estado === EstadoColaboracion.PENDIENTE;
  const aceptada = estado === EstadoColaboracion.ACEPTADA;
  // D6: una anónima pendiente nunca muestra el nombre, aunque el DTO lo traiga.
  const nombre = anonima && pendiente ? null : (colaboradora?.nombreVisible ?? null);
  // Una no anónima sin nombre (hoy el backend oculta toda pendiente) no se rotula «anónima»: sería falso.
  const quien = nombre ?? (anonima ? nombreAnonima(numero) : nombrePostulacion(numero));
  const sufijo = deQuien({ nombre, anonima, numero, perfil: perfil?.descripcion });
  const oculto = <span className="visually-hidden">{` ${sufijo}`}</span>;
  const habilidades = postulante?.habilidades ?? [];
  const presentacion = postulante?.presentacion?.trim();
  const conAcciones = pendiente && (onAceptar || onRechazar);
  const medios = contacto
    ? preferidoPrimero(contacto.mediosDeContacto ?? [], contacto.medioPreferido)
    : [];

  // Nota del botón que queda inactivo mientras la API responde a la otra acción.
  const espera =
    accionEnCurso === 'aceptar' && onRechazar
      ? 'Mientras se acepta esta postulación no se puede rechazar.'
      : accionEnCurso === 'rechazar' && onAceptar
        ? 'Mientras se rechaza esta postulación no se puede aceptar.'
        : null;
  const describeAceptar =
    [motivoSinAceptar && idMotivo, accionEnCurso === 'rechazar' && espera && idEspera]
      .filter(Boolean)
      .join(' ') || undefined;

  const clases = [styles.tarjeta, styles[estado?.toLowerCase()], className]
    .filter(Boolean)
    .join(' ');

  return (
    <article {...rest} className={clases} aria-labelledby={idTitulo} data-estado={estado}>
      <div className={styles.cabeza}>
        <Titulo id={idTitulo} ref={tituloRef} tabIndex={-1} className={styles.nombre}>
          {nombre ? (
            <Link to={`/colaboradoras/${colaboradora.id}`} className={styles.enlace}>
              {nombre}
            </Link>
          ) : (
            quien
          )}
        </Titulo>
        <StatusPill
          texto={rotuloDeColaboracion(estado, bajaPor)}
          tono={tonoDeColaboracion(estado, bajaPor)}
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
        <section className={styles.contacto} aria-labelledby={idContacto}>
          <TituloContacto id={idContacto} className={styles.contactoTitulo}>
            Contacto de {quien}
          </TituloContacto>
          {medios.length ? (
            <ul className={styles.medios}>
              {medios.map((medio) => {
                const enlace = enlaceDeContacto(medio, quien);
                const preferido = medio.tipo === contacto.medioPreferido;
                return (
                  <li key={`${medio.tipo}-${medio.valor}`}>
                    {rotulo(TipoMedioDeContacto, medio.tipo)}:{' '}
                    {enlace ? (
                      <a href={enlace.href} aria-label={enlace.nombre}>
                        {enlace.texto}
                      </a>
                    ) : (
                      medio.valor
                    )}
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
        </section>
      ) : null}

      {conAcciones ? (
        <div className={styles.acciones}>
          {onAceptar ? (
            <Button
              variante="principal"
              tamano="chico"
              aria-disabled={motivoSinAceptar || accionEnCurso === 'rechazar' ? 'true' : undefined}
              aria-describedby={describeAceptar}
              aria-label={
                accionEnCurso === 'aceptar' ? `Aceptando ${sufijo}…` : `Aceptar ${sufijo}`
              }
              cargando={accionEnCurso === 'aceptar'}
              textoCargando={<>Aceptando{oculto}…</>}
              onClick={() => onAceptar(postulacion)}
            >
              Aceptar
            </Button>
          ) : null}
          {onRechazar ? (
            <Button
              variante="contorno"
              tamano="chico"
              aria-disabled={accionEnCurso === 'aceptar' ? 'true' : undefined}
              aria-describedby={accionEnCurso === 'aceptar' && espera ? idEspera : undefined}
              aria-label={
                accionEnCurso === 'rechazar' ? `Rechazando ${sufijo}…` : `Rechazar ${sufijo}`
              }
              cargando={accionEnCurso === 'rechazar'}
              textoCargando={<>Rechazando{oculto}…</>}
              onClick={() => onRechazar(postulacion)}
            >
              Rechazar
            </Button>
          ) : null}
          {motivoSinAceptar && onAceptar ? (
            <p id={idMotivo} className={styles.motivo}>
              {motivoSinAceptar}
            </p>
          ) : null}
          {espera ? (
            <p id={idEspera} className={styles.motivo}>
              {espera}
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
