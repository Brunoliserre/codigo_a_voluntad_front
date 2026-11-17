import { useId } from 'react';
import { useContactoDeColaboradora } from '../../../api/colaboradoras.js';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import Skeleton from '../../../components/Skeleton/Skeleton.jsx';
import { enlaceDeContacto, preferidoPrimero } from '../../../lib/contacto.js';
import { TipoMedioDeContacto, rotulo } from '../../../lib/enums.js';
import AvisoDeContacto from './AvisoDeContacto.jsx';
import styles from './Contacto.module.css';

/**
 * El contacto de una persona del equipo (ficha de contacto restringido): una `<dl>` con el medio preferido primero
 * («Prefiere este medio», en texto) y los enlaces armados con la misma regla que PostulanteCard (src/lib/contacto.js):
 * el email es el enlace, y WhatsApp y SMS abren la app con el número al lado, para copiarlo.
 *
 * Pide GET /colaboradoras/:id/contacto. Cargando: dos renglones; sin medios, lo dice; si falla, falla solo este
 * bloque (AvisoDeContacto, decisión 53) y el resto del equipo se sigue viendo. El contacto vive solo en la caché de
 * consultas: nunca en el almacenamiento del navegador ni en la URL.
 *
 * @param {object} props
 * @param {string} props.colaboradoraId
 * @param {string} props.nombre Para el título y los nombres de los enlaces.
 * @param {number} [props.nivel] Nivel del título en la app. Por defecto, 4.
 * @param {() => void} props.onRecargar «Volver a cargar el equipo».
 */
export default function BloqueDeContacto({ colaboradoraId, nombre, nivel = 4, onRecargar }) {
  const idTitulo = useId();
  const contacto = useContactoDeColaboradora(colaboradoraId);

  if (contacto.error) {
    return (
      <AvisoDeContacto
        error={contacto.error}
        onReintentar={() => contacto.refetch()}
        reintentando={contacto.isFetching}
        onRecargar={onRecargar}
        textoRecargar="Volver a cargar el equipo"
      />
    );
  }

  const datos = contacto.data;
  const medios = datos ? preferidoPrimero(datos.mediosDeContacto ?? [], datos.medioPreferido) : [];
  const conTelefono = medios.some((m) => m.tipo !== TipoMedioDeContacto.EMAIL);

  return (
    <section className={styles.contacto} aria-labelledby={idTitulo}>
      <Encabezado nivel={nivel} id={idTitulo} className={styles.titulo}>
        Contacto de {nombre}
      </Encabezado>
      <Skeleton
        cargando={contacto.isPending}
        etiqueta={`Cargando el contacto de ${nombre}…`}
        forma="lineas"
        cantidad={2}
      >
        {medios.length === 0 ? (
          <p className={styles.nota}>{nombre} todavía no cargó medios de contacto.</p>
        ) : (
          <>
            <dl className={styles.medios}>
              {medios.map((medio) => {
                const enlace = enlaceDeContacto(medio, nombre);
                return (
                  <div key={`${medio.tipo}-${medio.valor}`} className={styles.medio}>
                    <dt>{rotulo(TipoMedioDeContacto, medio.tipo)}</dt>
                    <dd>
                      {enlace ? (
                        <a href={enlace.href} aria-label={enlace.nombre}>
                          {enlace.texto}
                        </a>
                      ) : (
                        medio.valor
                      )}
                      {enlace?.numeroAparte ? <span> {medio.valor}</span> : null}
                      {medio.tipo === datos.medioPreferido ? (
                        <span className={styles.preferido}> · Prefiere este medio</span>
                      ) : null}
                    </dd>
                  </div>
                );
              })}
            </dl>
            <p className={styles.nota}>
              Usalo solo para coordinar el trabajo en este proyecto.
              {conTelefono ? ' Si el enlace no abre, copiá el número.' : ''}
            </p>
          </>
        )}
      </Skeleton>
    </section>
  );
}
