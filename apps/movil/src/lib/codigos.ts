import type { Formato } from 'comun';
export type Codigo = {
  codigo: string; tipo: 'cortesia' | 'descuento' | 'enlace' | 'boleto'; aplica: 'entrada' | 'barra' | 'barra_sin_alcohol'; descuento_pct: number; estado: 'ok' | 'vencido' | 'agotado'; mesa: string | null; dos?: string | null;
  formato?: Formato; local: { codigo: string; nombre: string; direccion: string | null }; noche: { nombre: string; abre: string; cierra: string; imagen: string | null; descripcion: string; acceso?: 'abierto' | 'solicitud' | 'invitacion'; zona?: string | null } | null;
};
export const beneficio = (k: Codigo) => (k.tipo === 'boleto' ? 'Tu entrada de papel ya está en tu teléfono' : k.dos ? `${k.dos} te invita: tu entrada ya está pagada` : k.mesa ? `Tu entrada para la mesa ${k.mesa} está incluida` : k.tipo === 'cortesia' ? 'Tienes una entrada de cortesía' : k.tipo === 'enlace' ? '' : `Tienes ${k.descuento_pct}% de descuento en ${k.aplica === 'entrada' ? 'tu entrada' : k.aplica === 'barra' ? 'la barra' : 'la barra, en todo lo sin alcohol'}`);
