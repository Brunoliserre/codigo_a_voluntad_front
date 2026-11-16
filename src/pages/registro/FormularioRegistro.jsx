import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router-dom';
import Button from '../../components/Button/Button.jsx';
import Stepper from '../../components/Stepper/Stepper.jsx';
import { Rol } from '../../lib/enums.js';
import { CodigoDeError, FRASES_POR_CODIGO } from '../../lib/errores.js';
import { borrarBorrador, guardarBorrador, leerBorrador } from './borrador.js';
import { ContextoRegistro } from './contexto.js';
import { emailDisponible } from './emailDisponible.js';
import PasoColaboradora from './PasoColaboradora.jsx';
import PasoColectivo from './PasoColectivo.jsx';
import PasoCuenta from './PasoCuenta.jsx';
import { armarPedido, campoDelError } from './pedido.js';
import { CAMPOS_POR_PASO, esquemaDePaso, esquemaDeRegistro, pasoDeCampo, VACIO } from './reglas.js';
import Resumen from './Resumen.jsx';
import { AVISO_SIN_UBICACION, DATO_RECHAZADO, PASO_DE_PERFIL } from './textos.js';
import useLista from './useLista.js';
import styles from './Registro.module.css';

const TITULO_DE_PAGINA = {
  [Rol.COLABORADORA]: 'Crear mi cuenta para colaborar',
  [Rol.COLECTIVO]: 'Sumar mi colectivo',
};

/**
 * Crear cuenta en 3 pasos (ficha docs/ux/flujos/tomas-login-registro.md, N-114, D20): «Tu cuenta», el perfil del rol y
 * «Revisá y creá». Lo usan RegisterPage (con la sesión real y la URL) y /catalogo (con un `registrar` de muestra).
 *
 * - El paso es controlado: lo dice `paso` (en la página, `?paso=N`) y se pide cambiarlo con `onPasoChange`. Un paso
 *   al que se saltó sin completar los anteriores vuelve al primero incompleto, con `replace` (propuesta de la ficha).
 * - Cada paso valida antes de seguir. Con un error el foco va al campo; con dos o más, al resumen de errores.
 * - Al terminar el paso 1 pregunta si el email ya tiene cuenta: si la tiene, no avanza y muestra el mismo error que el
 *   409 al crear. Si la consulta falla, deja seguir (el 409 al crear sigue cubriendo ese caso).
 * - El borrador se guarda en sessionStorage en cada cambio, sin la contraseña (`conBorrador`).
 * - Al crear: 409 → paso 1 con el error en Email y «Ingresar con ese email»; 400 con un campo → el paso de ese campo;
 *   503 sin Geo → la ubicación; corte → aviso con «Volver a intentar» y «Probar ingresar»; otro → aviso con su frase.
 *
 * @param {object} props
 * @param {'COLABORADORA' | 'COLECTIVO'} props.rol
 * @param {number} props.paso De 1 a 3.
 * @param {(paso: number, opciones?: { replace?: boolean }) => void} props.onPasoChange
 * @param {(pedido: object) => Promise<unknown>} props.registrar POST /api/auth/registro (useSesion().registrar).
 * @param {() => void} [props.onCreada] Después de crear la cuenta (el toast lo muestra la página).
 * @param {object} [props.valoresIniciales] Se suman al borrador y a los valores vacíos (para /catalogo).
 * @param {unknown} [props.errorInicial] Un error de `registrar` para mostrar de entrada (solo /catalogo).
 * @param {boolean} [props.conBorrador] Guardar y leer el borrador en sessionStorage. Por defecto, true.
 * @param {1 | 2} [props.nivelTitulo] 1 en la página; 2 en /catalogo, donde la vista ya tiene su <h1>.
 * @param {boolean} [props.enfocar] Si mueve el foco al resumen de errores y a los campos. En /catalogo, false.
 */
