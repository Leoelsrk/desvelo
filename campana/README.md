# Campaña de Instagram

Animaciones verticales (1080×1920, de 30 a 35 segundos cada una) con los mismos personajes ilustrados de la app, pintados a mano por código.

| Video | Para quién | Qué cuenta |
|---|---|---|
| `desvelo-fila.mp4` | Dueños de locales | De la fila eterna a pedir bailando |
| `desvelo-control.mp4` | Dueños de locales | De las mil preguntas a ver todo en vivo |
| `desvelo-match.mp4` | Personas que salen | Del "se miran" al "bailan" |
| `desvelo-cumple.mp4` | Personas que salen | El cumpleaños sin mil mensajes |
| `desvelo-acceso.mp4` | Personas que salen y dueños | La puerta escanea la entrada, el espejo mágico saca la foto y esa foto activa el match |

### La noche de Fran

Miniserie de cuatro capítulos de poco más de 30 segundos. Fran sale con dos amigas a Club Demo, le da vergüenza hablarle a otra gente y la app le ayuda a conocer a alguien con ganas de bailar. Llega en grupo, pero baila con quien ella quiere: la app sirve igual si sales con gente o por tu cuenta. `desvelo-fran-completo.mp4` los junta en un video de unos dos minutos.

| Video | Qué cuenta |
|---|---|
| `desvelo-fran1.mp4` | Le da vergüenza, ve el código del local y entra sin descargar nada |
| `desvelo-fran2.mp4` | El espejo mágico: primero la vergüenza y después la risa. Su foto activa el match |
| `desvelo-fran3.mp4` | Que te hablen de la nada incomoda. Aquí nadie escribe sin match y hay ayuda a un toque |
| `desvelo-fran4.mp4` | Da like a Javi, que también tenía vergüenza. La app les propone un baile y bailan los dos, con sus amigas cerca |

Las pantallas son las reales de la app, abierta con la cuenta de Fran. Lo que prometen los capítulos existe: los mensajes necesitan match, la app no avisa a quien pasaste y el botón Ayuda le llega a seguridad del local.

## Personajes

El público y el equipo del local nunca comparten cara, para que se entienda quién atiende y quién sale de fiesta.

- **Equipo**, con polera amarilla y la luna de Desvelo: Mara en la barra (pelo fucsia y tatuajes), Teo en la puerta (alto y musculoso) y Luz en las mesas. El jefe (`Nico` en el código) va de chaqueta verde.
- **Público**: Cami, Diego, Fran, Javi, Vale, Anto, Isi y el protagonista de camisa lila. Ninguno usa amarillo.
- **La serie de Fran**: ella, Vale (pelo lila y lentes) y Anto (moño y vestido rosado). Javi es con quien baila y Diego es su amigo.

## Textos para publicar

**La fila.** El que espera en la barra no está bailando ni pidiendo otro. Con Desvelo la gente pide y paga desde la pista, y retira con un QR. ¿Tienes un local? Escríbenos y te lo mostramos.

**Todo en vivo.** Cuánta gente hay, cuánto va la barra y qué mesas llegaron, desde tu teléfono. Y cada persona de tu equipo ve solo lo que le toca. Pide una demostración por mensaje.

**El match.** Se miraron toda la noche y nadie dijo nada. En Desvelo ves a quienes entraron al mismo local esta noche. Si los dos se dan like, se encuentran ahí mismo. Síguenos y te contamos dónde.

**El cumpleaños.** Reserva la mesa, manda un solo enlace y cada quien llega con su entrada lista. ¿A quién le toca organizar el próximo? Etiquétalo.

**El espejo mágico.** Muestras tu entrada, pasas y el espejo te saca la foto de la noche. Con ella se activa el match. Después la subes a tu historia, la mandas a quien quieras o no haces nada: tú decides. Síguenos y te contamos dónde.

**Fran, capítulo 1.** Salió con sus dos amigas y quería conocer gente, pero le daba vergüenza. ¿Quién de tu grupo es Fran? Etiquétala.

**Fran, capítulo 2.** Primero la vergüenza, después la risa. ¿Tú posas o te tapas la cara? Cuéntanos.

**Fran, capítulo 3.** Nadie te escribe si no hay match, puedes pasar sin que se entere y la ayuda del local está a un toque. Salir tranquila también es parte de pasarlo bien.

**Fran, capítulo 4.** Javi también tenía vergüenza. Fran vino con sus amigas y bailó con quien quiso. ¿Sales en grupo o por tu cuenta? Síguenos y te contamos dónde.

**Fran, completo.** Tres amigas, un código en la entrada y un baile con quien ella quiso. Síguenos y te contamos dónde.

## Orden sugerido

1. Ahora: **La fila** y **Todo en vivo**, dirigidos a dueños y administradores de locales. Sirven para conseguir el primer cliente.
2. Cuando un local ya use la app: **El espejo mágico**, **El match**, **El cumpleaños** y **La noche de Fran**, dirigidos a gente mayor de 18 que vive cerca de ese local. Antes no conviene pagar por ellos, porque quien se interese todavía no tiene dónde usarla.

Los capítulos de Fran funcionan mejor uno por día, en orden, y el completo al final como reel. En historias, los cuatro se pueden subir seguidos; el completo pasa de 60 segundos, así que conviene dejarlo para reel.

Antes de pagar publicidad conviene revisar las reglas de Meta sobre alcohol y sobre citas: ambas exigen público adulto y la de citas puede pedir una autorización previa.

## Volver a generarlos

```
npm run demo:construir      # en la carpeta principal: las pantallas y las letras salen de la demo
cd campana && npm install
node pantallas.mjs          # fotos de la app
node grabar.mjs             # todos los videos, quedan en campana/dist (unos 7 minutos cada uno)
node grabar.mjs --serie     # junta los cuatro capítulos de Fran ya grabados
node grabar.mjs fila --fotos 1,5,9   # solo cuadros sueltos, para revisar rápido
```

El ritmo se ajusta en `RITMO`, al comienzo de `escenas.js`: dice cuántos segundos dura cada escena. La regla es que se alcance a leer un texto después del otro, con cerca de 0,8 segundos para notarlo y un tercio de segundo por palabra.

Los guiones están en `escenas.js` y los personajes en `personajes.js`. El motor de pintura es [ClaudeAnimationBase](https://github.com/JohnHeibel/ClaudeAnimationBase) (licencia MIT, ver `motor/LICENSE`); su mascota no se usa. La música y los efectos los genera `musica.py`, así que no hay derechos de autor de terceros.
