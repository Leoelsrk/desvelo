# Publicar Desvelo

Sirve para dejar la app y el portal en internet y probarlos con teléfonos reales. El pago sigue simulado: **es un ensayo, no una noche con público que paga.** La publicación en App Store y Google Play es otro proceso y no está incluida.

Necesitas tres cuentas: Supabase (base de datos), Vercel (los dos sitios) y Twilio (SMS). Twilio cobra por mensaje. Antes de una noche real confirma en cada servicio que tu plan permite uso comercial y no se pausa por inactividad.

## 1. Base de datos

> El proyecto de ensayo `desvelo-ensayo` (código `khnwhngcmzzxrakoqrdl`, São Paulo) ya está creado y con las migraciones 1 a 6 cargadas; faltan desde la 7 en adelante (son 35 en total), que se cargan con el mismo comando del paso de la base. Para usarlo, sigue en el paso 2. Los pasos de abajo sirven para un proyecto nuevo, o para cargar migraciones posteriores.

1. En Supabase crea un proyecto nuevo, vacío, en la región **São Paulo**. Guarda la clave de la base.
2. En tu computador, dentro del repositorio:

```bash
npm install
npx supabase login
npx supabase link --project-ref <código del proyecto>
npx supabase db push --remote
```

> No uses `supabase config push`: subiría los teléfonos de prueba con código fijo que hay en `supabase/config.jsonc`.

## 2. SMS

En Supabase → **Authentication → Sign In / Providers → Phone**:

- Activa **Phone** y deja activa la confirmación del teléfono.
- Elige Twilio Verify (o Twilio) y pega sus credenciales.
- Deja vacía la lista de teléfonos de prueba.

En **Authentication → Rate Limits** sube dos límites. Es fácil pasarlo por alto y deja gente afuera:

- **SMS por hora.** El valor inicial es 30 para todo el proyecto: la persona 31 no podría ingresar. Ponlo por encima de las personas que esperas en la hora de más llegada.
- **Verificaciones e inicios de sesión por IP.** Todos los teléfonos en el wifi del local comparten una IP. Súbelos con el mismo criterio.

En Twilio permite envíos **solo a Chile** y pon un tope de gasto. Evita que alguien use el formulario para mandar SMS caros a otros países.

## 3. Los dos sitios

En Vercel importa este repositorio **dos veces**:

| Proyecto | Root Directory | Ejemplo de dirección |
|---|---|---|
| App | `apps/movil` | `https://app.tudominio.cl` |
| Portal | `apps/portal` | `https://local.tudominio.cl` |

En `apps/movil`, si pregunta el tipo de proyecto, elige *Other*. Vas a necesitar las direcciones finales, así que define el dominio antes de seguir. La dirección de la app queda impresa en los afiches.

Ahora prepara los datos:

```bash
cp .env.publicacion.example .env.publicacion   # complétalo; git lo ignora
npm run publicar
```

El comando:

- muestra las variables que van en cada sitio;
- crea el primer local y su administrador, y muestra la clave **una sola vez**;
- programa la tarea que cierra noches vencidas y borra las fotos.

Copia las variables en cada proyecto de Vercel y vuelve a desplegar ambos. Las variables se leen al compilar: cambiarlas sin desplegar no tiene efecto. `SUPABASE_SECRET_KEY` y `CRON_SECRET` van **solo en el portal**, igual que `ANTHROPIC_API_KEY` si usas el asistente.

### Tu acceso a la central

La primera persona de la central se agrega a mano, para que ninguna pantalla pueda regalar ese acceso:

1. En Supabase → **Authentication → Users → Add user**, crea tu usuario con tu correo y una clave larga. Marca *Auto confirm*. Usa un correo distinto al de cualquier local.
2. En **SQL Editor** ejecuta, con tu correo y tu nombre:

```sql
insert into public.central_equipo (user_id, nombre)
select id, 'Tu nombre' from auth.users where email = 'tu@correo.cl';
```

3. Entra en `https://local.tudominio.cl/central`. Para sumar a otra persona se repiten los mismos dos pasos.

### Asistente (opcional)

El asistente del portal y el de la central, la búsqueda de reglas por país y la lectura de PDF y fotos necesitan una llave de la API de Claude:

1. En https://platform.claude.com crea una cuenta, carga saldo y pon un **límite de gasto mensual**.
2. Crea una llave y agrégala en Vercel, en el proyecto del **portal**, como `ANTHROPIC_API_KEY`. Vuelve a desplegar. No la mandes por chat ni la guardes en el repositorio.

Un cliente puede usar su propia cuenta: administración pega su llave en **Conexiones**, y desde ahí sus preguntas se cobran a esa cuenta.

La cuenta de Anthropic debe permitir retención de datos por 30 días. Cuesta alrededor de US$ 0,10 a 0,20 por pregunta, según el largo; es una estimación, así que revisa el gasto real la primera semana.

### Boletas y facturas por correo (opcional)

