// Recibe el formulario de eventos y grupos de elxiringuitomadrid.com y lo envía por email
// desde mareo@grupomareo.com a solicitudes@grupomareo.com.
// El envío lo hace un Apps Script publicado en la cuenta de Google de mareo@grupomareo.com
// («Formulario web El Xiringuito»), sin contraseñas en la web. Si algún día se configura
// SMTP_PASS en Vercel, se usa el SMTP de Google en su lugar.
// Antispam: código de seguridad, campo trampa, tiempo mínimo y límite de envíos por IP.
'use strict';

const nodemailer = require('nodemailer');

const APPS_SCRIPT_URL = process.env.APPS_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbwdSpu4GkFGFzhbIhDM2ezs3rOA33z-CB1g7aXdQWnAIahs8Gc0O3dRS-d1PqXk77Nq/exec';
const { nonceValido, codigo, marcarUsado } = require('./lib');

const CONFIG = {
  remitente: process.env.SMTP_USER || 'mareo@grupomareo.com',
  destinatario: process.env.MAIL_TO || 'solicitudes@grupomareo.com',
  remitenteNombre: 'Web El Xiringuito',
  asunto: 'Solicitud de evento – El Xiringuito',
  tiempoMinimoMs: 3000,
  maxEnviosHora: 5
};

const CONTACTO = 'solicitudes@grupomareo.com';
const TXT = {
  metodo: 'Método no permitido.',
  campos: 'Rellena todos los campos obligatorios (*) y acepta la política de privacidad.',
  email: 'Escribe un email válido.',
  telefono: 'Escribe un teléfono válido.',
  personas: 'Indica cuántas personas seréis.',
  fecha: 'Indica una fecha válida para el evento.',
  captcha: 'El código de seguridad no es correcto o ha caducado. Prueba con el nuevo código.',
  limite: 'Has enviado demasiadas solicitudes. Inténtalo de nuevo más tarde.',
  config: 'El formulario aún no está activo. Escríbenos a ' + CONTACTO + '.',
  envio: 'No se ha podido enviar la solicitud. Inténtalo de nuevo o escríbenos a ' + CONTACTO + '.',
  ok: '¡Gracias! Hemos recibido tu solicitud. Te hemos enviado una copia por email y en un margen de 24-48 horas recibirás respuesta.'
};

const envios = new Map();

function limpio(v, max) {
  return String(v == null ? '' : v).replace(/\0/g, '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
}

function responder(res, estado, ok, mensaje) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(estado).send(JSON.stringify({ ok, mensaje }));
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return responder(res, 405, false, TXT.metodo);

  const b = req.body || {};
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || '-';
  const ahora = Date.now();

  // Campo trampa y tiempo mínimo: a los robots se les responde como si hubiera ido bien.
  if (limpio(b.web, 200) !== '') return responder(res, 200, true, TXT.ok);
  const t = parseInt(b.t, 10);
  if (!Number.isFinite(t) || ahora - t < CONFIG.tiempoMinimoMs) return responder(res, 200, true, TXT.ok);

  const lista = (envios.get(ip) || []).filter((x) => ahora - x < 3600 * 1000);
  if (lista.length >= CONFIG.maxEnviosHora) return responder(res, 429, false, TXT.limite);

  const nonce = String(b.captcha_id || '');
  const escrito = String(b.captcha || '').replace(/\s+/g, '').toUpperCase();
  const captchaOk = nonceValido(nonce) && marcarUsado(nonce) && escrito === codigo(nonce);
  if (!captchaOk) return responder(res, 400, false, TXT.captcha);

  const nombre = limpio(b.nombre, 120);
  const email = limpio(b.email, 160);
  const telefono = limpio(b.telefono, 40);
  const personas = parseInt(limpio(b.personas, 6), 10);
  const fecha = limpio(b.fecha, 10);
  const idea = String(b.idea == null ? '' : b.idea).replace(/\0/g, '').trim().slice(0, 5000);
  const privacidad = b.privacidad === '1' || b.privacidad === 'on' || b.privacidad === true;

  if (!nombre || !email || !telefono || !b.personas || !fecha || !privacidad) return responder(res, 400, false, TXT.campos);
  if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) return responder(res, 400, false, TXT.email);
  if (!/^[+0-9 ()./-]{6,40}$/.test(telefono)) return responder(res, 400, false, TXT.telefono);
  if (!Number.isFinite(personas) || personas < 1 || personas > 5000) return responder(res, 400, false, TXT.personas);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return responder(res, 400, false, TXT.fecha);

  const clave = process.env.SMTP_PASS;
  if (!clave && !APPS_SCRIPT_URL) return responder(res, 503, false, TXT.config);

  const [a, m, d] = fecha.split('-');
  const enviado = new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid' });
  const cuerpo =
    'Nueva solicitud de evento desde elxiringuitomadrid.com\n\n' +
    'Nombre: ' + nombre + '\n' +
    'Email: ' + email + '\n' +
    'Teléfono: ' + telefono + '\n' +
    'Nº de personas: ' + personas + '\n' +
    'Fecha del evento: ' + d + '/' + m + '/' + a + '\n\n' +
    'Idea:\n' + (idea || '-') + '\n\n' +
    '--\nAceptó la política de privacidad: sí\n' +
    'Enviado: ' + enviado + '\n' +
    'IP: ' + ip + '\n';

  if (!clave) {
    // Envío a través del Apps Script de mareo@grupomareo.com
    try {
      const r = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, email, telefono, personas, fecha, idea, privacidad: true, enviado, ip }),
        redirect: 'follow',
        signal: AbortSignal.timeout(15000)
      });
      const j = await r.json().catch(() => ({}));
      if (!j.ok) {
        console.error('Apps Script:', r.status, j.error);
        return responder(res, j.error === 'limite' ? 429 : 500, false, j.error === 'limite' ? TXT.limite : TXT.envio);
      }
    } catch (e) {
      console.error('Apps Script error:', e && e.message);
      return responder(res, 500, false, TXT.envio);
    }
    lista.push(ahora);
    envios.set(ip, lista);
    return responder(res, 200, true, TXT.ok);
  }

  const puerto = parseInt(process.env.SMTP_PORT || '465', 10);
  const transporte = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: puerto,
    secure: puerto === 465,
    auth: { user: CONFIG.remitente, pass: clave },
    tls: process.env.SMTP_TLS_SERVERNAME ? { servername: process.env.SMTP_TLS_SERVERNAME } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });

  try {
    await transporte.sendMail({
      from: { name: CONFIG.remitenteNombre, address: CONFIG.remitente },
      to: CONFIG.destinatario,
      replyTo: { name: nombre, address: email },
      subject: CONFIG.asunto + ' – ' + nombre + ' (' + personas + ' pax, ' + d + '/' + m + ')',
      text: cuerpo,
      headers: { 'X-Mailer': 'elxiringuitomadrid.com' }
    });
  } catch (e) {
    console.error('Error SMTP:', e && (e.code || ''), e && e.message);
    return responder(res, 500, false, TXT.envio);
  }

  lista.push(ahora);
  envios.set(ip, lista);
  return responder(res, 200, true, TXT.ok);
};
