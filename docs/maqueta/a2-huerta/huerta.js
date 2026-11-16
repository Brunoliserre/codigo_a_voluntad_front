/* Código a Voluntad — Concepto A2: Huerta. Comportamiento propio de las pantallas de la tanda 2.
   Se carga con defer después de ../shared/app.js (que no se toca desde esta iteración: lo comparten las demás maquetas; los modos propios de Huerta están documentados en el README) y no repite nada
   de lo que app.js ya hace. Una función init por pantalla o por componente; cada una sale sin hacer nada si su
   elemento raíz no está en la página:
   - initAcceso            .acceso              ingresar y crear-cuenta: window.cavAcceso, «Mostrar» contraseña, ingreso simulado
   - initCrearCuenta       [data-registro]      crear-cuenta: elección de rol y Stepper (usa window.cavAcceso)
   - initBarraActividad    .nav-inferior [data-destino]  mi-actividad: barra inferior con pestañas y no leídos
   - initBarrasGestion     [data-cupo-group], [data-avance-pct]  gestionar-proyecto: segmentos de cupo y % de avance
   - initProyecto          .una-pagina          proyecto: estados, secciones y Disclosure de la cabecera
   - initPostularme        [data-region]        postularme: estados, perfil y envío simulado
   Momento de ejecución (el mismo de antes de la integración): lo que antes corría al cargar el script con defer (proyecto,
   postularme) corre al ejecutarse este archivo, antes de DOMContentLoaded; lo que esperaba DOMContentLoaded
   (acceso, crear-cuenta, mi-actividad, gestionar) lo sigue esperando, y su manejador queda después del de app.js. */
