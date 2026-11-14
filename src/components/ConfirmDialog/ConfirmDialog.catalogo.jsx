import { useState } from 'react';
import ConfirmDialog from './ConfirmDialog.jsx';
import styles from './ConfirmDialog.module.css';

// Los botones que abren cada muestra usan las clases del diálogo hasta que exista Button (N-103).
function Abrir({ children, peligro = false, ...props }) {
  return (
    <button type="button" className={`${styles.boton} ${peligro ? styles.peligro : ''}`} {...props}>
      {children}
    </button>
  );
}

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));
const fallarEn = (ms) =>
  new Promise((_, rechazar) => setTimeout(() => rechazar(new Error('sin conexión')), ms));

function ConErrorPropio() {
  const [error, setError] = useState(null);
  return (
    <ConfirmDialog
      disparador={<Abrir peligro>Rechazar postulación</Abrir>}
      onAbiertoChange={() => setError(null)}
      titulo="¿Rechazar esta postulación?"
      descripcion="No se puede deshacer: la persona no va a poder volver a postularse a este proyecto."
      textoConfirmar="Sí, rechazar"
      textoConfirmando="Rechazando…"
      peligro
      error={error}
      onConfirmar={async () => {
        await esperar(800);
        setError(
          'No pudimos rechazar la postulación porque el proyecto cambió mientras tanto. Cerrá este aviso y recargá la página para ver cómo está.'
        );
        throw new Error('conflicto');
      }}
    />
  );
}

export default {
  titulo: 'ConfirmDialog',
  grupo: 'Componentes',
  descripcion:
    'Confirmación antes de algo que no se puede deshacer. Esc cierra, tocar afuera no, el foco empieza en la opción segura y vuelve al botón que lo abrió.',
  variantes: [
    {
      nombre: 'Peligro: retirar postulación',
      descripcion:
        'Confirmar tarda un segundo y medio: muestra «Retirando…» y mientras tanto no se puede cerrar.',
      render: () => (
        <ConfirmDialog
          disparador={<Abrir peligro>Retirar postulación</Abrir>}
          titulo="¿Retirar tu postulación a Frontend?"
          descripcion="El colectivo deja de verla y el lugar queda libre para otra persona."
          textoConfirmar="Retirar postulación"
          textoConfirmando="Retirando…"
          textoCancelar="Mantener postulación"
          peligro
          onConfirmar={() => esperar(1500)}
        />
      ),
    },
    {
      nombre: 'Sin peligro, con una lista',
      descripcion: 'Acción importante que no destruye nada: confirmar va en la variante principal.',
      render: () => (
        <ConfirmDialog
          disparador={<Abrir>Finalizar proyecto</Abrir>}
          titulo="¿Finalizar «Registro de raciones y donaciones»?"
          descripcion="Al finalizarlo:"
          textoConfirmar="Sí, finalizar"
          textoConfirmando="Finalizando…"
          textoCancelar="Seguir trabajando"
          onConfirmar={() => esperar(1000)}
        >
          <ul>
            <li>Se cierra la convocatoria y no se reciben más postulaciones.</li>
            <li>Las 4 postulaciones pendientes se cierran sin aceptar.</li>
            <li>El proyecto queda como finalizado, con sus logros a la vista.</li>
          </ul>
        </ConfirmDialog>
      ),
    },
    {
      nombre: 'Error de envío genérico',
      descripcion:
        'El envío falla después de un segundo. El diálogo sigue abierto y el error aparece adentro, sin afirmar si se guardó.',
      render: () => (
        <ConfirmDialog
          disparador={<Abrir peligro>Retirar postulación</Abrir>}
          titulo="¿Retirar tu postulación a Back-end?"
          descripcion="El colectivo deja de verla."
          textoConfirmar="Retirar postulación"
          textoConfirmando="Retirando…"
          textoCancelar="Mantener postulación"
          peligro
          onConfirmar={() => fallarEn(1000)}
        />
      ),
    },
    {
      nombre: 'Error de envío que decide la pantalla',
      descripcion: 'La pantalla pasa su propio texto en la prop error.',
      render: () => <ConErrorPropio />,
    },
    {
      nombre: 'Textos largos',
      descripcion: 'Para revisar el desborde a 320 px y con el texto al 200 %.',
      render: () => (
        <ConfirmDialog
          disparador={<Abrir peligro>Eliminar proyecto</Abrir>}
          titulo="¿Eliminar «Sistema de turnos y seguimiento para la biblioteca popular del barrio»?"
          descripcion="No se puede deshacer. Se borra para todas las personas: el equipo de 2 personas y las 4 postulaciones pendientes dejan de verlo y se pierden los 7 logros con su avance."
          textoConfirmar="Sí, eliminar el proyecto definitivamente"
          textoConfirmando="Eliminando el proyecto…"
          textoCancelar="Cancelar y volver al proyecto"
          peligro
          onConfirmar={() => esperar(1500)}
        >
          <p>Si solo querés dejar de recibir postulaciones, mejor finalizalo.</p>
        </ConfirmDialog>
      ),
    },
  ],
};
