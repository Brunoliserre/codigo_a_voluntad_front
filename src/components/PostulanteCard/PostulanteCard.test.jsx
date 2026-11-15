import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import { ID } from '../../mocks/fixtures/index.js';
import { db } from '../../mocks/estado.js';
import { colaboracionParaElColectivoDTO, contactoDTO } from '../../mocks/serializadores.js';
import catalogo from './PostulanteCard.catalogo.jsx';
import PostulanteCard from './PostulanteCard.jsx';

const K = ID.colaboracion;
const postulacion = (id) =>
  colaboracionParaElColectivoDTO(db.colaboraciones.find((c) => c.id === id));
const contactoDe = (id) => contactoDTO(db.colaboradoras.find((c) => c.id === id));

const montar = (props) =>
  render(
    <MemoryRouter>
      <PostulanteCard {...props} />
    </MemoryRouter>
  );

describe('PostulanteCard', () => {
  test('con nombre visible: el nombre es un enlace al perfil público (D6)', () => {
    const p = postulacion(K.valentinaTurnosFrontend);
    montar({ postulacion: p });

    const tarjeta = screen.getByRole('article', { name: p.colaboradora.nombreVisible });
    const enlace = within(tarjeta).getByRole('link', { name: p.colaboradora.nombreVisible });
    expect(enlace).toHaveAttribute('href', `/colaboradoras/${p.colaboradora.id}`);
    expect(within(tarjeta).getByRole('heading', { level: 4 })).toContainElement(enlace);
  });

  test('no anónima sin nombre en el DTO (backend de hoy): «Postulación N», sin decir «anónima»', () => {
    const p = { ...postulacion(K.valentinaTurnosFrontend), colaboradora: null };
    montar({ postulacion: p, numeroAnonima: 3 });

    expect(screen.getByRole('heading', { level: 4, name: 'Postulación 3' })).toBeInTheDocument();
    expect(screen.queryByText(/anónima/i)).not.toBeInTheDocument();
  });

  test('anónima pendiente: «Postulación anónima N», sin nombre ni enlace (D5, D6)', () => {
    montar({ postulacion: postulacion(K.camilaTurnosFrontend), numeroAnonima: 2 });

    expect(
      screen.getByRole('heading', { level: 4, name: 'Postulación anónima 2' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  test('anónima pendiente con colaboradora en el DTO: igual no muestra el nombre (defensa de D6)', async () => {
    const user = userEvent.setup();
    const base = postulacion(K.camilaTurnosFrontend);
    const p = {
      ...base,
      colaboradora: { id: 'colaboradora-filtrada', nombreVisible: 'Nombre Filtrado' },
    };
    expect(p.anonima).toBe(true);
    expect(p.estado).toBe('PENDIENTE');
    const onAceptar = vi.fn();
    montar({ postulacion: p, numeroAnonima: 3, onAceptar, onRechazar: () => {} });

    const tarjeta = screen.getByRole('article', { name: 'Postulación anónima 3' });
    expect(tarjeta).not.toHaveTextContent('Nombre Filtrado');
    expect(within(tarjeta).queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText(/aparece como «Persona anónima»/)).not.toBeInTheDocument();
    expect(
      within(tarjeta).getByRole('list', { name: 'Habilidades de Postulación anónima 3' })
    ).toBeInTheDocument();

    const aceptar = screen.getByRole('button', { name: 'Aceptar postulación anónima 3' });
    expect(
      screen.getByRole('button', { name: 'Rechazar postulación anónima 3' })
    ).toBeInTheDocument();
    await user.tab();
    expect(aceptar).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onAceptar).toHaveBeenCalledWith(p);
  });

  test('muestra habilidades y presentación para evaluar', () => {
    const p = postulacion(K.valentinaTurnosFrontend);
    montar({ postulacion: p });

    const lista = screen.getByRole('list', {
      name: `Habilidades de ${p.colaboradora.nombreVisible}`,
    });
    expect(within(lista).getAllByRole('listitem')).toHaveLength(p.postulante.habilidades.length);
    expect(screen.getByText(p.postulante.presentacion)).toBeInTheDocument();
  });

  test('el estado va en palabras (el color no es la única señal)', () => {
    const { rerender } = montar({ postulacion: postulacion(K.valentinaTurnosFrontend) });
    expect(screen.getByText('Pendiente')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <PostulanteCard postulacion={postulacion(K.tomasTurnosDiseno)} />
      </MemoryRouter>
    );
    expect(screen.getByText('Rechazada')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('las acciones dicen a quién y llaman a los callbacks: la tarjeta no decide', async () => {
    const user = userEvent.setup();
    const onAceptar = vi.fn();
    const onRechazar = vi.fn();
    const p = postulacion(K.valentinaTurnosFrontend);
    const nombre = p.colaboradora.nombreVisible;
    montar({ postulacion: p, onAceptar, onRechazar });

    await user.click(screen.getByRole('button', { name: `Aceptar a ${nombre}` }));
    expect(onAceptar).toHaveBeenCalledWith(p);

    await user.click(screen.getByRole('button', { name: `Rechazar a ${nombre}` }));
    expect(onRechazar).toHaveBeenCalledWith(p);
    // La tarjeta no cambia de estado por su cuenta
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
  });

  test('en una anónima, los botones nombran la postulación', () => {
    montar({
      postulacion: postulacion(K.camilaTurnosFrontend),
      numeroAnonima: 1,
      onAceptar: () => {},
      onRechazar: () => {},
    });

    expect(screen.getByRole('button', { name: 'Aceptar postulación anónima 1' })).toHaveAttribute(
      'data-variante',
      'principal'
    );
    expect(screen.getByRole('button', { name: 'Rechazar postulación anónima 1' })).toHaveAttribute(
      'data-variante',
      'contorno'
    );
  });

  test('con teclado: Tab llega a Aceptar y a Rechazar, Enter y Espacio los activan', async () => {
    const user = userEvent.setup();
    const onAceptar = vi.fn();
    const onRechazar = vi.fn();
    const p = postulacion(K.valentinaTurnosFrontend);
    montar({ postulacion: p, onAceptar, onRechazar });

    await user.tab(); // enlace al perfil
    await user.tab();
    expect(screen.getByRole('button', { name: /^Aceptar a/ })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onAceptar).toHaveBeenCalledTimes(1);

    await user.tab();
    expect(screen.getByRole('button', { name: /^Rechazar a/ })).toHaveFocus();
    await user.keyboard(' ');
    expect(onRechazar).toHaveBeenCalledTimes(1);
  });

  test('con el cupo completo, Aceptar sigue alcanzable, explica por qué y no hace nada', async () => {
    const user = userEvent.setup();
    const onAceptar = vi.fn();
    montar({
      postulacion: postulacion(K.valentinaTurnosFrontend),
      onAceptar,
      motivoSinAceptar: 'El perfil tiene el cupo completo.',
    });

    const boton = screen.getByRole('button', { name: /^Aceptar a/ });
    expect(boton).toHaveAttribute('aria-disabled', 'true');
    expect(boton).toHaveAccessibleDescription('El perfil tiene el cupo completo.');
    await user.click(boton);
    expect(onAceptar).not.toHaveBeenCalled();
  });

  test('mientras se acepta, Rechazar queda con aria-disabled y no llama a onRechazar', async () => {
    const user = userEvent.setup();
    const onAceptar = vi.fn();
    const onRechazar = vi.fn();
    montar({
      postulacion: postulacion(K.valentinaTurnosFrontend),
      onAceptar,
      onRechazar,
      accionEnCurso: 'aceptar',
    });

    const rechazar = screen.getByRole('button', { name: /^Rechazar a/ });
    expect(rechazar).toHaveAttribute('aria-disabled', 'true');
    await user.click(rechazar);
    expect(onRechazar).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /^Aceptando a/ })).toHaveAttribute(
      'aria-busy',
      'true'
    );
  });

  test('mientras se rechaza, Aceptar queda con aria-disabled y no llama a onAceptar', async () => {
    const user = userEvent.setup();
    const onAceptar = vi.fn();
    const onRechazar = vi.fn();
    montar({
      postulacion: postulacion(K.valentinaTurnosFrontend),
      onAceptar,
      onRechazar,
      accionEnCurso: 'rechazar',
    });

    const aceptar = screen.getByRole('button', { name: /^Aceptar a/ });
    expect(aceptar).toHaveAttribute('aria-disabled', 'true');
    await user.click(aceptar);
    expect(onAceptar).not.toHaveBeenCalled();
  });

  test('sin acción en curso, ninguno de los dos botones queda inactivo', () => {
    montar({
      postulacion: postulacion(K.valentinaTurnosFrontend),
      onAceptar: () => {},
      onRechazar: () => {},
    });
    expect(screen.getByRole('button', { name: /^Aceptar a/ })).not.toHaveAttribute('aria-disabled');
    expect(screen.getByRole('button', { name: /^Rechazar a/ })).not.toHaveAttribute(
      'aria-disabled'
    );
  });

  test('la nota del catálogo: Aceptar llama a la API directo y solo Rechazar se confirma', async () => {
    const user = userEvent.setup();
    const variante = catalogo.variantes.find((v) => v.nombre === 'Pendiente con nombre');
    const Muestra = variante.render;
    render(
      <MemoryRouter>
        <Muestra />
      </MemoryRouter>
    );

    const nota = () => screen.getAllByRole('status').find((el) => el.tagName === 'P');
    await user.click(screen.getByRole('button', { name: /^Aceptar a/ }));
    expect(nota()).toHaveTextContent(/directo, sin diálogo.*toast/);
    await user.click(screen.getByRole('button', { name: /^Rechazar a/ }));
    expect(nota()).toHaveTextContent(/confirmar con ConfirmDialog/);
  });

  test('el contacto se ve solo con la postulación aceptada (D6)', () => {
    const contacto = contactoDe(ID.colaboradora.valentina);
    montar({ postulacion: postulacion(K.valentinaTurnosFrontend), contacto });
    expect(screen.queryByText('Contacto')).not.toBeInTheDocument();
  });

  test('aceptada: muestra el contacto con su medio preferido', () => {
    montar({
      postulacion: postulacion(K.anaTurnosFrontend),
      contacto: contactoDe(ID.colaboradora.ana),
    });

    expect(screen.getByText('Contacto')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'ana@mail.com' })).toHaveAttribute(
      'href',
      'mailto:ana@mail.com'
    );
    expect(screen.getByText(/Email: .*· Prefiere este medio/)).toBeInTheDocument();
    expect(screen.queryByText(/el que prefiere/)).not.toBeInTheDocument();
    expect(screen.getByText(/En el equipo desde el/)).toBeInTheDocument();
  });

  test('WhatsApp: enlace a wa.me solo con dígitos, texto «Abrir WhatsApp» y el número al lado como texto', () => {
    montar({
      postulacion: postulacion(K.anaTurnosFrontend),
      contacto: contactoDe(ID.colaboradora.ana),
    });

    const enlace = screen.getByRole('link', { name: 'Abrir WhatsApp' });
    expect(enlace).toHaveAttribute('href', 'https://wa.me/5491155550101');
    expect(enlace).not.toHaveTextContent('+54');
    const numero = screen.getByText('+54 9 11 5555-0101');
    expect(numero.closest('a')).toBeNull();
    expect(numero.closest('li')).toContainElement(enlace);
    // Solo el medio preferido (Email) lleva el rótulo
    expect(screen.getAllByText(/Prefiere este medio/)).toHaveLength(1);
  });

  test('WhatsApp preferido: el rótulo «Prefiere este medio» queda junto a ese medio', () => {
    montar({
      postulacion: postulacion(K.anaTurnosFrontend),
      contacto: contactoDe(ID.colaboradora.valentina),
    });

    const medio = screen.getByRole('link', { name: 'Abrir WhatsApp' }).closest('li');
    expect(medio).toHaveTextContent(
      /WhatsApp: Abrir WhatsApp \+54 9 261 555-0104 · Prefiere este medio/
    );
    expect(screen.getByRole('link', { name: 'vale.rojas@mail.com' })).toHaveAttribute(
      'href',
      'mailto:vale.rojas@mail.com'
    );
  });

  test('SMS: enlace sms: con el número normalizado, texto «Mandar un SMS» y el número al lado', () => {
    montar({
      postulacion: postulacion(K.anaTurnosFrontend),
      contacto: contactoDe(ID.colaboradora.tomas),
    });

    const enlace = screen.getByRole('link', { name: 'Mandar un SMS' });
    expect(enlace).toHaveAttribute('href', 'sms:+5493515550103');
    const numero = screen.getByText('+54 9 351 555-0103');
    expect(numero.closest('a')).toBeNull();
    expect(numero.closest('li')).toContainElement(enlace);
  });

  test('un medio sin número usable se muestra como texto, sin enlace roto', () => {
    montar({
      postulacion: postulacion(K.anaTurnosFrontend),
      contacto: {
        medioPreferido: 'WHATSAPP',
        mediosDeContacto: [{ tipo: 'WHATSAPP', valor: 'sin número' }],
      },
    });

    // El único enlace es el del nombre al perfil: el medio sin número no tiene enlace.
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByText(/sin número/)).toBeInTheDocument();
  });

  test('anónima aceptada: el dueño ve el nombre y una nota de cómo se ve en público (D7)', () => {
    const p = postulacion(K.luciaTurnosBackend);
    montar({ postulacion: p, contacto: contactoDe(ID.colaboradora.lucia) });

    expect(screen.getByRole('link', { name: p.colaboradora.nombreVisible })).toBeInTheDocument();
    expect(screen.getByText(/aparece como «Persona anónima»/)).toBeInTheDocument();
    expect(screen.getByText('lucia.fernandez@mail.com')).toBeInTheDocument();
  });

  test('aceptada sin medios de contacto lo dice', () => {
    montar({
      postulacion: postulacion(K.anaTurnosFrontend),
      contacto: contactoDe(ID.colaboradora.sinContacto),
    });
    expect(screen.getByText('No cargó medios de contacto.')).toBeInTheDocument();
  });

  test('toda variante del catálogo se monta', () => {
    for (const variante of catalogo.variantes) {
      const Muestra = variante.render;
      const { unmount } = render(
        <MemoryRouter>
          <Muestra />
        </MemoryRouter>
      );
      expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
      unmount();
    }
  });
});
