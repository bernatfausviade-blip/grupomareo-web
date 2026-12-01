// Indica a la web si el formulario está activo (si ya hay contraseña del correo configurada).
'use strict';

module.exports = (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(JSON.stringify({ formulario: Boolean(process.env.SMTP_PASS) }));
};
