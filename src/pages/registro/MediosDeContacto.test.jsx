import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { Rol } from '../../lib/enums.js';
import FormularioRegistro from './FormularioRegistro.jsx';

// Los medios de contacto con su casilla «Es mi medio preferido» (MediosDeContacto), en el paso 2 del registro de quien
// colabora. Mi perfil dibuja el mismo paso; su test cubre el guardado. Las habilidades las responde MSW.

vi.setConfig({ testTimeout: 20000 });

beforeAll(() => {
  window.scrollTo = vi.fn();
});

const DE_INICIO = { email: 'nueva@mail.com', password: 'unaClaveSegura', nickname: 'nuevadev' };

function Muestra({ registrar, valores }) {
  const [paso, setPaso] = useState(2);
  return (
    <MemoryRouter>
      <FormularioRegistro
        rol={Rol.COLABORADORA}
        paso={paso}
        onPasoChange={setPaso}
        registrar={registrar}
        conBorrador={false}
        valoresIniciales={{ ...DE_INICIO, ...valores }}
      />
    </MemoryRouter>
  );
}

function montar(valores = {}) {
  const registrar = vi.fn(async () => {});
  render(<Muestra registrar={registrar} valores={valores} />);
  return { user: userEvent.setup(), registrar };
}

const casilla = (medio) =>
  screen.getByRole('checkbox', { name: `Es mi medio preferido: ${medio}` });
const campo = (etiqueta) => screen.getByLabelText(new RegExp(`^${etiqueta}`));
// El paso tiene otras regiones vivas (el Stepper, por ejemplo): se mira el texto de todas
const regionesVivas = () => screen.getAllByRole('status').map((region) => region.textContent);
// El nodo de la región viva que dice `texto` (cada anuncio es un nodo nuevo)
const nodoAnunciado = (texto) =>
  screen
    .getAllByRole('status')
    .map((region) => region.firstElementChild)
    .find((nodo) => nodo?.textContent === texto);
const YA_NO_WHATSAPP = 'WhatsApp ya no es tu medio preferido: el campo quedó vacío.';
const CON_DOS_MEDIOS = { medioEmail: 'nueva@mail.com', medioWhatsapp: '+54 9 11 2332-4212' };

