import type { NombreIcono } from '@/componentes/iconos';

export const ROLES: Record<string, [string, string]> = {
  recepcion: ['Recepción', 'Trabaja en la puerta: escanea entradas, confirma mayoría de edad y ve el aforo'],
  barra: ['Barra', 'Prepara y entrega pedidos, vende en caja, pausa productos y ve el inventario'],
  caja: ['Caja y ventanilla', 'Vende entradas en el local, cobra los pedidos que se pagan en la caja y vende a quien no usa la app'],
  seguridad: ['Seguridad', 'Recibe los avisos de ayuda en su teléfono, con la zona y la foto de quien pide'],
  oficina: ['Oficina', 'No tiene un puesto fijo. Ve solo lo que marques en permisos'],
  admin: ['Administrador general', 'Ve y cambia todo, incluido el equipo y sus permisos'],
  totem: ['Tótem espejo', 'No es una persona: es la cuenta de la pantalla del espejo'],
};
/** Lo que administración puede sumar a cualquier persona, además de su rol. */
export const PERMISOS: [string, [string, string, string][]][] = [
  ['Puestos', [['recepcion', 'Puerta', 'Escanear entradas y ver el aforo'], ['barra', 'Barra', 'Pedidos, venta manual e inventario'], ['caja', 'Caja y ventanilla', 'Vender entradas y cobrar pedidos'], ['seguridad', 'Seguridad', 'Recibir y atender avisos de ayuda']]],
  ['Mantenedores', [['carta', 'Carta y recetas', 'Productos, precios y fotos'], ['inventario', 'Inventario', 'Compras, mermas y ajustes'], ['eventos', 'Eventos', 'Crear y publicar noches'], ['planificar', 'Planificador', 'Tareas, costos y horarios de cada evento'], ['papeles', 'Papeles del local', 'Patentes, resoluciones y vencimientos'], ['personal', 'Personal', 'Turnos, contratos, liquidaciones y pagos al equipo'], ['proveedores', 'Proveedores', 'Pedidos, recepción, facturas y pagos'], ['artistas', 'Artistas', 'Presentaciones, contratos y pagos'], ['mesas', 'Mesas y reservas', 'Anotar reservas, abonos y precios'], ['cortesias', 'Cortesías y códigos', 'Regalar entradas y crear descuentos'], ['promos', 'Promociones', 'Descuentos por horario y campañas'], ['instagram', 'Instagram', 'Contestar mensajes, medir y publicar'], ['numeros', 'Números', 'Ventas, caja, resultados e informes'], ['asistente', 'Asistente', 'Pedirle cosas a la inteligencia artificial, solo sobre lo que ya puede ver'], ['equipo', 'Dar accesos', 'Sumar gente y cambiar permisos, nunca más de los que tiene']]],
];
/** Lo que se puede dar para algunos eventos y no para todo el local. La base exige lo mismo. */
export const POR_EVENTO = ['recepcion', 'barra', 'caja', 'seguridad', 'eventos', 'planificar', 'mesas', 'cortesias', 'numeros', 'equipo'];
const DE_EVENTO = ['puerta', 'barra', 'cobrar', 'ventanilla', 'venta', 'disponible', 'mesas', 'seguridad', 'caja', 'planificar', 'noches', 'accesos', 'codigos', 'equipo', 'mi-acceso'];
export const nombrePermiso = (p: string) => PERMISOS.flatMap((g) => g[1]).find((x) => x[0] === p)?.[1] ?? p;

