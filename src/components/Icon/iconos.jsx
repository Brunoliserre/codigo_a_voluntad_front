/* Los íconos del sprite de la maqueta Huerta (D21), unificados y sin duplicar: cada pantalla traía su propio
   <svg class="sprite"> con los <symbol> que usaba y acá están todos, una sola vez.

   Cada entrada es `{ trazo?, dibujo }`: `dibujo` son los elementos SVG sobre un viewBox de 24 × 24 y `trazo` marca
   los íconos de línea (los de la navegación), que se dibujan con contorno y sin relleno. Los demás se rellenan.
   Los dos casos usan currentColor: el ícono toma el color del texto que lo rodea.
   Para agregar uno: una entrada nueva acá (en orden alfabético) y listo; el catálogo y el test lo recorren solos. */

export const ICONOS = {
  abajo: {
    dibujo: (
      <path d="M12 3a1 1 0 0 1 1 1v13.6l5.3-5.3a1 1 0 0 1 1.4 1.4l-7 7a1 1 0 0 1-1.4 0l-7-7a1 1 0 1 1 1.4-1.4l5.3 5.3V4a1 1 0 0 1 1-1z" />
    ),
  },
  actividad: {
    trazo: true,
    dibujo: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="3" />
        <path d="M8 9h8M8 13h8M8 17h5" />
      </>
    ),
  },
  arriba: {
    dibujo: (
      <path d="M12 21a1 1 0 0 1-1-1V6.4l-5.3 5.3a1 1 0 0 1-1.4-1.4l7-7a1 1 0 0 1 1.4 0l7 7a1 1 0 0 1-1.4 1.4L13 6.4V20a1 1 0 0 1-1 1z" />
    ),
  },
  check: {
    dibujo: (
      <path d="M20.7 5.3a1 1 0 0 1 0 1.4l-11 11a1 1 0 0 1-1.4 0l-5-5a1 1 0 1 1 1.4-1.4L9 15.6 19.3 5.3a1 1 0 0 1 1.4 0z" />
    ),
  },
  codigo: {
    dibujo: (
      <path d="M8.7 6.3a1 1 0 0 1 0 1.4L4.4 12l4.3 4.3a1 1 0 1 1-1.4 1.4l-5-5a1 1 0 0 1 0-1.4l5-5a1 1 0 0 1 1.4 0zm6.6 0a1 1 0 0 1 1.4 0l5 5a1 1 0 0 1 0 1.4l-5 5a1 1 0 0 1-1.4-1.4l4.3-4.3-4.3-4.3a1 1 0 0 1 0-1.4z" />
    ),
  },
  desplegar: {
    trazo: true,
    dibujo: <path d="M6 9l6 6 6-6" />,
  },
  explorar: {
    trazo: true,
    dibujo: (
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16l4.5 4.5" />
      </>
    ),
  },
  ingresar: {
    trazo: true,
    dibujo: (
      <>
        <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
        <path d="M10 8l4 4-4 4M14 12H3.5" />
      </>
    ),
  },
  lista: {
    dibujo: (
      <>
        <rect x="3" y="5" width="18" height="3" rx="1.5" />
        <rect x="3" y="10.5" width="18" height="3" rx="1.5" />
        <rect x="3" y="16" width="18" height="3" rx="1.5" />
      </>
    ),
  },
  luna: {
    dibujo: <path d="M21 13.5A9 9 0 0 1 10.5 3a7.5 7.5 0 1 0 10.5 10.5z" />,
  },
  mapa: {
    dibujo: <path d="M9 3 3 5v16l6-2 6 2 6-2V3l-6 2-6-2zm1 2.2 4 1.3v12.3l-4-1.3z" />,
  },
  mensajes: {
    trazo: true,
    dibujo: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="3" />
        <path d="M4 7.5l8 6 8-6" />
      </>
    ),
  },
  menu: {
    trazo: true,
    dibujo: <path d="M4 6h16M4 12h16M4 18h16" />,
  },
  persona: {
    dibujo: (
      <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.2-8 5v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1c0-2.8-3.6-5-8-5z" />
    ),
  },
  personas: {
    trazo: true,
    dibujo: (
      <>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 19.5a6.5 6.5 0 0 1 13 0" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M16.5 14a5 5 0 0 1 5 5.5" />
      </>
    ),
  },
  pin: {
    dibujo: (
      <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.6A2.6 2.6 0 1 1 12 6.4a2.6 2.6 0 0 1 0 5.2z" />
    ),
  },
  proyectos: {
    trazo: true,
    dibujo: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  },
  sitio: {
    dibujo: (
      <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 9h-3a15.6 15.6 0 0 0-1.3-5.6A8 8 0 0 1 18.9 11zM12 4.1c.9 1.2 1.8 3.5 2 6.9h-4c.2-3.4 1.1-5.7 2-6.9zM9.4 5.4A15.6 15.6 0 0 0 8.1 11h-3a8 8 0 0 1 4.3-5.6zM5.1 13h3a15.6 15.6 0 0 0 1.3 5.6A8 8 0 0 1 5.1 13zm6.9 6.9c-.9-1.2-1.8-3.5-2-6.9h4c-.2 3.4-1.1 5.7-2 6.9zm2.6-1.3a15.6 15.6 0 0 0 1.3-5.6h3a8 8 0 0 1-4.3 5.6z" />
    ),
  },
  sol: {
    dibujo: (
      <>
        <circle cx="12" cy="12" r="5" />
        <path d="M12 1.5a1 1 0 0 1 1 1V5a1 1 0 0 1-2 0V2.5a1 1 0 0 1 1-1zm0 17a1 1 0 0 1 1 1v2.5a1 1 0 0 1-2 0V19.5a1 1 0 0 1 1-1zM1.5 12a1 1 0 0 1 1-1H5a1 1 0 0 1 0 2H2.5a1 1 0 0 1-1-1zm17 0a1 1 0 0 1 1-1h2.5a1 1 0 0 1 0 2H19.5a1 1 0 0 1-1-1zM4.6 4.6a1 1 0 0 1 1.4 0L7.8 6.4A1 1 0 0 1 6.4 7.8L4.6 6a1 1 0 0 1 0-1.4zm11.6 11.6a1 1 0 0 1 1.4 0l1.8 1.8a1 1 0 0 1-1.4 1.4l-1.8-1.8a1 1 0 0 1 0-1.4zM4.6 19.4a1 1 0 0 1 0-1.4l1.8-1.8a1 1 0 0 1 1.4 1.4L6 19.4a1 1 0 0 1-1.4 0zM16.2 7.8a1 1 0 0 1 0-1.4L18 4.6A1 1 0 0 1 19.4 6l-1.8 1.8a1 1 0 0 1-1.4 0z" />
      </>
    ),
  },
  sumarse: {
    trazo: true,
    dibujo: (
      <>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 19.5a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6" />
      </>
    ),
  },
};