Cada local tiene una dirección propia, por ejemplo `boletas+a1b2c3d4e5f6@correo.tudominio.cl`. Para que funcione:

1. En https://dash.cloudflare.com agrega un dominio o subdominio solo para esto y activa **Email Routing**.
2. En **Email Workers** crea uno con el contenido de `scripts/correo-worker.js`. Dale la variable `PORTAL` con la dirección del portal y el secreto `CORREO_SECRETO`, una clave larga inventada por ti.
3. En las reglas de Email Routing, activa las direcciones con `+` (subaddressing) y manda todo lo que llegue a ese Worker.
4. En Vercel, en el proyecto del **portal**, agrega `CORREO_SECRETO` con el mismo valor y `NEXT_PUBLIC_CORREO_DOMINIO` con el dominio (`correo.tudominio.cl`). Vuelve a desplegar.

Las facturas electrónicas en XML se leen sin costo. Los PDF y las fotos usan la llave del asistente y cuentan contra su tope mensual. Sin llave, llegan igual y los datos se completan a mano. Si el servicio de correo no es Cloudflare, `CORREO_SERVIDOR` lleva el nombre con que firma la cabecera `Authentication-Results`; sin esa comprobación, nada se registra solo.

### Instagram del local (opcional)

Trae los mensajes y comentarios a una sola lista, permite contestarlos y mide las publicaciones. Sin esto, cada publicación se puede medir igual con un enlace propio.

1. En [Meta para desarrolladores](https://developers.facebook.com/) crea una aplicación de tipo Empresa y agrega **Instagram**, con inicio de sesión de Instagram.
2. En la configuración del inicio de sesión agrega la dirección de vuelta: `https://tu-portal/api/instagram/volver`.
3. En **Webhooks** pon `https://tu-portal/api/instagram`, inventa una palabra de verificación larga y activa `comments` y `messages`.
4. En Vercel, en el proyecto del **portal**, agrega `INSTAGRAM_ID` e `INSTAGRAM_SECRETO` (los que muestra la configuración de Instagram de esa aplicación) y `INSTAGRAM_AVISOS` (la palabra del paso 3). Vuelve a desplegar.
5. En el portal, en **Instagram**, administración toca **Conectar Instagram**. La cuenta del local tiene que ser profesional.

Mientras Meta no apruebe la aplicación solo funciona con cuentas agregadas como probadoras. Para ofrecerlo a todos los clientes hay que pasar la revisión de la aplicación y verificar la empresa.

### Huella y rostro

En Supabase → **Authentication → Passkeys**, activa las passkeys y escribe el dominio del portal (`local.tudominio.cl`) y su dirección completa (`https://local.tudominio.cl`). Hazlo con el dominio definitivo: si después cambia, todas las huellas dejan de servir y hay que activarlas de nuevo. En **Authentication → URL Configuration** agrega `https://local.tudominio.cl/inscripcion`. Es una función nueva de Supabase, todavía en etapa beta; la clave siempre queda como alternativa.

Direcciones del portal: `/` para administración, `/puerta` para la entrada, `/caja` para la ventanilla y la caja, `/barra` para la barra y `/seguridad` para el teléfono de cada guardia. Deja cada equipo abierto en la suya.

## 4. Revisar

```bash
npm run publicar          # otra vez, ahora con el portal en línea
npm run publicar:revisar
```

Comprueba direcciones, QR, claves, permisos, tarea automática e ingreso por teléfono. No cambia nada. Si algo falla, dice qué corregir.

## 5. Probar con teléfonos

Con al menos un iPhone (Safari) y un Android (Chrome):

- [ ] Escanear el afiche desde la pantalla del portal abre el local correcto
- [ ] Llega el SMS y el código funciona
- [ ] El QR de entrada se lee con la cámara de recepción, de noche y con el brillo normal
- [ ] El espejo toma la foto y aparece en el perfil
- [ ] Match y chat entre dos teléfonos
- [ ] Pedido, aviso de listo y retiro con la cámara de la barra
- [ ] Inscribir a alguien, que active su huella con su teléfono y vuelva a entrar con ella, en iPhone y en Android
- [ ] Dejar el portal quieto el tiempo configurado: tiene que pedir ingreso otra vez
- [ ] Al bloquear y desbloquear el teléfono, la app se pone al día
- [ ] El botón de ayuda llega a seguridad
- [ ] Al cerrar la noche desaparecen los perfiles y las fotos

## Antes de una noche real

Falta lo que está en la última sección del [README](../README.md). Lo que impide abrir: pago real, boleta electrónica y revisión legal. Al terminar el ensayo, borra el proyecto de Supabase y parte con uno nuevo, para no mezclar ventas simuladas con reales.

## Volver atrás

Cada sitio se revierte en Vercel desde **Deployments**, eligiendo el despliegue anterior. Los cambios de la base no se revierten solos: haz un respaldo antes de cada `db push` cuando ya haya datos reales.
