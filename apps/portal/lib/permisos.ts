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
  ['Mantenedores', [['carta', 'Carta y recetas', 'Productos, precios y fotos'], ['inventario', 'Inventario', 'Compras, mermas y ajustes'], ['eventos', 'Eventos', 'Crear y publicar noches'], ['planificar', 'Planificador', 'Tareas, costos y horarios de cada evento'], ['papeles', 'Papeles del local', 'Patentes, resoluciones y vencimientos'], ['personal', 'Personal', 'Turnos, contratos, liquidaciones y pagos al equipo'], ['proveedores', 'Proveedores', 'Pedidos, recepción, facturas y pagos'], ['artistas', 'Artistas', 'Presentaciones, contratos y pagos'], ['mesas', 'Mesas y reservas', 'Anotar reservas, abonos y precios'], ['cortesias', 'Cortesías y códigos', 'Regalar entradas y crear descuentos'], ['promos', 'Promociones', 'Descuentos por horario y campañas'], ['instagram', 'Instagram', 'Imágenes y enlaces para publicar'], ['numeros', 'Números', 'Ventas, caja, resultados e informes'], ['asistente', 'Asistente', 'Pedirle cosas a la inteligencia artificial, solo sobre lo que ya puede ver']]],
];
export const nombrePermiso = (p: string) => PERMISOS.flatMap((g) => g[1]).find((x) => x[0] === p)?.[1] ?? p;

/** Clave, nombre, quién la ve (rol o permiso) e icono. Ocultar es comodidad: la base revisa cada consulta. */
export type Seccion = [string, string, string[], NombreIcono];
export const GRUPOS: [string, Seccion[]][] = [
  ['Todos', [['lugares', 'Mis locales', ['admin'], 'lugares']]],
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
    ['pendientes', 'Por revisar', ['admin', 'papeles', 'personal', 'proveedores', 'artistas', 'planificar'], 'lista'],
    ['planificar', 'Planificador', ['admin', 'planificar'], 'lienzo'],
    ['personal', 'Personal y turnos', ['admin', 'personal'], 'turno'],
    ['proveedores', 'Proveedores y pedidos', ['admin', 'proveedores'], 'camion'],
    ['artistas', 'Artistas', ['admin', 'artistas'], 'nota'],
    ['papeles', 'Documentos', ['admin', 'papeles', 'personal', 'proveedores', 'artistas'], 'papel'],
    ['inventario', 'Inventario', ['admin', 'barra', 'inventario'], 'cajas'],
  ]],
  ['Preparar', [
    ['noches', 'Eventos', ['admin', 'eventos'], 'luna'],
    ['codigos', 'Cortesías y códigos', ['admin', 'cortesias'], 'boleto'],
    ['instagram', 'Instagram', ['admin', 'instagram'], 'instagram'],
    ['carta', 'Carta y recetas', ['admin', 'carta'], 'carta'],
    ['promos', 'Promociones y campañas', ['admin', 'promos'], 'promo'],
    ['likes', 'Reglas de likes', ['admin'], 'corazon'],
    ['acceso', 'QR de acceso', ['admin'], 'qr'],
  ]],
  ['Local', [
    ['equipo', 'Equipo y permisos', ['admin'], 'equipo'],
    ['local', 'Datos del local', ['admin'], 'local'],
    ['conexiones', 'Conexiones', ['admin'], 'enchufe'],
    ['mi-acceso', 'Mis turnos y acceso', ['admin', 'recepcion', 'barra', 'caja', 'seguridad', 'oficina'], 'llave'],
  ]],
];
export const gruposDe = (rol: string, permisos: string[] = []) => GRUPOS.map(([t, s]) => [t, s.filter((x) => x[2].includes(rol) || x[2].some((p) => permisos.includes(p)))] as [string, Seccion[]]).filter((g) => g[1].length);
