// Arma tres demos de un solo enlace, con las pantallas reales y la base corriendo en el navegador:
//   demo/dist/app    lo que ve cada persona en su teléfono
//   demo/dist/local  lo que usa el equipo del local: administración, puerta y barra
//   demo/dist/central  lo que ve quien vende la plataforma
//   npm run demo:construir
import { build } from 'esbuild';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
const raiz = resolve(import.meta.dirname, '..'), aqui = join(raiz, 'demo'), EVALUAR = process.argv.includes('--evaluar'), sal = join(aqui, EVALUAR ? '../evaluacion/dist' : 'dist'), // --evaluar arma una copia aparte que deja probar la base desde fuera de las pantallas
   req = createRequire(join(raiz, 'package.json'));
rmSync(sal, { recursive: true, force: true }); const DEMOS = ['app', 'local', 'central']; for (const d of DEMOS) mkdirSync(join(sal, d), { recursive: true });
const cada = (f, x) => DEMOS.forEach((d) => writeFileSync(join(sal, d, f), x));

// Las migraciones se usan tal cual, salvo lo que PostgreSQL en el navegador no trae. Si una de estas piezas cambia, la construcción falla.
const cambios = [
  [/^create extension [^;]+;$/gm, '', 4],
  [/exclude using gist \(local_id extensions\.gist_uuid_ops with =, /, "exclude using gist (int8range(uuid_hash_extended(local_id, 0), uuid_hash_extended(local_id, 0), '[]') with &&, ", 1], // misma regla sin la extensión, que la demo no carga
];
let sql = readdirSync(join(raiz, 'supabase/migrations')).sort().map((f) => readFileSync(join(raiz, 'supabase/migrations', f), 'utf8')).join('\n');
for (const [de, a, veces] of cambios) { const n = (sql.match(de) ?? []).length; if (n !== veces) throw new Error(`Se esperaban ${veces} apariciones de ${de} y hay ${n}`); sql = sql.replace(de, a); }

// El portal vive en su propio espacio de estilos, y sus medidas de pantalla pasan a ser las de su panel.
const css = readFileSync(join(raiz, 'apps/portal/app/globals.css'), 'utf8')
  .replace(/^:root\{/m, ':host{').replace(/^body\{/m, '.cuerpo{').replace(/@media print\{.*\}\n?$/m, '')
  .replace(/@media\(max-width:/g, '@container (max-width:').replace(/min-height:100dvh/g, 'min-height:var(--alto)').replace(/height:100dvh/g, 'height:var(--alto)').replace(/62dvh/g, 'calc(var(--alto)*.62)').replace(/100dvh/g, 'var(--alto)');

const s = (f) => join(aqui, 'src/sustitutos', f);
const nombres = {
  'react-native': req.resolve('react-native-web').replace(/dist[\\/]cjs[\\/]index\.js$/, 'dist/index.js'),
  '@supabase/supabase-js': join(aqui, 'src/cliente.ts'), pg: s('pg.ts'), 'expo-router': s('rutas.tsx'), '@/componentes/Escaner': s('escaner.tsx'), '@/lib/bajar': s('bajar.ts'), '@/lib/biometria': s('biometria.ts'), '@/lib/preguntar': s('preguntar.ts'), '@/lib/buscar-reglas': s('buscar-reglas.ts'), '@/lib/insta-cliente': s('insta-cliente.ts'),
  'react-native-qrcode-svg': s('qr.tsx'), 'react-native-svg': s('svg.tsx'), 'react-native-safe-area-context': s('area.tsx'),
  ...Object.fromEntries(['expo-font', 'expo-status-bar', 'expo-image-picker', 'expo-image-manipulator', '@expo-google-fonts/inter', '@expo-google-fonts/bricolage-grotesque', '@react-native-async-storage/async-storage'].map((m) => [m, s('varios.ts')])),
};
const puente = { name: 'puente', setup(b) {
  if (EVALUAR) b.onLoad({ filter: /demo[\\/]src[\\/]base\.ts$/ }, (a) => ({ contents: readFileSync(a.path, 'utf8') + '\n(window as any).lab = { root, como, llamar };', loader: 'ts' }));
  b.onResolve({ filter: /^virtual:/ }, (a) => ({ path: a.path, namespace: 'v' }));
  b.onResolve({ filter: /^(node:.*|fs|fs\/promises|path|module|url|crypto|util|ws)$/ }, (a) => ({ path: a.path, namespace: 'nada' })); // solo existen en Node
  b.onLoad({ filter: /.*/, namespace: 'nada' }, () => ({ contents: 'module.exports = {}' }));
  b.onLoad({ filter: /.*/, namespace: 'v' }, (a) => ({ contents: a.path === 'virtual:sql' ? sql : css, loader: 'text' }));
  b.onResolve({ filter: /.*/ }, (a) => {
    if (nombres[a.path]) return { path: nombres[a.path] };
    if (!a.path.startsWith('@/')) return;
    const app = a.importer.includes(join('apps', 'movil')) ? 'apps/movil/src' : 'apps/portal';
    return b.resolve('./' + a.path.slice(2), { resolveDir: join(raiz, app), kind: a.kind });
  });
} };
const env = { NEXT_PUBLIC_CORREO_DOMINIO: 'correo.desvelo.example', EXPO_PUBLIC_PAGO_SIMULADO: 'si', EXPO_PUBLIC_APP_URL: 'https://desvelo.example', EXPO_PUBLIC_SUPABASE_URL: 'movil', EXPO_PUBLIC_SUPABASE_KEY: '-', NEXT_PUBLIC_SUPABASE_URL: 'portal', NEXT_PUBLIC_SUPABASE_KEY: '-', NEXT_PUBLIC_APP_URL: 'https://desvelo.example', SUPABASE_URL: 'http://localhost', SUPABASE_SECRET_KEY: '-', SUPABASE_DB_URL: '-', NODE_ENV: 'production' };
await build({ entryPoints: DEMOS.map((d) => ({ in: join(aqui, `src/${d}.tsx`), out: `${d}/demo` })), outdir: sal, bundle: true, format: 'esm', target: 'es2022', jsx: 'automatic', minify: true, legalComments: 'none', logLevel: 'warning',
  resolveExtensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.mjs', '.js', '.json'], mainFields: ['browser', 'module', 'main'], conditions: ['browser'],
  define: { ...Object.fromEntries(Object.entries(env).map(([k, v]) => [`process.env.${k}`, JSON.stringify(v)])), __DEV__: 'false', global: 'globalThis' }, plugins: [puente] });

const ZONAS = /timezone\/(UTC|GMT|America\/(Santiago|Punta_Arenas|Lima|Bogota|Guayaquil|La_Paz|Asuncion|Montevideo|Sao_Paulo|Caracas|Panama|Costa_Rica|Guatemala|El_Salvador|Tegucigalpa|Managua|Santo_Domingo|Puerto_Rico|Havana|Mexico_City|Tijuana|New_York|Chicago|Denver|Los_Angeles|Toronto|Vancouver|Argentina\/Buenos_Aires)|Europe\/(Madrid|Lisbon|Paris|Berlin|Rome|London|Dublin|Amsterdam|Brussels|Vienna|Zurich|Prague|Warsaw|Budapest|Athens|Stockholm|Oslo|Copenhagen|Helsinki|Istanbul|Bucharest|Belgrade|Zagreb)|Atlantic\/Canary|Asia\/(Tokyo|Dubai|Seoul|Bangkok|Singapore)|Australia\/Sydney|Pacific\/Auckland)$|\/ucadata\.icu$/;
const pg = join(dirname(req.resolve('@electric-sql/pglite')));
for (const f of ['pglite.wasm', 'initdb.wasm']) cada(f, readFileSync(join(pg, f)));
// PostgreSQL trae sus archivos en un solo paquete. Aquí va solo lo que la demo usa: los textos en postgres.json, los dos módulos como .wasm, y las tablas de Unicode y las zonas horarias más usadas en base64.
const paquete = readFileSync(join(pg, 'pglite.data')), archivos = { largo: paquete.length, textos: [], modulos: [], tablas: [] };
for (const [, n, a, b] of readFileSync(join(pg, 'pglite.js'), 'utf8').matchAll(/filename:\s*"([^"]+)",\s*start:\s*([\d.e]+),\s*end:\s*([\d.e]+)/g)) {
  const x = paquete.subarray(+a, +b), nombre = n.split('/').pop();
  if (/\/(plpgsql|dict_snowball)\.so$/.test(n)) { const f = nombre.replace('.so', '.wasm'); cada(f, x); archivos.modulos.push([+a, f]); }
  else if (ZONAS.test(n)) archivos.tablas.push([+a, x.toString('base64')]);
  else if (n.startsWith('/pglite/share/') && !n.includes('/timezone/')) archivos.textos.push([+a, x.toString('utf8')]);
}
if (archivos.modulos.length !== 2 || archivos.tablas.length < 40 || archivos.textos.length < 50) throw new Error('Cambió el paquete de PGlite: revisa esta parte.');
cada('postgres.json', JSON.stringify(archivos));
const letra = (m, f, d) => cpSync(join(raiz, 'node_modules', m, 'files', f), join(sal, d, f));
for (const p of [400, 600, 700]) letra('@fontsource/inter', `inter-latin-${p}-normal.woff2`, 'app');
letra('@fontsource/bricolage-grotesque', 'bricolage-grotesque-latin-800-normal.woff2', 'app');
for (const d of DEMOS) { letra('@fontsource-variable/inter', 'inter-latin-wght-normal.woff2', d); letra('@fontsource-variable/bricolage-grotesque', 'bricolage-grotesque-latin-wght-normal.woff2', d);
  writeFileSync(join(sal, d, 'index.html'), readFileSync(join(aqui, `${d}.html`), 'utf8').replace('/*base*/', readFileSync(join(aqui, 'base.css'), 'utf8'))); }
console.log(`Demos listas en ${EVALUAR ? 'evaluacion' : 'demo'}/dist/app y ${EVALUAR ? 'evaluacion' : 'demo'}/dist/local`);
