# Apps Script del formulario

Copia de referencia del proyecto «Formulario web El Xiringuito» publicado como aplicación web
en la cuenta de Google de mareo@grupomareo.com (script.google.com). La web llama a su URL
(`/exec`) desde `api/solicitud.js`. Hace dos envíos desde mareo@grupomareo.com:

1. Aviso interno a solicitudes@grupomareo.com con todos los datos (responder va al cliente).
2. Copia de confirmación al cliente: «Hemos recibido tu solicitud… en un margen de 24-48 horas
   recibirás respuesta». Indica que es un email automático y que no se responda. Máximo una por dirección y hora.

Para cambiarlo: editar el código en script.google.com con la cuenta mareo@, guardar y
Implementar → Gestionar implementaciones → Editar → Versión nueva → Implementar (la URL no cambia).
