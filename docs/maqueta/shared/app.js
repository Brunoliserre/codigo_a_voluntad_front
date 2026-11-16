/* Código a Voluntad — maquetas. JS mínimo y compartido por las tres direcciones.
   Se carga en <head> sin defer: aplica el tema guardado antes del primer pintado y
   engancha el resto en DOMContentLoaded. Todo funciona sin backend; nada se guarda salvo el tema.

   MOVIMIENTO (la coreografía vive en el CSS de cada dirección; acá solo se ponen los ganchos):
   - Estado de cada ítem en data-estado="pendiente|aceptada|rechazada|retirada|leido|no-leido|cumplido|...".
   - Clases transitorias .is-entering / .is-leaving: se ponen al cambiar de estado o de lista y se quitan
     después de var(--motion-duracion-media) (+ escalón). Con los tokens en 0 ms (reduced motion) todo es síncrono.
   - Tarjetas que reaparecen tras filtrar reciben --escalon (0..5) para escalonar la entrada.
   - Barras de cupo y de avance: el ancho cambia al instante y se anima solo transform (scaleX) con la Web Animations API.
   - Aceptar: el ítem cambia de estado al instante, sale con .is-leaving y recién entonces entra en [data-aceptadas] con .is-entering.
     Aceptar y rechazar muestran el mismo aviso con «Deshacer» que Retirar (2026-11-10); el foco nunca cae en el botón de otra persona.
   - Solo A2 Huerta, sin «Deshacer» (decisiones U2/U5): .toast-zona[data-toast-simple] (aviso breve con ✕, Esc, sin robar el foco),
     [data-cupo-group][data-cupo-aria] («Aceptar» con aria-disabled en vez de disabled), [data-set-status][data-confirm-dialog]
     (confirmar antes de rechazar en un <dialog>) y [data-item][data-nombre] (postulación anónima: el nombre se muestra al aceptar).
   - Los filtros de Explorar también ocultan los marcadores del mapa y su lista (data-pin).
   - Solo A2 Huerta, con atributos propios (el resto no los usa): data-menu-movil (menú del celular) y data-filter-chips
     (filtros como chips, aplicados solos y escritos en la URL); ver initMenuMovil e initFiltros.
   - html.is-theming mientras dura el cambio de tema.
   - .is-highlight en tarjeta y marcador del mapa vinculados por data-pin.
   - Toast: .toast (con .is-entering / .is-leaving), contenedor .toast-zona.
   - Carga: [data-loading] visible y aria-busy="true" en [data-results] mientras ?cargando=1. */
