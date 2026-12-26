# Desvelo

Una plataforma para discotecas, clubes y productoras de eventos. Tiene tres partes que comparten una base de datos con todas las reglas:

- **La app**: la persona compra su entrada, conoce gente dentro del local, pide en la barra y reserva mesa.
- **El portal**: cada local o evento administra su operación completa, con un asistente de IA al centro.
- **La central**: quien vende la plataforma administra a sus clientes, módulos, cobros y las reglas de cada país.

| Carpeta | Qué es |
|---|---|
| `apps/movil` | App de los clientes (Expo / React Native, iOS y Android; también exporta a web) |
| `apps/portal` | Portal (Next.js). Administración ve todo; recepción, caja, barra y seguridad ven solo su puesto; el espejo es un tótem; la central vive en `/central` |
| `supabase/migrations` | Tablas, permisos y reglas del negocio (Postgres) |
| `packages/comun` | Tipos, opciones del perfil, rompehielos y formatos compartidos |
| `maquetas/evento` | Maqueta del planificador de eventos con asistente de IA. Se prueba con `node maquetas/evento/probar.mjs` |
| `pruebas` | Reglas y permisos (`noche.test.mjs`), asistente, documentos y redes sin conexión, y recorridos con navegador contra el sistema real |
| `evaluacion` | Ambiente para que varios evaluadores usen las pantallas a la vez, cada uno con su propia base |

## Tres demos de un solo enlace

`npm run demo:construir` arma tres páginas independientes, con las pantallas reales y la base de datos (las mismas migraciones y datos de prueba) corriendo dentro del navegador:

| Carpeta | Para mostrar |
|---|---|
| `demo/dist/app` | Lo que ve cada persona en su teléfono. El local y las otras personas responden solos |
| `demo/dist/local` | Lo que usa el equipo del local: administración (computador, tablet o teléfono), puerta (tablet o teléfono) y barra (tablet). La noche ya viene llena y avanza sola |
| `demo/dist/central` | Lo que ve quien vende la plataforma: clientes, cobros, países y avisos |

No necesitan servidor ni cuentas, no comparten datos entre sí y todo se borra al recargar. Siempre es la 1:15 de la madrugada. El asistente responde solo si la página se abre como artefacto de Claude, con el Claude de quien la mira. En `evaluacion` lo contesta otra persona o agente, con las mismas instrucciones y datos que recibiría el modelo. Con Playwright disponible, `node demo/probar.mjs` las recorre completas.

## Ponerlo en marcha

Necesitas Node 22 o superior y Docker encendido.

```bash
npm install
npm run db:iniciar     # base de datos, cuentas y almacenamiento locales
npm run env            # escribe los archivos .env con las claves locales
npm run sembrar        # Club Demo con carta, inventario, noche abierta y asistentes
npm run portal         # http://localhost:3000
npm run app            # abre Expo; con la tecla w se ve en el navegador
```

`npm run db:reiniciar` borra la base **local** y vuelve a cargar los datos de demostración.

Para probar en un teléfono de la misma red, cambia `127.0.0.1` por la IP de tu computador en `apps/movil/.env`. La cámara del portal necesita `https` o `localhost`.

### Cuentas de demostración

Portal, todas con la clave `desvelo-demo-2026`:

| Correo | Perfil |
|---|---|
| `admin@clubdemo.test` | Administrador general |
| `recepcion@clubdemo.test` | Recepción |
| `barra@clubdemo.test` | Barra |
| `seguridad@clubdemo.test` | Seguridad |
| `espejo@clubdemo.test` | Tótem del espejo |
| `redes@clubdemo.test` | Oficina, con permisos de eventos, cortesías e Instagram |

App: teléfono `9 0000 0001`, código `123456`. Estas cuentas existen solo en local.

## Cómo funciona una noche

