# Estudio de mercado

Sistema simple para validar Desvelo con encuestas en persona. Presupuesto: 57 encuestas a $3.500 ($199.500).

- `encuesta/`: página que usa quien encuesta, en su teléfono. Guía la conversación, abre la app de prueba y envía el resultado por WhatsApp.
- `panel/`: página privada. Se pegan los mensajes, revisa los mínimos, muestra resultados y lleva la cuenta de los pagos.
- `preguntas.js`: preguntas y reglas de validez, compartidas por las dos. Si cambias preguntas u opciones, sube `version`.

Para armarlas: `npm run demo:construir` y luego `node estudio/armar.mjs`. Para probarlas: `node estudio/probar.mjs [carpeta de fotos]`.

La encuesta no envía datos a ningún servidor: viajan solo en el mensaje de WhatsApp. El código del mensaje no va cifrado, así que incluye el contacto si la persona aceptó dejarlo. Al terminar el estudio hay que borrar los contactos del panel y los mensajes.
