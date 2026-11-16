import { useId } from 'react';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import Button from '../../../components/Button/Button.jsx';
import CupoPerfil from '../../../components/CupoPerfil/CupoPerfil.jsx';
import SkillList from '../../../components/SkillList/SkillList.jsx';
import { Modalidad, rotulo } from '../../../lib/enums.js';
import { cantidadDe, textoCompromiso } from '../../../lib/formato.js';
import BloqueDeBusqueda from './BloqueDeBusqueda.jsx';
import { estadoDeBusqueda, motivoParaNoQuitar, ocupadosDelPerfil } from './perfiles.js';
import styles from './PerfilesYBusquedas.module.css';

/**
 * Un perfil del proyecto en «Perfiles y búsquedas» (ficha bruno-perfiles-y-cupo.md): su nombre, la dedicación y la
 * modalidad, las habilidades, el cupo con sus lugares ocupados, su búsqueda (BloqueDeBusqueda.jsx: la búsqueda es de cada
 * perfil) y los dos botones, «Editar el perfil …» y «Quitar el perfil …», que nombran el perfil y nunca dicen «Editar» a secas.
 *
 * - El cupo es CupoPerfil: «1 de 2 lugares ocupados · 1 libre»; con el cupo completo lo dice en palabras y suma la nota
 *   «Para aceptar a alguien más, ampliá el cupo o desasociá a alguien en Equipo y contactos.». Un perfil sin límite dice
 *   «Sin límite de lugares · 3 personas en el equipo».
 * - «Quitar» queda con aria-disabled y el motivo enlazado si es el único perfil o si ya tiene colaboraciones. Las
 *   postulaciones que no están en el DTO (pendientes, rechazadas) las resuelve el backend con un 409 al intentar quitarlo.
 * - Con `soloLectura` (proyecto finalizado) no hay botones.
 *
 * Los ids de los botones (`idEditar`, `idQuitar`) y del título (`idTitulo`) los pone la pantalla para devolver el foco
 * cuando se cierra un formulario o un diálogo.
 */
export default function PerfilDelProyecto({
  proyecto,
  perfil,
  soloLectura = false,
  alRecargar,
  avisoDeBusqueda = null,
  idTitulo,
  idEditar,
  idQuitar,
  alEditar,
  alQuitar,
}) {
  const idNota = useId();
  const { recibe } = estadoDeBusqueda(perfil);
  const ocupados = ocupadosDelPerfil(proyecto, perfil.id);
  const sinLimite = perfil.cupo === null || perfil.cupo === undefined;
  const completo = !sinLimite && ocupados >= perfil.cupo;
  const motivo = motivoParaNoQuitar(proyecto, perfil);
  const datos = [
    textoCompromiso(perfil.compromiso),
    (perfil.modalidades ?? []).map((m) => rotulo(Modalidad, m)).join(', '),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <section className={styles.perfil} aria-labelledby={idTitulo}>
      <Encabezado nivel={3} id={idTitulo} tabIndex={-1} className={styles.perfilTitulo}>
        {perfil.descripcion}
      </Encabezado>
      <p className={styles.perfilDatos}>{datos}</p>

      <SkillList rotulo="Habilidades requeridas" habilidades={perfil.habilidadesRequeridas} />
      <SkillList
        rotulo="Habilidades opcionales"
        tipo="opcional"
        habilidades={perfil.habilidadesOpcionales}
      />

      {sinLimite ? (
        <p className={styles.cupoSinLimite}>
          <b>Sin límite de lugares</b> · {cantidadDe(ocupados, 'persona')} en el equipo
        </p>
      ) : (
        <CupoPerfil ocupados={ocupados} lugares={perfil.cupo} recibePostulaciones={recibe} />
      )}
      {completo && (
        <p className={styles.notaDeCupo}>
          Para aceptar a alguien más, ampliá el cupo o desasociá a alguien en Equipo y contactos.
        </p>
      )}

      <BloqueDeBusqueda
        proyecto={proyecto}
        perfil={perfil}
        soloLectura={soloLectura}
        alRecargar={alRecargar}
        avisoInicial={avisoDeBusqueda}
      />

      {!soloLectura && (
        <div className={styles.accionesDelPerfil}>
          <Button id={idEditar} variante="contorno" tamano="chico" onClick={alEditar}>
            {`Editar el perfil ${perfil.descripcion}`}
          </Button>
          <Button
            id={idQuitar}
            variante="sutil"
            tamano="chico"
            aria-disabled={motivo ? 'true' : undefined}
            aria-describedby={motivo ? idNota : undefined}
            onClick={motivo ? undefined : alQuitar}
          >
            {`Quitar el perfil ${perfil.descripcion}`}
          </Button>
        </div>
      )}
      {!soloLectura && motivo && (
        <p id={idNota} className={styles.notaChica}>
          {motivo}
        </p>
      )}
    </section>
  );
}