1. **Entrada.** La persona compra o recibe su entrada. El QR cambia cada 30 segundos. Recepción lo escanea, revisa la cédula y confirma: ahí se activa el modo noche y llegan los likes de ingreso.
2. **Espejo mágico.** Cuando la puerta confirma la entrada, la app pregunta si quiere usarlo. El tótem escanea el QR, pide consentimiento y toma la foto. Al publicarla queda como foto principal y suma 5 likes, una sola vez por noche. No se puede subir desde el teléfono. Esa foto activa el match: sin ella se entra, se pide y se reserva igual, pero no se ve ni se aparece en Explorar (se apaga en «Datos del local»). Después la persona puede llevarla a su historia de Instagram o compartirla; Desvelo no publica nada por su cuenta.
3. **Match.** Solo se ven personas que están adentro. El like es privado; si es mutuo se abre el chat.
4. **Barra.** El pedido se paga en la app y pasa por la cola. Cuando está listo aparece el QR de retiro, de un solo uso. Al escanearlo se entrega, se descuenta el inventario y se asignan los likes.
5. **Cierre.** Vencen los likes y se borran las fotos del espejo, salvo que haya una denuncia abierta.

Los likes se ganan por pedido retirado, nunca por cantidad ni por alcohol. El local configura los valores y el tope.

Para medir si funciona, el portal cuenta a quienes entran sin la app (Puerta), anota ventas de barra fuera de la app (Venta manual), y muestra la **Caja de la noche** y los **Resultados** frente a noches sin la app. La guía para el día está en [docs/NOCHE_DE_PRUEBA.md](docs/NOCHE_DE_PRUEBA.md).

## Accesos del equipo

La forma en que se paga, en la app y en el local, está en [docs/PAGOS.md](docs/PAGOS.md).

Cada puesto tiene su dirección: `/` administración, `/puerta`, `/caja`, `/barra` y `/seguridad`. Los permisos se revisan en la base, no solo en el menú. En **Equipo y permisos**, administración inscribe a cada persona, elige rol y permisos, y le muestra un código de un solo uso. El acceso puede valer para todos los lugares, para algunos, o para un solo evento y con fecha de término. Quien recibe permiso para administrar accesos no puede dar más de lo que tiene. La persona crea su propia clave y activa su huella o rostro (passkey) desde su teléfono; el local nunca recibe la huella. El portal se cierra solo tras unos minutos sin uso.

En local la biometría funciona solo en `http://localhost:3000`, no en `127.0.0.1`.

## Cortesías, descuentos e Instagram

**Cortesías y códigos** crea QR y enlaces con tope de usos: entrada gratis, descuento en entrada o barra, o enlace que solo mide. **Instagram** arma la imagen del evento con un enlace que cuenta entradas y ventas; se sube a mano. El Instagram de cada cliente es opcional: solo lo ve el match con quien lo comparte.

## Varios locales y eventos especiales

Una misma cuenta administra todos los lugares de la empresa. **Mis locales** los muestra juntos, con lo que pasa ahora en cada uno, lo vendido y lo que está por atender. Desde ahí se crea otro local, o un evento especial fuera del local, copiando la carta, el equipo o las mesas de uno que ya funciona. Cada lugar tiene su propio inventario, caja y equipo. Archivar guarda todo y se puede deshacer. En Equipo se trae a una persona de otro local y en Inventario se lleva mercadería de uno a otro. La base de datos impide que una persona vea un lugar donde no trabaja.

## Planificador y papeles

**Planificador** arma cada evento en un lienzo de seis zonas: permisos, artistas, personal, proveedores, difusión y público. Parte de un modelo o de una copia, suma los costos, dice cuánta gente se necesita para no perder y, desde que abre, compara lo esperado con lo que pasó en la caja. **Documentos** guarda patentes, contratos, liquidaciones, boletas y facturas en un espacio privado y avisa antes de que venzan. Ninguno de los dos impide abrir, vender ni publicar. Los avisos se ven dentro del portal; para que avise el teléfono, cada fecha se puede llevar al calendario.

### Personal, proveedores y artistas

- **Personal y turnos.** Se pide gente para un evento por puesto y cantidad, y se elige a quién. El aviso queda escrito para mandarlo por correo o WhatsApp. Quien tiene cuenta ve sus turnos en el portal y responde ahí. Después se marca quién llegó y se anota lo pagado.
- **Proveedores y pedidos.** El pedido arma el correo al proveedor. Al llegar, lo que se cuenta entra al inventario; si hubo un error, se deshace.
- **Artistas.** Horario, monto, lo que piden y contrato por evento. Quien está confirmado aparece en la app en **Quién toca**, sin montos.
- **Por revisar** junta en una lista lo que vence, falta, se debe o no llegó. Cada persona ve solo lo de sus permisos: quien cuida las patentes no ve contratos ni liquidaciones.