(function () {
  'use strict';
  var KEY = 'cav-tema';
  var root = document.documentElement;
  try { var t = localStorage.getItem(KEY); if (t === 'dark' || t === 'light') root.dataset.theme = t; } catch (e) { /* sin storage: sigue el sistema */ }

  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function anunciar(msg) {
    var r = document.getElementById('anuncio');
    if (!r || !msg) return;
    r.textContent = '';
    setTimeout(function () { r.textContent = msg; }, 50);
  }
  function oscuroActivo() {
    if (root.dataset.theme) return root.dataset.theme === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  /* Tokens de movimiento leídos del CSS de la dirección (y del bloque prefers-reduced-motion). */
  function token(nombre) { return getComputedStyle(root).getPropertyValue(nombre).trim(); }
  function ms(nombre) {
    var v = token(nombre), n = parseFloat(v) || 0;
    return /ms$/.test(v) ? n : n * 1000;
  }
  function duracion() { return ms('--motion-duracion-media'); }
  /* Pone una clase transitoria y la quita al terminar la duración del token (más un extra opcional, para escalonar).
     Si el total es 0 ms (reduced motion), quita la clase y llama al callback en el acto: el estado nunca espera a la animación. */
  function transicion(el, clase, despues, extraMs) {
    el.classList.add(clase);
    var total = duracion() + (extraMs || 0);
    var fin = function () { el.classList.remove(clase); if (despues) despues(); };
    if (total > 0) setTimeout(fin, total); else fin();
  }
  /* Barra que cambia de ancho: el ancho se aplica al instante y solo se anima transform (scaleX desde el ancho previo),
     con la duración y la curva de la dirección. Sin Web Animations API o a 0 ms, queda el cambio instantáneo. */
  function animarAncho(el, pctAntes, pctDespues) {
    var d = duracion();
    if (!el.animate || d <= 0 || pctAntes === pctDespues) return;
    var desde = pctDespues > 0 ? pctAntes / pctDespues : 0;
    el.style.transformOrigin = '0 50%';
    el.animate([{ transform: 'scaleX(' + desde + ')' }, { transform: 'scaleX(1)' }], { duration: d, easing: token('--motion-curva') || 'ease-out' });
  }
  function ancho(el, pct) {
    var antes = parseFloat(el.style.width) || 0;
    el.style.width = pct + '%';
    animarAncho(el, antes, pct);
  }

  /* Tema: <button data-theme-toggle aria-pressed>. aria-pressed = modo oscuro activo. */
  function initTema() {
    $$('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(oscuroActivo()));
      b.addEventListener('click', function () {
        var nuevo = oscuroActivo() ? 'light' : 'dark';
        transicion(root, 'is-theming');
        root.dataset.theme = nuevo;
        try { localStorage.setItem(KEY, nuevo); } catch (e) { /* ignorar */ }
        $$('[data-theme-toggle]').forEach(function (x) { x.setAttribute('aria-pressed', String(nuevo === 'dark')); });
      });
    });
  }

  /* Lista / mapa: botones [data-view-btn=lista|mapa] con aria-pressed; paneles [data-view-panel]. */
  function initVistas() {
    var btns = $$('[data-view-btn]');
    if (!btns.length) return;
    function mostrar(v) {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.viewBtn === v)); });
      $$('[data-view-panel]').forEach(function (p) { p.hidden = p.dataset.viewPanel !== v; if (!p.hidden) transicion(p, 'is-entering'); });
      document.body.dataset.vista = v;
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { mostrar(b.dataset.viewBtn); anunciar(b.dataset.viewBtn === 'mapa' ? 'Vista de mapa' : 'Vista de lista'); }); });
    var activo = btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || btns[0];
    btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === activo)); });
    $$('[data-view-panel]').forEach(function (p) { p.hidden = p.dataset.viewPanel !== activo.dataset.viewBtn; });
    document.body.dataset.vista = activo.dataset.viewBtn;
  }

  /* Pestañas ARIA: [role=tablist] > [role=tab][aria-controls]; flechas, Inicio y Fin. */
  function initPestanas() {
    $$('[role="tablist"]').forEach(function (list) {
      var tabs = $$('[role="tab"]', list);
      function activar(tab, foco, inicial) {
        tabs.forEach(function (t) {
          var sel = t === tab;
          t.setAttribute('aria-selected', String(sel));
          t.tabIndex = sel ? 0 : -1;
          var p = document.getElementById(t.getAttribute('aria-controls'));
          if (p) { p.hidden = !sel; if (sel && !inicial) transicion(p, 'is-entering'); }
        });
        if (foco) tab.focus();
        if (!inicial && tab.id && history.replaceState) history.replaceState(null, '', '#' + tab.id);
      }
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { activar(t, false); });
        t.addEventListener('keydown', function (e) {
          var n = null;
          if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
          else if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
          else if (e.key === 'Home') n = tabs[0];
          else if (e.key === 'End') n = tabs[tabs.length - 1];
          if (n) { e.preventDefault(); activar(n, true); }
        });
      });
      var desdeHash = location.hash && tabs.filter(function (t) { return '#' + t.id === location.hash; })[0];
      activar(desdeHash || tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0], false, true);
    });
  }

  /* Filtros de Explorar: <form data-filter-form> con q, provincia, abierta, perfil[].
     Tarjetas [data-card data-provincia data-abierta data-perfiles="front back"].
     Modo «chips» (solo A2 Huerta; se activa con data-filter-chips en el <form>, el resto de las direcciones no lo usa):
     - los filtros se aplican solos: al cambiar un control y, en la búsqueda, 250 ms después de dejar de escribir;
     - los filtros quedan en la URL (q, provincia, abierta=1, perfil repetido) con history.replaceState y se leen al cargar;
     - cada <details data-chip="provincia|perfil" data-chip-base="…"> muestra su valor en [data-chip-rotulo] y se marca
       con data-activo; [data-chip-contexto] lleva el prefijo oculto para lectores («Provincia: »);
     - [data-solo-sin-js] se oculta, [data-solo-con-js] se muestra y [data-solo-con-filtros] solo se ve con algún filtro activo;
     - un solo chip abierto a la vez; se cierra con Esc (el foco vuelve al chip), tocando afuera, con [data-chip-cerrar]
       y, en el de provincia, al elegir. */
  function initFiltros() {
    var form = document.querySelector('[data-filter-form]');
    if (!form) return;
    var chips = form.hasAttribute('data-filter-chips');
    var cards = $$('[data-card]');
    var cuenta = document.querySelector('[data-result-count]');
    var vacio = document.querySelector('[data-empty]');
    var params = new URLSearchParams(location.search);
    if (params.get('q') && form.elements.q) form.elements.q.value = params.get('q');
    if (params.get('provincia') && form.elements.provincia) form.elements.provincia.value = params.get('provincia');
    if (chips) {
      if (params.get('abierta') === '1' && form.elements.abierta) form.elements.abierta.checked = true;
      var deUrl = [];
      params.getAll('perfil').forEach(function (v) { v.split(',').forEach(function (x) { if (x) deUrl.push(x.trim()); }); });
      $$('input[name="perfil"]', form).forEach(function (i) { i.checked = deUrl.indexOf(i.value) !== -1; });
      $$('[data-solo-sin-js]').forEach(function (x) { x.hidden = true; });
      $$('[data-solo-con-js]').forEach(function (x) { x.hidden = false; });
    }
    var norm = function (s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    var firmaPrevia = null, esperaBusqueda = null;
    /* Modo chips: rótulo y estado «activo» de cada chip, visibilidad de «Limpiar filtros» y filtros en la URL. */
    function sincronizarChips(qCrudo, prov, abierta, perfiles, escribirUrl) {
      $$('[data-chip]', form).forEach(function (chip) {
        var base = chip.dataset.chipBase || '', rotulo = base, contexto = '';
        if (chip.dataset.chip === 'provincia' && prov) { rotulo = prov; contexto = base + ': '; }
        if (chip.dataset.chip === 'perfil' && perfiles.length) {
          if (perfiles.length === 1) {
            var marcado = $$('input[name="perfil"]:checked', chip)[0];
            rotulo = marcado.parentNode.textContent.trim(); contexto = base + ': ';
          } else rotulo = base + ' · ' + perfiles.length;
        }
        var r = chip.querySelector('[data-chip-rotulo]'), c = chip.querySelector('[data-chip-contexto]');
        if (r) r.textContent = rotulo;
        if (c) c.textContent = contexto;
        chip.toggleAttribute('data-activo', rotulo !== base);
      });
      var hay = !!(qCrudo || prov || abierta || perfiles.length);
      $$('[data-solo-con-filtros]').forEach(function (b) { b.hidden = !hay; });
      if (!escribirUrl || !history.replaceState) return;
      var p = new URLSearchParams(location.search);
      ['q', 'provincia', 'abierta', 'perfil'].forEach(function (k) { p.delete(k); });
      if (qCrudo) p.set('q', qCrudo);
      if (prov) p.set('provincia', prov);
      if (abierta) p.set('abierta', '1');
      perfiles.forEach(function (v) { p.append('perfil', v); });
      var qs = p.toString();
      try { history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash); } catch (e) { /* sin historial: los filtros siguen funcionando */ }
    }
    function aplicar(avisar) {
      var qCrudo = form.elements.q ? form.elements.q.value.trim() : '';
      var q = norm(qCrudo);
      var prov = form.elements.provincia ? form.elements.provincia.value : '';
      var abierta = form.elements.abierta ? form.elements.abierta.checked : false;
      var perfiles = $$('input[name="perfil"]:checked', form).map(function (i) { return i.value; });
      if (chips) {
        /* Si nada cambió (p. ej. el «change» de la búsqueda después del «input» ya aplicado) no se repite ni se vuelve a anunciar. */
        var firma = [qCrudo, prov, abierta, perfiles.join(',')].join('|');
        if (firma === firmaPrevia) return;
        firmaPrevia = firma;
        sincronizarChips(qCrudo, prov, abierta, perfiles, avisar);
      }
      var n = 0, k = 0, escalon = ms('--motion-escalon');
      cards.forEach(function (c) {
        var ok = (!q || norm(c.textContent).indexOf(q) !== -1) &&
          (!prov || c.dataset.provincia === prov) &&
          (!abierta || c.dataset.abierta === 'true') &&
          (!perfiles.length || perfiles.some(function (p) { return (' ' + c.dataset.perfiles + ' ').indexOf(' ' + p + ' ') !== -1; }));
        var antes = !c.hidden;
        c.hidden = !ok;
        if (ok && !antes) {
          /* Reaparición escalonada y leve: como mucho 6 escalones; el CSS lee --escalon. */
          var paso = Math.min(k++, 5);
          c.style.setProperty('--escalon', paso);
          transicion(c, 'is-entering', function () { c.style.removeProperty('--escalon'); }, paso * escalon);
        }
        if (ok) n++;
        /* El mapa y su lista siguen el mismo filtro que las tarjetas (H7 de la auditoría 2026-11-09).
           El <g> del SVG no tiene la propiedad hidden: se oculta por estilo. */
        $$('[data-view-panel="mapa"] [data-pin="' + c.dataset.pin + '"]').forEach(function (p) {
          if (p instanceof SVGElement) p.style.display = ok ? '' : 'none'; else p.hidden = !ok;
        });
      });
      var txt = n === 1 ? '1 proyecto' : n + ' proyectos';
      if (cuenta) cuenta.textContent = txt;
      if (vacio) vacio.hidden = n !== 0;
      if (avisar) anunciar(n ? 'Se muestran ' + txt : 'Sin resultados para esos filtros');
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(esperaBusqueda); aplicar(true); });
    form.addEventListener('change', function () { clearTimeout(esperaBusqueda); aplicar(true); });
    $$('[data-filter-reset]').forEach(function (b) {
      b.addEventListener('click', function () {
        clearTimeout(esperaBusqueda);
        form.reset();
        if (form.elements.q) form.elements.q.value = '';
        if (form.elements.provincia) form.elements.provincia.value = '';
        aplicar(true);
        /* Modo chips: «Limpiar filtros» desaparece al limpiar, así que el foco va al primer chip (sin abrir el teclado del celular). */
        var primero = (chips && form.querySelector('[data-chip] > summary')) || form.querySelector('input, select');
        if (primero) primero.focus();
      });
    });
    if (chips) {
      if (form.elements.q) form.elements.q.addEventListener('input', function () {
        clearTimeout(esperaBusqueda);
        esperaBusqueda = setTimeout(function () { aplicar(true); }, 250);
      });
      var abiertos = function () { return $$('[data-chip][open]', form); };
      /* Un solo chip abierto a la vez. toggle no burbujea: se escucha en captura. */
      form.addEventListener('toggle', function (e) {
        if (!e.target.matches || !e.target.matches('[data-chip]') || !e.target.open) return;
        abiertos().forEach(function (c) { if (c !== e.target) c.open = false; });
      }, true);
      /* Elegir una provincia cierra el panel y devuelve el foco al chip. */
      form.addEventListener('change', function (e) {
        var chip = e.target.closest && e.target.closest('[data-chip="provincia"]');
        if (chip && e.target.tagName === 'SELECT') { chip.open = false; chip.querySelector('summary').focus(); }
      });
      $$('[data-chip-cerrar]', form).forEach(function (b) {
        b.addEventListener('click', function () { var chip = b.closest('[data-chip]'); chip.open = false; chip.querySelector('summary').focus(); });
      });
      document.addEventListener('click', function (e) { abiertos().forEach(function (c) { if (!c.contains(e.target)) c.open = false; }); });
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        var c = abiertos()[0];
        if (c) { c.open = false; c.querySelector('summary').focus(); }
      });
    }
    aplicar(false);
  }

  /* Menú del celular (A2 Huerta): <details data-menu-movil> envuelve la nav y las acciones de cuenta (una sola copia en el DOM).
     Desde 48em el CSS lo muestra como cabecera normal; acá se deja `open` como respaldo en escritorio (navegadores sin
     ::details-content) y se cierra al pasar a celular. En celular: Esc lo cierra y devuelve el foco al botón; también se
     cierra al tocar un enlace del panel o al tocar fuera. */
  function initMenuMovil() {
    var menus = $$('[data-menu-movil]');
    if (!menus.length) return;
    var mq = window.matchMedia('(min-width: 48em)');
    function sync() { menus.forEach(function (m) { m.open = mq.matches; }); }
    sync();
    if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync);
    menus.forEach(function (m) {
      m.addEventListener('click', function (e) { if (!mq.matches && e.target.closest('.menu-panel a')) m.open = false; });
    });
    document.addEventListener('click', function (e) {
      if (mq.matches) return;
      menus.forEach(function (m) { if (m.open && !m.contains(e.target)) m.open = false; });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || mq.matches) return;
      menus.forEach(function (m) {
        if (!m.open) return;
        m.open = false;
        var s = m.querySelector('summary');
        if (s) s.focus();
      });
    });
  }

  /* Carga (Explorar): con ?cargando=1 se muestra [data-loading] (esqueletos + «Estamos despertando el servidor…»)
     y se ocultan [data-results] y [data-empty], con aria-busy="true". Sin el parámetro, [data-loading] queda hidden.
     Simula la API real en Render, que tarda ~1 min en arrancar en frío. No hay salida automática del estado. */
  function initCarga() {
    var carga = document.querySelector('[data-loading]');
    if (!carga) return;
    var activo = new URLSearchParams(location.search).get('cargando') === '1';
    carga.hidden = !activo;
    $$('[data-results]').forEach(function (r) { r.setAttribute('aria-busy', String(activo)); if (activo) r.hidden = true; });
    if (activo) { $$('[data-empty]').forEach(function (v) { v.hidden = true; }); document.body.dataset.estado = 'cargando'; }
  }

  /* Tarjeta <-> marcador: cualquier elemento con data-pin="n" (tarjetas, ítems de la lista del mapa)
     se vincula con .mapa-pin[data-pin="n"] del SVG. Hover o foco en uno pone .is-highlight en todos los del mismo n. */
  function initPines() {
    var els = $$('[data-pin]');
    if (!els.length) return;
    /* Teclado: los ítems de la lista que acompaña al mapa reciben foco (para resaltar su marcador)
       y con Enter o Espacio llevan a la tarjeta en la vista de lista. */
    $$('[data-view-panel="mapa"] li[data-pin]').forEach(function (li) {
      if (li.querySelector('a, button, input, select, textarea')) return;
      li.tabIndex = 0;
      var ayuda = document.createElement('span');
      ayuda.className = 'visually-hidden';
      ayuda.textContent = ' Enter para verlo en la lista.';
      li.appendChild(ayuda);
      li.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        var btn = document.querySelector('[data-view-btn="lista"]');
        var card = document.querySelector('[data-card][data-pin="' + li.dataset.pin + '"]');
        if (btn) btn.click();
        if (card && !card.hidden) { card.tabIndex = -1; card.focus(); }
      });
    });
    function marcar(n, on) { $$('[data-pin="' + n + '"]').forEach(function (e) { e.classList.toggle('is-highlight', on); }); }
    els.forEach(function (e) {
      var n = e.dataset.pin;
      e.addEventListener('mouseenter', function () { marcar(n, true); });
      e.addEventListener('mouseleave', function () { marcar(n, false); });
      e.addEventListener('focusin', function () { marcar(n, true); });
      e.addEventListener('focusout', function () { marcar(n, false); });
    });
  }

  /* Toast: se crea en .toast-zona (aria-live). Dura data-toast-ms o 6 s; se pausa con hover o foco.
     Dos modos:
     - Con «Deshacer» (por defecto; lo usan las demás variantes): toast(texto, onDeshacer, alCerrar) devuelve el botón «Deshacer».
     - Aviso breve (A2 Huerta): la zona lleva data-toast-simple y se llama toast(texto, null, alCerrar). Sin «Deshacer», con un
       botón ✕ «Cerrar aviso» y Esc para cerrarlo cuando el foco está adentro. No roba el foco; si el foco estaba en el aviso
       al cerrarse, alCerrar(true) permite devolverlo. Devuelve el botón de cerrar. */
  function avisoSimple() { var z = document.querySelector('.toast-zona'); return !!(z && z.hasAttribute('data-toast-simple')); }
  function toast(texto, onDeshacer, alCerrar) {
    var zona = document.querySelector('.toast-zona');
    if (!zona) { zona = document.createElement('div'); zona.className = 'toast-zona'; zona.setAttribute('aria-live', 'polite'); document.body.appendChild(zona); }
    $$('.toast', zona).forEach(function (t) { t._cerrar && t._cerrar(); });
    var simple = !onDeshacer;
    var el = document.createElement('div');
    el.className = 'toast';
    el.dataset.estado = 'visible';
    var p = document.createElement('p'); p.className = 'toast__texto'; p.textContent = texto;
    var b = document.createElement('button'); b.type = 'button';
    if (simple) {
      b.className = 'toast__cerrar'; b.setAttribute('aria-label', 'Cerrar aviso');
      var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), tr = document.createElementNS(ns, 'path');
      svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
      tr.setAttribute('d', 'M6 6l12 12M18 6L6 18'); svg.appendChild(tr); b.appendChild(svg);
    } else {
      b.className = 'toast__accion'; b.textContent = 'Deshacer';
    }
    el.appendChild(p); el.appendChild(b); zona.appendChild(el);
    transicion(el, 'is-entering');
    var ms = +(zona.dataset.toastMs || 6000), timer = null, cerrado = false;
    function cerrar() {
      if (cerrado) return; cerrado = true; clearTimeout(timer);
      var teniaFoco = el.contains(document.activeElement);
      el.dataset.estado = 'cerrado';
      transicion(el, 'is-leaving', function () { el.remove(); });
      if (alCerrar) alCerrar(teniaFoco);
    }
    el._cerrar = cerrar;
    function arrancar() { clearTimeout(timer); timer = setTimeout(cerrar, ms); }
    el.addEventListener('mouseenter', function () { clearTimeout(timer); });
    el.addEventListener('mouseleave', arrancar);
    el.addEventListener('focusin', function () { clearTimeout(timer); });
    el.addEventListener('focusout', arrancar);
    if (simple) {
      /* Al cerrar con el botón el foco está en el aviso: alCerrar(true) lo devuelve al destino que corresponde. */
      b.addEventListener('click', cerrar);
      el.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } });
    } else {
      b.addEventListener('click', function () { onDeshacer(); alCerrar = null; cerrar(); });
    }
    arrancar();
    return b;
  }

  function marcarEstado(item, estado, texto) {
    item.dataset.estado = estado;
    var lbl = item.querySelector('[data-status-label]');
    if (lbl && texto) lbl.textContent = texto;
    $$('[data-disable-on-done]', item).forEach(function (x) { x.disabled = true; });
    $$('[data-hide-on-done]', item).forEach(function (x) { x.hidden = true; });
    transicion(item, 'is-entering');
  }

  /* Retirar sin modal (Mi actividad): <button data-retirar data-message="..."> dentro de [data-item data-estado="pendiente"].
     Cambia a data-estado="retirada" al instante y muestra un toast. Por defecto (otras variantes) con «Deshacer»: el foco va a
     «Deshacer» y, si el toast se cierra con el foco adentro, vuelve al ítem (tabindex=-1). Con .toast-zona[data-toast-simple]
     (A2 Huerta): aviso breve sin «Deshacer»; el foco va al ítem retirado (el botón queda deshabilitado) y el aviso no lo roba. */
  function initRetirar() {
    $$('[data-retirar]').forEach(function (b) {
      b.addEventListener('click', function () {
        var item = b.closest('[data-item]');
        if (!item) return;
        var lbl = item.querySelector('[data-status-label]');
        var previo = { estado: item.dataset.estado, texto: lbl ? lbl.textContent : '' };
        marcarEstado(item, 'retirada', b.dataset.statusText || 'Retirada');
        var nombre = item.querySelector('[data-item-titulo]');
        var msg = b.dataset.message || ('Retiraste tu postulación' + (nombre ? ' a «' + nombre.textContent.trim() + '»' : ''));
        if (avisoSimple()) {
          item.tabIndex = -1;
          item.focus();
          toast(msg, null, function (teniaFoco) { if (teniaFoco && document.contains(item)) item.focus(); });
          return;
        }
        var deshacer = toast(msg, function () {
          item.dataset.estado = previo.estado;
          if (lbl) lbl.textContent = previo.texto;
          $$('[data-disable-on-done]', item).forEach(function (x) { x.disabled = false; });
          $$('[data-hide-on-done]', item).forEach(function (x) { x.hidden = false; });
          transicion(item, 'is-entering');
          anunciar('Se deshizo: tu postulación sigue pendiente');
          b.focus();
        }, function (teniaFoco) {
          if (teniaFoco) { item.tabIndex = -1; item.focus(); }
        });
        deshacer.focus();
      });
    });
  }

  /* Diálogos de confirmación (bajas y eliminaciones definitivas): <button data-dialog-open="id">;
     <dialog id> con <form method="dialog"> y <button value="confirm">. Al confirmar: data-confirm-target
     (selector), data-confirm-state (valor de data-estado), data-confirm-status (texto), data-confirm-message (anuncio). */
  function initDialogos() {
    $$('[data-dialog-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = document.getElementById(b.dataset.dialogOpen);
        if (d && d.showModal) { d._origen = b; d.showModal(); }
      });
    });
    $$('dialog').forEach(function (d) {
      d.addEventListener('close', function () {
        var origen = d._origen, t = null;
        /* Diálogo con acción propia (initCupos: confirmar rechazo): la acción decide dónde queda el foco. */
        var accion = d._alConfirmar;
        d._alConfirmar = null;
        if (d.returnValue === 'confirm' && accion) { d.returnValue = ''; accion(); return; }
        if (d.returnValue === 'confirm') {
          t = d.dataset.confirmTarget && document.querySelector(d.dataset.confirmTarget);
          if (t) marcarEstado(t, d.dataset.confirmState || 'hecho', d.dataset.confirmStatus);
          if (origen && d.hasAttribute('data-confirm-disable-origin')) origen.disabled = true;
          anunciar(d.dataset.confirmMessage);
        }
        d.returnValue = '';
        if (origen && document.contains(origen) && !origen.disabled) origen.focus();
        else if (t) { t.tabIndex = -1; t.focus(); }
        else { var m = document.querySelector('main'); if (m) { m.tabIndex = -1; m.focus(); } }
      });
    });
  }

  /* Aceptar / rechazar respetando el cupo (Gestionar proyecto).
     Grupo [data-cupo-group data-cupo data-ocupados data-note-id] con [data-cupo-label], [data-cupo-full-note]
     (id = data-note-id), lista de pendientes [data-pendientes] y lista de aceptadas [data-aceptadas].
     Botones [data-set-status="aceptada"|"rechazada"] dentro de [data-item data-estado="pendiente"], con data-status-text y data-message.
     Aceptar: el ítem pasa a [data-aceptadas] (con .is-entering), sube data-ocupados y, si se llena, se deshabilitan
     los «Aceptar» de las pendientes con aria-describedby a la nota. Rechazar: cambia el estado en el lugar. */
  function initCupos() {
    function sync(g) {
      var cupo = +g.dataset.cupo, oc = +g.dataset.ocupados, lleno = oc >= cupo;
      $$('[data-cupo-label]', g).forEach(function (lbl) {
        lbl.textContent = oc + ' de ' + cupo + (cupo === 1 ? ' lugar ocupado' : ' lugares ocupados') + (lleno ? ' · cupo completo' : ' · ' + (cupo - oc) + (cupo - oc === 1 ? ' libre' : ' libres'));
      });
      $$('[data-cupo-fill]', g).forEach(function (f) { ancho(f, Math.min(100, Math.round(oc * 100 / cupo))); });
      $$('[data-cupo-full-note]', g).forEach(function (n) { var estaba = n.hidden; n.hidden = !lleno; if (estaba && lleno) transicion(n, 'is-entering'); });
      $$('[data-set-status="aceptada"]', g).forEach(function (b) {
        var item = b.closest('[data-item]');
        if (item && item.dataset.estado === 'pendiente') {
          /* Con data-cupo-aria en el grupo (A2 Huerta): aria-disabled en lugar de disabled, así el botón sigue en el orden de Tab
             y se puede leer por qué no se puede aceptar (aria-describedby a la nota); el click se ignora más abajo. */
          if (g.hasAttribute('data-cupo-aria')) { if (lleno) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); }
          else b.disabled = lleno;
          if (lleno && g.dataset.noteId) b.setAttribute('aria-describedby', g.dataset.noteId); else b.removeAttribute('aria-describedby');
        }
      });
      g.dataset.cupoEstado = lleno ? 'lleno' : 'libre';
      g.classList.toggle('is-lleno', lleno);
    }
    $$('[data-cupo-group]').forEach(sync);
    /* Rechazar con confirmación (A2 Huerta): <button data-set-status="rechazada" data-confirm-dialog="id" data-confirm-title="...">
       abre un <dialog id> reutilizable (su <h2> toma data-confirm-title) y solo al confirmar ejecuta la acción. Cancelar o Esc
       devuelven el foco al botón de origen (lo hace initDialogos). «Aceptar» no lleva el atributo: sigue siendo directo. */
    $$('[data-set-status]').forEach(function (b) {
      b.addEventListener('click', function () {
        var item = b.closest('[data-item]');
        if (!item || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
        var dlg = b.dataset.confirmDialog && document.getElementById(b.dataset.confirmDialog);
        if (dlg && dlg.showModal) {
          var h = dlg.querySelector('h2');
          if (h && b.dataset.confirmTitle) h.textContent = b.dataset.confirmTitle;
          dlg._origen = b;
          dlg._alConfirmar = function () { ejecutar(b); };
          dlg.showModal();
          return;
        }
        ejecutar(b);
      });
    });
    function ejecutar(b) {
        var item = b.closest('[data-item]');
        var g = b.closest('[data-cupo-group]');
        var estado = b.dataset.setStatus;
        var lblPrevio = item.querySelector('[data-status-label]');
        var nombreEl = item.querySelector('[data-item-titulo], h5, h4, h3');
        /* Lo necesario para deshacer: estado, sello, lista y posición de origen, cupo previo. */
        var previo = {
          estado: item.dataset.estado, texto: lblPrevio ? lblPrevio.textContent : '', aceptada: estado === 'aceptada',
          padre: item.parentNode, siguiente: item.nextElementSibling, ocupados: g ? g.dataset.ocupados : null,
          nombre: nombreEl ? nombreEl.textContent.trim() : ''
        };
        if (g && estado === 'aceptada') {
          var destino = g.querySelector('[data-aceptadas]');
          /* 1) El estado cambia al instante donde está (sello «Aceptada», cupo, botones de las demás).
             2) La tarjeta sale de pendientes (.is-leaving) y recién al terminar entra en aceptadas (.is-entering).
             A 0 ms (reduced motion) los tres pasos son síncronos. Si se deshizo mientras salía, no se muda. */
          item.dataset.estado = 'aceptada';
          var lbl = item.querySelector('[data-status-label]');
          if (lbl) lbl.textContent = b.dataset.statusText || 'Aceptada';
          $$('[data-disable-on-done]', item).forEach(function (x) { x.disabled = true; });
          $$('[data-hide-on-done]', item).forEach(function (x) { x.hidden = true; });
          g.dataset.ocupados = String(+g.dataset.ocupados + 1);
          /* Postulaciones anónimas hasta aceptar (A2 Huerta): el ítem guarda el nombre en data-nombre y recién acá se muestra
             en el título: «<Nombre> · Postulación N». */
          if (item.dataset.nombre) {
            var tit = item.querySelector('[data-item-titulo]');
            if (tit) tit.textContent = item.dataset.nombre + ' · ' + tit.textContent.trim();
          }
          sync(g);
          transicion(item, 'is-leaving', function () {
            if (item.dataset.estado !== 'aceptada') return;
            if (destino) destino.appendChild(item);
            $$('[data-show-on-accept]', item).forEach(function (x) { x.hidden = false; });
            transicion(item, 'is-entering');
          });
        } else {
          marcarEstado(item, estado, b.dataset.statusText);
        }
        /* El foco nunca salta a un botón de otra persona: un segundo Enter rechazaría o aceptaría a quien no se eligió
           (parche 01 de la auditoría 2026-11-09). Aceptar: va al resumen de cupo del perfil (la tarjeta se está mudando
           de lista). Rechazar: queda en la misma tarjeta. Mientras el aviso con «Deshacer» está abierto, el foco va a
           «Deshacer» (como en Retirar) y al cerrarse vuelve a ese destino. */
        var resumen = g && estado === 'aceptada' && g.querySelector('[data-cupo-label]');
        var texto = (b.dataset.toastText || b.dataset.message || 'Listo').replace('{nombre}', item.dataset.nombre || '');
        if (avisoSimple()) {
          /* Aviso breve sin «Deshacer» (A2 Huerta). El foco se pone a mano y el aviso no lo roba (la región aria-live lo lee).
             Aceptar: resumen de cupo del perfil. Rechazar: título de la siguiente postulación pendiente del mismo perfil
             (o, si no hay otra a continuación, la primera pendiente) y, si no queda ninguna, el título de la lista. */
          var foco = resumen;
          if (!foco) {
            var pend = $$('[data-item][data-estado="pendiente"]', g || document).filter(function (x) { return x !== item; });
            var sig = pend.filter(function (x) { return item.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING; })[0] || pend[0];
            if (sig) foco = sig.querySelector('[data-item-titulo], h5, h4, h3') || sig;
            else { var lista = item.closest('[data-pendientes]'), ant = lista && lista.previousElementSibling; foco = (ant && /^H[1-6]$/.test(ant.tagName) && ant) || item; }
          }
          foco.tabIndex = -1;
          foco.focus();
          toast(texto, null, function (teniaFoco) { if (teniaFoco && document.contains(foco)) foco.focus(); });
          return;
        }
        var destinoFoco = resumen || item;
        destinoFoco.tabIndex = -1;
        var deshacer = toast(texto, function () {
          revertir(item, previo, g);
          anunciar('Se deshizo: la postulación de ' + (previo.nombre || 'la persona') + ' sigue pendiente');
          b.focus();
        }, function (teniaFoco) {
          if (teniaFoco && document.contains(destinoFoco)) destinoFoco.focus();
        });
        deshacer.focus();
    }
    /* Deshacer aceptar/rechazar: vuelve el estado, el sello, los botones y (si se aceptó) el ítem a su lista y el cupo. */
    function revertir(item, previo, g) {
      item.dataset.estado = previo.estado;
      var lbl = item.querySelector('[data-status-label]');
      if (lbl) lbl.textContent = previo.texto;
      $$('[data-disable-on-done]', item).forEach(function (x) { x.disabled = false; });
      $$('[data-hide-on-done]', item).forEach(function (x) { x.hidden = false; });
      $$('[data-show-on-accept]', item).forEach(function (x) { x.hidden = true; });
      if (previo.aceptada && g) {
        if (previo.padre && document.contains(previo.padre)) {
          if (previo.siguiente && previo.siguiente.parentNode === previo.padre) previo.padre.insertBefore(item, previo.siguiente);
          else previo.padre.appendChild(item);
        }
        g.dataset.ocupados = previo.ocupados;
        sync(g);
      }
      transicion(item, 'is-entering');
    }
  }

  /* Logros: checkboxes [data-logro]; progreso [data-progress-text] y [data-progress-fill] o <progress data-progress-bar>.
     Formulario [data-logro-form] con input name="titulo", error [data-logro-error], lista [data-logros], <template data-logro-template>.
     Cada <li> recibe data-estado="cumplido|pendiente". */
  function initLogros() {
    var lista = document.querySelector('[data-logros]');
    if (!lista) return;
    function progreso() {
      var cbs = $$('[data-logro]', lista), hechos = cbs.filter(function (c) { return c.checked; }).length, total = cbs.length;
      $$('[data-progress-text]').forEach(function (t) { t.textContent = hechos + ' de ' + total + ' logros cumplidos'; });
      $$('[data-progress-fill]').forEach(function (f) { ancho(f, total ? Math.round(hechos * 100 / total) : 0); });
      $$('progress[data-progress-bar]').forEach(function (p) { p.max = total || 1; p.value = hechos; });
      cbs.forEach(function (c) { var li = c.closest('li'); if (li) { li.classList.toggle('is-cumplido', c.checked); li.dataset.estado = c.checked ? 'cumplido' : 'pendiente'; } });
    }
    lista.addEventListener('change', function (e) {
      if (e.target.matches('[data-logro]')) {
        progreso();
        var li = e.target.closest('li');
        transicion(li, 'is-entering');
        var nombre = li.querySelector('[data-logro-titulo]');
        anunciar((nombre ? '«' + nombre.textContent.trim() + '» ' : 'Logro ') + (e.target.checked ? 'marcado como cumplido' : 'vuelve a pendiente'));
      }
    });
    var form = document.querySelector('[data-logro-form]');
    var tpl = document.querySelector('template[data-logro-template]');
    if (form && tpl) {
      var input = form.elements.titulo, err = form.querySelector('[data-logro-error]');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = input.value.trim();
        if (!v) {
          input.setAttribute('aria-invalid', 'true');
          if (err) err.hidden = false;
          input.focus();
          return;
        }
        input.removeAttribute('aria-invalid');
        if (err) err.hidden = true;
        var nodo = tpl.content.cloneNode(true);
        var id = 'logro-nuevo-' + Date.now();
        var cb = nodo.querySelector('[data-logro]'), lbl = nodo.querySelector('label'), tit = nodo.querySelector('[data-logro-titulo]');
        var li = nodo.querySelector('li');
        if (cb) cb.id = id;
        if (lbl) lbl.htmlFor = id;
        if (tit) tit.textContent = v;
        lista.appendChild(nodo);
        if (li) transicion(li, 'is-entering');
        form.reset();
        progreso();
        anunciar('Logro «' + v + '» cargado como pendiente');
        input.focus();
      });
      input.addEventListener('input', function () { if (input.value.trim()) { input.removeAttribute('aria-invalid'); if (err) err.hidden = true; } });
    }
    progreso();
  }

  /* Mensajes: cada mensaje es un <details data-mensaje data-unread="true|false">; al abrirlo, o con un botón
     [data-marcar-leido] dentro, se marca leído (data-unread="false", data-estado="leido"). Contador [data-unread-count];
     etiqueta [data-read-label] dentro del mensaje. */
  function initMensajes() {
    var ms = $$('[data-mensaje]');
    if (!ms.length) return;
    function contar() {
      var n = ms.filter(function (m) { return m.dataset.unread === 'true'; }).length;
      $$('[data-unread-count]').forEach(function (c) { c.textContent = n === 0 ? 'Sin mensajes nuevos' : (n === 1 ? '1 sin leer' : n + ' sin leer'); });
    }
    function leer(m) {
      if (m.dataset.unread !== 'true') return;
      m.dataset.unread = 'false';
      m.dataset.estado = 'leido';
      var l = m.querySelector('[data-read-label]');
      if (l) l.textContent = 'Leído';
      $$('[data-marcar-leido]', m).forEach(function (b) { b.hidden = true; });
      transicion(m, 'is-entering');
      contar();
      anunciar('Mensaje marcado como leído');
    }
    ms.forEach(function (m) {
      m.dataset.estado = m.dataset.unread === 'true' ? 'no-leido' : 'leido';
      /* data-mensaje puede ser el <details> o un contenedor que lo envuelve (así el botón
         [data-marcar-leido] puede quedar fuera del details y verse con el mensaje cerrado). toggle no burbujea: captura. */
      m.addEventListener('toggle', function (e) { if (e.target.open) leer(m); }, true);
      $$('[data-marcar-leido]', m).forEach(function (b) { b.addEventListener('click', function () { leer(m); }); });
    });
    contar();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTema(); initMenuMovil(); initVistas(); initPestanas(); initFiltros(); initCarga(); initPines(); initRetirar(); initDialogos(); initCupos(); initLogros(); initMensajes();
  });
})();
