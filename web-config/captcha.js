// Código de seguridad del formulario de grupomareo.com.
// Reutiliza el de El Xiringuito (xiringuito-web/api/captcha.js), firmado con una clave
// derivada de RESEND_API_KEY para que coincida con la de /api/contacto.
'use strict';

if (!process.env.CAPTCHA_SECRET && process.env.RESEND_API_KEY) process.env.CAPTCHA_SECRET = 'mareo:' + process.env.RESEND_API_KEY;
module.exports = require('./captcha-base');
