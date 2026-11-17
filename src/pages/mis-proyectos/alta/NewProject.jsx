import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useEffectEvent, useId, useMemo, useRef, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useHabilidades } from '../../../api/catalogos.js';
import { useCrearProyecto } from '../../../api/proyectos.js';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../../catalogo/enMuestra.js';
import Banner from '../../../components/Banner/Banner.jsx';
import Button from '../../../components/Button/Button.jsx';
import Stepper from '../../../components/Stepper/Stepper.jsx';
import useToast from '../../../components/Toast/useToast.js';
import useSesion from '../../../sesion/useSesion.js';
import TituloDePestana from '../../errores/TituloDePestana.jsx';
import { borrarBorrador, claveDeBorrador, guardarBorrador, leerBorrador } from './borrador.js';
import { ContextoAlta, idDeAgregarPerfil } from './contextoAlta.js';
import { avisoDeCorte, avisoDeHabilidadInexistente, avisoDeServidor } from './avisosDelAlta.jsx';
import { clasificarErrorDeEnvio } from './erroresDelAlta.js';
import {
  aCuerpo,
  CAMPOS_DEL_PASO,
  erroresDelPaso,
  esPerfilVacio,
  esquemaDeAlta,
  hoyComoFecha,
  pasoDeCampo,
  PASOS,
  perfilDeCampo,
  tieneContenido,
  valoresVacios,
} from './esquemaDeAlta.js';
import PasoDatos from './PasoDatos.jsx';
import PasoPerfiles from './PasoPerfiles.jsx';
import PasoRevision from './PasoRevision.jsx';
import styles from './NewProject.module.css';

const TITULO = 'Nuevo proyecto';

const PASOS_DEL_STEPPER = [
  {
    titulo: 'Datos del proyecto',
    rotulo: 'Datos',
    contenido: PasoDatos,
    textoSiguiente: 'Siguiente: perfiles y cupo',
  },
  {
    titulo: 'Perfiles y cupo',
    rotulo: 'Perfiles',
    contenido: PasoPerfiles,
    textoSiguiente: 'Siguiente: convocatoria y revisión',
  },
  { titulo: 'Convocatoria y revisión', rotulo: 'Revisión', contenido: PasoRevision },
];

const textoDeExito = (titulo, busquedaAbierta) =>
  busquedaAbierta
    ? `Publicaste «${titulo}». Ya recibe postulaciones.`
    : `Publicaste «${titulo}». La búsqueda está cerrada: abrila en Perfiles y búsquedas, perfil por perfil, cuando quieras recibir postulaciones.`;

/**
 * Alta de un proyecto (/mis-proyectos/nuevo, ficha bruno-mis-proyectos.md): un formulario de tres pasos con revisión
 * final (D20): «Datos del proyecto», «Perfiles y cupo» y «Convocatoria y revisión».
 *
 * - react-hook-form con el esquema de esquemaDeAlta.js (las frases de la ficha). El Stepper dibuja el <form>; cada
 *   «Siguiente» valida solo los campos de su paso y, si falla, no avanza y deja el foco en el error: con uno solo,
 *   en su campo; con dos o más, en un resumen «Revisá 3 campos antes de seguir.» con un enlace a cada uno.
 * - Los perfiles se pliegan (decisión 52, PasoPerfiles.jsx): uno abierto a la vez.
 * - Lo escrito queda como borrador en sessionStorage (borrador.js): si la persona sale a mitad de camino, o la sesión
 *   vence, al volver se le ofrece seguir donde dejó. Se borra al publicar.
 * - Publicar manda aCuerpo(valores) con useCrearProyecto (el colectivo sale de la sesión). Un 400 con campos los marca
 *   junto a cada campo y vuelve al primer paso con error; una habilidad que ya no existe vuelve al paso 2; un corte al
 *   enviar no afirma que se guardó y manda a Mis proyectos a comprobarlo; el resto va con la frase del error.
 *   Si sale bien: un toast y de vuelta a Mis proyectos.
 *
 * La ruta es privada (RutaPrivada, rol COLECTIVO). En /catalogo va dentro de <MuestraDePantalla>.
 *
 * Props: todas opcionales y pensadas para /catalogo y los tests (la ruta no pasa ninguna), como las de
 * FormularioIngreso. Sirven para mostrar un estado sin recorrer el formulario.
 * - `pasoInicial`, `abiertoInicial`: el paso con que arranca y el perfil desplegado (null: todos plegados).
 * - `valoresIniciales`: lo escrito al arrancar. `validarAlMontar`: valida ese paso al montar, para ver sus errores.
 * - `avisoInicial`: un aviso de error de la publicación (`{ titulo, detalle }`, de avisosDelAlta.jsx).
 * - `borradorInicial`: un borrador pendiente para ofrecer, sin leer sessionStorage.
 * - `conBorrador` (por defecto sí): con false no lee ni guarda el borrador. En /catalogo todas las muestras comparten
 *   el almacenamiento: sin esto una pisaría el borrador de las otras.
 * - `enfocar` (por defecto sí): con false no mueve el foco. En /catalogo no hay que robárselo a la página.
 */
