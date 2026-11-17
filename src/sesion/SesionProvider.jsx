import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/cliente.js';
import { SesionContext, VALOR_SIN_SESION } from './SesionContext.js';

/**
 * Provee la sesión a toda la app (va en App.jsx, por fuera del router). La forma del valor está en
 * SesionContext.js: `{ usuario, cargando, vencida, entrar, registrar, salir }`.
 *
 * Dos modos:
 * - **Real** (sin la prop `usuario`, como en App.jsx): al montar pide GET /api/auth/yo. Mientras tanto
 *   `cargando` es `true`. Con 200 hay sesión; con 401 (o sin respuesta) no hay. El token vive en la cookie
 *   httpOnly: el front nunca lo lee ni lo guarda.
 * - **De muestra** (con la prop `usuario`, aunque sea `null`): entrega lo que recibe y no pide nada. Lo usan
 *   /catalogo y los tests que necesitan una sesión fija.
 *
 * Sesión vencida (D9): el JWT dura una hora y no se renueva. Un 401 en cualquier pedido hecho CON sesión deja
 * `usuario: null` y `vencida: true`; RutaPrivada lleva entonces a /sesion-vencida?volver=<origen>. El 401 de
 * POST /auth/login (datos que no coinciden) y el de GET /auth/yo al cargar (no hay sesión) llegan sin sesión, así
 * que no cuentan. Se engancha con un interceptor propio sobre el cliente de API (src/api/cliente.js, X-10): no
 * hace falta tocar ese archivo, y el interceptor se quita al desmontar.
 *
 * Caché de consultas: al cerrar la sesión, sea con `salir()` o porque venció, se vacía la caché de TanStack Query
 * (X-10), para que la próxima persona que use el mismo navegador no vea datos de la anterior. Por eso el modo real
 * tiene que ir dentro de <ProveedorDeConsultas> (App.jsx ya lo hace).
 *
 * @param {object} props
 * @param {object | null} [props.usuario] Modo de muestra: el usuario con sesión o null.
 * @param {(credenciales: { email: string, password: string }) => Promise<object>} [props.entrar] Modo de muestra.
 * @param {(datos: object) => Promise<object>} [props.registrar] Modo de muestra.
 * @param {() => (void | Promise<void>)} [props.salir] Modo de muestra: qué hacer al tocar «Salir».
 * @param {import('react').ReactNode} props.children
 */
export default function SesionProvider(props) {
  return props.usuario === undefined ? <SesionReal {...props} /> : <SesionDeMuestra {...props} />;
}

function SesionDeMuestra({ usuario, entrar, registrar, salir, children }) {
  const valor = useMemo(
    () => ({
      usuario,
      cargando: false,
      vencida: false,
      entrar: entrar ?? VALOR_SIN_SESION.entrar,
      registrar: registrar ?? VALOR_SIN_SESION.registrar,
      salir: salir ?? VALOR_SIN_SESION.salir,
    }),
    [usuario, entrar, registrar, salir]
  );
  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

const SIN_SESION = { usuario: null, cargando: false, vencida: false };

function SesionReal({ children }) {
  const queryClient = useQueryClient();
  const [estado, setEstado] = useState({ ...SIN_SESION, cargando: true });
  // El interceptor lee el usuario de acá: así no se vuelve a registrar cada vez que cambia la sesión
  const usuarioRef = useRef(null);

  useEffect(() => {
    usuarioRef.current = estado.usuario;
  }, [estado.usuario]);

  useEffect(() => {
    const interceptor = api.interceptors.response.use(undefined, (error) => {
      if (error?.status === 401 && usuarioRef.current) {
        usuarioRef.current = null;
        queryClient.clear();
        setEstado({ ...SIN_SESION, vencida: true });
      }
      return Promise.reject(error);
    });
    return () => api.interceptors.response.eject(interceptor);
  }, [queryClient]);

  useEffect(() => {
    let vigente = true;
    api
      .get('/auth/yo')
      .then(({ data }) => vigente && setEstado({ ...SIN_SESION, usuario: data }))
      // 401: no hay sesión. Sin respuesta tampoco se puede saber quién es: se navega como visitante.
      .catch(() => vigente && setEstado(SIN_SESION));
    return () => {
      vigente = false;
    };
  }, []);

  // Rechaza con un ErrorDeApi (401 si los datos no coinciden): Ingresar decide qué mostrar.
  const entrar = useCallback(async ({ email, password }) => {
    const { data } = await api.post('/auth/login', { email, password });
    setEstado({ ...SIN_SESION, usuario: data });
    return data;
  }, []);

  // Crea la cuenta con su perfil (POST /auth/registro) y la deja con la sesión iniciada: el backend responde 201
  // con el usuario y la cookie. Rechaza con un ErrorDeApi (409 email en uso, 400 validación…): Registro decide
  // qué mostrar.
  const registrar = useCallback(async (datos) => {
    const { data } = await api.post('/auth/registro', datos);
    setEstado({ ...SIN_SESION, usuario: data });
    return data;
  }, []);

  // `usuario` pasa a null recién cuando el backend respondió. Si falla, rechaza y la sesión sigue: el menú de
  // cuenta avisa con un Toast.
  const salir = useCallback(async () => {
    await api.post('/auth/logout');
    queryClient.clear();
    setEstado(SIN_SESION);
  }, [queryClient]);

  const valor = useMemo(
    () => ({ ...estado, entrar, registrar, salir }),
    [estado, entrar, registrar, salir]
  );
  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}
