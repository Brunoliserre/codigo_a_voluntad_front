import { ErrorDeApi } from '../api/cliente.js';
import { FRASES } from '../lib/errores.js';
import FormularioIngreso from './FormularioIngreso.jsx';

// En /catalogo no hay sesión real: «Ingresar» no hace nada. Cada estado se muestra de entrada.
const noHaceNada = async () => {};

const datosQueNoCoinciden = new ErrorDeApi({
  status: 401,
  codigo: 'CREDENCIALES_INVALIDAS',
  frase: '',
  sinRespuesta: false,
  cuerpo: null,
});
const sinConexion = new ErrorDeApi({
  status: null,
  codigo: null,
  frase: FRASES.RED,
  sinRespuesta: true,
  cuerpo: null,
});

export default {
  titulo: 'Ingresar',
  grupo: 'Pantallas',
  descripcion:
    'Pantalla de Tomás (ficha tomas-login-registro.md, X-09). Cada variante es un estado de la ficha. El título va como h3 y el resumen de errores no toma el foco, para no mover el del catálogo.',
  variantes: [
    {
      nombre: 'Vacía',
      descripcion: 'Así llega la persona, desde la cabecera o redirigida desde una ruta privada.',
      render: () => <FormularioIngreso entrar={noHaceNada} nivelTitulo={3} enfocar={false} />,
    },
    {
      nombre: 'Errores de validación',
      descripcion:
        'Enviado vacío: cada error junto a su campo y, con dos o más, el resumen arriba con un enlace a cada uno. En la pantalla el foco va al resumen.',
      render: () => (
        <FormularioIngreso entrar={noHaceNada} nivelTitulo={3} enfocar={false} validarAlMontar />
      ),
    },
    {
      nombre: 'Datos que no coinciden',
      descripcion: '401 al ingresar: el email queda y la contraseña se borra.',
      render: () => (
        <FormularioIngreso
          entrar={noHaceNada}
          nivelTitulo={3}
          enfocar={false}
          valoresIniciales={{ email: 'ana@mail.com', password: '' }}
          errorInicial={datosQueNoCoinciden}
        />
      ),
    },
    {
      nombre: 'Sin conexión',
      descripcion: 'No llegó respuesta: «Reintentar» y lo escrito sigue en el formulario.',
      render: () => (
        <FormularioIngreso
          entrar={noHaceNada}
          nivelTitulo={3}
          enfocar={false}
          valoresIniciales={{ email: 'ana@mail.com', password: 'unaClaveSegura' }}
          errorInicial={sinConexion}
        />
      ),
    },
  ],
};
