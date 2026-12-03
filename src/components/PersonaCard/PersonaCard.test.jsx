import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { ID } from '../../mocks';
import { db } from '../../mocks/estado.js';
import { colaboradoraDTO } from '../../mocks/serializadores.js';
import PersonaCard from './PersonaCard.jsx';
import { textoPronombres } from './persona.js';

const persona = (id) => colaboradoraDTO(db.colaboradoras.find((c) => c.id === id));

function montar(props) {
  return render(
    <MemoryRouter initialEntries={['/colaboradoras']}>
      <Routes>
        <Route path="/colaboradoras" element={<PersonaCard {...props} />} />
        <Route path="/colaboradoras/:id" element={<p>Perfil público</p>} />
        <Route path="/colaboradoras/:id/mensaje" element={<p>Enviar mensaje</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('PersonaCard', () => {
  test('muestra el nombre como título, los pronombres, las habilidades y la presentación', () => {
    montar({ persona: persona(ID.colaboradora.ana) });

    expect(screen.getByRole('article', { name: 'anadev' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'anadev' })).toBeInTheDocument();
    expect(screen.getByText('Ella')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Habilidades de anadev' })).toBeInTheDocument();
    expect(screen.getByText(/interfaces claras y accesibles/)).toBeInTheDocument();
  });

  test('las acciones dicen de quién son y llevan al perfil y al mensaje', async () => {
    const user = userEvent.setup();
    montar({ persona: persona(ID.colaboradora.ana) });

    expect(screen.getByRole('link', { name: 'Ver perfil de anadev' })).toHaveAttribute(
      'href',
      `/colaboradoras/${ID.colaboradora.ana}`
    );
    await user.click(screen.getByRole('link', { name: 'Enviar mensaje a anadev' }));
    expect(screen.getByText('Enviar mensaje')).toBeInTheDocument();
  });

  test('si la persona no recibe mensajes, «Enviar mensaje» queda inactivo con la nota del motivo', async () => {
    const user = userEvent.setup();
    const tomas = persona(ID.colaboradora.tomas);
    montar({ persona: tomas });

    const boton = screen.getByRole('button', { name: `Enviar mensaje a ${tomas.nombreVisible}` });
    expect(boton).toHaveAttribute('aria-disabled', 'true');
    expect(boton).toHaveAccessibleDescription(
      `${tomas.nombreVisible} no recibe mensajes por la plataforma.`
    );
    await user.click(boton);
    expect(screen.getByRole('article')).toBeInTheDocument(); // no navegó
  });

  test('sin proyecto activo, «Enviar mensaje» se describe con el aviso de la pantalla', () => {
    render(
      <MemoryRouter>
        <p id="sin-proyecto">Necesitás un proyecto activo.</p>
        <PersonaCard persona={persona(ID.colaboradora.ana)} idMotivoSinMensaje="sin-proyecto" />
      </MemoryRouter>
    );

    const boton = screen.getByRole('button', { name: 'Enviar mensaje a anadev' });
    expect(boton).toHaveAttribute('aria-disabled', 'true');
    expect(boton).toHaveAccessibleDescription('Necesitás un proyecto activo.');
  });

  test('sin acciones (aside de Enviar mensaje) no dibuja botones ni enlaces', () => {
    montar({ persona: persona(ID.colaboradora.ana), acciones: false });

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('sin habilidades ni presentación lo dice en texto', () => {
    montar({
      persona: { ...persona(ID.colaboradora.ana), habilidades: [], presentacion: '  ' },
    });

    expect(screen.getByText('Todavía no cargó habilidades.')).toBeInTheDocument();
    expect(screen.getByText('Todavía no escribió una presentación.')).toBeInTheDocument();
  });
});

describe('textoPronombres', () => {
  test('une los pronombres y usa el texto propio de OTRO', () => {
    expect(textoPronombres([{ pronombre: 'ELLA' }])).toBe('Ella');
    expect(textoPronombres([{ pronombre: 'EL' }, { pronombre: 'ELLE' }])).toBe('Él / Elle');
    expect(textoPronombres([{ pronombre: 'OTRO', otroPronombre: ' ella/elle ' }])).toBe(
      'ella/elle'
    );
    expect(textoPronombres([{ pronombre: 'OTRO', otroPronombre: null }])).toBe('Otro');
    expect(textoPronombres([])).toBe('');
    expect(textoPronombres(null)).toBe('');
  });
});
