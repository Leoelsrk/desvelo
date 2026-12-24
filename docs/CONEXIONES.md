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
| `POST /invitados` | Traer entradas | Suma a la lista a quienes ya pagaron en otro lado |

```bash
curl -X PUT https://local.tudominio.cl/api/v1/carta \
  -H "Authorization: Bearer $LLAVE" -H "Content-Type: application/json" \
  -d '{"productos":[{"sku":"PS-01","nombre":"Pisco sour","categoria":"Tragos","precio":5500,"disponible":true}]}'

curl -X POST https://local.tudominio.cl/api/v1/invitados \
  -H "Authorization: Bearer $LLAVE" -H "Content-Type: application/json" \
  -d '{"evento":"<id>","personas":[{"nombre":"Camila Rojas","telefono":"56912345678"}]}'
```

- Categorías: `Tragos`, `Cervezas`, `Sin alcohol` y `Comida`. Precios en pesos, sin decimales.
- En la carta, lo que no se envía no cambia. Las fotos y las recetas se conservan. Si un producto del envío está mal, no se guarda ninguno.
- En las ventas, `tipo` puede ser `entrada`, `barra` o `mesa` (abono de una reserva).
- Repetir un envío de personas no las duplica. Máximo 1.000 personas o 500 productos por envío.
- Errores: `401` llave ausente o anulada, `403` sin permiso, `404` consulta inexistente, `400` datos por corregir. El detalle viene en `error`.
- Las consultas nunca entregan perfiles, fotos, teléfonos ni matches.

## Lo que falta para cada sistema

Esto es la mitad de Desvelo. La otra mitad depende del sistema del local: si puede llamar a estas consultas, lo configura su proveedor; si solo ofrece las suyas, hay que escribir un adaptador. Antes de cotizar, pregunta qué sistema usan, si tiene API y quién es el contacto técnico.

Dos cajas descuentan inventario por separado. Decide cuál manda antes de la primera noche.
