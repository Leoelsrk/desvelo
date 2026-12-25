# Conectar Desvelo con el sistema del local

Desvelo no obliga a cambiar la caja, la ticketera ni la contabilidad que ya usa el local. Hay dos formas de trabajar juntos.

## Con planilla, sin nada técnico

| Qué | Dónde |
|---|---|
| Llevarse las ventas de una noche | **Conexiones → Descargar ventas** |
| Traer la carta desde Excel | **Carta y recetas → Cargar varios desde Excel** |
| Traer personas que compraron en otra ticketera | **Cortesías y códigos → Lista por teléfono** |

## Automático, con una llave

Administración crea la llave en **Conexiones** y elige qué puede hacer. Se muestra una sola vez y se puede anular cuando quiera. Entrégala por un medio privado y guárdala en el servidor del otro sistema, nunca en una página web ni en una app.

Todas las consultas van a `https://<portal>/api/v1/…` con la cabecera `Authorization: Bearer dvl_…`.

| Consulta | Permiso | Qué hace |
|---|---|---|
| `GET /eventos` | Llevarse ventas | Últimos 100 eventos, con entradas e ingresos |
| `GET /ventas?evento=<id>` | Llevarse ventas | Ventas de un evento, sin nombres ni teléfonos |
| `GET /carta` | Llevarse ventas | Productos y precios |
| `PUT /carta` | Actualizar la carta | Crea o cambia productos según su `sku` |
| `POST /invitados` | Traer entradas | Suma a la lista, por teléfono, a quienes ya pagaron en otro lado |
| `POST /entradas` | Traer entradas | Registra cada entrada vendida con su código, para que la puerta la lea |
| `GET /entradas?evento=<id>` | Llevarse ventas | Entradas de papel del evento y si ya se usaron |
| `GET /pedidos?evento=<id>` | Cobrar y anotar | Pedidos de la app que esperan pago en la caja |
| `POST /pagos` | Cobrar y anotar | Marca pagado un pedido; recién ahí llega a la barra |
| `POST /ventas` | Cobrar y anotar | Suma ventas de barra hechas en la otra caja y descuenta inventario |

```bash
curl -X PUT https://local.tudominio.cl/api/v1/carta \
  -H "Authorization: Bearer $LLAVE" -H "Content-Type: application/json" \
  -d '{"productos":[{"sku":"PS-01","nombre":"Pisco sour","categoria":"Tragos","precio":5500,"disponible":true}]}'

curl -X POST https://local.tudominio.cl/api/v1/invitados \
  -H "Authorization: Bearer $LLAVE" -H "Content-Type: application/json" \
  -d '{"evento":"<id>","personas":[{"nombre":"Camila Rojas","telefono":"56912345678"}]}'
```

## Entradas y pedidos que se pagan en el local

```bash
# Una entrada vendida por la ticketera o la caja del local. Para anularla: "estado":"anulada".
curl -X POST https://local.tudominio.cl/api/v1/entradas \
  -H "Authorization: Bearer $LLAVE" -H "Content-Type: application/json" \
  -d '{"evento":"<id>","entradas":[{"codigo":"TK-48211","precio":8000,"medio":"tarjeta"}]}'

# El pedido #1024 se pagó en la caja del local.
curl -X POST https://local.tudominio.cl/api/v1/pagos \
  -H "Authorization: Bearer $LLAVE" -H "Content-Type: application/json" \
  -d '{"evento":"<id>","pagos":[{"pedido":"1024","medio":"efectivo","boleta":"5531"}]}'

# Una venta hecha completa en la otra caja.
curl -X POST https://local.tudominio.cl/api/v1/ventas \
  -H "Authorization: Bearer $LLAVE" -H "Content-Type: application/json" \
  -d '{"evento":"<id>","ventas":[{"referencia":"V-900","medio":"efectivo","productos":[{"sku":"PS-01","cantidad":2,"precio":5500}]}]}'
```

- La puerta lee el código impreso por el otro sistema tal como viene (`TK-48211`). La respuesta trae además `codigo_desvelo`: impreso como enlace `https://<app>/c/<codigo_desvelo>`, sirve en la puerta y para pasar la entrada al teléfono.
- El código del otro sistema no sirve dentro de la app, solo en la puerta.
- Repetir un envío no duplica entradas, cobros ni ventas. Máximo 500 por envío.
- Sin conexión también funciona: la pantalla **Caja** (`/caja`) vende entradas y cobra pedidos a mano.

## Reglas

- Categorías: `Tragos`, `Cervezas`, `Sin alcohol` y `Comida`. Precios en pesos, sin decimales.
- En la carta, lo que no se envía no cambia. Las fotos y las recetas se conservan. Si un producto del envío está mal, no se guarda ninguno.
- En las ventas, `tipo` puede ser `entrada`, `barra` o `mesa` (abono de una reserva).
- Repetir un envío de personas no las duplica. Máximo 1.000 personas o 500 productos por envío.
- Errores: `401` llave ausente o anulada, `403` sin permiso, `404` consulta inexistente, `400` datos por corregir. El detalle viene en `error`.
- Las consultas nunca entregan perfiles, fotos, teléfonos ni matches.

## Lo que falta para cada sistema

Esto es la mitad de Desvelo. La otra mitad depende del sistema del local: si puede llamar a estas consultas, lo configura su proveedor; si solo ofrece las suyas, hay que escribir un adaptador. Antes de cotizar, pregunta qué sistema usan, si tiene API y quién es el contacto técnico.

Dos cajas descuentan inventario por separado. Decide cuál manda antes de la primera noche.