describe('MediosDeContacto: el medio preferido', () => {
  test('cada medio tiene su casilla y el nombre dice de qué medio es', () => {
    montar();
    expect(casilla('email')).not.toBeChecked();
    expect(casilla('WhatsApp')).not.toBeChecked();
    expect(casilla('SMS')).not.toBeChecked();
    expect(screen.queryByRole('combobox', { name: /Medio preferido/ })).not.toBeInTheDocument();
  });

  test('marcar una casilla desmarca la anterior', async () => {
    const { user } = montar(CON_DOS_MEDIOS);

    await user.click(casilla('email'));
    expect(casilla('email')).toBeChecked();

    await user.click(casilla('WhatsApp'));
    expect(casilla('WhatsApp')).toBeChecked();
    expect(casilla('email')).not.toBeChecked();
  });

  test('tocar la marcada la desmarca y queda sin preferencia; con Espacio también', async () => {
    const { user } = montar(CON_DOS_MEDIOS);

    await user.click(casilla('WhatsApp'));
    await user.click(casilla('WhatsApp'));
    expect(casilla('WhatsApp')).not.toBeChecked();

    casilla('email').focus();
    await user.keyboard(' ');
    expect(casilla('email')).toBeChecked();
    await user.keyboard(' ');
    expect(casilla('email')).not.toBeChecked();
  });

  test('sin dato no queda preferido: la casilla sigue sin marcar y dice qué falta', async () => {
    const { user } = montar();
    const aviso = 'Para que el SMS sea tu medio preferido, primero escribí el número en el campo.';

    await user.click(casilla('SMS'));
    expect(casilla('SMS')).not.toBeChecked();
    // No es un error (no hay nada mal escrito): va como ayuda junto a la casilla, sin aria-invalid
    expect(casilla('SMS')).not.toHaveAttribute('aria-invalid');
    expect(casilla('SMS')).toHaveAccessibleDescription(aviso);
    expect(screen.queryByText(/^Error:/)).not.toBeInTheDocument();
    // Se anuncia una sola vez, por la región viva, porque el foco queda en la casilla
    expect(regionesVivas().filter((texto) => texto === aviso)).toHaveLength(1);

    // Tocarla otra vez dibuja un nodo nuevo en la región, así el lector lo vuelve a decir
    const primero = nodoAnunciado(aviso);
    await user.click(casilla('SMS'));
    expect(nodoAnunciado(aviso)).not.toBe(primero);
    expect(primero).not.toBeInTheDocument();

    // Con el número escrito, el aviso se va y ya se puede marcar
    await user.type(campo('Teléfono para SMS'), '11 2332-4212');
    expect(casilla('SMS')).not.toHaveAccessibleDescription(aviso);
    expect(regionesVivas()).not.toContain(aviso);
    await user.click(casilla('SMS'));
    expect(casilla('SMS')).toBeChecked();
  });

  test('si se borra el dato del medio preferido, la casilla se desmarca', async () => {
    const { user } = montar(CON_DOS_MEDIOS);

    await user.click(casilla('WhatsApp'));
    expect(regionesVivas()).not.toContain(YA_NO_WHATSAPP);
    await user.clear(campo('WhatsApp'));
    expect(casilla('WhatsApp')).not.toBeChecked();
    // El foco está en el campo: la región viva dice que la casilla se desmarcó, una sola vez
    expect(regionesVivas().filter((texto) => texto === YA_NO_WHATSAPP)).toHaveLength(1);

    // Al volver a escribir el número, el aviso ya no vale y sale de la región
    await user.type(campo('WhatsApp'), '11 2332-4212');
    expect(regionesVivas()).not.toContain(YA_NO_WHATSAPP);
  });

  test('el pedido manda el medio preferido marcado y el resumen lo muestra', async () => {
    const { user, registrar } = montar(CON_DOS_MEDIOS);

    await user.click(casilla('email'));
    await user.click(casilla('WhatsApp'));
    await user.click(screen.getByRole('button', { name: 'Siguiente: revisar' }));
    const termino = await screen.findByText('Medio preferido', { selector: 'dt' });
    expect(termino.nextElementSibling).toHaveTextContent('WhatsApp');

    await user.click(screen.getByRole('button', { name: 'Crear la cuenta' }));
    await waitFor(() => expect(registrar).toHaveBeenCalledTimes(1));
    expect(registrar.mock.calls[0][0].colaboradora.medioPreferido).toBe('WHATSAPP');
  });

  test('sin casilla marcada, el pedido no manda medio preferido', async () => {
    const { user, registrar } = montar(CON_DOS_MEDIOS);

    await user.click(screen.getByRole('button', { name: 'Siguiente: revisar' }));
    const termino = await screen.findByText('Medio preferido', { selector: 'dt' });
    expect(termino.nextElementSibling).toHaveTextContent('Sin preferencia');

    await user.click(screen.getByRole('button', { name: 'Crear la cuenta' }));
    await waitFor(() => expect(registrar).toHaveBeenCalledTimes(1));
    expect(registrar.mock.calls[0][0].colaboradora.medioPreferido).toBeUndefined();
  });

  test('un preferido sin su medio (un borrador viejo) muestra la regla en la casilla marcada', async () => {
    const { user, registrar } = montar({ medioPreferido: 'SMS' });

    expect(casilla('SMS')).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Siguiente: revisar' }));
    expect(
      await screen.findByText('El medio preferido tiene que ser uno de los que cargaste.')
    ).toBeInTheDocument();
    expect(casilla('SMS')).toHaveAttribute('aria-invalid', 'true');
    expect(casilla('SMS')).toHaveFocus();
    expect(registrar).not.toHaveBeenCalled();
  });
});
