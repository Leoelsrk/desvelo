# Formas de pago

La app muestra un solo botón, con la forma de pago que la persona usó la última vez. La primera vez propone la de su teléfono (Apple Pay o Google Pay) o Webpay. "Pagar de otra forma" muestra el resto. El local elige cuáles acepta en **Datos del local**.

**Hoy ninguna cobra dinero.** Los pagos en línea están simulados. Lo que sí funciona de verdad es el registro de lo que se paga en el local.

| Forma | Qué cubre | Qué falta para cobrar |
|---|---|---|
| Webpay | Débito, crédito y prepago | Contrato del comercio con Transbank y su integración |
| Onepay y otras billeteras | Apps de bancos que pagan con QR en Webpay | Lo mismo. Confirmar con Transbank qué billeteras incluye |
| Apple Pay | Tarjetas guardadas en el iPhone | Una pasarela que lo ofrezca en línea en Chile (en 2025, Klap y SumUp) y validar el dominio de la app con Apple |
| Google Pay | Tarjetas guardadas en el Android | Una pasarela que lo ofrezca en línea en Chile (Klap lo anunció) |
| En la caja del local | Efectivo, tarjeta o transferencia | Nada: se registra en la pantalla **Caja** |

Antes de contratar, pide a cada pasarela por escrito: comisión, plazo de depósito, si permite venta de alcohol, cómo se hacen los reembolsos y si el dinero llega directo al local.

## Para quien integre

- Punto de entrada en la app: `apps/movil/src/lib/pago.ts`. Recibe el `pago_id`, el monto y el medio.
- La app nunca marca un pago como hecho. La pasarela avisa al servidor, y el servidor llama a `confirmar_pago()` con la clave secreta.
- `medios_de_pago(local)` dice qué mostrar. Apple Pay solo aparece en equipos Apple y Google Pay solo en Android; en la demo se ven los dos.

## Pagar en la caja

1. La persona pide en la app, elige "En la caja" y recibe un número. El pedido queda registrado, sin llegar a la barra.
2. En **Cobrar**, la caja busca el número, cobra como siempre y toca cómo pagó.
3. El pedido entra a la barra y sigue igual que los demás. En **Caja de la noche** aparece como "App, pagado en caja".

Cada persona puede tener hasta 3 pedidos sin pagar. Quien no usa la app paga en **Venta manual**, con "Retira en la barra", y retira diciendo su número.
