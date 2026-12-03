import { numero } from '../lib/formato.js';
import { Rol, rotulo } from '../lib/enums.js';

/**
 * Destinos de la navegación principal por rol (mapa del sitio, reglas 1 a 3; decisiones 22 y 61 de la maqueta).
 * Los usan la cabecera (escritorio) y la barra inferior (celular): los mismos destinos en los dos lugares, con y
 * sin sesión.
 *
 * Cada destino: `{ clave, texto, corto, ruta, seccion, icono, conContador, principal }`
 * - `texto`: rótulo en la cabecera. `corto`: rótulo en la barra inferior, donde el lugar es poco.
 * - `ruta`: adónde lleva. `seccion`: prefijo de las rutas que cuentan como «estar ahí» (aria-current).
 * - `conContador`: lleva el contador de no leídos (solo Mensajes de la persona colaboradora).
 * - `principal`: en la cabecera va como botón principal en vez de enlace (solo Crear cuenta, sin sesión).
 */
const EXPLORAR = {
  clave: 'explorar',
  texto: 'Explorar proyectos',
  corto: 'Explorar',
  ruta: '/proyectos',
  seccion: '/proyectos',
  icono: 'explorar',
};

const POR_ROL = {
  [Rol.COLABORADORA]: [
    EXPLORAR,
    {
      clave: 'mi-actividad',
      texto: 'Mi actividad',
      corto: 'Mi actividad',
      ruta: '/mi-actividad/postulaciones',
      seccion: '/mi-actividad',
      icono: 'actividad',
    },
    {
      clave: 'mensajes',
      texto: 'Mensajes',
      corto: 'Mensajes',
      ruta: '/mensajes',
      seccion: '/mensajes',
      icono: 'mensajes',
      conContador: true,
    },
  ],
  // Sin Mensajes hasta que exista el endpoint de enviados (extra P2, mapa del sitio).
  [Rol.COLECTIVO]: [
    {
      clave: 'mis-proyectos',
      texto: 'Mis proyectos',
      corto: 'Mis proyectos',
      ruta: '/mis-proyectos',
      seccion: '/mis-proyectos',
      icono: 'proyectos',
    },
    {
      clave: 'personas',
      texto: 'Personas',
      corto: 'Personas',
      ruta: '/colaboradoras',
      seccion: '/colaboradoras',
      icono: 'personas',
    },
  ],
};

// Sin sesión (decisión 61): además de Explorar, las dos puertas de entrada, a la vista también en el celular.
const SIN_SESION = [
  EXPLORAR,
  {
    clave: 'ingresar',
    texto: 'Ingresar',
    corto: 'Ingresar',
    ruta: '/ingresar',
    icono: 'ingresar',
  },
  {
    clave: 'crear-cuenta',
    texto: 'Crear cuenta',
    corto: 'Crear cuenta',
    ruta: '/registro',
    seccion: '/registro',
    icono: 'sumarse',
    principal: true,
  },
];

/** Destinos de la navegación principal del rol. Sin sesión, o con un rol sin pantallas propias, solo Explorar. */
export function destinosDe(usuario) {
  return (usuario && POR_ROL[usuario.rol]) || [EXPLORAR];
}

/**
 * Navegación principal sin sesión (decisión 61): Explorar, Ingresar y Crear cuenta. La misma lista en la cabecera
 * (desde 48em) y en la barra inferior (celular).
 */
export function destinosSinSesion() {
  return SIN_SESION;
}

/** Inicio de cada rol (D28): adonde se llega después de ingresar y adonde vuelve un 403. */
export function inicioDe(rol) {
  if (rol === Rol.COLABORADORA) return '/mi-actividad/postulaciones';
  if (rol === Rol.COLECTIVO) return '/mis-proyectos';
  // Administración en la Entrega 3 (decisión 62, de Nico del 16/11/2026): /admin es el panel, ya no es provisoria.
  if (rol === Rol.ADMIN) return '/admin';
  return '/';
}

/**
 * Valor de aria-current de un enlace: 'page' si es la página actual, 'true' si la página actual está dentro de
 * su sección (por ejemplo, un proyecto dentro de Explorar) y undefined si no.
 */
export function ariaCurrent({ ruta, seccion }, pathname) {
  if (pathname === ruta) return 'page';
  if (seccion && (pathname === seccion || pathname.startsWith(`${seccion}/`))) return 'true';
  return undefined;
}

/** Nombre que se muestra de la cuenta: el `nombre` de la sesión o, si no hay, el email. */
export function nombreDe(usuario) {
  return usuario?.nombre || usuario?.email || 'Tu cuenta';
}

/** Hasta dos iniciales del nombre, para el avatar: «Comedor Alegre» → «CA», «anadev» → «A». */
export function inicialesDe(nombre) {
  const palabras = nombre
    .replace(/@.*$/, '')
    .split(/[\s._-]+/)
    .filter(Boolean);
  return palabras
    .slice(0, 2)
    .map((palabra) => palabra[0].toLocaleUpperCase('es-AR'))
    .join('');
}

/** Enlaces del menú de cuenta según el rol (mapa del sitio: «Mi perfil o Mi organización · Salir»). */
export function enlacesDeCuenta(rol) {
  if (rol === Rol.COLABORADORA) return [{ texto: 'Mi perfil', ruta: '/perfil' }];
  if (rol === Rol.COLECTIVO) return [{ texto: 'Mi organización', ruta: '/organizacion' }];
  return [];
}

/** Rótulo del rol para mostrar debajo del nombre en el menú de cuenta. */
export const rotuloDeRol = (rol) => rotulo(Rol, rol);

/** Lo que se lee después de «Mensajes»: «, 3 sin leer». Vacío si no hay contador o es cero. */
export function textoSinLeer(cantidad) {
  return cantidad > 0 ? `, ${numero(cantidad)} sin leer` : '';
}

/** Lo que se ve en la insignia: el número, o «99+» si no entra. */
export function insigniaSinLeer(cantidad) {
  return cantidad > 99 ? '99+' : numero(cantidad);
}
