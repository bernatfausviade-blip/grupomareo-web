// Indica a la web si el formulario está activo (envío por el Apps Script de mareo@grupomareo.com).
'use strict';

module.exports = (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(JSON.stringify({ formulario: true }));
};
