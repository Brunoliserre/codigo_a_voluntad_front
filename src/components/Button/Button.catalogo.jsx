import { useState } from 'react';
import Icon from '../Icon/Icon.jsx';
import Button from './Button.jsx';
import styles from './Button.catalogo.module.css';

// Los enlaces de las muestras no navegan: el catálogo se queda donde está.
const sinIr = (evento) => evento.preventDefault();

/** Muestra el botón ocupado de verdad: al tocarlo pasa a «Enviando…» dos segundos y vuelve. */
function EnvioSimulado() {
  const [enviando, setEnviando] = useState(false);

  function enviar() {
    setEnviando(true);
    setTimeout(() => setEnviando(false), 2000);
  }

  return (
    <Button
      variante="principal"
      cargando={enviando}
      textoCargando="Enviando postulación…"
      onClick={enviar}
    >
      Postularme a Frontend
    </Button>
  );
}

export default {
  titulo: 'Button',
  grupo: 'Componentes',
  descripcion:
    'Acción de la pantalla. <button> real; con `href` o `as` es un enlace con el mismo estilo. El texto dice qué pasa al tocarlo. Una acción principal por pantalla.',
  variantes: [
    {
      nombre: 'Principal',
      descripcion: 'La acción que la pantalla espera. Una por pantalla.',
      render: () => <Button variante="principal">Postularme a Frontend</Button>,
    },
    {
      nombre: 'Secundario',
      descripcion: 'La alternativa: relleno neutro. Es la variante por defecto.',
      render: () => <Button variante="secundario">Cancelar</Button>,
    },
    {
      nombre: 'Sutil',
      descripcion: 'Acción liviana junto a un dato, con contorno verde (el «tonal» de la maqueta).',
      render: () => (
        <Button variante="sutil" tamano="chico">
          Ver y postularme
        </Button>
      ),
    },
    {
      nombre: 'Contorno',
      descripcion: 'La acción contraria o de apoyo: «Rechazar», «Reintentar».',
      render: () => (
        <div className={styles.fila}>
          <Button variante="contorno">Rechazar postulación</Button>
          <Button variante="contorno" tamano="chico">
            Reintentar
          </Button>
        </div>
      ),
    },
    {
      nombre: 'Apoyo',
      descripcion:
        'Acento miel o mostaza. Solo el segundo botón de rol de la portada y del registro.',
      render: () => (
        <div className={styles.fila}>
          <Button variante="principal" href="/crear-cuenta?rol=colaboradora" onClick={sinIr}>
            Sumarme para colaborar
          </Button>
          <Button variante="apoyo" href="/crear-cuenta?rol=colectivo" onClick={sinIr}>
            Sumar mi colectivo
          </Button>
        </div>
      ),
    },
    {
      nombre: 'Peligro',
      descripcion:
        'Lo que abre una confirmación («Finalizar proyecto»). No ejecuta nada por sí solo.',
      render: () => <Button variante="peligro">Finalizar proyecto</Button>,
    },
    {
      nombre: 'Plano',
      descripcion:
        'Sin fondo ni contorno; al pasar el puntero cambia el color. Para un botón de solo ícono donde un círculo sobraría (el menú de la cabecera en el celular).',
      render: () => (
        <Button variante="plano" tamano="chico" soloIcono icono={<Icon nombre="menu" />}>
          Menú
        </Button>
      ),
    },
    {
      nombre: 'Peligro lleno',
      descripcion: 'La confirmación definitiva, dentro del diálogo, al lado de la opción segura.',
      render: () => (
        <div className={styles.fila}>
          <Button>Cancelar</Button>
          <Button variante="peligro-lleno">Sí, eliminar</Button>
        </div>
      ),
    },
    {
      nombre: 'Tamaños',
      descripcion: 'Normal: 48 px de alto. Chico: 44 px, el mínimo, para tarjetas y filas.',
      render: () => (
        <div className={styles.fila}>
          <Button variante="principal">Normal</Button>
          <Button variante="principal" tamano="chico">
            Chico
          </Button>
        </div>
      ),
    },
    {
      nombre: 'Con ícono',
      descripcion: 'El ícono es decorativo: el botón se entiende por su texto.',
      render: () => (
        <div className={styles.fila}>
          <Button variante="principal" icono={<Icon nombre="check" />}>
            Aceptar a Juan Pérez
          </Button>
          <Button variante="sutil" icono={<Icon nombre="mapa" />}>
            Ver en el mapa
          </Button>
          <Button variante="contorno" icono={<Icon nombre="sitio" />} href="/sitio" onClick={sinIr}>
            Ver el sitio
          </Button>
        </div>
      ),
    },
    {
      nombre: 'Solo ícono',
      descripcion:
        'Con `soloIcono` se ve solo el ícono (2 px más grande), en un botón redondo de 44×44 (chico) o 48×48 px. El texto sigue siendo el nombre accesible: «Menú» se lee y se anuncia igual. Con la variante plano no lleva fondo ni contorno, como el menú de la cabecera.',
      render: () => (
        <div className={styles.fila}>
          <Button variante="plano" tamano="chico" soloIcono icono={<Icon nombre="menu" />}>
            Menú
          </Button>
          <Button variante="contorno" soloIcono icono={<Icon nombre="mapa" />}>
            Ver en el mapa
          </Button>
        </div>
      ),
    },
    {
      nombre: 'Cargando',
      descripcion:
        'Texto visible que dice qué pasa, aria-busy y aria-disabled. No pierde el foco ni el ancho y no hace nada al tocarlo. Probalo con el primero.',
      render: () => (
        <div className={styles.columna}>
          <EnvioSimulado />
          <Button variante="principal" cargando textoCargando="Enviando postulación…">
            Postularme a Frontend
          </Button>
          <Button
            variante="contorno"
            cargando
            textoCargando="Guardando…"
            icono={<Icon nombre="check" />}
          >
            Guardar cambios
          </Button>
        </div>
      ),
    },
    {
      nombre: 'Deshabilitado',
      descripcion:
        'Con `disabled` no recibe foco. Si hay que explicar por qué (cupo lleno), `aria-disabled` y una nota con `aria-describedby`: sigue alcanzable con Tab.',
      render: () => (
        <div className={styles.columna}>
          <Button variante="principal" disabled>
            Postularme a Frontend
          </Button>
          <Button variante="sutil" disabled>
            Ver y postularme
          </Button>
          <div>
            <Button variante="principal" aria-disabled="true" aria-describedby="cupo-lleno-nota">
              Aceptar a Lucía Benítez
            </Button>
            <p className={styles.nota} id="cupo-lleno-nota">
              Los lugares de este perfil están completos.
            </p>
          </div>
        </div>
      ),
    },
    {
      nombre: 'Como enlace',
      descripcion:
        'Con `href` es un <a> para acciones que navegan. Con el enrutador: `as={Link} to="…"`.',
      render: () => (
        <div className={styles.fila}>
          <Button href="/explorar" onClick={sinIr} variante="principal">
            Explorar proyectos
          </Button>
          <Button href="/explorar" onClick={sinIr} variante="sutil" tamano="chico">
            Ver todos los proyectos
          </Button>
        </div>
      ),
    },
    {
      nombre: 'Ancho completo',
      descripcion: 'El botón principal de un formulario en el celular.',
      render: () => (
        <Button variante="principal" type="submit" anchoCompleto>
          Ingresar
        </Button>
      ),
    },
    {
      nombre: 'Texto largo',
      descripcion: 'En un contenedor angosto el texto se parte en varias líneas y no desborda.',
      render: () => (
        <div className={styles.angosto}>
          <Button variante="principal">
            Postularme al perfil de desarrollo back-end del Comedor Los Pibes del Sur
          </Button>
          <Button variante="sutil" tamano="chico" href="/proyectos/1" onClick={sinIr}>
            Ver y postularme: Registro de raciones y donaciones del comedor
          </Button>
          <Button variante="contorno">Supercalifragilisticoespialidosoparaprobardesborde</Button>
        </div>
      ),
    },
  ],
};
