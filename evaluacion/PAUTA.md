# Pauta para evaluar Desvelo

Desvelo es una plataforma para discotecas y productoras de eventos: una app web para los clientes, un portal para administrar cada local o evento, y una central para quien vende y opera la plataforma. Está en etapa de demostración: hay pocos usuarios de prueba, ningún local real todavía y los pagos son simulados.

Vas a usar las pantallas reales con una base de datos real que corre dentro del navegador. Tu sesión es solo tuya: nadie más la ve y puedes romperla.

## Cómo se usa

Desde `/home/user/desvelo`:

    node evaluacion/usar.mjs <tu-sesión> abrir app            la app de clientes, en un celular
    node evaluacion/usar.mjs <tu-sesión> abrir local [celular|tablet|pc]   el portal, con botones arriba para cambiar de puesto
    node evaluacion/usar.mjs <tu-sesión> abrir central [celular|tablet|pc] la central del proveedor, con varios clientes
    node evaluacion/usar.mjs <tu-sesión> ver                  lo que hay en pantalla, con un número por control y su tamaño
    node evaluacion/usar.mjs <tu-sesión> foto                 guarda una captura y te da la ruta para abrirla con Read
    node evaluacion/usar.mjs <tu-sesión> tocar "<texto o número>" [cuál]
    node evaluacion/usar.mjs <tu-sesión> escribir "<etiqueta o número>" "<texto>"
    node evaluacion/usar.mjs <tu-sesión> bajar [píxeles]      negativo para subir
    node evaluacion/usar.mjs <tu-sesión> esperar [segundos]
    node evaluacion/usar.mjs <tu-sesión> cuenta               toques, tiempo y errores internos
    node evaluacion/usar.mjs <tu-sesión> cerrar

`ver` y `foto` muestran solo lo que cabe en pantalla: usa `bajar`. El menú del portal también se desplaza; `tocar "Artistas"` lo encuentra aunque no se vea. Los números cambian cada vez que la pantalla cambia. `abrir` empieza todo de cero. Puedes tener varias sesiones agregando un número al nombre. En celular la app deja arriba una franja de guía ("Usar perfil de ejemplo", "Compra tu entrada"): es de la demostración, no de la app.

Solo para los evaluadores a los que se les indique, `lab '<código JavaScript con return>'` llama a la base con los permisos reales: `lab.llamar(uid, 'funcion', {datos})` y `lab.como(uid, 'select …')` actúan como esa persona, y `lab.root('select …')` lo ve todo y sirve para preparar el caso o comprobar.

## Lo que es de la demostración y no cuenta como falla

El código 123456, el pago simulado, la cámara y la huella dibujadas, las claves ya escritas, las personas que responden solas, los botones para cambiar de puesto o de equipo, la carga inicial y que todo se borre al recargar. La app, el portal y la central corren en bases separadas, así que lo que haces en uno no aparece en los otros.

El asistente de IA aquí lo responde otro agente que hace de Claude: recibe exactamente las instrucciones y los datos que recibiría el modelo real, y contesta en uno o dos minutos. Después de enviar una pregunta usa `esperar 30` hasta que aparezca la respuesta. Evalúa qué entiende, qué propone, cómo se confirma y se deshace, y qué pasa cuando no puede. La demora no cuenta. El micrófono no funciona en este ambiente.

Quien hace de Claude usa `node evaluacion/usar.mjs ia siguiente`, lee el archivo completo y entrega su respuesta con `node evaluacion/usar.mjs ia responder <número> <archivo.json>`. Responde solo con lo que dice ese archivo, sin mirar el código ni la pantalla.

## Reglas

- No cambies ningún archivo del repositorio, no hagas commits y no lances otros agentes. No uses servicios de internet.
- Mira capturas, no solo texto. Usa la app como la usaría tu personaje antes de leer código. Si lees código, dilo.
- Informa solo lo que viste o reprodujiste. Marca aparte lo que sospechas y no pudiste comprobar.
- No infles la lista. Diez hallazgos buenos valen más que treinta menores. Si algo está bien resuelto, dilo.
- Una opinión de un personaje no es un dato de mercado: no inventes porcentajes ni digas que "a la gente le gusta".

## Qué entregar

Tu respuesta final, en español simple:

1. **Veredicto** en dos o tres frases, y una nota de 1 a 7 con su razón.
2. **Hallazgos**, del más grave al menos grave. Para cada uno: título corto; gravedad (`grave`: daña a alguien, hace perder plata o impide usarla; `importante`: confunde o frena a muchos; `menor`); pasos exactos para repetirlo; qué pasó y qué esperabas; ruta de la captura o resultado del `lab`; arreglo sugerido en una frase; y si es `comprobado` o `sospecha`.
3. **Lo que está bien**, máximo cinco puntos.
4. **Lo que no pudiste evaluar.**
