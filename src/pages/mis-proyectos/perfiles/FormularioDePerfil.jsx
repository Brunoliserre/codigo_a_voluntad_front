import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useEffectEvent, useId, useMemo, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useActualizarPerfil, useAgregarPerfil } from '../../../api/proyectos.js';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import Banner from '../../../components/Banner/Banner.jsx';
import Button from '../../../components/Button/Button.jsx';
import ConfirmDialog from '../../../components/ConfirmDialog/ConfirmDialog.jsx';
import useToast from '../../../components/Toast/useToast.js';
import CamposDePerfil from '../alta/CamposDePerfil.jsx';
import { esquemaDePerfil, perfilACuerpo, perfilVacio } from '../alta/esquemaDeAlta.js';
import { clasificarErrorDePerfil } from './avisosDePerfiles.js';
import {
  aCambiosDePerfil,
  esquemaDeEdicionDePerfil,
  hayCambiosDePerfil,
  ocupadosDelPerfil,
  valoresDePerfil,
} from './perfiles.js';
import styles from './PerfilesYBusquedas.module.css';

/**
 * El formulario de un perfil en el lugar, para «Agregar un perfil» (sin `perfil`) y «Editar el perfil …» (con `perfil`).
 * Ficha bruno-perfiles-y-cupo.md: es un formulario corto en la misma página, no un diálogo.
 *
 * - Al abrirse el foco va a su primer campo: «Cupo» al editar (es lo que más se toca, decisión 48; va primero) y
 *   «Nombre del perfil» al agregar. Lo mueve esta pantalla: no hay nada que lo haga solo.
 * - Al editar manda solo lo que cambió (`cupo: null` quita el límite) y «Guardar cambios» queda con aria-disabled y la nota
 *   «No hay cambios para guardar.» mientras no haya nada distinto. El cupo no puede ser menor que las personas ya
 *   aceptadas: se avisa antes de enviar.
 * - «Cancelar» con algo escrito pregunta «¿Descartar los cambios?».
 * - Si algo falla, el aviso va dentro del formulario (avisosDePerfiles.js) y lo escrito sigue.
 * - Éxito: toast «Agregaste el perfil …» o «Guardaste los cambios del perfil …» y `alTerminar()`. Cancelar: `alCancelar()`.
 *
 * Props: `proyecto`, `perfil` (para editar), `habilidades` (la consulta de useHabilidades), `alTerminar`, `alCancelar`,
 * `alRecargar` («Volver a cargar» de un conflicto), y para /catalogo y los tests `valoresIniciales`, `validarAlMontar`,
 * `avisoInicial` y `enfocar` (con false no mueve el foco).
 */
