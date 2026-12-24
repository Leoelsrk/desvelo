export type Codigo = {
  codigo: string; tipo: 'cortesia' | 'descuento' | 'enlace'; aplica: 'entrada' | 'barra' | 'barra_sin_alcohol'; descuento_pct: number; estado: 'ok' | 'vencido' | 'agotado'; mesa: string | null;
  local: { codigo: string; nombre: string; direccion: string | null }; noche: { nombre: string; abre: string; cierra: string; imagen: string | null; descripcion: string } | null;
};
export const beneficio = (k: Codigo) => (k.mesa ? `Tu entrada para la mesa ${k.mesa} está incluida` : k.tipo === 'cortesia' ? 'Tienes una entrada de cortesía' : k.tipo === 'enlace' ? '' : `Tienes ${k.descuento_pct}% de descuento en ${k.aplica === 'entrada' ? 'tu entrada' : k.aplica === 'barra' ? 'la barra' : 'la barra, en todo lo sin alcohol'}`);
