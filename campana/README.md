# Campaña de Instagram

Cinco animaciones verticales (1080×1920, 18 segundos) con los mismos personajes ilustrados de la app, pintados a mano por código.

| Video | Para quién | Qué cuenta |
|---|---|---|
| `desvelo-fila.mp4` | Dueños de locales | De la fila eterna a pedir bailando |
| `desvelo-control.mp4` | Dueños de locales | De las mil preguntas a ver todo en vivo |
| `desvelo-match.mp4` | Personas que salen | Del "se miran" al "bailan" |
| `desvelo-cumple.mp4` | Personas que salen | El cumpleaños sin mil mensajes |
| `desvelo-acceso.mp4` | Personas que salen y dueños | La puerta escanea la entrada, el espejo mágico saca la foto y esa foto activa el match |

## Personajes

El público y el equipo del local nunca comparten cara, para que se entienda quién atiende y quién sale de fiesta.

- **Equipo**, con polera amarilla y la luna de Desvelo: Mara en la barra (pelo fucsia y tatuajes), Teo en la puerta (alto y musculoso) y Luz en las mesas. El jefe (`Nico` en el código) va de chaqueta verde.
- **Público**: Cami, Diego, Fran, Javi, Vale, Anto, Isi y el protagonista de camisa lila. Ninguno usa amarillo.

## Textos para publicar

**La fila.** El que espera en la barra no está bailando ni pidiendo otro. Con Desvelo la gente pide y paga desde la pista, y retira con un QR. ¿Tienes un local? Escríbenos y te lo mostramos.

**Todo en vivo.** Cuánta gente hay, cuánto va la barra y qué mesas llegaron, desde tu teléfono. Y cada persona de tu equipo ve solo lo que le toca. Pide una demostración por mensaje.

**El match.** Se miraron toda la noche y nadie dijo nada. En Desvelo ves a quienes entraron al mismo local esta noche. Si los dos se dan like, se encuentran ahí mismo. Síguenos y te contamos dónde.

**El cumpleaños.** Reserva la mesa, manda un solo enlace y cada quien llega con su entrada lista. ¿A quién le toca organizar el próximo? Etiquétalo.

**El espejo mágico.** Muestras tu entrada, pasas y el espejo te saca la foto de la noche. Con ella se activa el match. Después la subes a tu historia, la mandas a quien quieras o no haces nada: tú decides. Síguenos y te contamos dónde.

## Orden sugerido

1. Ahora: **La fila** y **Todo en vivo**, dirigidos a dueños y administradores de locales. Sirven para conseguir el primer cliente.
2. Cuando un local ya use la app: **El espejo mágico**, **El match** y **El cumpleaños**, dirigidos a gente mayor de 18 que vive cerca de ese local. Antes no conviene pagar por ellos, porque quien se interese todavía no tiene dónde usarla.

Antes de pagar publicidad conviene revisar las reglas de Meta sobre alcohol y sobre citas: ambas exigen público adulto y la de citas puede pedir una autorización previa.

## Volver a generarlos

```
npm run demo:construir      # en la carpeta principal: las pantallas y las letras salen de la demo
cd campana && npm install
node pantallas.mjs          # fotos de la app
node grabar.mjs             # los cinco videos, quedan en campana/dist (unos 25 minutos)
node grabar.mjs fila --fotos 1,5,9   # solo cuadros sueltos, para revisar rápido
```

Los guiones están en `escenas.js` y los personajes en `personajes.js`. El motor de pintura es [ClaudeAnimationBase](https://github.com/JohnHeibel/ClaudeAnimationBase) (licencia MIT, ver `motor/LICENSE`); su mascota no se usa. La música y los efectos los genera `musica.py`, así que no hay derechos de autor de terceros.
