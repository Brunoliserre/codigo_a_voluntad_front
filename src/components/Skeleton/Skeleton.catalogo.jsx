import { useEffect, useState } from 'react';
import Button from '../Button/Button.jsx';
import Skeleton from './Skeleton.jsx';
import estilos from './Skeleton.catalogo.module.css';

// Muestras fijas: retraso={0} para que el esqueleto se vea en cuanto se monta la variante.

/** Simula una consulta que tarda `duracion` ms; el esqueleto aparece si la espera pasa de 300 ms. */
function DemoCarga() {
  const [cargando, setCargando] = useState(false);
  const [duracion, setDuracion] = useState(0);

  useEffect(() => {
    if (!cargando) return undefined;
    const temporizador = setTimeout(() => setCargando(false), duracion);
    return () => clearTimeout(temporizador);
  }, [cargando, duracion]);

  function cargar(ms) {
    setDuracion(ms);
    setCargando(true);
  }

  return (
    <div className={estilos.demo}>
      <div className={estilos.acciones}>
        <Button variante="principal" onClick={() => cargar(100)}>
          Cargar con una respuesta rápida (100 ms)
        </Button>
        <Button variante="principal" onClick={() => cargar(2500)}>
          Cargar con una respuesta lenta (2,5 s)
        </Button>
      </div>
      <Skeleton cargando={cargando} etiqueta="Cargando proyectos…" forma="lista" cantidad={3}>
        <p className={estilos.contenido}>Acá va la lista de proyectos ya cargada.</p>
      </Skeleton>
    </div>
  );
}

export default {
  titulo: 'Skeleton',
  grupo: 'Componentes',
  descripcion:
    'Esqueleto de carga. Aparece solo si la espera pasa de 300 ms, marca la región con aria-busy y anuncia un texto para lectores. El brillo dura menos de 5 s y se apaga con «reducir movimiento».',
  variantes: [
    {
      nombre: 'Lista de tarjetas',
      descripcion: 'Para listados como Explorar. Cantidad configurable.',
      render: () => (
        <Skeleton retraso={0} etiqueta="Cargando proyectos…" forma="lista" cantidad={4} />
      ),
    },
    {
      nombre: 'Tarjeta',
      render: () => <Skeleton retraso={0} etiqueta="Cargando el perfil…" forma="tarjeta" />,
    },
    {
      nombre: 'Líneas de texto',
      descripcion: 'Para un párrafo o una descripción que todavía no llegó.',
      render: () => (
        <Skeleton retraso={0} etiqueta="Cargando la descripción…" forma="lineas" cantidad={5} />
      ),
    },
    {
      nombre: 'Con un aviso visible',
      descripcion:
        'Para esperas largas: la etiqueta y el detalle se ven en un aviso, además de anunciarse.',
      render: () => (
        <Skeleton
          retraso={0}
          etiqueta="Cargando el proyecto…"
          detalle="Si es la primera visita del día, puede tardar cerca de un minuto porque el servidor gratuito arranca en frío. No hace falta recargar."
          forma="lista"
          cantidad={3}
        />
      ),
    },
    {
      nombre: 'Con retraso real',
      descripcion:
        'Probalo: con la respuesta rápida no aparece ningún esqueleto; con la lenta aparece a los 300 ms y desaparece cuando llega el contenido.',
      render: () => <DemoCarga />,
    },
  ],
};
