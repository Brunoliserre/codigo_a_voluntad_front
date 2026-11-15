import ErrorPage from './ErrorPage.jsx';

// En /catalogo la vista ya tiene su <h1>: cada variante ya tiene su <h2>: las muestras usan nivelTitulo={3} (el contrato del catálogo no admite otro h2 adentro) y enfocar={false} para no robar el foco.
// En una pantalla real se usa <ErrorPage tipo="…" /> tal cual.

export default {
  titulo: 'ErrorPage',
  grupo: 'Componentes',
  descripcion:
    'Página de error: qué pasó y un camino de vuelta. Pone el h1 y le da el foco al montarse. Recibe el tipo y, si hace falta, los enlaces y la ruta del login.',
  variantes: [
    {
      nombre: 'No existe',
      descripcion: 'El 404. Sugiere ir a Explorar.',
      render: () => <ErrorPage tipo="no-existe" nivelTitulo={3} enfocar={false} />,
    },
    {
      nombre: 'Sin permiso',
      descripcion: 'El 403. El rol no puede ver esta página.',
      render: () => <ErrorPage tipo="sin-permiso" nivelTitulo={3} enfocar={false} />,
    },
    {
      nombre: 'Sesión vencida',
      descripcion:
        'El 401. Lleva al login (la ruta la arma quien conecta la sesión) y dice que después se vuelve a la página de origen.',
      render: () => (
        <ErrorPage
          tipo="sesion-vencida"
          rutaIngreso="/ingresar?volver=%2Fproyectos%2F7"
          nivelTitulo={3}
          enfocar={false}
        />
      ),
    },
    {
      nombre: 'Con texto y enlaces propios',
      descripcion: 'Para una pantalla concreta, como el proyecto que ya no existe.',
      render: () => (
        <ErrorPage
          nivelTitulo={3}
          enfocar={false}
          titulo="No encontramos este proyecto"
          descripcion="Puede que el colectivo lo haya eliminado o que el enlace esté incompleto."
          acciones={[{ texto: 'Explorar proyectos', href: '/proyectos' }]}
        />
      ),
    },
    {
      nombre: 'Textos largos',
      descripcion: 'Para revisar que no desborde a 320 px ni con el texto al 200 %.',
      render: () => (
        <ErrorPage
          nivelTitulo={3}
          enfocar={false}
          titulo="No encontramos el proyecto de registro de raciones y donaciones del comedor comunitario"
          descripcion="Puede que el colectivo lo haya eliminado, que el enlace que seguiste esté incompleto o que lo hayan cambiado de nombre hace poco. Probá buscándolo desde Explorar proyectos."
          acciones={[
            { texto: 'Explorar proyectos que buscan colaboración', href: '/proyectos' },
            { texto: 'Ir al inicio', href: '/' },
          ]}
        />
      ),
    },
  ],
};
