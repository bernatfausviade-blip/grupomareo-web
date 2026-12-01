# grupomareo.com

Web de Grupo Mareo, publicada en Vercel.

## Agenda de tardeos de El Xiringuito

Cada día a las 23:00 (hora de Madrid) una tarea automática de GitHub lee la página
pública de eventos de Xiringuito Madrid en Scennio y guarda la agenda en
`data/xiringuito-eventos.json`: fechas futuras, nombre, hora, cartel y enlace de compra
de cada tardeo, y el más próximo en `proximo`. La web de El Xiringuito leerá ese archivo.

- Tarea: `.github/workflows/scennio-xiringuito.yml` (se puede lanzar a mano desde la pestaña Actions).
- Si Scennio no responde o no se encuentra ningún evento, la tarea falla, GitHub avisa por email
  y el archivo anterior se queda como estaba.

## Web de El Xiringuito (elxiringuitomadrid.com)

La carpeta `xiringuito-web/` es la web de El Xiringuito, publicada en Vercel como proyecto propio.
Vercel descarga este repositorio al construir y ejecuta `bash xiringuito-web/build.sh`.

- Reservas del restaurante: módulo de CoverManager.
- Tardeo: la agenda se lee de `data/xiringuito-eventos.json` (se actualiza sola cada noche desde Scennio).
- Formulario de eventos y grupos: se envía desde mareo@grupomareo.com a solicitudes@grupomareo.com
  a través del Apps Script «Formulario web El Xiringuito» de la cuenta de Google de mareo@ (sin contraseñas).
  Necesita la variable `SMTP_PASS` en Vercel: una contraseña de aplicación de Google de mareo@grupomareo.com (el correo de grupomareo.com está en Google Workspace); sin ella, la web
  muestra el formulario como fuera de servicio. Opcionales: `SMTP_HOST` (por defecto smtp.gmail.com) y `SMTP_PORT` (465).