/** Clave, nombre, quién la ve (rol o permiso) e icono. Ocultar es comodidad: la base revisa cada consulta. */
export type Seccion = [string, string, string[], NombreIcono];
export const GRUPOS: [string, Seccion[]][] = [
  ['Todos', [['inicio', 'Inicio', ['admin', 'asistente'], 'chispa'], ['lugares', 'Mis locales', ['admin'], 'lugares']]],
  ['Esta noche', [
    ['resumen', 'Resumen de la noche', ['admin'], 'tablero'],
    ['puerta', 'Puerta', ['admin', 'recepcion'], 'puerta'],
    ['barra', 'Pedidos en barra', ['admin', 'barra'], 'barra'],
    ['cobrar', 'Cobrar pedidos', ['admin', 'caja', 'barra'], 'caja'],
    ['ventanilla', 'Vender entradas', ['admin', 'caja'], 'boleto'],
    ['venta', 'Venta manual', ['admin', 'barra', 'caja'], 'venta'],
    ['disponible', 'Disponibilidad', ['barra'], 'pausa'],
    ['mesas', 'Mesas y reservas', ['admin', 'mesas'], 'mesa'],
    ['seguridad', 'Seguridad', ['admin', 'seguridad'], 'escudo'],
    ['moderacion', 'Moderación', ['admin'], 'ojo'],
  ]],
  ['Números', [
    ['caja', 'Caja de la noche', ['admin', 'numeros'], 'caja'],
    ['resultados', 'Resultados', ['admin', 'numeros'], 'subida'],
    ['informes', 'Informes', ['admin', 'numeros'], 'carta'],
    ['reembolsos', 'Reembolsos', ['admin'], 'vuelta'],
  ]],
  ['Operación', [
    ['pendientes', 'Por resolver', ['admin', 'papeles', 'personal', 'proveedores', 'artistas', 'planificar', 'eventos', 'instagram'], 'lista'],
    ['planificar', 'Planificador', ['admin', 'planificar'], 'lienzo'],
    ['personal', 'Personal y turnos', ['admin', 'personal'], 'turno'],
    ['proveedores', 'Proveedores y pedidos', ['admin', 'proveedores'], 'camion'],
    ['artistas', 'Artistas', ['admin', 'artistas'], 'nota'],
    ['papeles', 'Documentos', ['admin', 'papeles', 'personal', 'proveedores', 'artistas'], 'papel'],
    ['recibidos', 'Boletas y facturas', ['admin', 'papeles', 'personal', 'proveedores', 'artistas'], 'sobre'],
    ['normas', 'Permisos y leyes', ['admin', 'papeles', 'personal', 'proveedores', 'artistas'], 'escudo'],
    ['inventario', 'Inventario', ['admin', 'barra', 'inventario'], 'cajas'],
  ]],
  ['Preparar', [
    ['noches', 'Eventos', ['admin', 'eventos'], 'luna'],
    ['accesos', 'Solicitudes y miembros', ['admin', 'eventos', 'cortesias'], 'antifaz'],
    ['codigos', 'Cortesías y códigos', ['admin', 'cortesias'], 'boleto'],
    ['instagram', 'Instagram', ['admin', 'instagram'], 'instagram'],
    ['carta', 'Carta y recetas', ['admin', 'carta'], 'carta'],
    ['promos', 'Promociones y campañas', ['admin', 'promos'], 'promo'],
    ['likes', 'Reglas de likes', ['admin'], 'corazon'],
    ['acceso', 'QR de acceso', ['admin'], 'qr'],
  ]],
  ['Local', [
    ['equipo', 'Equipo y permisos', ['admin', 'equipo'], 'equipo'],
    ['local', 'Datos del local', ['admin'], 'local'],
    ['cuenta', 'Mi cuenta de Desvelo', ['admin'], 'papel'],
    ['registro', 'Registro de cambios', ['admin'], 'lista'],
    ['conexiones', 'Conexiones', ['admin'], 'enchufe'],
    ['mi-acceso', 'Mis turnos y acceso', ['admin', 'recepcion', 'barra', 'caja', 'seguridad', 'oficina'], 'llave'],
  ]],
];
/** Lo que se le puede prender o apagar a cada cliente desde la central: clave, nombre, qué trae y las secciones que son solo de ese módulo. */
export const MODULOS: [string, string, string, string[]][] = [
  ['match', 'Match entre asistentes', 'Likes, coincidencias y conversaciones de la noche', ['likes']], ['espejo', 'Espejo mágico', 'La pantalla que saca la foto en la entrada', []], ['mesas', 'Mesas y reservas', 'Reservar con abono desde la app', ['mesas']],
  ['cortesias', 'Cortesías y códigos', 'Entradas de regalo y códigos de descuento', ['codigos']], ['privados', 'Eventos privados', 'Acceso con aprobación, miembros, entrada para dos y modo discreto', ['accesos']], ['promos', 'Promociones', 'Descuentos por horario y campañas de marcas', ['promos']], ['instagram', 'Instagram', 'Imágenes, enlaces y mensajes por responder', ['instagram']],
  ['inventario', 'Inventario', 'Stock, recetas y mermas', []], ['personal', 'Personal', 'Turnos, contratos y pagos al equipo', ['personal']], ['proveedores', 'Proveedores', 'Pedidos, recepción y facturas', ['proveedores']], ['artistas', 'Artistas', 'Presentaciones, contratos y pagos', ['artistas']],
  ['papeles', 'Documentos', 'Patentes, contratos, boletas que llegan por correo y vencimientos', ['recibidos']], ['planificar', 'Planificador', 'El lienzo de cada evento, con costos y horarios', ['planificar']], ['asistente', 'Asistente', 'Inteligencia artificial por voz y texto', ['inicio']], ['conexiones', 'Conexiones', 'Trabajar junto a otros sistemas del local', ['conexiones']], ['varios', 'Varios locales', 'Crear más locales y eventos especiales', []],
];
/** Lo mismo que hace la base: una sección se oculta si es de un módulo apagado y no la sostiene otro puesto o módulo. */
const prendida = (x: Seccion, modulos?: string[]) => { if (!modulos) return true; const suyo = MODULOS.find((m) => m[3].includes(x[0])); if (suyo) return modulos.includes(suyo[0]); const claves = x[2].filter((r) => MODULOS.some((m) => m[0] === r)); return !claves.length || claves.some((r) => modulos.includes(r)) || x[2].some((r) => r !== 'admin' && !claves.includes(r)); };
export const gruposDe = (rol: string, permisos: string[] = [], modulos?: string[], porEvento = false) => GRUPOS.map(([t, s]) => [t, s.filter((x) => (x[2].includes(rol) || x[2].some((p) => permisos.includes(p))) && (!porEvento || DE_EVENTO.includes(x[0])) && prendida(x, modulos))] as [string, Seccion[]]).filter((g) => g[1].length);
