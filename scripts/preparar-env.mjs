// Escribe los .env locales a partir de `supabase status`. No toca archivos que ya existan salvo con --forzar.
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
const s = JSON.parse(execFileSync('npx', ['supabase', 'status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const archivos = {
  '.env': { SUPABASE_URL: s.API_URL, SUPABASE_PUBLISHABLE_KEY: s.PUBLISHABLE_KEY, SUPABASE_SECRET_KEY: s.SECRET_KEY, SUPABASE_DB_URL: s.DB_URL },
  'apps/movil/.env': { EXPO_PUBLIC_SUPABASE_URL: s.API_URL, EXPO_PUBLIC_SUPABASE_KEY: s.PUBLISHABLE_KEY, EXPO_PUBLIC_PAGO_SIMULADO: 'si' },
  'apps/portal/.env.local': { NEXT_PUBLIC_SUPABASE_URL: s.API_URL, NEXT_PUBLIC_SUPABASE_KEY: s.PUBLISHABLE_KEY, SUPABASE_SECRET_KEY: s.SECRET_KEY, CRON_SECRET: 'desarrollo', NEXT_PUBLIC_APP_URL: 'http://localhost:8081' },
};
for (const [ruta, vars] of Object.entries(archivos)) {
  if (existsSync(ruta) && !process.argv.includes('--forzar')) { console.log(`${ruta} ya existe, no se toca`); continue; }
  writeFileSync(ruta, Object.entries(vars).map(([k, v]) => `${k}=${v}`).join('\n') + '\n');
  console.log(`${ruta} listo`);
}
