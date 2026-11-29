(function () {
  // Si falta alguna foto, se oculta el icono de imagen rota y queda el fondo de color
  document.querySelectorAll('img').forEach(function (img) {
    function hide() { img.style.visibility = 'hidden'; }
    if (img.complete && img.naturalWidth === 0) hide();
    img.addEventListener('error', hide);
  });

  var form = document.getElementById('contact-form');
  if (!form) return;
  // Formulario fuera de servicio temporalmente
  if (form.hasAttribute('data-fuera-de-servicio')) return;

  var status = document.getElementById('form-status');

  function setStatus(html, type) {
    status.innerHTML = html;
    status.className = 'form__status' + (type ? ' is-' + type : '');
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    // Validación en el navegador
    var invalid = null;
    form.querySelectorAll('input, textarea, select').forEach(function (el) {
      if (el.name === 'web') return;
      var ok = el.checkValidity();
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !invalid) invalid = el;
    });
    if (invalid) {
      setStatus(invalid.type === 'checkbox'
        ? 'Debes aceptar la política de privacidad.'
        : invalid.name === 'venue'
          ? 'Elige sobre qué venue nos escribes.'
          : 'Revisa los campos marcados.', 'error');
      invalid.focus();
      return;
    }

    // De momento el formulario no envía: se indica el email de contacto
    setStatus('Ahora mismo el formulario no está disponible. Escríbenos a ' +
      '<a href="mailto:solicitudes@grupomareo.com">solicitudes@grupomareo.com</a> y te responderemos pronto.', 'error');
  });
})();