export default function FormularioDePerfil({
  proyecto,
  perfil,
  habilidades,
  alTerminar,
  alCancelar,
  alRecargar,
  valoresIniciales,
  validarAlMontar = false,
  avisoInicial = null,
  enfocar = true,
}) {
  const { mostrar } = useToast();
  const agregar = useAgregarPerfil(proyecto.id);
  const actualizar = useActualizarPerfil(proyecto.id);
  const idNota = `${useId()}-nota`;
  const ocupados = perfil ? ocupadosDelPerfil(proyecto, perfil.id) : 0;

  const resolver = useMemo(
    () => zodResolver(perfil ? esquemaDeEdicionDePerfil(ocupados) : esquemaDePerfil),
    [perfil, ocupados]
  );
  const metodos = useForm({
    resolver,
    defaultValues: valoresIniciales ?? (perfil ? valoresDePerfil(perfil) : perfilVacio()),
    shouldFocusError: false,
  });
  const {
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting, isDirty },
  } = metodos;

  const [aviso, setAviso] = useState(avisoInicial);
  const [confirmando, setConfirmando] = useState(false);

  const valores = useWatch({ control });
  const conCambios = perfil
    ? hayCambiosDePerfil({ ...valoresDePerfil(perfil), ...valores }, perfil)
    : true;
  const hayAlgoParaDescartar = perfil ? conCambios : isDirty;

  const primerCampo = perfil ? 'cupo' : 'nombre';
  useEffect(() => {
    if (enfocar) setFocus(primerCampo);
  }, [enfocar, primerCampo, setFocus]);

  const alFaltarDatos = (fallos) => {
    const primero = Object.keys(fallos)[0];
    if (enfocar && primero) setFocus(primero);
  };

  async function guardar(completos) {
    if (!conCambios) return;
    setAviso(null);
    const nombre = completos.nombre.trim();
    try {
      if (perfil) {
        await actualizar.mutateAsync({
          perfilId: perfil.id,
          cambios: aCambiosDePerfil(completos, perfil),
        });
        mostrar(`Guardaste los cambios del perfil ${nombre}.`);
      } else {
        await agregar.mutateAsync(perfilACuerpo(completos));
        mostrar(`Agregaste el perfil ${nombre}.`);
      }
      alTerminar();
    } catch (error) {
      const clasificado = clasificarErrorDePerfil(error);
      if (clasificado.tipo === 'campos') {
        for (const { campo, mensaje } of clasificado.campos) {
          setError(campo, { type: 'server', message: mensaje });
        }
        if (enfocar) setFocus(clasificado.campos[0].campo);
      } else {
        setAviso(clasificado.aviso);
      }
    }
  }

  // Para /catalogo: muestra los errores sin que nadie toque el botón
  const validarElFormulario = useEffectEvent(() => handleSubmit(() => {}, alFaltarDatos)());
  useEffect(() => {
    if (!validarAlMontar) return undefined;
    const espera = setTimeout(validarElFormulario, 0);
    return () => clearTimeout(espera);
  }, [validarAlMontar]);

  const accionDelAviso = aviso?.accion;
  const titulo = perfil ? `Editar el perfil ${perfil.descripcion}` : 'Agregar un perfil';

  return (
    <section className={styles.formularioDePerfil} aria-label={titulo}>
      <Encabezado nivel={3} className={styles.perfilTitulo}>
        {titulo}
      </Encabezado>

      {aviso && (
        <Banner
          titulo={aviso.titulo}
          onReintentar={
            accionDelAviso === 'recargar'
              ? alRecargar
              : accionDelAviso === 'reintentar'
                ? handleSubmit(guardar, alFaltarDatos)
                : undefined
          }
          textoReintentar={accionDelAviso === 'recargar' ? 'Volver a cargar' : 'Reintentar'}
        >
          {(aviso.detalle ?? []).map((parrafo) => (
            <p key={parrafo}>{parrafo}</p>
          ))}
        </Banner>
      )}

      <FormProvider {...metodos}>
        <form className={styles.campos} noValidate onSubmit={handleSubmit(guardar, alFaltarDatos)}>
          <CamposDePerfil
            errores={errors}
            habilidades={habilidades}
            cupoPrimero={Boolean(perfil)}
          />
          <div className={styles.acciones}>
            <Button
              type="submit"
              variante="principal"
              cargando={isSubmitting}
              textoCargando={perfil ? 'Guardando cambios…' : 'Agregando el perfil…'}
              aria-disabled={conCambios ? undefined : 'true'}
              aria-describedby={conCambios ? undefined : idNota}
            >
              {perfil ? 'Guardar cambios' : 'Agregar perfil'}
            </Button>
            <Button
              variante="contorno"
              onClick={() => (hayAlgoParaDescartar ? setConfirmando(true) : alCancelar())}
            >
              Cancelar
            </Button>
          </div>
          {!conCambios && (
            <p id={idNota} className={styles.notaChica}>
              No hay cambios para guardar.
            </p>
          )}
        </form>
      </FormProvider>

      <ConfirmDialog
        abierto={confirmando}
        onAbiertoChange={setConfirmando}
        titulo="¿Descartar los cambios?"
        descripcion={
          perfil
            ? 'Lo que cambiaste en este perfil no se guarda.'
            : 'El perfil que estás armando no se guarda.'
        }
        textoConfirmar="Descartar los cambios"
        textoCancelar="Seguir editando"
        peligro
        onConfirmar={alCancelar}
      />
    </section>
  );
}