Desvelo anota los pagos, no los hace. Tampoco calcula sueldos ni impuestos: eso lo confirma el contador.

### Dimensionar un evento

En el Planificador, **Dimensionar** pide cuánta gente se espera, cuántas horas y si es al aire libre. Propone baños, barras, guardias, primeros auxilios, energía, agua y personal, y muestra de dónde sale cada número: norma, guía del rubro o estimación. Todo se puede corregir antes de pasarlo al plan. Es un punto de partida, no reemplaza a quien firma el plan de seguridad.

## El asistente

Es la portada del portal para administración. Se le habla o se le escribe, y al costado queda lo que pasa ahora y lo que está por resolver. **Todas las secciones siguen en el menú**: nada depende del asistente.

- **Qué hace.** Responde sobre cualquier lugar de la empresa, crea eventos, pide personal y mercadería, registra documentos, da y quita accesos, dimensiona eventos y escribe informes para socios o contador.
- **Siempre propone.** Cada cambio se muestra, la persona lo aplica y después se puede deshacer. No paga, no firma, no despide y no cambia nada por su cuenta. Los accesos y lo que borra algo se confirman con el dedo, no con la voz.
- **Órdenes cortas** como "aplica", "deshaz" o "abre artistas" no gastan preguntas.
- **Quién lo usa.** Solo administración. Se puede prestar con el permiso *Asistente*: esa persona ve y propone solo lo que ya podía hacer a mano.
- **Qué no ve.** Coincidencias, mensajes, fotos, perfiles ni denuncias de los clientes, ni datos de otras empresas.
- **Voz.** Dictar y Conversar usan el reconocimiento del navegador. Según el navegador, el audio se procesa en el teléfono o en los servidores de quien lo hizo.
- **Costo.** 300 preguntas al mes por empresa. La central cambia el tope, y un cliente puede poner su propia llave de la API en Conexiones: entonces no hay tope y el gasto va a su cuenta.
- Los datos necesarios se envían a la API de Claude (Anthropic). Desvelo no guarda la pregunta ni la respuesta. Sin llave, el resto del portal sigue igual.

## Boletas y facturas que llegan por correo

Cada lugar tiene su dirección. Lo que llega se lee, se compara con lo que ya se esperaba y queda en **Boletas y facturas**. Se registra solo cuando el correo está comprobado, quien cobra es conocido y el monto coincide. Lo demás espera una revisión, y un aviso de cambio de cuenta de banco siempre se marca. Para activarlo: [docs/PUBLICAR.md](docs/PUBLICAR.md).

## Permisos, leyes e impuestos

Las reglas de cada país, región y comuna se cargan desde la central **cuando se elige el lugar**, no antes. Cada una lleva su fuente y la fecha en que se revisó. En el portal, **Permisos y leyes** muestra qué pide el lugar, qué falta y qué está por vencer, y se ve en todas las pantallas. Desvelo informa: no bloquea la venta ni la apertura, y no reemplaza a la autoridad ni a un abogado.

La moneda, la hora, los documentos de identidad y las retenciones salen del país de cada local. Las pantallas están en español.

## Eventos privados

Un evento puede pedir solicitud, ser solo para miembros, vender entradas para dos, revelar la dirección horas antes y tener noche discreta: sin espejo ni historias, y con la opción de aparecer sin foto hasta el match.

## Instagram

Con la cuenta conectada, comentarios y mensajes llegan a una lista con una respuesta de partida, y cada publicación muestra cuánto vendió. Nada se contesta solo. Sin conectarla, los enlaces por publicación miden igual.

## La central

En `/central`, para quien vende la plataforma:

- **Clientes.** Alta con su primer local o evento, módulos encendidos, marca, mensualidad y estado de la cuenta.
- **Cobros.** Las mensualidades se agregan solas; el pago se anota a mano. Una cuenta limitada conserva la puerta, la barra y la caja.
- **Países y reglas.** Elegir un país o una comuna busca sus reglas y las deja para aprobar.
- **Avisos y actividad.** Mensajes dentro del portal de los clientes y registro de quién cambió qué.
- **Asistente propio**, con las mismas reglas: propone y tú aplicas.