export default function NewProject({
  pasoInicial = PASOS.DATOS,
  abiertoInicial = 0,
  valoresIniciales,
  validarAlMontar = false,
  avisoInicial = null,
  borradorInicial = null,
  conBorrador = true,
  enfocar = true,
}) {
  const nivelTitulo = useNivelDeTitulo(2);
  const navigate = useNavigate();
  const { mostrar } = useToast();
  const { usuario } = useSesion();
  const clave = claveDeBorrador(usuario?.colectivoId);
  const idBase = useId();
  const [hoy] = useState(() => hoyComoFecha());
  const habilidades = useHabilidades();
  const crear = useCrearProyecto();

  const resolver = useMemo(() => zodResolver(esquemaDeAlta(hoy)), [hoy]);
  const metodos = useForm({
    resolver,
    defaultValues: valoresIniciales ?? valoresVacios(),
    shouldFocusError: false,
  });
  const { control, trigger, getValues, setError, setFocus, reset, handleSubmit } = metodos;

  const [paso, setPaso] = useState(pasoInicial);
  const [abierto, setAbierto] = useState(abiertoInicial);
  // El perfil que se está cargando por primera vez (todavía no se plegó nunca): no muestra «Quitar este perfil»
  // (decisión 84). Al arrancar lo es el abierto si está vacío.
  const [nuevo, setNuevo] = useState(() => {
    const perfil = (valoresIniciales ?? valoresVacios()).perfiles?.[abiertoInicial ?? -1];
    return perfil && esPerfilVacio(perfil) ? abiertoInicial : null;
  });
  // Abrir otro perfil, o plegarlos a todos, deja de tratar como nuevo al que se estaba cargando
  const abrirPerfil = (indice) => {
    setAbierto(indice);
    setNuevo((actual) => (actual === indice ? actual : null));
  };
  const abrirPerfilNuevo = (indice) => {
    setAbierto(indice);
    setNuevo(indice);
  };
  const [resumen, setResumen] = useState(null);
  const [aviso, setAviso] = useState(avisoInicial);
  const [borradorPendiente, setBorradorPendiente] = useState(
    () => borradorInicial ?? (conBorrador ? leerBorrador(clave) : null)
  );
  const publicado = useRef(false);

  // ---------- Foco: después del próximo dibujo, porque el campo puede estar en un perfil que recién se despliega ----------
  const focoPendiente = useRef(null);
  const [pedidos, setPedidos] = useState(0);
  const pedirFoco = (destino) => {
    if (!enfocar) return;
    focoPendiente.current = destino;
    setPedidos((n) => n + 1);
  };
  useEffect(() => {
    const destino = focoPendiente.current;
    if (!destino) return;
    focoPendiente.current = null;
    if (destino.campo) setFocus(destino.campo);
    else document.getElementById(destino.id)?.focus();
  }, [pedidos, setFocus]);

  function irAlCampo(campo) {
    const perfil = perfilDeCampo(campo);
    if (perfil !== null) abrirPerfil(perfil);
    // Sin perfiles no hay campo: el foco va a «Agregar un perfil»
    pedirFoco(campo === 'perfiles' ? { id: idDeAgregarPerfil(idBase) } : { campo });
  }

  // Un error: foco en su campo. Dos o más: el resumen con un enlace a cada uno (se vuelve a montar en cada intento,
  // así recibe el foco otra vez)
  function anunciarErrores(errores) {
    if (errores.length === 1) {
      setResumen(null);
      irAlCampo(errores[0].campo);
    } else {
      setResumen((anterior) => ({ errores, intento: (anterior?.intento ?? 0) + 1 }));
    }
  }

  async function validarPaso(numero) {
    await trigger(CAMPOS_DEL_PASO[numero]);
    const errores = erroresDelPaso(getValues(), numero, hoy);
    if (errores.length === 0) {
      setResumen(null);
      // Salir del paso 2 con todo bien: el perfil abierto ya está cargado; al volver dice «Quitar este perfil»
      if (numero === PASOS.PERFILES) setNuevo(null);
      return true;
    }
    anunciarErrores(errores);
    return false;
  }

  // Para /catalogo: muestra los errores de un paso sin que nadie toque «Siguiente»
  const validarElPasoInicial = useEffectEvent(() => validarPaso(pasoInicial));
  useEffect(() => {
    if (!validarAlMontar) return undefined;
    const espera = setTimeout(validarElPasoInicial, 0);
    return () => clearTimeout(espera);
  }, [validarAlMontar]);

  function alCambiarPaso(numero) {
    setPaso(numero);
    setResumen(null);
  }

  // «Publicar proyecto» con algo mal: al primer paso que tenga errores
  function alFaltarDatos() {
    const conErrores = Object.values(PASOS).find(
      (numero) => erroresDelPaso(getValues(), numero, hoy).length > 0
    );
    if (conErrores === undefined) return;
    setPaso(conErrores);
    anunciarErrores(erroresDelPaso(getValues(), conErrores, hoy));
  }

  // ---------- Borrador ----------
  const valores = useWatch({ control });
  const serializado = JSON.stringify(valores);
  const decidido = borradorPendiente === null;
  useEffect(() => {
    if (!conBorrador || !decidido || publicado.current) return;
    const actuales = JSON.parse(serializado);
    if (tieneContenido(actuales)) guardarBorrador(clave, actuales);
    else borrarBorrador(clave);
  }, [serializado, decidido, clave, conBorrador]);

  function seguirConElBorrador() {
    reset(borradorPendiente);
    // El perfil 0 del borrador solo es nuevo si está vacío: si ya tiene datos, dice «Quitar este perfil»
    const primero = borradorPendiente.perfiles?.[0];
    setAbierto(0);
    setNuevo(primero && esPerfilVacio(primero) ? 0 : null);
    setBorradorPendiente(null);
  }

  function empezarDeCero() {
    if (conBorrador) borrarBorrador(clave);
    setBorradorPendiente(null);
  }

  // ---------- Publicar ----------
  function contarElError(error) {
    const clasificado = clasificarErrorDeEnvio(error);
    if (clasificado.tipo === 'campos') {
      for (const { campo, mensaje } of clasificado.campos) {
        setError(campo, { type: 'server', message: mensaje });
      }
      const primero = clasificado.campos[0].campo;
      setAviso(null);
      setPaso(pasoDeCampo(primero));
      irAlCampo(primero);
    } else if (clasificado.tipo === 'habilidad') {
      setAviso(avisoDeHabilidadInexistente());
      setPaso(PASOS.PERFILES);
    } else if (clasificado.tipo === 'corte') {
      setAviso(avisoDeCorte());
    } else {
      setAviso(avisoDeServidor(clasificado.frase));
    }
  }

  async function enviar(completos) {
    setAviso(null);
    try {
      const proyecto = await crear.mutateAsync(aCuerpo(completos));
      publicado.current = true;
      if (conBorrador) borrarBorrador(clave);
      mostrar(textoDeExito(proyecto?.titulo ?? completos.titulo.trim(), completos.busquedaAbierta));
      navigate('/mis-proyectos');
    } catch (error) {
      contarElError(error);
    }
  }

  // handleSubmit se arma al publicar y no al dibujar: así las funciones que le paso, que tocan refs, no corren en el dibujo
  const publicar = () => handleSubmit(enviar, alFaltarDatos)();

  const contexto = {
    habilidades,
    hoy,
    idBase,
    abierto,
    nuevo,
    abrirPerfil,
    abrirPerfilNuevo,
    pedirFoco,
    irAlCampo,
  };

  return (
    <div className={styles.pantalla}>
      <TituloDePestana titulo={TITULO} />
      <div className={styles.cabeza}>
        <Encabezado nivel={1} className={styles.titulo}>
          {TITULO}
        </Encabezado>
        <p className={styles.bajada}>
          Publicalo en tres pasos y empezá a recibir postulaciones de personas que programan.
        </p>
      </div>

      {borradorPendiente && (
        <Banner
          tipo="aviso"
          titulo="Tenés un proyecto sin publicar"
          acciones={
            <>
              <Button variante="principal" tamano="chico" onClick={seguirConElBorrador}>
                Seguir con el borrador
              </Button>
              <Button variante="contorno" tamano="chico" onClick={empezarDeCero}>
                Empezar de cero
              </Button>
            </>
          }
        >
          <p>Quedó guardado en este navegador. ¿Querés seguir donde lo dejaste?</p>
        </Banner>
      )}

      {resumen && (
        <Banner
          key={resumen.intento}
          titulo={`Revisá ${resumen.errores.length} campos antes de seguir.`}
          anuncio="ninguno"
          enfocar={enfocar}
        >
          <ul>
            {resumen.errores.map(({ campo, mensaje }) => (
              <li key={campo}>
                <a
                  href={`#${campo}`}
                  onClick={(evento) => {
                    evento.preventDefault();
                    irAlCampo(campo);
                  }}
                >
                  {mensaje}
                </a>
              </li>
            ))}
          </ul>
        </Banner>
      )}

      <FormProvider {...metodos}>
        <ContextoAlta.Provider value={contexto}>
          <Stepper
            etiqueta="Pasos para publicar un proyecto"
            nivelTitulo={nivelTitulo}
            pasos={PASOS_DEL_STEPPER}
            paso={paso}
            onPasoChange={alCambiarPaso}
            onSiguiente={validarPaso}
            onTerminar={publicar}
            textoTerminar="Publicar proyecto"
            textoTerminando="Publicando proyecto…"
            error={aviso?.titulo}
            detalleError={aviso?.detalle}
          />
        </ContextoAlta.Provider>
      </FormProvider>
    </div>
  );
}
