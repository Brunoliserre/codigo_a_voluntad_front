import { Rol } from '../dominio.js';
import { claves, db, nuevoId, sesion } from '../estado.js';
import * as esquemas from '../esquemas.js';
import { CLAVE_DE_PRUEBA } from '../fixtures/usuarios.js';
import {
  fallar,
  get,
  json,
  leerConsulta,
  leerJson,
  post,
  sinContenido,
  validar,
} from '../respuestas.js';
import { usuarioDTO } from '../serializadores.js';
import { exigirSesion } from '../sesion.js';
import { crearColaboradoraEnLaBase } from './colaboradoras.js';
import { crearColectivoEnLaBase } from './colectivos.js';

/**
 * Auth. El backend responde con el JWT en una cookie httpOnly; acá no hay cookie y la sesión es el usuario
 * actual de los mocks (ver ../sesion.js). Cada respuesta trae el usuario con la forma de `/auth/yo`.
 */

const emailEnUso = (email) => db.usuarios.some((u) => u.email === email);

export const handlersDeAuth = [
  // Crea la cuenta con su perfil (colaboradora o colectivo) y la deja con sesión
  post('/auth/registro', async ({ request }) => {
    const datos = validar(esquemas.registro, await leerJson(request));
    if (emailEnUso(datos.email))
      fallar('EMAIL_EN_USO', `Ya existe una cuenta con el email ${datos.email}`);

    const esColaboradora = datos.tipo === Rol.COLABORADORA;
    const perfil = esColaboradora
      ? crearColaboradoraEnLaBase(datos.colaboradora)
      : crearColectivoEnLaBase(datos.colectivo);
    const usuario = {
      id: nuevoId(),
      email: datos.email,
      rol: datos.tipo,
      colectivoId: esColaboradora ? null : perfil.id,
      colaboradoraId: esColaboradora ? perfil.id : null,
    };
    db.usuarios.push(usuario);
    claves.set(usuario.id, datos.password);
    sesion.usuarioId = usuario.id;
    return json(usuarioDTO(usuario), 201);
  }),

  // Siempre 200: si el email (normalizado como en el registro) ya tiene cuenta, disponible es false
  get('/auth/email-disponible', ({ request }) => {
    const { email } = leerConsulta(request, esquemas.emailDisponible);
    return json({ email, disponible: !emailEnUso(email) });
  }),

  // Mismo mensaje (CREDENCIALES_INVALIDAS) si el email no existe o la contraseña no coincide
  post('/auth/login', async ({ request }) => {
    const datos = validar(esquemas.login, await leerJson(request));
    const usuario = db.usuarios.find((u) => u.email === datos.email);
    const clave = usuario ? (claves.get(usuario.id) ?? CLAVE_DE_PRUEBA) : null;
    if (!usuario || clave !== datos.password) fallar('CREDENCIALES_INVALIDAS');
    sesion.usuarioId = usuario.id;
    return json(usuarioDTO(usuario));
  }),

  // El front no puede leer la cookie (es httpOnly): llama a esto al cargar para saber quién es y con qué rol
  get('/auth/yo', () => json(usuarioDTO(exigirSesion()))),

  // Sin sesión también responde 204
  post('/auth/logout', () => {
    sesion.usuarioId = null;
    return sinContenido();
  }),
];
