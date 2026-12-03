import SesionProvider from '../sesion/SesionProvider.jsx';
import Footer from './Footer.jsx';
import { sesionColectivo } from './muestras.js';

export default {
  titulo: 'Footer',
  grupo: 'Componentes',
  descripcion:
    'Pie del sitio en columnas: la marca (lleva a la portada) y qué es Código a Voluntad, «En el sitio» y «Sobre este trabajo». Tres columnas desde 48em, dos desde 30em y una en el celular.',
  variantes: [
    {
      nombre: 'Sin sesión',
      descripcion:
        '«En el sitio» tiene Explorar proyectos, Crear cuenta e Ingresar. En el celular los enlaces van en fila para que el pie no quede alto.',
      render: () => (
        <SesionProvider usuario={null}>
          <Footer />
        </SesionProvider>
      ),
    },
    {
      nombre: 'Con sesión',
      descripcion:
        'Con la sesión iniciada no tiene sentido crear cuenta ni ingresar: «En el sitio» queda con Explorar proyectos.',
      render: () => (
        <SesionProvider usuario={sesionColectivo}>
          <Footer />
        </SesionProvider>
      ),
    },
    {
      nombre: 'Con barra inferior',
      descripcion:
        'En el celular, con y sin sesión, el pie deja abajo el alto de la barra para que no tape su final.',
      render: () => (
        <SesionProvider usuario={null}>
          <Footer conBarraInferior />
        </SesionProvider>
      ),
    },
  ],
};
