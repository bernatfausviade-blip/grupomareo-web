// Recibe el formulario de contacto de grupomareo.com y lo envía por email con Resend
// desde web@notificaciones.grupomareo.com a solicitudes@grupomareo.com
// (responder al email contesta directamente a quien escribió).
// Variables en Vercel: RESEND_API_KEY (obligatoria); MAIL_TO y MAIL_FROM (opcionales).
// Antispam: código de seguridad, campo trampa, tiempo mínimo y límite de envíos por IP.
'use strict';

// El código de seguridad se firma con una clave derivada de RESEND_API_KEY
if (!process.env.CAPTCHA_SECRET && process.env.RESEND_API_KEY) process.env.CAPTCHA_SECRET = 'mareo:' + process.env.RESEND_API_KEY;
const { nonceValido, codigo, marcarUsado } = require('./lib');

const CONFIG = {
remitente: process.env.MAIL_FROM || 'Web Grupo Mareo <web@notificaciones.grupomareo.com>',
destinatario: process.env.MAIL_TO || 'solicitudes@grupomareo.com',
asunto: 'Contacto web Grupo Mareo',
tiempoMinimoMs: 3000,
maxEnviosHora: 5
};

const CONTACTO = 'solicitudes@grupomareo.com';
const TXT = {
metodo: 'Método no permitido.',
campos: 'Rellena todos los campos obligatorios (*) y acepta la política de privacidad.',
email: 'Escribe un email válido.',
telefono: 'Escribe un teléfono válido.',
venue: 'Elige sobre qué venue nos escribes.',
captcha: 'El código de seguridad no es correcto o ha caducado. Prueba con el nuevo código.',
limite: 'Has enviado demasiados mensajes. Inténtalo de nuevo más tarde.',
config: 'El formulario aún no está activo. Escríbenos a ' + CONTACTO + '.',
envio: 'No se ha podido enviar el mensaje. Inténtalo de nuevo o escríbenos a ' + CONTACTO + '.',
ok: '¡Gracias! Hemos recibido tu mensaje y te responderemos pronto.'
};
const VENUES = ['Honna Surf Hub', 'Xiringuito Madrid'];

const envios = new Map();

function limpio(v, max) {
return String(v == null ? '' : v).replace(/\0/g, '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
}

function responder(res, estado, ok, mensaje) {
res.setHeader('Content-Type', 'application/json; charset=utf-8');
res.setHeader('Cache-Control', 'no-store');
res.setHeader('X-Robots-Tag', 'noindex');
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

const clave = process.env.RESEND_API_KEY;
if (!clave) return responder(res, 503, false, TXT.config);

const nonce = String(b.captcha_id || '');
const escrito = String(b.captcha || '').replace(/\s+/g, '').toUpperCase();
const captchaOk = nonceValido(nonce) && marcarUsado(nonce) && escrito === codigo(nonce);
if (!captchaOk) return responder(res, 400, false, TXT.captcha);

const nombre = limpio(b.nombre, 120);
const email = limpio(b.email, 160);
const telefono = limpio(b.telefono, 40);
const venue = limpio(b.venue, 60);
const mensaje = String(b.mensaje == null ? '' : b.mensaje).replace(/\0/g, '').trim().slice(0, 5000);
const privacidad = b.privacidad === '1' || b.privacidad === 'on' || b.privacidad === true;

if (!nombre || !email || !telefono || !venue || !mensaje || !privacidad) return responder(res, 400, false, TXT.campos);
if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email)) return responder(res, 400, false, TXT.email);
if (!/^[+0-9 ()./-]{6,40}$/.test(telefono)) return responder(res, 400, false, TXT.telefono);
if (!VENUES.includes(venue)) return responder(res, 400, false, TXT.venue);

const enviado = new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid' });
const cuerpo =
'Nuevo mensaje desde el formulario de grupomareo.com\n\n' +
'Venue: ' + venue + '\n' +
'Nombre: ' + nombre + '\n' +
'Email: ' + email + '\n' +
'Teléfono: ' + telefono + '\n\n' +
'Mensaje:\n' + mensaje + '\n\n' +
'--\nAceptó la política de privacidad: sí\n' +
'Enviado: ' + enviado + '\n' +
'IP: ' + ip + '\n' +
'Para contestar, responde a este email: le llegará a ' + email + '.\n';

try {
const r = await fetch('https://api.resend.com/emails', {
method: 'POST',
headers: { Authorization: 'Bearer ' + clave, 'Content-Type': 'application/json' },
body: JSON.stringify({
from: CONFIG.remitente,
to: [CONFIG.destinatario],
reply_to: [email],
subject: CONFIG.asunto + ' – ' + venue + ' – ' + nombre,
text: cuerpo,
tags: [{ name: 'origen', value: 'web-grupomareo' }]
}),
signal: AbortSignal.timeout(15000)
});
if (!r.ok) {
const j = await r.json().catch(() => ({}));
console.error('Resend:', r.status, j && (j.name || ''), j && (j.message || ''));
return responder(res, 500, false, TXT.envio);
}
} catch (e) {
console.error('Resend error:', e && e.message);
return responder(res, 500, false, TXT.envio);
}

lista.push(ahora);
envios.set(ip, lista);
return responder(res, 200, true, TXT.ok);
};
