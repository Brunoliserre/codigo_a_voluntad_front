import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useEffectEvent, useId, useMemo, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import Encabezado from '../../catalogo/Encabezado.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import useToast from '../../components/Toast/useToast.js';
import { Rol } from '../../lib/enums.js';
import { borrarBorrador, guardarBorrador, leerBorrador } from '../registro/borrador.js';
import { ContextoRegistro } from '../registro/contexto.js';
import { perfilDe } from '../registro/pedido.js';
import { CAMPOS_POR_PASO, esquemaDePerfil } from '../registro/reglas.js';
import { avisoDelError } from './avisos.js';
import { cambiosDe, editoAlgo } from './cambios.js';
import styles from './MiCuenta.module.css';

const BASE_DEL_ROL = { [Rol.COLABORADORA]: 'colaboradora', [Rol.COLECTIVO]: 'colectivo' };

/**
 * El formulario que comparten Mi perfil y Mi organización, dentro de su marco (PantallaDeCuenta.jsx) (fichas tomas-mi-perfil.md y tomas-mi-organizacion.md,
 * decisión 57): los datos se consultan y se editan en la misma pantalla, con un solo «Guardar cambios» al final que
 * manda solo lo que cambió.
 *
 * Reusa el registro: los campos son el paso 2 (`Paso`: PasoColaboradora o PasoColectivo, con `modo: 'edicion'` en su
 * contexto), con las mismas reglas (`esquemaDePerfil`), el mismo resumen de errores, el mismo borrador en
 * sessionStorage y el mismo `perfilDe` para armar el cuerpo.
 *
 * - «Guardar cambios» empieza con aria-disabled y la nota «Todavía no cambiaste nada.»; sigue en el orden de Tab.
 * - Al guardar: con un error el foco va al campo; con dos o más, al resumen. El botón pasa a «Guardando…».
 * - Éxito: el toast (no roba el foco, que queda en el botón) y lo guardado pasa a ser el punto de partida.
 * - Errores al guardar: avisos.js. Un Banner lleva el foco a su título.
 * - Cambios sin guardar: el navegador pregunta antes de cerrar o recargar la pestaña (`beforeunload`), y lo escrito
 *   queda en el borrador, que vuelve después de una sesión vencida (D9). La navegación dentro de la app no pregunta:
 *   bloquearla pide el router de datos y /catalogo dibuja la pantalla en otro (igual que en Editar proyecto).
 *
 * @param {object} props
 * @param {'COLABORADORA' | 'COLECTIVO'} props.rol
 * @param {string} [props.email] El de la cuenta (solo se muestra).
 * @param {object} props.valoresIniciales Los valores del formulario según lo guardado.
 * @param {object} props.guardado Lo guardado con la forma de `perfilDe`, para comparar.
 * @param {(cambios: object) => Promise<unknown>} props.guardar El PATCH (`mutateAsync`).
 * @param {(valores: object) => string} props.mensajeDeExito El texto del toast.
 * @param {() => void} props.recargar «Volver a cargar…» después de un corte: trae lo guardado y descarta lo escrito.
 * @param {string} props.textoRecargar «Volver a cargar el perfil» o «Volver a cargar los datos».
 * @param {import('react').ComponentType} props.Paso
 * @param {object} props.contexto Lo del paso que viene de la API: `habilidades` o `provincias` y `localidades`, más
 *   `avisosDeMedios`, `sinHabilidades` y `sinMedios` en Mi perfil (ver src/pages/registro/contexto.js).
 * @param {string} [props.ambitoDelBorrador] `mi-cuenta:<id>`. Sin él, no hay borrador (/catalogo).
 * @param {object} [props.valoresDeArranque] Solo /catalogo y tests: lo escrito al arrancar.
 * @param {object} [props.avisoInicial] Solo /catalogo: un aviso de error al guardar (avisos.js).
 * @param {boolean} [props.validarAlMontar] Solo /catalogo: valida al montar, para ver los errores.
 * @param {boolean} [props.enfocar] Con false no mueve el foco (en /catalogo no hay que robárselo a la página).
 */
