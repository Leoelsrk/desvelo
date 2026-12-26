import { bajar } from '@/lib/bajar';

export async function guardarTexto(nombre: string, texto: string): Promise<string | null> { await bajar(new Blob([texto], { type: 'application/json' }), nombre); return 'Copia guardada en tus descargas.'; }
