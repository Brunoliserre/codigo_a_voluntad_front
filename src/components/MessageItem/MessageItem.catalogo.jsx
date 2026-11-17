import { useState } from 'react';
import { ID } from '../../mocks/fixtures/index.js';
import { db } from '../../mocks/estado.js';
import { mensajeDTO } from '../../mocks/serializadores.js';
import MessageItem from './MessageItem.jsx';
import styles from './MessageItem.catalogo.module.css';

// Mensajes tal como los devuelve GET /api/colaboradoras/:id/mensajes (contrato final, X-04), armados con el mismo
// serializador que usan los handlers de MSW.
const mensaje = (id) => mensajeDTO(db.mensajes.find((m) => m.id === id));

const M = ID.mensaje;
const sinLeer = mensaje(M.anaDeComedorSinLeer);
const leido = mensaje(M.anaDeComedorLeido);
const sinPerfil = mensaje(M.anaDeBibliotecasLeido);

const largo = {
  ...mensaje(M.anaDeHuertaSinLeer),
  colectivo: {
    ...mensaje(M.anaDeHuertaSinLeer).colectivo,
    nombre:
      'Red de Huertas Comunitarias, Escuelas Agrotécnicas y Productoras Familiares del Valle de Paravachasca',
  },
  proyecto: {
    ...mensaje(M.anaDeHuertaSinLeer).proyecto,
    titulo:
      'Mapa colaborativo de huertas comunitarias, ferias agroecológicas y puntos de intercambio de semillas',
  },
};

const borrado = { ...leido, colectivo: null, proyecto: null, perfil: null };

/** Como la pantalla: al abrir se marca leído y, si la pantalla lo permite, se puede volver a no leído. */
function Bandeja({ mensajes, conNoLeido = true, abiertoInicial = false, fallaNoLeido = false }) {
  const [lista, setLista] = useState(mensajes);
  const cambiar = (id, leidoNuevo) =>
    setLista((actual) => actual.map((m) => (m.id === id ? { ...m, leido: leidoNuevo } : m)));
  return (
    <ul className={styles.lista}>
      {lista.map((m) => (
        <MessageItem
          key={m.id}
          mensaje={m}
          abiertoInicial={abiertoInicial}
          onAbrir={() => cambiar(m.id, true)}
          onMarcarNoLeido={
            conNoLeido
              ? () => {
                  // Como la pantalla cuando el PATCH falla: no cambia nada y avisa que falló
                  if (fallaNoLeido) return false;
                  cambiar(m.id, false);
                  return true;
                }
              : undefined
          }
        />
      ))}
    </ul>
  );
}

export default {
  titulo: 'MessageItem',
  grupo: 'Componentes',
  descripcion:
    'Mensaje de la bandeja (D29): se expande en el lugar y al abrirlo se marca leído. Sin leer: fondo suave, punto, negrita y «Sin leer» en texto. Varios van en una <ul>.',
  variantes: [
    {
      nombre: 'Sin leer',
      descripcion: 'Al abrirlo, la pantalla lo marca leído: el punto y «Sin leer» se van.',
      render: () => <Bandeja mensajes={[sinLeer]} />,
    },
    {
      nombre: 'Leído',
      render: () => <Bandeja mensajes={[leido]} />,
    },
    {
      nombre: 'Abierto con «Marcar como no leído»',
      descripcion:
        'La acción aparece solo si el mensaje está leído y la pantalla pasa onMarcarNoLeido (N-207). Al tocarla, el mensaje se cierra y el foco vuelve a su fila, que dice «Sin leer».',
      render: () => <Bandeja mensajes={[leido]} abiertoInicial />,
    },
    {
      nombre: 'Falla al marcar como no leído',
      descripcion:
        'onMarcarNoLeido devuelve false: el mensaje sigue leído y abierto, y el foco queda en el botón. El aviso del error lo pone la pantalla (ver Bandeja de mensajes).',
      render: () => <Bandeja mensajes={[leido]} abiertoInicial fallaNoLeido />,
    },
    {
      nombre: 'Abierto sin «Marcar como no leído»',
      descripcion: 'Sin onMarcarNoLeido no hay acción: el componente no la ofrece por su cuenta.',
      render: () => <Bandeja mensajes={[sinPerfil]} conNoLeido={false} abiertoInicial />,
    },
    {
      nombre: 'Colectivo y proyecto borrados',
      descripcion: 'El mensaje sigue en la bandeja, sin enlace a un proyecto que ya no existe.',
      render: () => <Bandeja mensajes={[borrado]} abiertoInicial />,
    },
    {
      nombre: 'Textos muy largos',
      descripcion: 'A 320 px el colectivo y el proyecto se parten en líneas y nada desborda.',
      render: () => <Bandeja mensajes={[largo]} />,
    },
    {
      nombre: 'Bandeja',
      descripcion: 'Leídos y sin leer juntos, como en /mensajes.',
      render: () => (
        <Bandeja
          mensajes={[
            mensaje(M.anaDeHuertaSinLeer),
            sinLeer,
            leido,
            mensaje(M.anaDeBibliotecasLeido),
          ]}
        />
      ),
    },
  ],
};
