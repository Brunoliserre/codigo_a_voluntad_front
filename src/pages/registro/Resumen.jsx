import { useFormContext, useWatch } from 'react-hook-form';
import { Link } from 'react-router-dom';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import { Rol, rotulo, TipoColectivo, TipoMedioDeContacto, TipoPronombre } from '../../lib/enums.js';
import { FRASES } from '../../lib/errores.js';
import { useRegistro } from './contexto.js';
import { usuarioDeCuenta } from './pedido.js';
import { CAMPO_DE_MEDIO, comoLista } from './reglas.js';
import { CORTE_AL_CREAR } from './textos.js';
import styles from './Registro.module.css';

const SIN_CARGAR = 'Sin cargar';
const siONo = (valor) => (valor ? 'Sí' : 'No');

function Dato({ termino, children }) {
  return (
    <div className={styles.dato}>
      <dt>{termino}</dt>
      <dd>{children || SIN_CARGAR}</dd>
    </div>
  );
}

function AvisoDeEnvio() {
  const { errorEnvio, reintentarEnvio, enviando } = useRegistro();
  if (!errorEnvio) return null;
  if (errorEnvio.sinRespuesta) {
    return (
      <Banner
        titulo={CORTE_AL_CREAR.titulo}
        onReintentar={reintentarEnvio}
        textoReintentar="Volver a intentar"
        reintentando={enviando}
        textoReintentando="Creando la cuenta…"
        acciones={
          <Button as={Link} to="/ingresar" variante="contorno" tamano="chico">
            Probar ingresar
          </Button>
        }
      >
        <p>{FRASES.CORTE_AL_ENVIAR}</p>
        <p>{CORTE_AL_CREAR.consejo}</p>
      </Banner>
    );
  }
  return (
    <Banner titulo="No pudimos crear la cuenta">
      <p>{errorEnvio.frase ?? FRASES.INESPERADO}</p>
    </Banner>
  );
}

function PerfilColaboradora({ v }) {
  const { habilidades } = useRegistro();
  const nombreVisible = v.nickname?.trim() || `${v.nombre ?? ''} ${v.apellido ?? ''}`.trim();
  const pronombres = comoLista(v.pronombres)
    .map((p) =>
      p === TipoPronombre.OTRO && v.otroPronombre?.trim()
        ? v.otroPronombre.trim()
        : rotulo(TipoPronombre, p)
    )
    .join(', ');
  const titulos = habilidades.datos
    .filter((h) => comoLista(v.habilidadIds).includes(h.id))
    .map((h) => h.titulo)
    .join(', ');
  const medios = Object.entries(CAMPO_DE_MEDIO)
    .filter(([, campo]) => v[campo]?.trim())
    .map(([tipo, campo]) => `${rotulo(TipoMedioDeContacto, tipo)}: ${v[campo].trim()}`)
    .join(' · ');
  return (
    <>
      <Dato termino="Cómo te ven">{nombreVisible}</Dato>
      <Dato termino="Pronombres">{pronombres}</Dato>
      <Dato termino="Presentación">{v.presentacion?.trim()}</Dato>
      <Dato termino="Habilidades">{titulos}</Dato>
      <Dato termino="Usuario de GitHub">{usuarioDeCuenta(v.cuentaGithub)}</Dato>
      <Dato termino="Usuario de GitLab">{usuarioDeCuenta(v.cuentaGitlab)}</Dato>
      <Dato termino="Medios de contacto">{medios}</Dato>
      <Dato termino="Mensajes en la plataforma">{siONo(v.aceptaMensajesInternos)}</Dato>
      <Dato termino="Avisos a tus medios">{siONo(v.aceptaNotificacionesExternas)}</Dato>
      <Dato termino="Medio preferido">
        {v.medioPreferido ? rotulo(TipoMedioDeContacto, v.medioPreferido) : 'Sin preferencia'}
      </Dato>
    </>
  );
}

function PerfilColectivo({ v }) {
  const { provincias, localidades } = useRegistro();
  const provincia = provincias.datos.find((p) => p.id === v.provinciaId);
  const localidad = localidades.datos.find((l) => l.id === v.localidadId);
  const ubicacion =
    provincia && localidad ? `${localidad.nombre}, ${provincia.nombre}` : 'Alcance nacional';
  return (
    <>
      <Dato termino="Nombre">{v.nombre?.trim()}</Dato>
      <Dato termino="Tipo de organización">
        {v.tipoColectivo ? rotulo(TipoColectivo, v.tipoColectivo) : ''}
      </Dato>
      <Dato termino="Qué hace">{v.descripcion?.trim()}</Dato>
      <Dato termino="Ubicación">{ubicacion}</Dato>
    </>
  );
}

/**
 * Paso 3 de 3, «Revisá y creá»: un resumen por bloque, cada uno con su «Editar…», que vuelve al paso con el foco en
 * su primer campo. Lo dibuja el Stepper como componente (recibe `irAPaso`).
 */
export default function Resumen({ irAPaso }) {
  const { rol, idDe, nivelSeccion } = useRegistro();
  const { control } = useFormContext();
  const Seccion = `h${nivelSeccion}`;
  const v = useWatch({ control });
  const esColaboradora = rol === Rol.COLABORADORA;

  return (
    <div className={styles.paso}>
      <AvisoDeEnvio />

      <section className={styles.bloque} aria-labelledby={idDe('resumen-cuenta')}>
        <Seccion id={idDe('resumen-cuenta')} className={styles.leyenda}>
          Tu cuenta
        </Seccion>
        <dl className={styles.datos}>
          <Dato termino="Email">{v.email?.trim()}</Dato>
          <Dato termino="Contraseña">
            {/* Asteriscos a la vista; el lector no los deletrea y oye que no se muestra. */}
            <span aria-hidden="true">************</span>
            <span className="visually-hidden">No se muestra</span>
          </Dato>
        </dl>
        <Button variante="sutil" tamano="chico" onClick={() => irAPaso(1, { foco: idDe('email') })}>
          Editar la cuenta
        </Button>
      </section>

      <section className={styles.bloque} aria-labelledby={idDe('resumen-perfil')}>
        <Seccion id={idDe('resumen-perfil')} className={styles.leyenda}>
          {esColaboradora ? 'Tu perfil' : 'El colectivo'}
        </Seccion>
        <dl className={styles.datos}>
          {esColaboradora ? <PerfilColaboradora v={v} /> : <PerfilColectivo v={v} />}
        </dl>
        <Button
          variante="sutil"
          tamano="chico"
          onClick={() => irAPaso(2, { foco: idDe(esColaboradora ? 'nickname' : 'nombre') })}
        >
          {esColaboradora ? 'Editar el perfil' : 'Editar el colectivo'}
        </Button>
      </section>
    </div>
  );
}
