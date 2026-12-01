(function () {
  'use strict';

  // ---------- Menú móvil ----------
  var nav = document.getElementById('nav');
  var menuBtn = document.querySelector('.menu-btn');
  if (nav && menuBtn) {
    menuBtn.addEventListener('click', function () {
      var abierto = nav.classList.toggle('abierto');
      menuBtn.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { nav.classList.remove('abierto'); menuBtn.setAttribute('aria-expanded', 'false'); }
    });
  }

  // ---------- Barra inferior del móvil: oculta mientras se ve la portada (ya tiene los dos botones) ----------
  var barra = document.querySelector('.barra');
  var hero = document.getElementById('inicio');
  if (barra && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      barra.classList.toggle('oculta', es[0].isIntersecting);
    }, { threshold: 0.25 }).observe(hero);
  }

  // ---------- Agenda de tardeos (se actualiza sola desde Scennio cada noche) ----------
  var AGENDA_URLS = [
    'https://raw.githubusercontent.com/bernatfausviade-blip/grupomareo-web/main/data/xiringuito-eventos.json',
    '/agenda.json'
  ];
  var MAX_EVENTOS = 6;

  function hoyMadrid() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch (e) { return new Date().toISOString().slice(0, 10); }
  }

  function texto(el, t) { el.textContent = t; return el; }
  function crear(tag, cls, t) { var el = document.createElement(tag); if (cls) el.className = cls; if (t != null) el.textContent = t; return el; }
  function enlaceSeguro(u) { return /^https:\/\/www\.scennio\.com\//.test(u) ? u : 'https://www.scennio.com/es/xiringuito-madrid/events'; }
  function horario(e) { return e.hora ? (e.hora + (e.hora_fin ? ' – ' + e.hora_fin : '')) : ''; }

  function pintarAgenda(eventos) {
    var cont = document.getElementById('agenda');
    var vacia = document.getElementById('agenda-vacia');
    if (!cont) return;
    cont.textContent = '';
    if (!eventos.length) { vacia.style.display = 'flex'; return; }
    vacia.style.display = 'none';
    var DSEM = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
    var MES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
    var SVG_RELOJ = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M12 6v6l4 2"></path></svg>';
    var SVG_CAMISETA = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"></path></svg>';
    var hoy = hoyMadrid();
    var limite = new Date(hoy + 'T12:00:00'); limite.setDate(limite.getDate() + 7);
    eventos.slice(0, MAX_EVENTOS).forEach(function (e, i) {
      var url = enlaceSeguro(e.url);
      var f = new Date(e.fecha + 'T12:00:00');
      var card = crear('article', 'evento');
      card.id = 'evt-' + i;

      var poster = crear('a', 'poster');
      poster.href = url; poster.target = '_blank'; poster.rel = 'noopener';
      poster.setAttribute('aria-label', (e.nombre || '') + ', ' + (e.dia || '') + ': ver en Scennio');
      if (/^https:\/\/cdn\.scennio\.com\//.test(e.cartel || '')) {
        var img = crear('img');
        img.src = e.cartel; img.alt = ''; img.loading = i < 3 ? 'eager' : 'lazy'; img.decoding = 'async';
        img.width = 400; img.height = 500;
        img.onerror = function () { img.remove(); poster.classList.add('sin-cartel'); };
        poster.appendChild(img);
      } else {
        poster.classList.add('sin-cartel');
      }
      if (f < limite) poster.appendChild(crear('span', 'badge', i === 0 ? 'Próximo tardeo' : 'Esta semana'));
      card.appendChild(poster);

      var info = crear('div', 'info');
      var fecha = crear('div', 'fecha');
      fecha.appendChild(crear('span', 'dsem', DSEM[f.getDay()]));
      fecha.appendChild(crear('span', 'dnum', String(f.getDate())));
      fecha.appendChild(crear('span', 'mes', MES[f.getMonth()]));
      info.appendChild(fecha);
      var det = crear('div', 'det');
      det.appendChild(crear('h3', 'nombre', e.nombre || e.titulo));
      if (horario(e)) {
        var h = crear('span', 'hora');
        h.innerHTML = SVG_RELOJ;
        h.appendChild(document.createTextNode(horario(e)));
        det.appendChild(h);
      }
      var chips = crear('div', 'chips');
      if (e.edad) chips.appendChild(crear('span', 'chip', '+' + e.edad));
      if (e.outfit) {
        var o = crear('span', 'chip');
        o.innerHTML = SVG_CAMISETA;
        o.appendChild(document.createTextNode(e.outfit));
        o.title = 'Vestimenta: ' + e.outfit;
        chips.appendChild(o);
      }
      if (chips.childNodes.length) det.appendChild(chips);
      info.appendChild(det);
      card.appendChild(info);

      var acc = crear('div', 'acc');
      ['ENTRADAS ↗', 'MESAS VIP ↗'].forEach(function (t) {
        var a = crear('a', 'btn btn-tardeo', t);
        a.href = url; a.target = '_blank'; a.rel = 'noopener';
        a.setAttribute('aria-label', t.replace(' ↗', '') + ' – ' + (e.nombre || '') + ', ' + (e.dia || ''));
        acc.appendChild(a);
      });
      card.appendChild(acc);
      cont.appendChild(card);
    });
    pintarMovil(eventos, hoy);
    var p = eventos[0];
    var prox = document.getElementById('proximo');
    if (prox) {
      prox.href = enlaceSeguro(p.url);
      texto(prox.querySelector('[data-p=etiqueta]'), 'PRÓXIMO TARDEO');
      texto(prox.querySelector('[data-p=nombre]'), p.nombre || p.titulo);
      texto(prox.querySelector('[data-p=cuando]'), (p.dia ? p.dia.charAt(0).toUpperCase() + p.dia.slice(1) : p.fecha) + (horario(p) ? ' · ' + horario(p) : ''));
      var extra = [];
      if (p.edad) extra.push('+' + p.edad);
      if (p.outfit) extra.push(p.outfit);
      var ex = prox.querySelector('[data-p=extra]');
      if (ex) texto(ex, extra.join(' · '));
      var hueco = prox.querySelector('[data-p=cartel]');
      if (hueco && /^https:\/\/cdn\.scennio\.com\//.test(p.cartel || '')) {
        hueco.textContent = '';
        var ci = crear('img');
        ci.src = p.cartel; ci.alt = 'Cartel de ' + (p.nombre || 'el próximo tardeo'); ci.width = 120; ci.height = 150; ci.decoding = 'async';
        ci.onload = function () { hueco.hidden = false; prox.classList.add('con-cartel'); };
        ci.onerror = function () { hueco.hidden = true; prox.classList.remove('con-cartel'); };
        hueco.appendChild(ci);
      }
    }
  }

  function pintarMovil(eventos, hoy) {
    var lista = document.getElementById('agenda-movil');
    var dias = document.getElementById('agenda-dias');
    if (!lista || !dias) return;
    lista.textContent = ''; dias.textContent = '';
    var DS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    var MS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    var MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    var SVG_FLECHA = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg>';
    function d(s) { return new Date(s + 'T12:00:00'); }
    // lunes de la semana actual (Madrid)
    var lunes = d(hoy); lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
    var lunesSig = new Date(lunes); lunesSig.setDate(lunes.getDate() + 7);
    var lunesSig2 = new Date(lunes); lunesSig2.setDate(lunes.getDate() + 14);
    function grupo(f) {
      if (f < lunesSig) return 'Esta semana';
      if (f < lunesSig2) return 'Próxima semana';
      return MESES[f.getMonth()] + (f.getFullYear() !== lunes.getFullYear() ? ' ' + f.getFullYear() : '');
    }
    function irA(id) {
      var el = document.getElementById(id);
      if (!el) return;
      var y = el.getBoundingClientRect().top + window.pageYOffset - 140;
      window.scrollTo({ top: y, behavior: 'smooth' });
      el.classList.remove('resalta'); void el.offsetWidth; el.classList.add('resalta');
    }
    eventos.forEach(function (e, i) {
      var f = d(e.fecha);
      var chip = crear('button', 'dia' + (i === 0 ? ' activo' : ''), DS[f.getDay()] + ' ' + f.getDate());
      chip.type = 'button';
      chip.addEventListener('click', function () {
        [].forEach.call(dias.children, function (c) { c.classList.remove('activo'); });
        chip.classList.add('activo');
        irA(i === 0 ? 'evt-0' : 'evf-' + i);
      });
      dias.appendChild(chip);
    });
    var actual = null, cuerpo = null, rango = null, primero = null;
    eventos.slice(1).forEach(function (e, k) {
      var i = k + 1, f = d(e.fecha), g = grupo(f);
      if (g !== actual) {
        actual = g;
        var cab = crear('div', 'grupo-cab');
        cab.appendChild(crear('h3', null, g));
        rango = crear('span', 'rango');
        cab.appendChild(rango);
        lista.appendChild(cab);
        cuerpo = crear('div', 'grupo');
        lista.appendChild(cuerpo);
        primero = f;
      }
      rango.textContent = (primero.getMonth() === f.getMonth()
        ? (primero.getDate() === f.getDate() ? '' : primero.getDate() + '–') + f.getDate() + ' ' + MS[f.getMonth()]
        : primero.getDate() + ' ' + MS[primero.getMonth()] + ' – ' + f.getDate() + ' ' + MS[f.getMonth()]);
      var a = crear('a', 'evf');
      a.id = 'evf-' + i;
      a.href = enlaceSeguro(e.url); a.target = '_blank'; a.rel = 'noopener';
      var mini = crear('span', 'evf-mini');
      if (/^https:\/\/cdn\.scennio\.com\//.test(e.cartel || '')) {
        var img = crear('img');
        img.src = e.cartel; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.width = 72; img.height = 90;
        img.onerror = function () { img.remove(); };
        mini.appendChild(img);
      }
      a.appendChild(mini);
      var t = crear('span', 'evf-txt');
      t.appendChild(crear('span', 'evf-cuando', DS[f.getDay()] + ' ' + f.getDate() + ' ' + MS[f.getMonth()] + (e.hora ? ' · ' + e.hora : '')));
      t.appendChild(crear('span', 'evf-nombre', e.nombre || e.titulo));
      var extra = [];
      if (e.edad) extra.push('+' + e.edad);
      if (e.outfit) extra.push(e.outfit);
      if (extra.length) t.appendChild(crear('span', 'evf-extra', extra.join(' · ')));
      a.appendChild(t);
      var fl = crear('span', 'evf-flecha'); fl.innerHTML = SVG_FLECHA;
      a.appendChild(fl);
      a.setAttribute('aria-label', (e.nombre || '') + ', ' + (e.dia || e.fecha) + (e.hora ? ', ' + e.hora : '') + ': entradas y mesas VIP en Scennio');
      cuerpo.appendChild(a);
    });
  }

  function cargarAgenda(i) {
    if (i >= AGENDA_URLS.length) { pintarAgenda([]); return; }
    fetch(AGENDA_URLS[i], { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        var hoy = hoyMadrid();
        var futuros = (d.eventos || []).filter(function (e) { return e && e.fecha >= hoy && e.url; });
        if (!futuros.length && i + 1 < AGENDA_URLS.length) return cargarAgenda(i + 1);
        pintarAgenda(futuros);
      })
      .catch(function () { cargarAgenda(i + 1); });
  }
  if (document.getElementById('agenda')) cargarAgenda(0);

  // ---------- Formulario de eventos y grupos ----------
  var form = document.getElementById('form-eventos');
  if (!form) return;
  var msg = document.getElementById('form-msg');
  var campos = document.getElementById('form-campos');
  var img = document.getElementById('captcha-img');
  var idCaptcha = document.getElementById('captcha-id');
  var btn = form.querySelector('.enviar');
  document.getElementById('form-t').value = String(Date.now());

  function aviso(tipo, t) { msg.className = 'form-msg full ' + tipo; msg.textContent = t; }

  function nuevoCaptcha() {
    form.captcha.value = '';
    fetch('/api/captcha', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { img.src = j.img; idCaptcha.value = j.nonce; })
      .catch(function () {});
  }
  document.getElementById('captcha-nuevo').addEventListener('click', nuevoCaptcha);

  // Si aún no está configurado el correo, se avisa y no se deja enviar.
  fetch('/api/estado', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      if (j && j.formulario) { nuevoCaptcha(); return; }
      campos.disabled = true;
      form.querySelector('.captcha').style.visibility = 'hidden';
      aviso('info', 'Formulario fuera de servicio temporalmente. Disculpa las molestias. Mientras tanto, escríbenos a solicitudes@grupomareo.com.');
    })
    .catch(function () { nuevoCaptcha(); });

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!form.checkValidity()) {
      aviso('error', 'Rellena todos los campos obligatorios (*) y acepta la política de privacidad.');
      form.reportValidity();
      return;
    }
    var datos = {};
    new FormData(form).forEach(function (v, k) { datos[k] = v; });
    btn.disabled = true;
    aviso('info', 'Enviando…');
    fetch('/api/solicitud', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (j) {
        if (j.ok) {
          aviso('ok', j.mensaje || '¡Gracias! Hemos recibido tu solicitud.');
          form.reset();
          document.getElementById('form-t').value = String(Date.now());
        } else {
          aviso('error', j.mensaje || 'No se ha podido enviar. Inténtalo de nuevo o escríbenos a solicitudes@grupomareo.com.');
        }
        nuevoCaptcha();
      })
      .catch(function () { aviso('error', 'No se ha podido enviar. Inténtalo de nuevo o escríbenos a solicitudes@grupomareo.com.'); })
      .then(function () { btn.disabled = false; });
  });
})();
