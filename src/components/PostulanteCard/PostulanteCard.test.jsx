import { createRef } from 'react';
import { act, render, screen, within } from '@testing-library/react';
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
    montar({ postulacion: p, numero: 3 });

    expect(screen.getByRole('heading', { level: 4, name: 'Postulación 3' })).toBeInTheDocument();
    expect(screen.queryByText(/anónima/i)).not.toBeInTheDocument();
  });

  test('anónima pendiente: «Postulación anónima N», sin nombre ni enlace (D5, D6)', () => {
    montar({ postulacion: postulacion(K.camilaTurnosFrontend), numero: 2 });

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
    montar({ postulacion: p, numero: 3, onAceptar, onRechazar: () => {} });

    const tarjeta = screen.getByRole('article', { name: 'Postulación anónima 3' });
    expect(tarjeta).not.toHaveTextContent('Nombre Filtrado');
    expect(within(tarjeta).queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText(/aparece como «Persona anónima»/)).not.toBeInTheDocument();
    expect(
      within(tarjeta).getByRole('list', { name: 'Habilidades de Postulación anónima 3' })
    ).toBeInTheDocument();

    const perfil = p.perfil.descripcion;
    const aceptar = screen.getByRole('button', {
      name: `Aceptar la postulación anónima 3 a ${perfil}`,
    });
    expect(
      screen.getByRole('button', { name: `Rechazar la postulación anónima 3 a ${perfil}` })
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
    const perfil = p.perfil.descripcion;
    montar({ postulacion: p, onAceptar, onRechazar });

    await user.click(
      screen.getByRole('button', { name: `Aceptar la postulación de ${nombre} a ${perfil}` })
    );
    expect(onAceptar).toHaveBeenCalledWith(p);

    await user.click(
      screen.getByRole('button', { name: `Rechazar la postulación de ${nombre} a ${perfil}` })
    );
    expect(onRechazar).toHaveBeenCalledWith(p);
    // La tarjeta no cambia de estado por su cuenta
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
  });

  test('en una anónima, los botones nombran la postulación y el perfil', () => {
    const p = postulacion(K.camilaTurnosFrontend);
    const perfil = p.perfil.descripcion;
    montar({ postulacion: p, numero: 1, onAceptar: () => {}, onRechazar: () => {} });

    expect(
      screen.getByRole('button', { name: `Aceptar la postulación anónima 1 a ${perfil}` })
    ).toHaveAttribute('data-variante', 'principal');
    expect(
      screen.getByRole('button', { name: `Rechazar la postulación anónima 1 a ${perfil}` })
    ).toHaveAttribute('data-variante', 'contorno');
  });

  test('con teclado: Tab llega a Aceptar y a Rechazar, Enter y Espacio los activan', async () => {
    const user = userEvent.setup();
    const onAceptar = vi.fn();
    const onRechazar = vi.fn();
    const p = postulacion(K.valentinaTurnosFrontend);
    montar({ postulacion: p, onAceptar, onRechazar });

    await user.tab(); // enlace al perfil
    await user.tab();
    expect(screen.getByRole('button', { name: /^Aceptar la postulación de/ })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onAceptar).toHaveBeenCalledTimes(1);

    await user.tab();
    expect(screen.getByRole('button', { name: /^Rechazar la postulación de/ })).toHaveFocus();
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

    const boton = screen.getByRole('button', { name: /^Aceptar la postulación de/ });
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

    const rechazar = screen.getByRole('button', { name: /^Rechazar la postulación de/ });
    expect(rechazar).toHaveAttribute('aria-disabled', 'true');
    await user.click(rechazar);
    expect(onRechazar).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /^Aceptando la postulación de/ })).toHaveAttribute(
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

    const aceptar = screen.getByRole('button', { name: /^Aceptar la postulación de/ });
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
    expect(screen.getByRole('button', { name: /^Aceptar la postulación de/ })).not.toHaveAttribute(
      'aria-disabled'
    );
    expect(screen.getByRole('button', { name: /^Rechazar la postulación de/ })).not.toHaveAttribute(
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
    await user.click(screen.getByRole('button', { name: /^Aceptar la postulación de/ }));
    expect(nota()).toHaveTextContent(/directo, sin diálogo.*toast/);
    await user.click(screen.getByRole('button', { name: /^Rechazar la postulación de/ }));
    expect(nota()).toHaveTextContent(/confirmar con ConfirmDialog/);
  });

  test('el contacto se ve solo con la postulación aceptada (D6)', () => {
    const contacto = contactoDe(ID.colaboradora.valentina);
    montar({ postulacion: postulacion(K.valentinaTurnosFrontend), contacto });
    expect(screen.queryByText(/Contacto de/)).not.toBeInTheDocument();
  });

  test('aceptada: muestra el contacto con su medio preferido', () => {
    montar({
      postulacion: postulacion(K.anaTurnosFrontend),
      contacto: contactoDe(ID.colaboradora.ana),
    });

    const nombre = postulacion(K.anaTurnosFrontend).colaboradora.nombreVisible;
    expect(screen.getByRole('region', { name: `Contacto de ${nombre}` })).toContainElement(
      screen.getByRole('heading', { level: 5, name: `Contacto de ${nombre}` })
    );
    const email = screen.getByRole('link', {
      name: `Escribir a ${nombre} por email: ana@mail.com`,
    });
    // A la vista, el enlace sigue diciendo solo la dirección.
    expect(email).toHaveTextContent(/^ana@mail\.com$/);
    expect(email).toHaveAttribute('href', 'mailto:ana@mail.com');
    expect(screen.getByText(/Email: .*· Prefiere este medio/)).toBeInTheDocument();
    expect(screen.queryByText(/el que prefiere/)).not.toBeInTheDocument();
    expect(screen.getByText(/En el equipo desde el/)).toBeInTheDocument();
  });

  test('WhatsApp: enlace a wa.me solo con dígitos, texto «Abrir WhatsApp» y el número al lado como texto', () => {
    montar({
      postulacion: postulacion(K.anaTurnosFrontend),
      contacto: contactoDe(ID.colaboradora.ana),
    });

    const enlace = screen.getByRole('link', {
      name: /^Abrir WhatsApp para escribirle a .+ \(abre otra app o sitio\)$/,
    });
    expect(enlace).toHaveAttribute('href', 'https://wa.me/5491155550101');
    expect(enlace).toHaveTextContent(/^Abrir WhatsApp$/);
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

    const medio = screen
      .getByRole('link', { name: /^Abrir WhatsApp para escribirle a .+/ })
      .closest('li');
    expect(medio).toHaveTextContent(
      /WhatsApp: Abrir WhatsApp \+54 9 261 555-0104 · Prefiere este medio/
    );
    expect(screen.getByRole('link', { name: /por email: vale\.rojas@mail\.com$/ })).toHaveAttribute(
      'href',
      'mailto:vale.rojas@mail.com'
    );
  });

  test('SMS: enlace sms: con el número normalizado, texto «Mandar un SMS» y el número al lado', () => {
    montar({
      postulacion: postulacion(K.anaTurnosFrontend),
      contacto: contactoDe(ID.colaboradora.tomas),
    });

    const enlace = screen.getByRole('link', { name: /^Mandar un SMS a .+/ });
    expect(enlace).toHaveAttribute('href', 'sms:+5493515550103');
    expect(enlace).toHaveTextContent(/^Mandar un SMS$/);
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

  test('los botones se ven cortos y el resto del nombre accesible queda para lectores (decisión 41)', () => {
    montar({
      postulacion: postulacion(K.valentinaTurnosFrontend),
      onAceptar: () => {},
      onRechazar: () => {},
    });

    for (const verbo of ['Aceptar', 'Rechazar']) {
      const boton = screen.getByRole('button', { name: new RegExp(`^${verbo} la postulación de`) });
      // El texto visible es el verbo solo, y el nombre accesible empieza por él (orden por voz).
      expect(within(boton).getByText(verbo)).not.toHaveClass('visually-hidden');
      expect(within(boton).queryByText(new RegExp(`^${verbo} la postulación`))).toBeNull();
    }
  });

  test('no anónima sin nombre (backend de hoy): «la postulación N a ‹perfil›»', () => {
    const p = { ...postulacion(K.valentinaTurnosFrontend), colaboradora: null };
    montar({ postulacion: p, numero: 2, onAceptar: () => {}, onRechazar: () => {} });

    const perfil = p.perfil.descripcion;
    expect(
      screen.getByRole('button', { name: `Aceptar la postulación 2 a ${perfil}` })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: `Rechazar la postulación 2 a ${perfil}` })
    ).toBeInTheDocument();
  });

  test('sin perfil en el DTO, el nombre accesible no deja un «a» colgado', () => {
    const p = { ...postulacion(K.camilaTurnosFrontend), perfil: null };
    montar({ postulacion: p, numero: 2, onAceptar: () => {} });
    expect(
      screen.getByRole('button', { name: 'Aceptar la postulación anónima 2' })
    ).toBeInTheDocument();
  });

  test('`numero` manda; `numeroAnonima` se acepta por compatibilidad', () => {
    const p = postulacion(K.camilaTurnosFrontend);
    const { rerender } = montar({ postulacion: p, numeroAnonima: 4 });
    expect(screen.getByRole('heading', { name: 'Postulación anónima 4' })).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <PostulanteCard postulacion={p} numero={1} numeroAnonima={4} />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Postulación anónima 1' })).toBeInTheDocument();
  });

  test('mientras se acepta, el botón ocupado nombra la postulación y el perfil', () => {
    const p = postulacion(K.valentinaTurnosFrontend);
    montar({ postulacion: p, onAceptar: () => {}, accionEnCurso: 'aceptar' });
    const nombre = `Aceptando la postulación de ${p.colaboradora.nombreVisible} a ${p.perfil.descripcion}…`;
    expect(screen.getByRole('button', { name: nombre })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent(nombre);
  });

  test('el título tiene tabIndex -1, queda fuera del Tab y la pantalla le pasa el foco con tituloRef', async () => {
    const user = userEvent.setup();
    const tituloRef = createRef();
    montar({
      postulacion: postulacion(K.camilaTurnosFrontend),
      numero: 1,
      tituloRef,
      onAceptar: () => {},
    });

    const titulo = screen.getByRole('heading', { level: 4, name: 'Postulación anónima 1' });
    expect(tituloRef.current).toBe(titulo);
    expect(titulo).toHaveAttribute('tabindex', '-1');

    await user.tab();
    expect(screen.getByRole('button', { name: /^Aceptar/ })).toHaveFocus();

    act(() => tituloRef.current.focus());
    expect(titulo).toHaveFocus();
  });

  test('tituloRef también acepta una función (un ref por tarjeta en un Map)', () => {
    const titulos = new Map();
    const p = postulacion(K.valentinaTurnosFrontend);
    montar({ postulacion: p, tituloRef: (el) => titulos.set(p.id, el) });
    expect(titulos.get(p.id)).toBe(screen.getByRole('heading', { level: 4 }));
  });

  test('el botón inactivo por la otra acción lleva una nota que dice por qué', async () => {
    const user = userEvent.setup();
    const onRechazar = vi.fn();
    const props = {
      postulacion: postulacion(K.valentinaTurnosFrontend),
      onAceptar: () => {},
      onRechazar,
    };
    const { rerender } = montar({ ...props, accionEnCurso: 'aceptar' });

    const rechazar = screen.getByRole('button', { name: /^Rechazar la postulación de/ });
    expect(rechazar).toHaveAccessibleDescription(
      'Mientras se acepta esta postulación no se puede rechazar.'
    );
    await user.click(rechazar);
    expect(onRechazar).not.toHaveBeenCalled();

    rerender(
      <MemoryRouter>
        <PostulanteCard
          {...props}
          accionEnCurso="rechazar"
          motivoSinAceptar="El perfil tiene el cupo completo."
        />
      </MemoryRouter>
    );
    expect(
      screen.getByRole('button', { name: /^Aceptar la postulación de/ })
    ).toHaveAccessibleDescription(
      'El perfil tiene el cupo completo. Mientras se rechaza esta postulación no se puede aceptar.'
    );
    expect(
      screen.queryByText('Mientras se acepta esta postulación no se puede rechazar.')
    ).not.toBeInTheDocument();
  });

  test('sin acción en curso no hay nota de espera', () => {
    montar({
      postulacion: postulacion(K.valentinaTurnosFrontend),
      onAceptar: () => {},
      onRechazar: () => {},
    });
    expect(screen.queryByText(/no se puede (aceptar|rechazar)/)).not.toBeInTheDocument();
  });

  test('el contacto pone primero el medio preferido', () => {
    montar({
      postulacion: postulacion(K.anaTurnosFrontend),
      contacto: {
        medioPreferido: 'SMS',
        mediosDeContacto: [
          { tipo: 'EMAIL', valor: 'ana@mail.com' },
          { tipo: 'WHATSAPP', valor: '+54 9 11 5555-0101' },
          { tipo: 'SMS', valor: '+54 9 11 5555-0102' },
        ],
      },
    });

    const medios = within(screen.getByRole('region', { name: /^Contacto de/ })).getAllByRole(
      'listitem'
    );
    expect(medios.map((li) => li.textContent.split(':')[0])).toEqual([
      'Mensaje de texto (SMS)',
      'Email',
      'WhatsApp',
    ]);
    expect(medios[0]).toHaveTextContent(/Prefiere este medio/);
  });

  test('mailto: un email con parámetros no los inyecta', () => {
    montar({
      postulacion: postulacion(K.anaTurnosFrontend),
      contacto: {
        medioPreferido: 'EMAIL',
        mediosDeContacto: [
          { tipo: 'EMAIL', valor: 'x@y.com?body=hola' },
          { tipo: 'EMAIL', valor: 'x@y.com?bcc=otro@z.com' },
          { tipo: 'EMAIL', valor: 'sin arroba' },
        ],
      },
    });

    const enlaces = screen.getAllByRole('link', { name: /por email/ });
    expect(enlaces).toHaveLength(1);
    expect(enlaces[0]).toHaveAttribute('href', 'mailto:x@y.com%3Fbody%3Dhola');
    // Con dos «@» o sin «@» no hay enlace: el valor se ve como texto.
    expect(screen.getByText(/x@y\.com\?bcc=otro@z\.com/).closest('a')).toBeNull();
    expect(screen.getByText(/sin arroba/).closest('a')).toBeNull();
  });

  test('las bajas llevan los rótulos del colectivo (rotuloDeColaboracion, decisión 38)', () => {
    const base = postulacion(K.anaTurnosFrontend);
    const casos = [
      [{ estado: 'CANCELADA', bajaPor: 'COLABORADORA' }, 'Retirada'],
      [{ estado: 'FINALIZADA', bajaPor: 'COLECTIVO' }, 'Dada de baja'],
      [{ estado: 'CANCELADA', bajaPor: 'CIERRE_DEL_PROYECTO' }, 'Cerrada al finalizar el proyecto'],
      [{ estado: 'FINALIZADA', bajaPor: 'CIERRE_DEL_PROYECTO' }, 'Finalizó con el proyecto'],
    ];
    for (const [cambio, texto] of casos) {
      const { unmount } = montar({ postulacion: { ...base, ...cambio } });
      expect(screen.getByText(texto)).toBeInTheDocument();
      expect(screen.queryByText(/^(Cancelada|Finalizada)$/)).not.toBeInTheDocument();
      unmount();
    }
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
