(function () {
// Si falta alguna foto, se oculta el icono de imagen rota y queda el fondo de color
document.querySelectorAll('img').forEach(function (img) {
if (img.id === 'captcha-img') return;
function hide() { img.style.visibility = 'hidden'; }
if (img.complete && img.naturalWidth === 0) hide();
img.addEventListener('error', hide);
});

var form = document.getElementById('contact-form');
if (!form) return;
// Formulario fuera de servicio temporalmente (si se vuelve a marcar en el HTML)
if (form.hasAttribute('data-fuera-de-servicio')) return;

var CONTACTO = '<a href="mailto:solicitudes@grupomareo.com">solicitudes@grupomareo.com</a>';
var status = document.getElementById('form-status');
var boton = form.querySelector('button[type="submit"]');
var captchaImg = document.getElementById('captcha-img');
var captchaId = document.getElementById('f-captcha-id');
var captchaInput = document.getElementById('f-captcha');
var inicio = Date.now();

function setStatus(html, type) {
status.innerHTML = html;
status.className = 'form__status' + (type ? ' is-' + type : '');
}

// Código de seguridad
function nuevoCodigo() {
captchaInput.value = '';
return fetch('/api/captcha', { cache: 'no-store' })
.then(function (r) { return r.json(); })
.then(function (j) {
captchaImg.src = j.img;
captchaId.value = j.nonce;
})
.catch(function () {
setStatus('No se ha podido cargar el código de seguridad. Recarga la página o escríbenos a ' + CONTACTO + '.', 'error');
});
}
document.getElementById('captcha-new').addEventListener('click', nuevoCodigo);
nuevoCodigo();

form.addEventListener('submit', function (event) {
event.preventDefault();

// Validación en el navegador
var invalid = null;
form.querySelectorAll('input, textarea, select').forEach(function (el) {
if (el.name === 'web' || el.type === 'hidden') return;
var ok = el.checkValidity();
el.setAttribute('aria-invalid', ok ? 'false' : 'true');
if (!ok && !invalid) invalid = el;
});
if (invalid) {
setStatus(invalid.type === 'checkbox'
? 'Debes aceptar la política de privacidad.'
: invalid.name === 'venue'
? 'Elige sobre qué venue nos escribes.'
: invalid.name === 'captcha'
? 'Escribe las letras de la imagen.'
: 'Revisa los campos marcados.', 'error');
invalid.focus();
return;
}

var datos = {
nombre: form.nombre.value,
email: form.email.value,
telefono: form.telefono.value,
venue: form.venue.value,
mensaje: form.mensaje.value,
privacidad: form.privacidad.checked ? '1' : '',
web: form.web.value,
captcha: captchaInput.value,
captcha_id: captchaId.value,
t: String(inicio)
};

boton.disabled = true;
setStatus('Enviando…', '');

fetch('/api/contacto', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify(datos)
})
.then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
.then(function (j) {
if (j.ok) {
form.reset();
setStatus(j.mensaje || '¡Gracias! Hemos recibido tu mensaje y te responderemos pronto.', 'ok');
} else {
setStatus(j.mensaje || ('No se ha podido enviar el mensaje. Inténtalo de nuevo o escríbenos a ' + CONTACTO + '.'), 'error');
}
nuevoCodigo();
})
.catch(function () {
setStatus('No se ha podido enviar el mensaje. Inténtalo de nuevo o escríbenos a ' + CONTACTO + '.', 'error');
nuevoCodigo();
})
.then(function () { boton.disabled = false; });
});
})();