export default function FormularioDeCuenta({
  rol,
  email,
  valoresIniciales,
  guardado: guardadoAlCargar,
  guardar,
  mensajeDeExito,
  recargar,
  textoRecargar,
  Paso,
  contexto,
  ambitoDelBorrador,
  valoresDeArranque,
  avisoInicial = null,
  validarAlMontar = false,
  enfocar = true,
}) {
  const base = useId();
  const idDe = useCallback((campo) => `${base}-${campo}`, [base]);
  const idNota = `${base}-nota`;
  const { mostrar } = useToast();

  // El punto de partida: lo guardado al cargar y, después de guardar, lo que se guardó
  const [partida, setPartida] = useState(() => ({
    valores: valoresIniciales,
    guardado: guardadoAlCargar,
  }));
  const metodos = useForm({
    resolver: zodResolver(esquemaDePerfil(rol)),
    defaultValues: {
      ...valoresIniciales,
      ...(ambitoDelBorrador ? leerBorrador(rol, ambitoDelBorrador) : {}),
      ...valoresDeArranque,
    },
    shouldFocusError: false,
  });
  const {
    control,
    handleSubmit,
    getFieldState,
    setError,
    setFocus,
    reset,
    formState: { isSubmitting },
  } = metodos;

  const [resumen, setResumen] = useState(null);
  const [aviso, setAviso] = useState(avisoInicial);

  const valores = useWatch({ control });
  const actuales = { ...partida.valores, ...valores };
  const conCambios = Object.keys(cambiosDe(rol, actuales, partida.guardado)).length > 0;
  const edito = editoAlgo(actuales, partida.valores);

  // Borrador (D9): solo si la persona editó algo; si vuelve a dejar todo como estaba, se borra
  useEffect(() => {
    if (!ambitoDelBorrador) return;
    if (edito) guardarBorrador(rol, actuales, ambitoDelBorrador);
    else borrarBorrador(rol, ambitoDelBorrador);
  });

  // Con cambios sin guardar, el navegador pregunta antes de cerrar o recargar la pestaña
  useEffect(() => {
    if (!edito) return undefined;
    const avisar = (evento) => evento.preventDefault();
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [edito]);

  // Un error: el foco va a su campo. Dos o más: el resumen (ResumenDeErrores, el del registro)
  function alFaltarDatos() {
    const conError = CAMPOS_POR_PASO[rol][2].filter((campo) => getFieldState(campo).invalid);
    if (conError.length === 1) {
      setResumen(null);
      if (enfocar) setFocus(conError[0]);
    } else if (conError.length > 1) {
      setResumen((anterior) => ({ paso: 2, vez: (anterior?.vez ?? 0) + 1 }));
    }
  }

  async function guardarCambios(completos) {
    const cambios = cambiosDe(rol, completos, partida.guardado);
    if (Object.keys(cambios).length === 0) return;
    setAviso(null);
    setResumen(null);
    try {
      await guardar(cambios);
      if (ambitoDelBorrador) borrarBorrador(rol, ambitoDelBorrador);
      setPartida({ valores: completos, guardado: perfilDe(rol, completos) });
      reset(completos);
      mostrar(mensajeDeExito(completos));
    } catch (error) {
      const respuesta = avisoDelError(error, BASE_DEL_ROL[rol]);
      if (respuesta.tipo === 'campo') {
        setError(respuesta.campo, { type: 'servidor', message: respuesta.mensaje });
        if (enfocar) setFocus(respuesta.campo);
      } else if (respuesta.tipo === 'aviso') {
        setAviso(respuesta);
      }
    }
  }

  const enviar = handleSubmit(guardarCambios, alFaltarDatos);

  // Solo /catalogo: muestra los errores sin que nadie toque «Guardar cambios»
  const validarElFormulario = useEffectEvent(() => handleSubmit(() => {}, alFaltarDatos)());
  useEffect(() => {
    if (!validarAlMontar) return undefined;
    const espera = setTimeout(validarElFormulario, 0);
    return () => clearTimeout(espera);
  }, [validarAlMontar]);

  const valorDelContexto = useMemo(
    () => ({ rol, idDe, enfocar, resumen, modo: 'edicion', ...contexto }),
    [rol, idDe, enfocar, resumen, contexto]
  );

  // Va dentro de PantallaDeCuenta, que pone la pestaña, el <h1> y la bajada
  return (
    <>
      {email && (
        <section className={styles.cuenta} aria-labelledby={`${base}-cuenta`}>
          <Encabezado nivel={2} id={`${base}-cuenta`} className={styles.leyenda}>
            Cuenta
          </Encabezado>
          <dl className={styles.datos}>
            <dt>Email</dt>
            <dd>{email}</dd>
          </dl>
        </section>
      )}

      {aviso && (
        <Banner
          key={aviso.titulo}
          titulo={aviso.titulo}
          anuncio="ninguno"
          enfocar={enfocar}
          onReintentar={aviso.accion === 'reintentar' ? enviar : undefined}
          acciones={
            aviso.accion === 'corte' ? (
              <>
                <Button variante="principal" tamano="chico" onClick={enviar}>
                  Guardar cambios
                </Button>
                <Button variante="contorno" tamano="chico" onClick={recargar}>
                  {textoRecargar}
                </Button>
              </>
            ) : undefined
          }
        >
          {(aviso.detalle ?? []).map((parrafo) => (
            <p key={parrafo}>{parrafo}</p>
          ))}
        </Banner>
      )}

      <ContextoRegistro.Provider value={valorDelContexto}>
        <FormProvider {...metodos}>
          <form className={styles.formulario} noValidate onSubmit={enviar}>
            <Paso />
            <div className={styles.acciones} data-barra-pegada>
              <Button
                type="submit"
                variante="principal"
                cargando={isSubmitting}
                textoCargando="Guardando…"
                aria-disabled={conCambios ? undefined : 'true'}
                aria-describedby={conCambios ? undefined : idNota}
              >
                Guardar cambios
              </Button>
              {!conCambios && (
                <p id={idNota} className={styles.notaChica}>
                  Todavía no cambiaste nada.
                </p>
              )}
            </div>
          </form>
        </FormProvider>
      </ContextoRegistro.Provider>
    </>
  );
}
