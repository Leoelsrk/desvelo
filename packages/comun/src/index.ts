// Opciones, tipos y textos que comparten la app y el portal.
// Las listas de opciones también están como restricciones en supabase/migrations: si cambias una, cambia la otra.

export const OPCIONES = {
  disponibilidad: ['Disponible', 'Bailando', 'En la barra', 'Con mis amigos', 'No disponible por ahora'],
  invitar: ['Bailar', 'Un trago', 'Algo sin alcohol', 'Conversar', 'Su grupo', 'Hoy no, gracias'],
  busco: ['Amistad', 'Bailar y pasarlo bien', 'Conocer a alguien', 'Algo serio', 'Ver qué pasa'],
  vengo: ['Solo/a', 'Con una amistad', 'En grupo'],
  intereses: ['Música en vivo', 'Fútbol', 'Viajes', 'Cine y series', 'Videojuegos', 'Mascotas', 'Comida', 'Moda', 'Arte', 'Naturaleza', 'Tecnología'],
  musica: ['Trap', 'Reggaetón', 'Electrónica', 'Pachanga', 'Corridos', 'Urbano chileno', 'Reggaetón antiguo', 'Techno', 'House', 'Cumbia', 'Salsa y bachata', 'Pop', 'Rock'],
  rango: ['18 a 25', '22 a 32', '28 a 40', 'Todas'],
  situacion: ['Soltero/a', 'En una relación', 'Relación abierta', 'Es complicado', 'Prefiero no decirlo'],
  genero: ['Mujer', 'Hombre', 'Otro'],
  mostrar: ['Mujeres', 'Hombres', 'Todos'],
};
export const MOTIVOS_DENUNCIA = ['Mensajes insistentes o agresivos', 'La foto no es de esa persona', 'Contenido inapropiado', 'Me hizo sentir inseguro/a', 'Parece menor de edad', 'Otro'];
export const CATEGORIAS = ['Tragos', 'Cervezas', 'Sin alcohol', 'Comida'];
export const ADVERTENCIA_ALCOHOL = 'Beber en exceso daña tu salud. Venta solo a mayores de 18 años.';

export type Foto = { ruta: string; tipo: 'espejo' | 'galeria' };
export type Tarjeta = {
  user_id: string; nombre: string; edad: number; ciudad: string | null; trabajo: string | null; frase: string | null;
  disponibilidad: string; invitar: string[]; busco: string | null; vengo: string | null; situacion: string | null;
  intereses: string[]; musica: string[]; ingreso_en: string | null; fotos: Foto[];
};
export type EstadoPedido = 'pendiente_pago' | 'invitacion' | 'pagado' | 'preparando' | 'listo' | 'entregado' | 'rechazado' | 'anulado';

export const clp = (n: number) => '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' });
export function hace(iso: string, ahora = Date.now()) {
  const m = Math.max(0, Math.floor((ahora - new Date(iso).getTime()) / 60000));
  return m < 1 ? 'recién' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
}

type Yo = Pick<Tarjeta, 'invitar' | 'busco' | 'vengo' | 'intereses' | 'musica'>;

export function enComun(yo: Yo, otro: Yo): string[] {
  const c: string[] = [];
  if (yo.busco && yo.busco === otro.busco) c.push(yo.busco);
  if (yo.invitar.includes('Bailar') && otro.invitar.includes('Bailar')) c.push('Vienen a bailar');
  if (yo.vengo === 'En grupo' && otro.vengo === 'En grupo') c.push('Vienen en grupo');
  return [...c, ...yo.musica.filter((x) => otro.musica.includes(x)), ...yo.intereses.filter((x) => otro.intereses.includes(x))];
}

export function rompehielos(yo: Yo, otro: Yo): string {
  const musica = yo.musica.find((x) => otro.musica.includes(x));
  const interes = yo.intereses.find((x) => otro.intereses.includes(x));
  const bailan = (y: Yo) => y.busco === 'Bailar y pasarlo bien' || y.invitar.includes('Bailar');
  if (bailan(yo) && bailan(otro))
    return `Los dos vienen a bailar. Reto: encuéntrense en la pista en el próximo tema${musica ? ` de ${musica.toLowerCase()}` : ''} y cada uno elige un paso.`;
  if (yo.vengo === 'En grupo' && otro.vengo === 'En grupo') return 'Los dos vienen en grupo. ¿Y si juntan los grupos en una zona del local?';
  if (musica) return `Les gusta la misma música: ${musica.toLowerCase()}. Pregunta para partir: ¿cuál es el mejor tema para cerrar la noche?`;
  if (interes) return `Tienen un tema en común: ${interes.toLowerCase()}. Pregunta para partir: ¿qué fue lo último que te sorprendió de eso?`;
  return 'Pregunta para partir: ¿qué tendría que pasar para que esta noche sea memorable?';
}
