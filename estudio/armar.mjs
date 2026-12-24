// Junta los archivos de cada página: node estudio/armar.mjs. Antes: npm run demo:construir. Quedan en estudio/dist/encuesta (para compartir) y estudio/dist/panel (privado).
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
const a = import.meta.dirname, d = join(a, 'dist'); rmSync(d, { recursive: true, force: true });
for (const p of ['encuesta', 'panel']) { mkdirSync(join(d, p), { recursive: true }); cpSync(join(a, p, 'index.html'), join(d, p, 'index.html')); for (const f of ['preguntas.js', 'estilo.css', 'letras']) cpSync(join(a, f), join(d, p, f), { recursive: true }); }
cpSync(join(a, '../demo/dist/app'), join(d, 'encuesta/demo'), { recursive: true }); console.log('Listo: estudio/dist/encuesta y estudio/dist/panel');