export default function FormularioRegistro({
  rol,
  paso,
  onPasoChange,
  registrar,
  onCreada,
  valoresIniciales,
  errorInicial,
  conBorrador = true,
  nivelTitulo = 1,
  enfocar = true,
}) {
  const base = useId();
  const idDe = useCallback((campo) => `${base}-${campo}`, [base]);
  const [valoresDeInicio] = useState(() => ({
    ...VACIO[rol],
    ...(conBorrador ? leerBorrador(rol) : {}),
    ...valoresIniciales,
  }));
  const metodos = useForm({
    resolver: zodResolver(esquemaDeRegistro(rol)),
    defaultValues: valoresDeInicio,
    shouldFocusError: false,
  });
  const { trigger, getValues, getFieldState, setFocus, setError, subscribe, control } = metodos;

  const [resumen, setResumen] = useState(null);
  const [errorEnvio, setErrorEnvio] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const focoPendiente = useRef(null);

  const esColaboradora = rol === Rol.COLABORADORA;
  const habilidades = useLista(esColaboradora ? '/habilidades' : null);
  const provincias = useLista(esColaboradora ? null : '/provincias');
  const provinciaId = useWatch({ control, name: 'provinciaId' });
  const localidades = useLista(
    !esColaboradora && provinciaId ? `/provincias/${provinciaId}/localidades` : null
  );

  // Borrador: se guarda en cada cambio (sin la contraseña)
  useEffect(() => {
    if (!conBorrador) return undefined;
    return subscribe({
      formState: { values: true },
      callback: ({ values }) => guardarBorrador(rol, values),
    });
  }, [subscribe, rol, conBorrador]);

  // Un ?paso= que salta un paso sin completar lleva al primero incompleto, sin sumar una entrada al historial
  useEffect(() => {
    for (let anterior = 1; anterior < paso; anterior += 1) {
      if (!esquemaDePaso(rol, anterior).safeParse(getValues()).success) {
        onPasoChange(anterior, { replace: true });
        return;
      }
    }
  }, [paso, rol, getValues, onPasoChange]);

  // El foco que pidió un error al volver a otro paso. Corre después del efecto del Stepper (que enfoca el título),
  // porque el Stepper es hijo de este componente
  useEffect(() => {
    const campo = focoPendiente.current;
    if (!campo) return;
    focoPendiente.current = null;
    if (enfocar) setFocus(campo);
  }, [paso, setFocus, enfocar]);

  const irAlCampo = useCallback(
    (campo) => {
      const destino = pasoDeCampo(rol, campo);
      if (destino === paso) {
        if (enfocar) setFocus(campo);
      } else {
        focoPendiente.current = campo;
        onPasoChange(destino);
      }
    },
    [rol, paso, enfocar, setFocus, onPasoChange]
  );

  const marcarEmailEnUso = useCallback(
    () =>
      setError('email', {
        type: 'enUso',
        message: FRASES_POR_CODIGO[CodigoDeError.EMAIL_EN_USO],
      }),
    [setError]
  );

  // El email ya registrado se avisa al salir del paso 1, no recién al crear. Entre esta consulta y el alta otra persona
  // puede tomar el email, así que el 409 al crear sigue manejado. Si la consulta falla, se deja seguir
  const emailLibre = async () => {
    try {
      if (await emailDisponible(getValues('email'))) return true;
    } catch {
      return true;
    }
    marcarEmailEnUso();
    if (enfocar) setFocus('email');
    return false;
  };

  const siguiente = async (pasoActual) => {
    const campos = CAMPOS_POR_PASO[rol][pasoActual];
    if (await trigger(campos)) {
      setResumen(null);
      return pasoActual === 1 ? emailLibre() : true;
    }
    const conError = campos.filter((campo) => getFieldState(campo).invalid);
    if (conError.length === 1) {
      setResumen(null);
      if (enfocar) setFocus(conError[0]);
    } else {
      setResumen({ paso: pasoActual, vez: Date.now() });
    }
    return false;
  };

  const manejarError = useCallback(
    (error) => {
      if (error?.status === 409) {
        marcarEmailEnUso();
        irAlCampo('email');
        return;
      }
      if (error?.codigo === CodigoDeError.SNAPSHOT_NO_DISPONIBLE || error?.status === 503) {
        setError('localidadId', { type: 'servidor', message: AVISO_SIN_UBICACION });
        irAlCampo('localidadId');
        return;
      }
      const campo = error?.status === 400 ? campoDelError(error.cuerpo) : null;
      if (campo) {
        setError(campo, { type: 'servidor', message: DATO_RECHAZADO });
        irAlCampo(campo);
        return;
      }
      setErrorEnvio(error);
    },
    [setError, marcarEmailEnUso, irAlCampo]
  );

  const crear = async () => {
    setErrorEnvio(null);
    if (!(await trigger())) {
      const todos = [...CAMPOS_POR_PASO[rol][1], ...CAMPOS_POR_PASO[rol][2]];
      irAlCampo(todos.find((campo) => getFieldState(campo).invalid));
      return;
    }
    setEnviando(true);
    try {
      await registrar(armarPedido(rol, getValues()));
      if (conBorrador) borrarBorrador(rol);
      onCreada?.();
    } catch (error) {
      manejarError(error);
    } finally {
      setEnviando(false);
    }
  };

  // El «Volver a intentar» del aviso de corte usa la versión más nueva de crear
  const crearRef = useRef(crear);
  useEffect(() => {
    crearRef.current = crear;
  });
  const reintentarEnvio = useCallback(() => crearRef.current(), []);

  // Solo /catalogo: un error de entrada, aplicado una vez
  const errorAplicado = useRef(false);
  useEffect(() => {
    if (!errorInicial || errorAplicado.current) return;
    errorAplicado.current = true;
    manejarError(errorInicial);
  }, [errorInicial, manejarError]);

  const contexto = useMemo(
    () => ({
      rol,
      idDe,
      enfocar,
      resumen,
      habilidades,
      provincias,
      localidades,
      errorEnvio,
      enviando,
      reintentarEnvio,
      nivelSeccion: nivelTitulo + 2,
    }),
    [
      rol,
      idDe,
      enfocar,
      resumen,
      habilidades,
      provincias,
      localidades,
      errorEnvio,
      enviando,
      reintentarEnvio,
      nivelTitulo,
    ]
  );

  const perfil = PASO_DE_PERFIL[rol];
  const pasos = [
    {
      titulo: 'Tu cuenta',
      rotulo: 'Cuenta',
      textoSiguiente: perfil.siguiente,
      contenido: <PasoCuenta />,
    },
    {
      titulo: perfil.titulo,
      rotulo: esColaboradora ? 'Perfil' : 'Colectivo',
      textoSiguiente: 'Siguiente: revisar',
      contenido: esColaboradora ? <PasoColaboradora /> : <PasoColectivo />,
    },
    { titulo: 'Revisá y creá', rotulo: 'Revisar', contenido: Resumen },
  ];
  const Titulo = `h${nivelTitulo}`;

  return (
    <div className={styles.pagina}>
      <Titulo className={styles.titulo}>{TITULO_DE_PAGINA[rol]}</Titulo>
      <ContextoRegistro.Provider value={contexto}>
        <FormProvider {...metodos}>
          <Stepper
            pasos={pasos}
            paso={paso}
            onPasoChange={onPasoChange}
            onSiguiente={siguiente}
            onTerminar={crear}
            textoTerminar="Crear la cuenta"
            textoTerminando="Creando la cuenta…"
            etiqueta="Pasos para crear la cuenta"
            nivelTitulo={nivelTitulo + 1}
            accionesExtra={
              <Button as={Link} to="/registro" variante="sutil">
                Elegir otro rol
              </Button>
            }
          />
        </FormProvider>
      </ContextoRegistro.Provider>
    </div>
  );
}
