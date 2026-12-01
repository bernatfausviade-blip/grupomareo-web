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
