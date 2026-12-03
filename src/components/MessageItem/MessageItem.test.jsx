import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import { ID } from '../../mocks/fixtures/index.js';
import { db } from '../../mocks/estado.js';
import { mensajeDTO } from '../../mocks/serializadores.js';
import { fechaCorta } from '../../lib/formato.js';
import catalogo from './MessageItem.catalogo.jsx';
import MessageItem from './MessageItem.jsx';

const M = ID.mensaje;
const mensaje = (id) => mensajeDTO(db.mensajes.find((m) => m.id === id));

const montar = (props) =>
  render(
    <MemoryRouter>
      <ul>
        <MessageItem {...props} />
      </ul>
    </MemoryRouter>
  );

// Como la pantalla: al abrir marca leído y vuelve a pasar el mensaje
function Bandeja({ inicial, onMarcarNoLeido = true }) {
  const [m, setM] = useState(inicial);
  return (
    <ul>
      <MessageItem
        mensaje={m}
        onAbrir={() => setM({ ...m, leido: true })}
        onMarcarNoLeido={onMarcarNoLeido ? () => setM({ ...m, leido: false }) : undefined}
      />
    </ul>
  );
}

describe('MessageItem', () => {
  test('es un ítem de lista con un botón cerrado que controla el cuerpo', () => {
    const m = mensaje(M.anaDeComedorSinLeer);
    montar({ mensaje: m });

    const item = screen.getByRole('listitem');
    const boton = within(item).getByRole('button');
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    const cuerpo = document.getElementById(boton.getAttribute('aria-controls'));
    expect(cuerpo).not.toBeVisible();
    expect(within(item).getByRole('heading', { level: 3 })).toContainElement(boton);
  });

  test('muestra remitente (colectivo), proyecto y fecha argentina', () => {
    const m = mensaje(M.anaDeComedorSinLeer);
    montar({ mensaje: m });

    const boton = screen.getByRole('button');
    expect(boton).toHaveAccessibleName(new RegExp(`De: ${m.colectivo.nombre}`));
    expect(boton).toHaveAccessibleName(new RegExp(`Sobre el proyecto: ${m.proyecto.titulo}`));
    expect(screen.getByText(fechaCorta(m.fecha))).toHaveAttribute('datetime', m.fecha);
  });

  test('sin leer lo dice en palabras, no solo con el color', () => {
    montar({ mensaje: mensaje(M.anaDeComedorSinLeer) });
    expect(screen.getByRole('button')).toHaveAccessibleName(/Sin leer/);
  });

  test('leído no dice «Sin leer»', () => {
    montar({ mensaje: mensaje(M.anaDeComedorLeido) });
    expect(screen.getByRole('button')).not.toHaveAccessibleName(/Sin leer/);
  });

  test('con teclado: Enter abre en el lugar, llama a onAbrir y Espacio cierra', async () => {
    const user = userEvent.setup();
    const onAbrir = vi.fn();
    const m = mensaje(M.anaDeComedorSinLeer);
    montar({ mensaje: m, onAbrir });

    await user.tab();
    const boton = screen.getByRole('button');
    expect(boton).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(m.contenido)).toBeVisible();
    expect(onAbrir).toHaveBeenCalledWith(m);

    await user.keyboard(' ');
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText(m.contenido)).not.toBeVisible();
    expect(onAbrir).toHaveBeenCalledTimes(1);
  });

  test('abierto muestra el perfil y un enlace al proyecto que dice cuál', async () => {
    const user = userEvent.setup();
    const m = mensaje(M.anaDeComedorSinLeer);
    montar({ mensaje: m });

    await user.click(screen.getByRole('button'));
    expect(screen.getByText(`Perfil: ${m.perfil.descripcion}`)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: `Ver el proyecto: ${m.proyecto.titulo}` })
    ).toHaveAttribute('href', `/proyectos/${m.proyecto.id}`);
  });

  test('al abrir se marca leído y se puede volver a marcar como no leído (D29)', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Bandeja inicial={mensaje(M.anaDeComedorSinLeer)} />
      </MemoryRouter>
    );

    expect(screen.queryByRole('button', { name: /Marcar como no leído/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: /Sin leer/ }));
    const fila = screen.getByRole('button', { expanded: true });
    expect(fila).not.toHaveAccessibleName(/Sin leer/);

    await user.click(screen.getByRole('button', { name: /^Marcar como no leído/ }));
    expect(fila).toHaveAccessibleName(/Sin leer/);
  });

  test('al marcar como no leído se cierra y el foco vuelve a la fila, que dice «Sin leer»', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Bandeja inicial={mensaje(M.anaDeComedorLeido)} />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { expanded: false }));
    await user.click(screen.getByRole('button', { name: /^Marcar como no leído/ }));

    const fila = screen.getByRole('button', { name: /Sin leer/ });
    expect(fila).toHaveFocus();
    expect(fila).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: /Marcar como no leído/ })).toBeNull();
  });

  test('mientras se marca dice «Marcando como no leído…» y, si falla (false), queda abierto con el foco en el botón', async () => {
    const user = userEvent.setup();
    let terminar;
    const onMarcarNoLeido = vi.fn(
      () =>
        new Promise((resolver) => {
          terminar = resolver;
        })
    );
    montar({ mensaje: mensaje(M.anaDeComedorLeido), abiertoInicial: true, onMarcarNoLeido });

    const boton = screen.getByRole('button', { name: /^Marcar como no leído/ });
    await user.click(boton);
    expect(boton).toHaveAttribute('aria-busy', 'true');
    expect(boton).toHaveTextContent('Marcando como no leído…');
    await user.click(boton);
    expect(onMarcarNoLeido).toHaveBeenCalledTimes(1);

    await act(async () => terminar(false));
    expect(boton).not.toHaveAttribute('aria-busy');
    expect(boton).toHaveFocus();
    expect(screen.getByRole('button', { expanded: true })).toBeInTheDocument();
  });

  test('sin onMarcarNoLeido no hay acción de no leído (N-207 es opcional)', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Bandeja inicial={mensaje(M.anaDeComedorLeido)} onMarcarNoLeido={false} />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button'));
    expect(screen.queryByRole('button', { name: /Marcar como no leído/ })).toBeNull();
  });

  test('sin colectivo ni proyecto (borrados) no rompe y no ofrece el enlace', async () => {
    const user = userEvent.setup();
    montar({
      mensaje: { ...mensaje(M.anaDeComedorLeido), colectivo: null, proyecto: null, perfil: null },
    });

    await user.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveAccessibleName(/ya no está en la plataforma/);
    expect(screen.queryByRole('link')).toBeNull();
  });

  test('toda variante del catálogo se monta', () => {
    for (const variante of catalogo.variantes) {
      const Muestra = variante.render;
      const { unmount } = render(
        <MemoryRouter>
          <Muestra />
        </MemoryRouter>
      );
      expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0);
      unmount();
    }
  });
});
