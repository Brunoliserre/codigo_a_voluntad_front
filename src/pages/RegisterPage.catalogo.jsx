import { useState } from 'react';
import { ErrorDeApi } from '../api/cliente.js';
import { FRASES } from '../lib/errores.js';
import { Rol } from '../lib/enums.js';
import FormularioRegistro from './registro/FormularioRegistro.jsx';

// En /catalogo no se crea nada: «Crear la cuenta» no hace nada y no hay borrador. Los pasos se mueven con los
// botones, sin tocar la URL. El título va como h3 y nada toma el foco, para no mover el del catálogo.
const noHaceNada = async () => {};

const cuenta = { email: 'nueva@mail.com', password: 'unaClaveSegura' };
const perfil = {
  ...cuenta,
  nickname: 'nuevadev',
  pronombres: ['ELLE'],
  presentacion: 'Hago frontend hace dos años y quiero sumar horas a una causa.',
  cuentaGithub: 'nuevadev',
  medioEmail: 'nueva@mail.com',
  medioWhatsapp: '+54 9 11 2332-4212',
  aceptaMensajesInternos: true,
  aceptaNotificacionesExternas: true,
  medioPreferido: 'WHATSAPP',
};
const colectivo = {
  ...cuenta,
  email: 'huerta@sur.org',
  nombre: 'Huerta Sur',
  tipoColectivo: 'ONG',
  descripcion: 'Una huerta comunitaria que reparte verdura en el barrio.',
};

const emailEnUso = new ErrorDeApi({
  status: 409,
  codigo: 'EMAIL_EN_USO',
  frase: '',
  sinRespuesta: false,
  cuerpo: null,
});
const corte = new ErrorDeApi({
  status: null,
  codigo: null,
  frase: FRASES.CORTE_AL_ENVIAR,
  sinRespuesta: true,
  cuerpo: null,
});

function Muestra({ pasoInicial = 1, ...props }) {
  const [paso, setPaso] = useState(pasoInicial);
  return (
    <FormularioRegistro
      paso={paso}
      onPasoChange={setPaso}
      registrar={noHaceNada}
      conBorrador={false}
      enfocar={false}
      nivelTitulo={3}
      {...props}
    />
  );
}

export default {
  titulo: 'Crear cuenta',
  grupo: 'Pantallas',
  descripcion:
    'Pantalla de Tomás (ficha tomas-login-registro.md, N-114). Tres pasos con el paso en la URL (?paso=N) en la app; acá se mueven con los botones. Cada variante es un estado de la ficha.',
  variantes: [
    {
      nombre: 'Paso 1, vacío',
      descripcion: 'Así llega la persona desde «Sumarme para colaborar».',
      render: () => <Muestra rol={Rol.COLABORADORA} />,
    },
    {
      nombre: 'Paso 2 de quien colabora',
      descripcion:
        'Cómo la ven, habilidades (de GET /habilidades), GitHub y GitLab, y mensajes y contacto con los tres medios fijos, cada uno con su casilla «Es mi medio preferido» (acá, WhatsApp). Marcar una desmarca la otra; sin dato no se marca y dice qué falta.',
      render: () => <Muestra rol={Rol.COLABORADORA} pasoInicial={2} valoresIniciales={perfil} />,
    },
    {
      nombre: 'Paso 2 del colectivo',
      descripcion:
        'Nombre, tipo, qué hace y la ubicación opcional. La localidad espera a la provincia.',
      render: () => <Muestra rol={Rol.COLECTIVO} pasoInicial={2} valoresIniciales={colectivo} />,
    },
    {
      nombre: 'Resumen de quien colabora',
      descripcion: 'Un bloque por paso, cada uno con su «Editar…».',
      render: () => <Muestra rol={Rol.COLABORADORA} pasoInicial={3} valoresIniciales={perfil} />,
    },
    {
      nombre: 'Email en uso',
      descripcion:
        '409 al crear: vuelve al paso 1 con el error junto a Email y el enlace para ingresar.',
      render: () => (
        <Muestra
          rol={Rol.COLABORADORA}
          pasoInicial={3}
          valoresIniciales={{ ...perfil, email: 'ana@mail.com' }}
          errorInicial={emailEnUso}
        />
      ),
    },
    {
      nombre: 'Corte al crear',
      descripcion:
        'No llegó respuesta: no se sabe si se creó. «Volver a intentar» y «Probar ingresar».',
      render: () => (
        <Muestra
          rol={Rol.COLECTIVO}
          pasoInicial={3}
          valoresIniciales={colectivo}
          errorInicial={corte}
        />
      ),
    },
  ],
};