(function () {
  'use strict';

  /* ---------- Ayudas comunes ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function porId(id) { return document.getElementById(id); }
  /* Aviso para lectores en la región #anuncio (role=status) de la página. */
  function anunciar(msg) {
    var r = porId('anuncio');
    if (!r || !msg) return;
    r.textContent = '';
    setTimeout(function () { r.textContent = msg; }, 50);
  }

  /* ---------- Acceso: ingresar y crear cuenta (N-006) ----------
     1. window.cavAcceso: ayudas comunes a las pantallas de acceso (también las usa initCrearCuenta):
        errores de campo con aria-invalid y aria-describedby, botón ocupado sin perder el foco, «Mostrar» contraseña,
        validación de email y avisos para lectores de pantalla.
     2. El ingreso simulado (POST /auth/login): email válido y contraseña no vacía (loginSchema); 401 = mismo mensaje
        para email o contraseña; error de red con «Reintentar»; D9: ?motivo=sesion-vencida vuelve a la página de origen
        (?volver=<página> o, si falta, la página anterior del mismo sitio); sin origen, el aviso no promete regreso.
     Estados de la maqueta: ?estado=error | cargando | credenciales. Todo funciona sin backend. */
  function initAcceso() {
    if (!$('.acceso')) return;

    /* ---------- 1. Ayudas comunes ---------- */
    var A = {};
    A.estado = new URLSearchParams(location.search).get('estado') || '';

    /* Aviso para lectores en la región #anuncio (role=status) de la página. */
    A.anunciar = anunciar;

    /* Mismo criterio que el backend (z.email después de trim y toLowerCase): algo@algo.dominio, sin espacios. */
    A.normalizarEmail = function (v) { return (v || '').trim().toLowerCase(); };
    A.esEmail = function (v) { return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(v); };

    function describir(el, id, poner) {
      var ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean).filter(function (x) { return x !== id; });
      if (poner) ids.push(id);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' ')); else el.removeAttribute('aria-describedby');
    }
    /* Muestra el error <p id=errorId> con el mensaje y lo asocia a cada control (aria-invalid + aria-describedby).
       El id se agrega a aria-describedby solo mientras el error está visible. */
    A.mostrarError = function (errorId, mensaje, controles) {
      var p = porId(errorId);
      if (p) { p.textContent = mensaje; p.hidden = false; }
      (controles || []).forEach(function (el) { el.setAttribute('aria-invalid', 'true'); describir(el, errorId, true); });
    };
    A.ocultarError = function (errorId, controles) {
      var p = porId(errorId);
      if (p) { p.hidden = true; p.textContent = ''; }
      (controles || []).forEach(function (el) { el.removeAttribute('aria-invalid'); describir(el, errorId, false); });
    };

    /* Botón ocupado: aria-disabled (no disabled) para que el foco quede donde está; el formulario lleva aria-busy
       y los campos pasan a solo lectura mientras dura el envío. Devuelve si quedó ocupado. */
    A.ocupado = function (form, boton, on, textoOcupado) {
      var t = boton.querySelector('[data-enviar-texto]') || boton;
      if (on) {
        if (!boton.dataset.textoLibre) boton.dataset.textoLibre = t.textContent;
        t.textContent = textoOcupado;
        boton.setAttribute('aria-disabled', 'true');
        boton.setAttribute('aria-busy', 'true');
        form.setAttribute('aria-busy', 'true');
        $$('input, textarea', form).forEach(function (el) { if (!el.readOnly) { el.readOnly = true; el.dataset.soloLecturaPorEnvio = ''; } });
        A.anunciar(textoOcupado);
      } else {
        if (boton.dataset.textoLibre) t.textContent = boton.dataset.textoLibre;
        boton.removeAttribute('aria-disabled');
        boton.removeAttribute('aria-busy');
        form.removeAttribute('aria-busy');
        $$('[data-solo-lectura-por-envio]', form).forEach(function (el) { el.readOnly = false; delete el.dataset.soloLecturaPorEnvio; });
      }
      return on;
    };

    /* «Mostrar» contraseña: <button data-ver-clave aria-controls="id" aria-pressed>. El rótulo no cambia; aria-pressed dice el estado. */
    A.initVerClave = function (ctx) {
      $$('[data-ver-clave]', ctx).forEach(function (b) {
        var input = porId(b.getAttribute('aria-controls'));
        if (!input) return;
        b.addEventListener('click', function () {
          var ver = input.type === 'password';
          input.type = ver ? 'text' : 'password';
          b.setAttribute('aria-pressed', String(ver));
        });
      });
    };

    /* Muestra un banner y le pasa el foco (tabindex=-1), así se lee y el foco no queda en un control oculto. */
    A.mostrarBanner = function (el, enfocar) {
      if (!el) return;
      el.hidden = false;
      if (enfocar) el.focus();
    };

    window.cavAcceso = A;

    /* ---------- 2. Ingreso simulado ---------- */
    /* Cuentas de ejemplo de la maqueta y a dónde lleva cada una (D28: cada rol entra a su sección con pendientes). */
    var CUENTAS = {
      'lucia.benitez@ejemplo.org': 'mi-actividad.html',
      'lospibesdelsur@ejemplo.org': 'gestionar-proyecto.html'
    };
    /* D9: a qué página se vuelve. Solo páginas de la maqueta (nombre.html con su búsqueda y su ancla): nunca otro sitio. */
    var DESTINOS = {
      'mi-actividad.html': 'Mi actividad',
      'gestionar-proyecto.html': 'la gestión del proyecto',
      'proyecto.html': 'la página del proyecto',
      'postularme.html': 'tu postulación',
      'explorar.html': 'Explorar proyectos'
    };
    function destinoSeguro(v) {
      if (!v || !/^[a-z0-9-]+\.html(?:[?#][^\s]*)?$/i.test(v)) return null;
      return v;
    }
    /* Página anterior (document.referrer) si es de este mismo sitio y no es otra pantalla de acceso; pasa por destinoSeguro. */
    function origenReferrer() {
      if (!document.referrer) return null;
      var u;
      try { u = new URL(document.referrer); } catch (e) { return null; }
      if (u.protocol !== location.protocol || u.host !== location.host) return null;
      var pagina = u.pathname.split('/').pop();
      if (pagina === 'ingresar.html' || pagina === 'crear-cuenta.html') return null;
      return destinoSeguro(pagina + u.search + u.hash);
    }

    function initLogin() {
      var form = document.querySelector('[data-login-form]');
      if (!form) return;
      var email = porId('ing-email'), clave = porId('ing-clave');
      var boton = form.querySelector('[data-enviar]');
      var bannerRed = form.querySelector('[data-error-red]');
      var bannerCred = form.querySelector('[data-error-credenciales]');
      var params = new URLSearchParams(location.search);
      var vencida = params.get('motivo') === 'sesion-vencida';
      /* D9: el origen es un ?volver= válido o, con sesión vencida, la página anterior del mismo sitio. Sin origen, el
         ingreso lleva a la sección del rol (D28). */
      var volver = destinoSeguro(params.get('volver')) || (vencida ? origenReferrer() : null);
      var enviando = false, espera = null;

      /* D9: aviso de sesión vencida arriba del formulario. Solo promete el regreso si hay a dónde volver. */
      if (vencida) {
        var aviso = form.querySelector('[data-aviso-sesion]');
        var span = aviso.querySelector('[data-aviso-destino]');
        if (volver && span) {
          var nombre = DESTINOS[volver.split(/[?#]/)[0]];
          span.textContent = 'Ingresá de nuevo y volvés a ' + (nombre || 'la página en la que estabas') + '.';
        }
        aviso.hidden = false;
        aviso.focus(); /* visible al cargar: se anuncia con el foco, igual que mostrarBanner */
      }

      function validar() {
        var errores = [];
        var v = A.normalizarEmail(email.value);
        if (!v) { A.mostrarError('ing-email-error', 'Escribí tu email.', [email]); errores.push(email); }
        else if (!A.esEmail(v)) { A.mostrarError('ing-email-error', 'Escribí el email completo, por ejemplo nombre@ejemplo.com.', [email]); errores.push(email); }
        else A.ocultarError('ing-email-error', [email]);
        if (!clave.value) { A.mostrarError('ing-clave-error', 'Escribí tu contraseña.', [clave]); errores.push(clave); }
        else A.ocultarError('ing-clave-error', [clave]);
        return errores;
      }

      function enviar() {
        if (enviando) return;
        bannerRed.hidden = true;
        bannerCred.hidden = true;
        var errores = validar();
        if (errores.length) { errores[0].focus(); return; }
        enviando = A.ocupado(form, boton, true, 'Ingresando…');
        if (A.estado === 'cargando') return; /* el estado de la maqueta se queda ocupado */
        espera = setTimeout(function () {
          enviando = A.ocupado(form, boton, false);
          var destino = CUENTAS[A.normalizarEmail(email.value)];
          if (!destino) { A.mostrarBanner(bannerCred, true); return; }
          A.anunciar('Ingresaste. Abriendo la página…');
          location.href = volver || destino;
        }, 1200);
      }

      form.addEventListener('submit', function (e) { e.preventDefault(); enviar(); });
      /* Mientras está ocupado, el botón sigue con foco pero no hace nada. */
      boton.addEventListener('click', function (e) { if (boton.getAttribute('aria-disabled') === 'true') e.preventDefault(); });
      form.querySelector('[data-reintentar]').addEventListener('click', enviar);
      /* Un error de campo se va apenas el dato queda bien. */
      [email, clave].forEach(function (el) {
        el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') validar(); });
      });
      /* Si se vuelve con «Atrás» del navegador, la página no queda ocupada. */
      window.addEventListener('pageshow', function (e) { if (e.persisted) { clearTimeout(espera); enviando = A.ocupado(form, boton, false); } });

      /* Estados de la maqueta. */
      if (A.estado === 'error') {
        email.value = 'lucia.benitez@ejemplo.org';
        clave.value = 'unaClaveSegura';
        bannerRed.hidden = false;
      } else if (A.estado === 'cargando') {
        email.value = 'lucia.benitez@ejemplo.org';
        clave.value = 'unaClaveSegura';
        enviando = A.ocupado(form, boton, true, 'Ingresando…');
      } else if (A.estado === 'credenciales') {
        email.value = 'lucia.benites@ejemplo.org';
        bannerCred.hidden = false;
      }
    }

    document.addEventListener('DOMContentLoaded', function () {
      A.initVerClave(document);
      initLogin();
    });
  }

  /* ---------- Crear cuenta (N-006) ----------
     - Elección de rol (D20); con ?rol=colaboradora|colectivo se saltea.
     - Stepper de 3 pasos (el último es el resumen): «Paso N de 3: …», Atrás/Siguiente, validación por paso con mensajes
       asociados a cada campo (aria-invalid + aria-describedby), foco al error (al resumen si hay dos o más) o al título
       del paso al avanzar, resumen con «Editar» por bloque y «Crear la cuenta». Los datos quedan en el formulario al ir y volver.
     - Envío simulado de POST /auth/registro con el cuerpo que pide registroSchema (ver armarCuerpo). El 409 (email ya
       registrado) se muestra como error del campo email.
     Estados de la maqueta: ?estado=error | cargando | conflicto (sin ?rol, toman el rol de colaborar). */
  function initCrearCuenta() {
    if (!$('[data-registro]')) return;
    var A = window.cavAcceso;
    if (!A) return;

    var LARGO_MINIMO_PASSWORD = 8, LARGO_MAXIMO_PASSWORD = 128; /* auth.schema.js */
    var PASOS = {
      colaboradora: [
        { titulo: 'Tu cuenta', rotulo: 'Tu cuenta', siguiente: 'Siguiente: tu perfil' },
        { titulo: 'Tu perfil', rotulo: 'Tu perfil', siguiente: 'Siguiente: revisar' },
        { titulo: 'Revisá y creá la cuenta', rotulo: 'Revisá y creá', siguiente: 'Crear la cuenta' }
      ],
      colectivo: [
        { titulo: 'Tu cuenta', rotulo: 'Tu cuenta', siguiente: 'Siguiente: el colectivo' },
        { titulo: 'El colectivo', rotulo: 'El colectivo', siguiente: 'Siguiente: revisar' },
        { titulo: 'Revisá y creá la cuenta', rotulo: 'Revisá y creá', siguiente: 'Crear la cuenta' }
      ]
    };
    var TITULOS = { colaboradora: 'Crear tu cuenta para colaborar', colectivo: 'Crear la cuenta del colectivo' };
    /* D28: cada rol entra a su sección con pendientes (en la maqueta, las pantallas de ejemplo). */
    var DESTINO = { colaboradora: 'mi-actividad.html', colectivo: 'gestionar-proyecto.html' };
    /* En la maqueta estos emails ya tienen cuenta: el registro responde «email en uso» (409). */
    var REGISTRADOS = ['lucia.benitez@ejemplo.org', 'lospibesdelsur@ejemplo.org'];
    /* Rótulos en español de los enums del backend (D12). */
    var TIPO_COLECTIVO = { ASOCIACION_BARRIAL: 'Asociación barrial', ASAMBLEA: 'Asamblea', FUNDACION: 'Fundación', ONG: 'ONG' };
    var PRONOMBRE = { EL: 'él', ELLA: 'ella', ELLE: 'elle', OTRO: 'otro' };
    var MEDIO = { EMAIL: 'Email', WHATSAPP: 'WhatsApp', SMS: 'SMS' };
    /* Simula GET /provincias/{id}/localidades: el id es el localidadId que se manda al registrar el colectivo. */
    var LOCALIDADES = {
      '02': [['0200701001', 'Villa Lugano'], ['0200901001', 'Liniers'], ['0200401001', 'Barracas'], ['0201501001', 'Parque Chas']],
      '06': [['0644101001', 'La Plata'], ['0679101001', 'Tandil'], ['0635701001', 'Mar del Plata'], ['0641001001', 'Lanús']],
      '10': [['1004901001', 'San Fernando del Valle de Catamarca']],
      '14': [['1401401001', 'Córdoba'], ['1401401002', 'La Floresta'], ['1418201001', 'Villa María']],
      '18': [['1802101001', 'Corrientes']],
      '22': [['2214001001', 'Resistencia']],
      '26': [['2607701001', 'Rawson']],
      '30': [['3008801001', 'Paraná']],
      '34': [['3404901001', 'Formosa']],
      '38': [['3802101001', 'San Salvador de Jujuy']],
      '42': [['4202101001', 'Santa Rosa']],
      '46': [['4601401001', 'La Rioja']],
      '50': [['5000701001', 'Mendoza'], ['5002801001', 'Guaymallén']],
      '54': [['5402801001', 'Posadas']],
      '58': [['5803501001', 'Neuquén']],
      '62': [['6204201001', 'Viedma']],
      '66': [['6602801001', 'Salta']],
      '70': [['7002801001', 'San Juan']],
      '74': [['7404901001', 'San Luis']],
      '78': [['7802101001', 'Río Gallegos']],
      '82': [['8208401001', 'Rosario'], ['8206301001', 'Santa Fe']],
      '86': [['8604901001', 'Santiago del Estero'], ['8604901002', 'La Banda']],
      '90': [['9008401001', 'San Miguel de Tucumán']],
      '94': [['9401401001', 'Ushuaia']]
    };

    var rol, paso = 1, enviando = false, espera = null;
    var form, titulo, btnSiguiente, btnAtras, linkRol, bannerRed, resumenErr;

    function val(id) { var el = porId(id); return el ? el.value.trim() : ''; }
    function marcado(id) { var el = porId(id); return !!(el && el.checked); }
    function nombreDeOpcion(input) { return input.parentNode.textContent.trim(); }

    /* ---------- Validación por paso: cada regla devuelve los errores que encontró ({ foco, mensaje }) ---------- */
    function resultado(errorId, mensaje, controles, foco) {
      if (!mensaje) { A.ocultarError(errorId, controles); return []; }
      A.mostrarError(errorId, mensaje, controles);
      return [{ foco: foco || controles[0].id, mensaje: mensaje }];
    }
    var REGLAS = {
      email: function () {
        var el = porId('reg-email'), v = A.normalizarEmail(el.value);
        porId('reg-email-conflicto').hidden = true;
        return resultado('reg-email-error', !v ? 'Escribí un email.' : (!A.esEmail(v) ? 'Escribí el email completo, por ejemplo nombre@ejemplo.com.' : ''), [el]);
      },
      clave: function () {
        var el = porId('reg-clave'), n = el.value.length, m = '';
        if (!n) m = 'Escribí una contraseña.';
        else if (n < LARGO_MINIMO_PASSWORD) m = 'La contraseña tiene que tener al menos ' + LARGO_MINIMO_PASSWORD + ' caracteres. Por ahora tiene ' + n + '.';
        else if (n > LARGO_MAXIMO_PASSWORD) m = 'La contraseña puede tener hasta ' + LARGO_MAXIMO_PASSWORD + ' caracteres.';
        return resultado('reg-clave-error', m, [el]);
      },
      /* colaboradora.schema.js: un nickname, o nombre y apellido completos. */
      identidad: function () {
        var alias = porId('reg-alias'), nombre = porId('reg-nombre'), apellido = porId('reg-apellido');
        var todos = [alias, nombre, apellido];
        A.ocultarError('reg-identidad-error', todos);
        if (val('reg-alias') || (val('reg-nombre') && val('reg-apellido'))) return [];
        if (val('reg-nombre')) return resultado('reg-identidad-error', 'Falta tu apellido. También podés completar solo el alias.', [apellido]);
        if (val('reg-apellido')) return resultado('reg-identidad-error', 'Falta tu nombre. También podés completar solo el alias.', [nombre]);
        return resultado('reg-identidad-error', 'Completá un alias, o tu nombre y tu apellido.', todos);
      },
      /* Notificaciones externas: necesitan mensajes internos y al menos un medio. Medio preferido: uno cargado. */
      contacto: function () {
        var errores = [], externas = porId('reg-externas'), preferido = porId('reg-preferido');
        var medios = medioCargados();
        var m = '';
        if (externas.checked && !marcado('reg-mensajes')) m = 'Para guardar esta preferencia, marcá también «Quiero recibir mensajes de los colectivos en la plataforma».';
        else if (externas.checked && !medios.length) m = 'Para guardar esta preferencia, cargá al menos un medio de contacto.';
        errores = errores.concat(resultado('reg-externas-error', m, [externas]));
        var p = preferido.value;
        errores = errores.concat(resultado('reg-preferido-error',
          p && !medios.some(function (x) { return x.tipo === p; }) ? 'Elegiste ' + MEDIO[p] + ' como preferido: cargá ese medio arriba o elegí otro.' : '', [preferido]));
        return errores;
      },
      colNombre: function () {
        return resultado('reg-col-nombre-error', val('reg-col-nombre') ? '' : 'Escribí el nombre del colectivo.', [porId('reg-col-nombre')]);
      },
      colTipo: function () {
        var radios = $$('input[name="tipoColectivo"]', form);
        var ok = radios.some(function (r) { return r.checked; });
        return resultado('reg-tipo-error', ok ? '' : 'Elegí qué tipo de organización son.', radios);
      },
      colDescripcion: function () {
        return resultado('reg-col-descripcion-error', val('reg-col-descripcion') ? '' : 'Contá en pocas palabras qué hace el colectivo.', [porId('reg-col-descripcion')]);
      },
      /* Solo se manda localidadId: una provincia sin localidad se perdería sin aviso. */
      ubicacion: function () {
        var prov = porId('reg-provincia'), loc = porId('reg-localidad');
        var m = prov.value && !loc.value ? 'Elegí la localidad, o dejá la provincia sin elegir si el colectivo trabaja en todo el país.' : '';
        A.ocultarError('reg-ubicacion-error', [prov, loc]);
        return resultado('reg-ubicacion-error', m, [loc.disabled ? prov : loc]);
      }
    };
    var REGLAS_POR_PASO = {
      colaboradora: { 1: ['email', 'clave'], 2: ['identidad', 'contacto'] },
      colectivo: { 1: ['email', 'clave'], 2: ['colNombre', 'colTipo', 'colDescripcion', 'ubicacion'] }
    };

    function medioCargados() {
      return $$('[data-medio]', form).filter(function (el) { return el.value.trim(); })
        .map(function (el) { return { tipo: el.dataset.medio, valor: el.value.trim() }; });
    }

    function validarPaso(n) {
      var errores = [];
      (REGLAS_POR_PASO[rol][n] || []).forEach(function (r) { errores = errores.concat(REGLAS[r]()); });
      mostrarResumenErrores(errores);
      return errores;
    }

    /* Con dos o más errores, además del mensaje junto a cada campo, una lista arriba con enlaces a cada uno. */
    function mostrarResumenErrores(errores) {
      var lista = resumenErr.querySelector('[data-resumen-errores-lista]');
      lista.textContent = '';
      if (errores.length < 2) { resumenErr.hidden = true; return; }
      resumenErr.querySelector('[data-resumen-errores-titulo]').textContent = 'Revisá estos ' + errores.length + ' datos antes de seguir';
      errores.forEach(function (e) {
        var li = document.createElement('li'), a = document.createElement('a');
        a.href = '#' + e.foco;
        a.textContent = e.mensaje;
        a.addEventListener('click', function (ev) { ev.preventDefault(); enfocar(e.foco); });
        li.appendChild(a);
        lista.appendChild(li);
      });
      resumenErr.hidden = false;
    }

    /* Lleva el foco a un control; si está dentro de un <details> cerrado, primero lo abre. */
    function enfocar(id) {
      var el = porId(id);
      if (!el) return;
      var d = el.closest('details');
      if (d && !d.open) d.open = true;
      el.focus();
    }

    /* ---------- Pasos ---------- */
    function mostrarPaso(n, foco) {
      paso = n;
      $$('[data-paso]', form).forEach(function (p) {
        var activo = +p.dataset.paso === n;
        if (activo && p.hidden) {
          p.classList.add('is-entering');
          setTimeout(function () { p.classList.remove('is-entering'); }, 400);
        }
        p.hidden = !activo;
      });
      var info = PASOS[rol][n - 1];
      titulo.textContent = 'Paso ' + n + ' de 3: ' + info.titulo;
      btnSiguiente.querySelector('[data-enviar-texto]').textContent = info.siguiente;
      btnAtras.hidden = n === 1;
      linkRol.hidden = n !== 1;
      $$('[data-indicador-paso]').forEach(function (li) {
        var i = +li.dataset.indicadorPaso;
        var estado = i < n ? 'hecho' : (i === n ? 'actual' : 'pendiente');
        li.dataset.estado = estado;
        if (estado === 'actual') li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
        li.querySelector('.stepper-num').textContent = estado === 'hecho' ? '✓' : String(i);
        li.querySelector('[data-indicador-estado]').textContent = estado === 'hecho' ? ', completo' : (estado === 'actual' ? ', paso actual' : ', pendiente');
      });
      resumenErr.hidden = true;
      if (n === 3) llenarResumen();
      if (foco === 'titulo') titulo.focus();
      else if (foco) enfocar(foco);
    }

    /* ---------- Cuerpo de POST /auth/registro (registroSchema) ---------- */
    function opcional(v) { return v ? v : undefined; }
    function armarCuerpo() {
      var cuerpo = { tipo: rol === 'colectivo' ? 'COLECTIVO' : 'COLABORADORA', email: A.normalizarEmail(porId('reg-email').value), password: porId('reg-clave').value };
      if (rol === 'colectivo') {
        var tipo = $$('input[name="tipoColectivo"]:checked', form)[0];
        cuerpo.colectivo = {
          nombre: val('reg-col-nombre'),
          descripcion: val('reg-col-descripcion'),
          localidadId: opcional(porId('reg-localidad').value),
          tipoColectivo: tipo ? tipo.value : undefined
        };
      } else {
        var otro = val('reg-otro-pronombre');
        cuerpo.colaboradora = {
          nombre: opcional(val('reg-nombre')),
          apellido: opcional(val('reg-apellido')),
          nickname: opcional(val('reg-alias')),
          cuentaGithub: opcional(val('reg-github')),
          cuentaGitlab: opcional(val('reg-gitlab')),
          presentacion: opcional(val('reg-presentacion')),
          mediosDeContacto: medioCargados(),
          aceptaMensajesInternos: marcado('reg-mensajes'),
          aceptaNotificacionesExternas: marcado('reg-externas'),
          medioPreferido: opcional(porId('reg-preferido').value),
          pronombres: $$('input[name="pronombre"]:checked', form).map(function (c) {
            return c.value === 'OTRO' && otro ? { pronombre: 'OTRO', otroPronombre: otro } : { pronombre: c.value };
          }),
          habilidadIds: $$('input[name="habilidad"]:checked', form).map(function (c) { return c.value; })
        };
      }
      return cuerpo;
    }

    function llenarResumen() {
      var c = armarCuerpo(), d = {};
      d.email = c.email;
      if (c.colaboradora) {
        var k = c.colaboradora, otro = val('reg-otro-pronombre');
        d.nickname = k.nickname;
        d.nombreCompleto = [k.nombre, k.apellido].filter(Boolean).join(' ');
        d.pronombres = k.pronombres.map(function (p) { return p.otroPronombre || PRONOMBRE[p.pronombre]; }).join(', ');
        if (!otro && k.pronombres.some(function (p) { return p.pronombre === 'OTRO'; })) d.pronombres = d.pronombres.replace('otro', 'otro (sin especificar)');
        d.presentacion = k.presentacion;
        d.habilidades = $$('input[name="habilidad"]:checked', form).map(nombreDeOpcion).join(', ');
        d.cuentaGithub = k.cuentaGithub;
        d.cuentaGitlab = k.cuentaGitlab;
        d.aceptaMensajesInternos = k.aceptaMensajesInternos ? 'Sí, los recibís' : 'No';
        d.mediosDeContacto = k.mediosDeContacto.map(function (m) { return MEDIO[m.tipo] + ': ' + m.valor; }).join('\n');
        d.aceptaNotificacionesExternas = k.aceptaNotificacionesExternas ? 'Sí' : 'No';
        d.medioPreferido = k.medioPreferido ? MEDIO[k.medioPreferido] : 'Sin preferencia';
      } else {
        var o = c.colectivo, prov = porId('reg-provincia'), loc = porId('reg-localidad');
        d.colNombre = o.nombre;
        d.tipoColectivo = TIPO_COLECTIVO[o.tipoColectivo];
        d.descripcion = o.descripcion;
        d.ubicacion = o.localidadId ? loc.options[loc.selectedIndex].text + ', ' + prov.options[prov.selectedIndex].text : 'Alcance nacional';
      }
      $$('[data-resumen]', form).forEach(function (dd) {
        var v = d[dd.dataset.resumen];
        dd.textContent = v || 'Sin completar';
        dd.classList.toggle('sin-dato', !v);
      });
    }

    /* ---------- Provincia → localidades (simula GET /provincias/{id}/localidades) ---------- */
    function opcion(valor, texto) { var o = document.createElement('option'); o.value = valor; o.textContent = texto; return o; }
    function llenarLocalidades(provId) {
      var loc = porId('reg-localidad');
      loc.textContent = '';
      loc.appendChild(opcion('', 'Elegí la localidad'));
      (LOCALIDADES[provId] || []).forEach(function (l) { loc.appendChild(opcion(l[0], l[1])); });
      loc.disabled = false;
      loc.removeAttribute('aria-busy');
    }
    function initUbicacion() {
      var prov = porId('reg-provincia'), loc = porId('reg-localidad');
      if (!prov) return;
      prov.addEventListener('change', function () {
        loc.textContent = '';
        if (!prov.value) { loc.appendChild(opcion('', 'Primero elegí la provincia')); loc.disabled = true; return; }
        loc.appendChild(opcion('', 'Cargando localidades…'));
        loc.disabled = true;
        loc.setAttribute('aria-busy', 'true');
        var elegida = prov.value;
        setTimeout(function () {
          if (prov.value !== elegida) return;
          llenarLocalidades(elegida);
          A.anunciar('Ya podés elegir la localidad.');
        }, 400);
      });
    }

    /* ---------- Envío simulado ---------- */
    function enviar() {
      if (enviando) return;
      bannerRed.hidden = true;
      var cuerpo = armarCuerpo();
      enviando = A.ocupado(form, btnSiguiente, true, 'Creando la cuenta…');
      if (A.estado === 'cargando') return; /* el estado de la maqueta se queda ocupado */
      espera = setTimeout(function () {
        enviando = A.ocupado(form, btnSiguiente, false);
        if (REGISTRADOS.indexOf(cuerpo.email) !== -1) { mostrarConflicto(); return; }
        A.anunciar('Creaste la cuenta. Abriendo tu página…');
        location.href = DESTINO[rol];
      }, 1400);
    }
    /* 409 del backend: error del campo email, en el paso 1, con el foco en el campo. */
    function mostrarConflicto() {
      mostrarPaso(1, null);
      var el = porId('reg-email');
      A.mostrarError('reg-email-error', 'Ya hay una cuenta con este email. Si es tuya, ingresá con ella; si no, usá otro email.', [el]);
      porId('reg-email-conflicto').hidden = false;
      el.focus();
    }

    /* ---------- Datos de ejemplo para los estados de la maqueta ---------- */
    function precargar(email) {
      porId('reg-email').value = email || (rol === 'colectivo' ? 'comedor.alegre@ejemplo.org' : 'sol.medina@ejemplo.org');
      porId('reg-clave').value = 'unaClaveSegura';
      if (rol === 'colectivo') {
        porId('reg-col-nombre').value = 'Comedor Alegre';
        form.querySelector('input[name="tipoColectivo"][value="ASOCIACION_BARRIAL"]').checked = true;
        porId('reg-col-descripcion').value = 'Comedor infantil ubicado en el barrio de Liniers.';
        porId('reg-provincia').value = '02';
        llenarLocalidades('02');
        porId('reg-localidad').value = '0200901001';
      } else {
        porId('reg-alias').value = 'solmedina';
        porId('reg-nombre').value = 'Sol';
        porId('reg-apellido').value = 'Medina';
        form.querySelector('input[name="pronombre"][value="ELLA"]').checked = true;
        porId('reg-presentacion').value = 'Hago front-end con React hace dos años. Tengo libres los sábados a la mañana.';
        $$('input[name="habilidad"]', form).slice(0, 1).concat($$('input[name="habilidad"]', form).slice(2, 3)).forEach(function (c) { c.checked = true; });
        porId('reg-mensajes').checked = true;
        porId('reg-medio-whatsapp').value = '11 2345 6789';
        porId('reg-preferido').value = 'WHATSAPP';
      }
    }

    function init() {
      var params = new URLSearchParams(location.search);
      rol = params.get('rol');
      if (rol !== 'colaboradora' && rol !== 'colectivo') rol = (A.estado === 'error' || A.estado === 'cargando' || A.estado === 'conflicto') ? 'colaboradora' : null;
      var eleccion = document.querySelector('[data-eleccion-rol]'), registro = document.querySelector('[data-registro]');
      if (!rol) { eleccion.hidden = false; registro.hidden = true; return; }

      form = document.querySelector('[data-registro-form]');
      titulo = form.querySelector('[data-titulo-paso]');
      btnSiguiente = form.querySelector('[data-siguiente]');
      btnAtras = form.querySelector('[data-atras]');
      linkRol = form.querySelector('[data-cambiar-rol]');
      bannerRed = form.querySelector('[data-error-red]');
      resumenErr = form.querySelector('[data-resumen-errores]');

      /* Solo quedan los campos y bloques del rol elegido: lo del otro rol no se valida ni se manda. */
      $$('[data-para-rol]').forEach(function (el) { if (el.dataset.paraRol !== rol) el.remove(); });
      $$('[data-indicador-rotulo]').forEach(function (r, i) { r.textContent = PASOS[rol][i].rotulo; });
      document.querySelector('[data-titulo-rol]').textContent = TITULOS[rol];
      document.title = TITULOS[rol] + ' · Código a Voluntad';
      eleccion.hidden = true;
      registro.hidden = false;

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (enviando) return;
        if (paso < 3) {
          var errores = validarPaso(paso);
          /* Un error: el foco va al campo. Dos o más: al resumen, que los lista con enlaces a cada campo. */
          if (errores.length > 1) { resumenErr.focus(); return; }
          if (errores.length) { enfocar(errores[0].foco); return; }
          mostrarPaso(paso + 1, 'titulo');
        } else enviar();
      });
      /* Mientras está ocupado, los botones siguen con foco pero no hacen nada. */
      btnSiguiente.addEventListener('click', function (e) { if (btnSiguiente.getAttribute('aria-disabled') === 'true') e.preventDefault(); });
      btnAtras.addEventListener('click', function () { if (!enviando) mostrarPaso(paso - 1, 'titulo'); });
      $$('[data-editar]', form).forEach(function (b) {
        b.addEventListener('click', function () { if (!enviando) mostrarPaso(+b.dataset.editar, b.dataset.editarFoco); });
      });
      form.querySelector('[data-reintentar]').addEventListener('click', enviar);

      /* Un error se recalcula al corregir el dato (nunca aparecen errores nuevos mientras se escribe). */
      function revalidar(e) {
        var regla = e.target.dataset && e.target.dataset.validar;
        if (!regla || !REGLAS[regla]) return;
        var grupo = $$('[data-validar="' + regla + '"]', form);
        if (grupo.some(function (el) { return el.getAttribute('aria-invalid') === 'true'; })) REGLAS[regla]();
      }
      form.addEventListener('input', revalidar);
      form.addEventListener('change', revalidar);

      /* Pronombre «otro»: el campo para escribirlo aparece al marcarlo. */
      var otro = porId('reg-pronombre-otro');
      if (otro) otro.addEventListener('change', function () { form.querySelector('[data-otro-pronombre]').hidden = !otro.checked; });
      initUbicacion();
      window.addEventListener('pageshow', function (e) { if (e.persisted) { clearTimeout(espera); enviando = A.ocupado(form, btnSiguiente, false); } });

      if (A.estado === 'error') { precargar(); mostrarPaso(3, null); bannerRed.hidden = false; }
      else if (A.estado === 'cargando') { precargar(); mostrarPaso(3, null); enviando = A.ocupado(form, btnSiguiente, true, 'Creando la cuenta…'); }
      else if (A.estado === 'conflicto') { precargar('lucia.benitez@ejemplo.org'); mostrarConflicto(); }
      else mostrarPaso(1, null);
    }

    document.addEventListener('DOMContentLoaded', init);
  }

  /* ---------- Mi actividad (colaboradora): barra inferior con sesión (N-002, D13) ----------
     Reutiliza lo que app.js ya mantiene: las pestañas ([role=tab]) y el contador de no leídos ([data-unread-count]);
     y suma, solo para la barra:
     - «Mensajes» muestra el contador con número y, para el lector de pantalla, «, N sin leer» (el color no es la única señal);
     - «Mi actividad» y «Mensajes» son dos pestañas de esta misma página: la barra marca como actual la que está abierta
       y, al tocarlas, abre la pestaña sin recargar y lleva el foco a su panel. */
  function initBarraActividad() {
    if (!$('.nav-inferior [data-destino]')) return;
    function iniciar() {
      var barra = document.querySelector('.nav-inferior');
      if (!barra) return;
      var enlaceActividad = barra.querySelector('[data-destino="actividad"]');
      var enlaceMensajes = barra.querySelector('[data-destino="mensajes"]');
      var tabActividad = document.getElementById('tab-postulaciones');
      var tabMensajes = document.getElementById('tab-mensajes');

      /* Destino actual según la pestaña abierta. */
      function marcarActual() {
        var enMensajes = !!tabMensajes && tabMensajes.getAttribute('aria-selected') === 'true';
        if (enlaceActividad) {
          if (enMensajes) enlaceActividad.removeAttribute('aria-current'); else enlaceActividad.setAttribute('aria-current', 'page');
        }
        if (enlaceMensajes) {
          if (enMensajes) enlaceMensajes.setAttribute('aria-current', 'page'); else enlaceMensajes.removeAttribute('aria-current');
        }
      }
      [tabActividad, tabMensajes].forEach(function (t) {
        if (t) new MutationObserver(marcarActual).observe(t, { attributes: true, attributeFilter: ['aria-selected'] });
      });
      marcarActual();

      /* Tocar un destino que es una pestaña de esta página: abrirla y llevar el foco a su panel. */
      function abrir(enlace, tab) {
        if (!enlace || !tab) return;
        enlace.addEventListener('click', function (e) {
          if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
          e.preventDefault();
          tab.click();
          var panel = document.getElementById(tab.getAttribute('aria-controls'));
          if (panel) panel.focus();
        });
      }
      abrir(enlaceActividad, tabActividad);
      abrir(enlaceMensajes, tabMensajes);

      /* Contador de no leídos: sale del mismo dato que la pestaña (app.js lo reescribe al leer un mensaje). */
      var fuente = document.querySelector('[data-unread-count]');
      var insignia = barra.querySelector('[data-insignia]');
      var lectura = barra.querySelector('[data-insignia-texto]');
      function contar() {
        var m = fuente && fuente.textContent.match(/\d+/);
        var n = m ? parseInt(m[0], 10) : 0;
        if (insignia) { insignia.textContent = String(n); insignia.hidden = n === 0; }
        if (lectura) lectura.textContent = n === 0 ? '' : ', ' + n + ' sin leer';
      }
      if (fuente) {
        new MutationObserver(contar).observe(fuente, { childList: true, characterData: true, subtree: true });
        contar();
      }
    }

    document.addEventListener('DOMContentLoaded', iniciar);
  }

  /* ---------- Gestionar proyecto (colectivo): barras de cupo y de avance (N-004, D15) ----------
     app.js sigue llevando la cuenta (data-ocupados, el rótulo de cada perfil y el texto del avance); acá solo se refleja
     ese dato en lo que app.js no conoce:
     - CupoPerfil: un segmento por lugar; se llenan tantos como data-ocupados (los demás quedan libres) y el rótulo
       recupera su parte en negrita, que app.js pisa al reescribir el texto;
     - AvanceProyecto: el porcentaje en texto, calculado del mismo «N de M logros cumplidos» que app.js escribe. */
  function initBarrasGestion() {
    if (!$('[data-cupo-group], [data-avance-pct]')) return;
    /* «1 de 2 lugares ocupados · 1 libre» → <b>1 de 2 lugares ocupados</b> · 1 libre. No toca lo que ya está formateado. */
    function negrita(el) {
      var texto = el.textContent, i = texto.indexOf(' · ');
      if (i < 0 || el.firstElementChild) return;
      var b = document.createElement('b');
      b.textContent = texto.slice(0, i);
      el.textContent = '';
      el.appendChild(b);
      el.appendChild(document.createTextNode(texto.slice(i)));
    }

    function cupos() {
      Array.prototype.forEach.call(document.querySelectorAll('[data-cupo-group]'), function (g) {
        var segmentos = g.querySelectorAll('.segmentos > span');
        var rotulo = g.querySelector('[data-cupo-label]');
        function pintar() {
          var ocupados = parseInt(g.dataset.ocupados, 10) || 0;
          Array.prototype.forEach.call(segmentos, function (s, i) { s.classList.toggle('is-ocupado', i < ocupados); });
        }
        new MutationObserver(pintar).observe(g, { attributes: true, attributeFilter: ['data-ocupados'] });
        pintar();
        if (rotulo) {
          new MutationObserver(function () { negrita(rotulo); }).observe(rotulo, { childList: true, characterData: true });
          negrita(rotulo);
        }
      });
    }

    function avance() {
      var texto = document.querySelector('.medidor-texto [data-progress-text]');
      var porcentaje = document.querySelector('[data-avance-pct]');
      if (!texto || !porcentaje) return;
      function pintar() {
        var m = texto.textContent.match(/(\d+) de (\d+)/);
        if (!m) return;
        var total = parseInt(m[2], 10);
        porcentaje.textContent = (total ? Math.round(parseInt(m[1], 10) * 100 / total) : 0) + ' %';
      }
      new MutationObserver(pintar).observe(texto, { childList: true, characterData: true, subtree: true });
      pintar();
    }

    document.addEventListener('DOMContentLoaded', function () { cupos(); avance(); });
  }

  /* ---------- Página de proyecto (N-007) ----------
     1) Estados de la maqueta, con ?estado=…
        - sin parámetro: con datos;  cerrada: los mismos datos con la búsqueda cerrada (sin botones de postularse);
        - vacio: proyecto sin perfiles ni logros todavía;  cargando: esqueletos;  error: banner con «Reintentar»;
        - no-existe: proyecto inexistente, con camino de vuelta a Explorar. Otro valor se trata como «con datos».
        Bloques [data-vista="datos|cargando|error|no-existe"]: se muestra uno. Dentro de los datos,
        [data-mostrar-en="a b"] solo se ve en esos estados y [data-ocultar-en="a b"] se oculta en esos estados.
        Sin JS se ve el estado con datos (lo que no corresponde ya trae hidden en el HTML).
     2) Secciones (N-003, D14): una sola ruta.
        - Escritorio (desde 48em): todo a la vista; el índice usa anclas comunes y el navegador maneja el hash y «atrás».
        - Celular: SectionNav con enlaces reales y aria-current (catálogo, «SectionNav»); se ve una sección por vez.
          Al tocar una pestaña o un enlace interno a una sección (p. ej. «Ver el perfil para postularte»), se agrega una
          entrada al historial con el hash (#perfiles, #equipo, #avance o el id de algo de adentro), así «atrás» vuelve a la
          sección anterior. Al cargar con hash se abre esa sección.
        Por qué enlaces y no role="tab": el catálogo define SectionNav como enlaces con aria-current; con enlaces la página
        funciona sin JS (anclas) y cada sección tiene dirección propia en el historial. Además app.js engancha todo
        [role="tablist"] con history.replaceState, que reemplaza la entrada y rompería «atrás».
     3) Disclosure de la cabecera ([data-proyecto-mas]): abierto en escritorio, cerrado al cargar en el celular. */
  function initProyecto() {
    if (!$('.una-pagina')) return;
    function lista(attr) { return (attr || '').split(/\s+/).filter(Boolean); }
    function suscribir(mq, fn) { if (mq.addEventListener) mq.addEventListener('change', fn); else if (mq.addListener) mq.addListener(fn); }

    var ESTADOS = ['cerrada', 'vacio', 'cargando', 'error', 'no-existe'];
    var VISTA = { cargando: 'cargando', error: 'error', 'no-existe': 'no-existe' };
    var TITULO = {
      cargando: 'Cargando el proyecto',
      error: 'No pudimos cargar el proyecto',
      'no-existe': 'No encontramos este proyecto'
    };
    var estado = new URLSearchParams(location.search).get('estado') || '';
    if (ESTADOS.indexOf(estado) === -1) estado = '';

    function initEstado() {
      var vista = VISTA[estado] || 'datos';
      $$('[data-vista]').forEach(function (v) { v.hidden = v.dataset.vista !== vista; });
      $$('[data-mostrar-en]').forEach(function (el) { el.hidden = lista(el.dataset.mostrarEn).indexOf(estado) === -1; });
      $$('[data-ocultar-en]').forEach(function (el) { if (lista(el.dataset.ocultarEn).indexOf(estado) !== -1) el.hidden = true; });
      if (TITULO[estado]) document.title = TITULO[estado] + ' · Código a Voluntad';
      $$('[data-demo]').forEach(function (a) {
        if (a.dataset.demo === estado) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      /* «Reintentar» en la maqueta: vuelve a pedir la página sin el error simulado, en la misma sección. */
      $$('[data-reintentar]').forEach(function (b) {
        b.addEventListener('click', function () { location.href = location.pathname + location.hash; });
      });
    }

    function initSecciones() {
      var secciones = $$('[data-seccion]');
      var nav = document.querySelector('.seccion-nav');
      if (!secciones.length || !nav) return;
      var pestanas = $$('a', nav);
      var celular = window.matchMedia('(max-width: 47.99em)');
      document.documentElement.classList.add('js-secciones');

      function seccionDe(hash) {
        if (!hash || hash.length < 2) return null;
        var el = null;
        try { el = document.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) { return null; }
        return el ? el.closest('[data-seccion]') : null;
      }
      function pestanaDe(sec) { return pestanas.filter(function (a) { return a.getAttribute('href') === '#' + sec.id; })[0]; }
      var actual = null;
      function activar(sec) {
        actual = sec;
        secciones.forEach(function (s) { s.classList.toggle('is-activa', s === sec); });
        pestanas.forEach(function (a) {
          if (a.getAttribute('href') === '#' + sec.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      }
      function desdeUrl() {
        var sec = seccionDe(location.hash);
        /* Un hash que no es de una sección (p. ej. «Saltar al contenido», #contenido) no cambia la pestaña abierta. */
        if (!sec && location.hash.length > 1 && actual) return;
        sec = sec || secciones[0];
        var foco = document.activeElement;
        activar(sec);
        /* Si «atrás» oculta la sección donde estaba el foco, el foco pasa a la pestaña de la sección que se ve. */
        if (celular.matches && foco && foco !== document.body && !sec.contains(foco) && secciones.some(function (s) { return s.contains(foco); })) {
          var p = pestanaDe(sec);
          if (p) p.focus();
        }
      }

      document.addEventListener('click', function (e) {
        if (!celular.matches || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
        if (!a) return;
        var hash = a.getAttribute('href');
        var sec = seccionDe(hash);
        if (!sec) return;
        e.preventDefault();
        if (location.hash !== hash && history.pushState) history.pushState(null, '', hash);
        activar(sec);
        var pestana = pestanaDe(sec);
        if (pestanas.indexOf(a) !== -1) {
          /* Pestaña: el foco queda en ella; si las pestañas quedaron arriba de la pantalla, se vuelven a mostrar. */
          a.focus();
          if (nav.getBoundingClientRect().top < 0) nav.scrollIntoView({ block: 'start' });
        } else {
          /* Enlace desde otra sección: el que se tocó deja de verse, así que el foco va al destino. */
          var destino = document.getElementById(hash.slice(1)) || sec;
          if (destino === sec && pestana) destino = pestana;
          if (!destino.matches('a, button, input, select, textarea, [tabindex]')) destino.tabIndex = -1;
          destino.focus({ preventScroll: true });
          destino.scrollIntoView({ block: 'start' });
        }
        if (pestana) anunciar('Sección ' + pestana.textContent.trim());
      });
      window.addEventListener('popstate', desdeUrl);
      window.addEventListener('hashchange', desdeUrl);
      desdeUrl();
    }

    function initMas() {
      var d = document.querySelector('[data-proyecto-mas]');
      if (!d) return;
      var escritorio = window.matchMedia('(min-width: 48em)');
      function sync() { d.open = escritorio.matches; }
      sync();
      suscribir(escritorio, sync);
    }

    initEstado();
    initSecciones();
    initMas();
  }

  /* ---------- Postularme (N-008, D8) ----------
     Lee la URL y decide qué se ve; el envío es simulado y no guarda nada.
     - ?perfil=back-end|front-end|diseno  perfil del resumen (sin parámetro: back-end; uno desconocido: perfil inexistente).
     - ?estado=cargando | error | sin-permiso | conflicto | vacio  (sin parámetro: con datos).
     - ?estado=sin-permiso&sesion=colectivo  el mismo estado con una sesión de colectivo (sin esto, sin sesión).
     - ?estado=conflicto&motivo=en-curso|rechazada|baja|cerrada|finalizado|habilidades  una frase por cada conflicto del backend.
     - Un perfil con el cupo completo (?perfil=front-end) no recibe postulaciones: igual que en proyecto.html (N-203), en
       lugar del botón se ve el motivo en palabras con el camino a los otros perfiles (el mismo aviso que los conflictos).
     - ?anonima=1  deja tildada la postulación anónima (con ?estado=error ya viene tildada, para mostrar que se conserva). */
  function initPostularme() {
    if (!$('[data-region]')) return;
    var PERFILES = {
      /* Mismos perfiles, habilidades y cupos que proyecto.html y gestionar-proyecto.html. */
      'back-end': { nombre: 'Back-end', habilidades: ['Node', 'MongoDB', 'API REST'], cupo: 2, ocupados: 1 },
      'front-end': { nombre: 'Front-end', habilidades: ['React', 'Accesibilidad'], cupo: 1, ocupados: 1 },
      'diseno': { nombre: 'Diseño UX/UI', habilidades: ['Figma', 'Entrevistas a personas usuarias'], cupo: 1, ocupados: 0 }
    };
    var CONFLICTOS = ['en-curso', 'rechazada', 'baja', 'cerrada', 'finalizado', 'habilidades', 'cupo'];
    var BLOQUES = ['cargando', 'sin-permiso', 'sin-perfil', 'exito', 'postulacion'];
    var ESPERA_ENVIO_MS = 900;

    function unir(lista) {
      if (lista.length < 2) return lista.join('');
      return lista.slice(0, -1).join(', ') + ' y ' + lista[lista.length - 1];
    }

    var params = new URLSearchParams(location.search);
    var estado = params.get('estado') || '';
    var claveParam = params.get('perfil');
    var clave = claveParam === null || claveParam === '' ? 'back-end' : claveParam;
    var perfil = Object.prototype.hasOwnProperty.call(PERFILES, clave) ? PERFILES[clave] : null;

    /* Cabecera y barra inferior: con sesión de colectivo o sin sesión solo en el estado «sin permiso». */
    var vista = 'colaboradora';
    if (estado === 'sin-permiso') vista = params.get('sesion') === 'colectivo' ? 'colectivo' : 'sin-sesion';
    $$('[data-vista]').forEach(function (el) { el.hidden = el.getAttribute('data-vista') !== vista; });
    document.body.classList.toggle('con-nav-inferior', vista !== 'sin-sesion');

    /* La bajada («revisá el perfil…») solo tiene sentido mientras se puede postular. */
    function mostrar(nombre) {
      BLOQUES.forEach(function (b) { var el = $('[data-bloque="' + b + '"]'); if (el) el.hidden = b !== nombre; });
      var bajada = $('.bajada');
      if (bajada) bajada.hidden = nombre !== 'postulacion';
    }

    /* Perfil: nombre, habilidades, lugares (CupoPerfil: texto con el valor y un segmento por lugar). */
    function aplicarPerfil(p) {
      $$('[data-perfil-nombre]').forEach(function (el) { el.textContent = p.nombre; });
      $$('[data-etiqueta-enviar]').forEach(function (el) { el.textContent = 'Postularme a ' + p.nombre; });
      $$('[data-perfil-habilidades]').forEach(function (el) { el.textContent = unir(p.habilidades); });
      var chips = $('[data-perfil-chips]');
      if (chips) {
        chips.textContent = '';
        p.habilidades.forEach(function (h) { var li = document.createElement('li'); li.className = 'chip'; li.textContent = h; chips.appendChild(li); });
      }
      var libres = p.cupo - p.ocupados;
      var texto = $('[data-cupo-texto]');
      if (texto) {
        texto.textContent = '';
        var b = document.createElement('b');
        b.textContent = p.ocupados + ' de ' + p.cupo + (p.cupo === 1 ? ' lugar ocupado' : ' lugares ocupados');
        texto.appendChild(b);
        texto.appendChild(document.createTextNode(' · ' + (libres === 0 ? 'cupo completo' : libres + (libres === 1 ? ' libre' : ' libres'))));
      }
      var segmentos = $('[data-cupo-segmentos]');
      if (segmentos) {
        segmentos.textContent = '';
        for (var i = 0; i < p.cupo; i++) {
          var s = document.createElement('span');
          if (i < p.ocupados) s.className = 'is-ocupado';
          segmentos.appendChild(s);
        }
      }
      document.title = 'Postularme a ' + p.nombre + ' · Código a Voluntad';
    }

    var form = $('#form-postular');
    var boton = $('#enviar');
    var anonima = $('#anonima');
    var ahora = $('[data-comparte-ahora]');
    var enviando = false;

    function textoVisibilidad() {
      return anonima.checked
        ? 'El colectivo ve tus habilidades, pero no tu nombre.'
        : 'El colectivo ve tus habilidades y tu nombre.';
    }
    function actualizarVisibilidad() { if (ahora) ahora.textContent = textoVisibilidad(); }
    if (anonima) anonima.addEventListener('change', actualizarVisibilidad);

    function etiquetaPorDefecto() { return 'Postularme a ' + (perfil ? perfil.nombre : ''); }
    /* El texto va en [data-etiqueta-enviar] (si existe), así el botón conserva su estructura al cambiar de texto. */
    var etiqueta = boton ? (boton.querySelector('[data-etiqueta-enviar]') || boton) : null;

    function exito() {
      var visibilidad = $('[data-exito-visibilidad]');
      if (visibilidad) {
        visibilidad.textContent = anonima.checked
          ? 'Elegiste postularte de forma anónima: el colectivo no ve tu nombre hasta que te acepte. Tus habilidades las ve igual.'
          : 'El colectivo ve tus habilidades y tu nombre.';
      }
      mostrar('exito');
      if (titulo) titulo.textContent = 'Postulación enviada';
      document.title = 'Postulación enviada · Código a Voluntad';
      var bloque = $('#exito');
      if (bloque) bloque.focus();
    }

    function enviar() {
      if (enviando || !perfil) return;
      enviando = true;
      var error = $('[data-banner="error"]');
      if (error) error.hidden = true;
      /* Botón ocupado: sigue visible y con el foco (aria-disabled, no disabled); el texto cambia en el mismo botón. */
      boton.setAttribute('aria-disabled', 'true');
      etiqueta.textContent = 'Enviando postulación…';
      form.setAttribute('aria-busy', 'true');
      anunciar('Enviando postulación…');
      setTimeout(function () {
        enviando = false;
        form.removeAttribute('aria-busy');
        boton.removeAttribute('aria-disabled');
        etiqueta.textContent = etiquetaPorDefecto();
        exito();
      }, ESPERA_ENVIO_MS);
    }

    if (form) {
      form.addEventListener('submit', function (e) { e.preventDefault(); enviar(); });
      /* Con aria-disabled el botón sigue recibiendo foco y clics: mientras envía no hace nada más. */
      boton.addEventListener('click', function (e) { if (boton.getAttribute('aria-disabled') === 'true') e.preventDefault(); });
    }

    /* ---------- Qué se ve ---------- */
    var titulo = $('#titulo-pagina');

    /* ?perfil= inválido en un estado que no muestra el perfil: ni el h1 ni el título nombran a Back-end. */
    function sinPerfilEnTitulo() {
      if (titulo) titulo.textContent = 'Postularme a un perfil';
      document.title = 'Postularme a un perfil · Código a Voluntad';
    }

    if (estado === 'cargando') {
      mostrar('cargando');
      var region = $('[data-region]');
      if (region) region.setAttribute('aria-busy', 'true');
      if (perfil) aplicarPerfil(perfil); else sinPerfilEnTitulo();
    } else if (estado === 'sin-permiso') {
      mostrar('sin-permiso');
      $$('[data-sin-permiso]').forEach(function (el) { el.hidden = el.getAttribute('data-sin-permiso') !== vista; });
      /* Al ingresar se vuelve a esta misma postulación (D9; ingresar.html solo acepta páginas de la maqueta). */
      var volver = 'postularme.html?perfil=' + encodeURIComponent(clave);
      $$('[data-ingresar-volver]').forEach(function (a) { a.setAttribute('href', 'ingresar.html?volver=' + encodeURIComponent(volver)); });
      if (perfil) aplicarPerfil(perfil); else sinPerfilEnTitulo();
    } else if (estado === 'vacio' || estado === 'no-existe' || !perfil) {
      mostrar('sin-perfil');
      if (titulo) titulo.textContent = 'Postularme a un perfil';
      document.title = 'Postularme a un perfil · Código a Voluntad';
    } else {
      mostrar('postulacion');
      aplicarPerfil(perfil);
      if (params.get('anonima') === '1' || estado === 'error') anonima.checked = true;
      actualizarVisibilidad();

      /* Cupo completo: gana sobre los demás estados, porque sin lugar libre no hay envío posible. */
      var lleno = perfil.ocupados >= perfil.cupo;
      if (estado === 'error' && !lleno) {
        var banner = $('[data-banner="error"]');
        if (banner) { banner.hidden = false; banner.focus(); }
        /* Una sola acción principal: el botón de abajo (#enviar) dice «Reintentar el envío» mientras dura el error.
           El aviso queda solo con la causa y «Revisar en Mi actividad». */
        if (etiqueta) etiqueta.textContent = 'Reintentar el envío';
      } else if (estado === 'conflicto' || lleno) {
        var motivo = lleno ? 'cupo' : params.get('motivo');
        if (CONFLICTOS.indexOf(motivo) === -1) motivo = 'en-curso';
        var aviso = $('[data-banner="conflicto"]');
        $$('[data-conflicto]').forEach(function (el) { el.hidden = el.getAttribute('data-conflicto') !== motivo; });
        /* El foco va después de elegir el motivo, así el aviso ya tiene su texto cuando se anuncia. */
        if (aviso) { aviso.hidden = false; aviso.focus(); }
        $$('[data-solo-envio]').forEach(function (el) { el.hidden = true; });
        form.classList.add('postularme--sin-envio');
        /* Sin envío posible, «Es un solo paso: al confirmar…» ya no corresponde. */
        var bajada = $('.bajada');
        if (bajada) bajada.hidden = true;
      }
    }
  }

  initAcceso();
  initCrearCuenta();
  initBarraActividad();
  initBarrasGestion();
  initProyecto();
  initPostularme();
})();