La central ve cuánto se usa la plataforma. No ve ventas, equipo, asistentes, fotos ni mensajes de los clientes. Quienes entran a la central se agregan por SQL, a propósito: [docs/PUBLICAR.md](docs/PUBLICAR.md).

## Datos personales y plazos

| Qué | Cuánto dura |
|---|---|
| Foto del espejo | Hasta el cierre de la noche, salvo denuncia abierta |
| Mensajes, teléfono y notas de reservas | 30 días |
| Likes, matches y detalle de denuncias | 12 meses |
| Marca anónima de suspensión | Hasta 24 meses |

Cada persona puede bajar sus datos y borrar su cuenta desde la app. Las ventas quedan en la contabilidad del local, sin su nombre.

## Mesas y reservas

**Mesas y reservas → Mesas y precios** define cada mesa: sector, personas, abono, consumo mínimo y entradas incluidas. Los clientes reservan desde la app y el equipo anota las de WhatsApp o teléfono.

- La mesa queda apartada 10 minutos mientras se paga. Si el pago llega después, el abono queda en Reembolsos.
- Al confirmar, la reserva crea un enlace para que el grupo saque sus entradas incluidas.
- El cliente recupera el abono si cancela con la anticipación que fija el local (24 horas si no se cambia). Si no llega, el abono queda en caja.
- El abono aparece en la caja como "Mesa". Se descuenta a mano al cobrar la cuenta: la barra anota solo la diferencia.
- Los teléfonos y las notas de las reservas se borran 30 días después del evento.

Si el local ya usa otro sistema: [docs/CONEXIONES.md](docs/CONEXIONES.md).

## Acceso por QR, sin descargar la app

La app también corre en el navegador del teléfono. Cada local tiene un código público y corto; en el portal, **QR de acceso** genera el afiche para imprimir. Al escanearlo se abre `<app>/l/<código>` con las noches de ese local, y de ahí la persona sigue con su teléfono y su entrada.

El QR no da acceso al local: la entrada y la revisión de la cédula siguen igual. El código no cambia, para que los afiches impresos sirvan siempre.

Para dejarlo en internet, sigue [docs/PUBLICAR.md](docs/PUBLICAR.md). La dirección de la app queda dentro del QR: imprime los afiches cuando ya sea la definitiva.

## Comprobar

```bash
npm run pruebas:rapidas # las mismas reglas en segundos, sin Docker
npm run pruebas        # reglas de negocio y permisos contra la base local
npm run barrido        # abre todas las secciones del portal y avisa de errores
npm run correo         # un correo con factura, de punta a punta (portal con CORREO_SECRETO=ensayo)
```

La noche completa en navegador usa Playwright, que no está entre las dependencias, y cierra la noche de demostración. Reinicia los datos antes de repetirla:

```bash
npm run db:reiniciar
npm run build --workspace apps/portal && npm run start --workspace apps/portal   # terminal 1
npm run app:exportar && npm run app:servir                                      # terminal 2
npm run accesos && npm run recorrido                                            # terminal 3
```

## Antes de usarlo en un local real

- **Pago.** Hoy es simulado y solo funciona donde `privado.config` tiene `pagos_simulados = 'si'`; por defecto está apagado. Falta conectar Webpay o Mercado Pago: el servidor debe llamar a `confirmar_pago` al recibir la confirmación, y el inicio del pago va en `apps/movil/src/lib/pago.ts`.
- **Boleta electrónica (SII).** Solo existe el campo para guardar el folio.
- **SMS.** Falta contratar el proveedor del código de ingreso. Los pasos están en [docs/PUBLICAR.md](docs/PUBLICAR.md).
- **Instagram.** Leer y contestar exige una cuenta profesional y que Meta apruebe la aplicación. Publicar se hace a mano.
- **Asistente.** Sus respuestas con Claude real, la lectura de documentos y la voz con micrófono están por probar con una llave propia.
- **Notificaciones push.** Los avisos solo se ven con la app o la pestaña abierta.
- **Fotos de galería.** Las aprueba una persona en Moderación; no hay filtro automático.
- **Teléfonos físicos.** Falta probar en iPhone y Android, también en Safari y Chrome de celular. La app nativa aún usa el ícono de Expo; la web ya tiene el suyo.
- **Revisión legal** de datos personales, publicidad de alcohol, promociones y condiciones de venta, en cada país donde se use.
