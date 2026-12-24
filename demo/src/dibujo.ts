// Personas ilustradas para la demo: nadie real. Ninguna viste amarillo ni se parece al equipo del local que sale en la campaña (campana/personajes.js). También hacen de cámara del espejo, que en una página como esta no se puede abrir.
type Pelo = 'largo' | 'rizado' | 'corto' | 'mono' | 'melena' | 'fade' | 'ondas';
type Ropa = 'polera' | 'chaqueta' | 'tirantes' | 'camisa' | 'cuello';
export type Look = { piel: string; pelo: string; estilo: Pelo; ropa: Ropa; tela: string; a: string; b: string; barba?: boolean; lentes?: boolean; aros?: boolean; giro?: number; labio?: string };
export const LOOKS: Record<string, Look> = {
  Cami: { piel: '#D79B74', pelo: '#2A1714', estilo: 'largo', ropa: 'tirantes', tela: '#E8483F', a: '#FF4F8B', b: '#5B6BFF', aros: true, giro: -0.05, labio: '#B4343F' },
  Diego: { piel: '#C08560', pelo: '#17110F', estilo: 'fade', ropa: 'camisa', tela: '#E9E1D0', a: '#17B7C9', b: '#FF7A3D', barba: true, giro: 0.04 },
  Fran: { piel: '#F0C3A2', pelo: '#A4482A', estilo: 'ondas', ropa: 'chaqueta', tela: '#1C1B24', a: '#8B5BFF', b: '#FF5C7A', aros: true, giro: 0.06, labio: '#C2414F' },
  Javi: { piel: '#A96F4B', pelo: '#241712', estilo: 'rizado', ropa: 'polera', tela: '#2F6BE0', a: '#FFB03A', b: '#C23BFF', giro: -0.03 },
  Vale: { piel: '#E2AC88', pelo: '#BFB2FF', estilo: 'melena', ropa: 'cuello', tela: '#15141B', a: '#2FD6A3', b: '#7A4BFF', lentes: true, giro: 0.03, labio: '#8E3A6A' },
  Anto: { piel: '#8D5A3C', pelo: '#120C0B', estilo: 'mono', ropa: 'tirantes', tela: '#22A79A', a: '#FF6A3D', b: '#2E7BFF', aros: true, giro: 0.05, labio: '#8C2F3A' },
  Nico: { piel: '#EFC29E', pelo: '#D6A04C', estilo: 'corto', ropa: 'polera', tela: '#E4633F', a: '#4B7BFF', b: '#FF4FA0', giro: -0.05 },
  Isi: { piel: '#CB9068', pelo: '#1A1110', estilo: 'rizado', ropa: 'polera', tela: '#EDE7F7', a: '#FF3F7F', b: '#22C3E6', aros: true, giro: -0.04, labio: '#A8323F' },
  yo: { piel: '#CF966D', pelo: '#1E1512', estilo: 'corto', ropa: 'camisa', tela: '#C4B5FD', a: '#7C5CFF', b: '#FF7A7A', giro: 0.02 },
};
const W = 720, H = 960;
export const lienzo = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const mezcla = (hex: string, con: number, f: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - f) + con * f).toString(16).padStart(2, '0')).join('');
const osc = (h: string, f: number) => mezcla(h, 0, f), cla = (h: string, f: number) => mezcla(h, 255, f);

/** escena cambia el fondo y el encuadre: 0 pista, 1 terraza, 2 barra. */
export function pintar(g: CanvasRenderingContext2D, k: Look, t = 0, escena = 0) {
  const azar = (n: number) => { const x = Math.sin(n * 91.7 + k.a.charCodeAt(2) * 3 + escena * 17) * 9871.3; return x - Math.floor(x); };
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, osc(k.a, 0.62)); f.addColorStop(0.5, osc(k.b, 0.8)); f.addColorStop(1, osc(k.b, 0.55)); g.fillStyle = f; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'screen';
  if (escena !== 1) for (let i = 0; i < 6; i++) { // focos
    const x = W * (0.05 + i * 0.19), d = Math.sin(t * 0.7 + i * 1.7) * 90, l = g.createLinearGradient(0, -40, 0, 800); l.addColorStop(0, i % 2 ? k.a : k.b); l.addColorStop(1, 'transparent');
    g.globalAlpha = 0.34; g.fillStyle = l; g.beginPath(); g.moveTo(x - 6, -20); g.lineTo(x + 6, -20); g.lineTo(x + d + 130, 860); g.lineTo(x + d - 130, 860); g.fill();
  }
  g.filter = 'blur(7px)';
  for (let i = 0; i < 34; i++) { g.globalAlpha = 0.16 + 0.3 * azar(i + 3) * (0.7 + 0.3 * Math.sin(t * 2 + i)); g.fillStyle = [k.a, k.b, '#FFE2B8'][i % 3]; g.beginPath(); g.arc(azar(i) * W, azar(i + 50) * H * (escena === 1 ? 0.6 : 0.85), 8 + azar(i + 90) * (escena === 1 ? 20 : 34), 0, 7); g.fill(); }
  g.filter = 'none'; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (escena === 0) { // gente al fondo, desenfocada
    g.filter = 'blur(9px)'; g.fillStyle = osc(k.b, 0.86); for (let i = 0; i < 9; i++) { const x = i * 95 - 10 + azar(i + 7) * 40, y = 640 + azar(i + 21) * 120; g.beginPath(); g.arc(x, y, 44, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + 210, 78, 170, 0, 0, 7); g.fill(); } g.filter = 'none';
  }

  // La persona va en su propio lienzo para iluminarla con los colores del lugar.
  const c = lienzo(), p = c.getContext('2d')!, e = escena === 2 ? 0.92 : 1.06;
  p.translate(W / 2 + Math.sin(t * 1.1) * 5 + (escena === 1 ? 46 : 0), 430 + (escena === 2 ? 46 : 0)); p.scale(e, e);
  const camino = (d: string, col: string | CanvasGradient) => { p.fillStyle = col; p.fill(new Path2D(d)); };
  const linea = (d: string, col: string, w: number) => { p.strokeStyle = col; p.lineWidth = w; p.lineCap = 'round'; p.lineJoin = 'round'; p.stroke(new Path2D(d)); };
  const ps = osc(k.piel, 0.26), pelo2 = osc(k.pelo, 0.4), brillo = cla(k.pelo, 0.22), giro = (k.giro ?? 0) * (escena === 1 ? -1.6 : 1) + Math.sin(t * 0.9) * 0.012;
  const cabeza = (fn: () => void) => { p.save(); p.translate(0, 110); p.rotate(giro); p.translate(0, -110); fn(); p.restore(); };
  // Pelo de atrás
  cabeza(() => {
    if (k.estilo === 'largo') { camino('M-128-60C-150 60-150 230-176 400C-90 440 90 440 176 400C150 230 150 60 128-60C118-190-118-190-128-60Z', pelo2); }
    if (k.estilo === 'ondas') { camino('M-134-50C-176 40-140 110-184 190C-206 250-150 300-172 350C-90 400 90 400 172 350C150 300 206 250 184 190C140 110 176 40 134-50C120-196-120-196-134-50Z', pelo2); }
    if (k.estilo === 'melena') { camino('M-132-60C-156 40-150 110-140 172C-80 190 80 190 140 172C150 110 156 40 132-60C118-190-118-190-132-60Z', pelo2); }
    if (k.estilo === 'rizado') for (let i = 0; i < 30; i++) { const a = Math.PI * (0.86 + (i / 29) * 1.28), r = 128 + azar(i + 5) * 26, corto = k.aros ? 1 : 0.86; p.fillStyle = i % 2 ? pelo2 : k.pelo; p.beginPath(); p.arc(Math.cos(a) * r * corto, -44 + Math.sin(a) * r * corto, 44, 0, 7); p.fill(); }
    if (k.estilo === 'mono') { camino('M-8-262C58-268 78-206 44-178C20-160-36-160-56-180C-84-212-60-258-8-262Z', k.pelo); }
  });
  // Cuello y hombros
  const cuerpo = 'M-62 170C-60 214-96 226-170 246C-256 270-286 330-300 640L300 640C286 330 256 270 170 246C96 226 60 214 62 170Z';
  camino(cuerpo, k.piel); camino('M-60 122L60 122L62 214C40 250-40 250-62 214Z', ps);
  if (k.ropa === 'polera') { camino('M-96 224C-60 286 60 286 96 224C150 240 190 250 214 266C274 306 290 400 304 640L-304 640C-290 400-274 306-214 266C-190 250-150 240-96 224Z', k.tela); linea('M-96 224C-60 286 60 286 96 224', osc(k.tela, 0.25), 9); }
  if (k.ropa === 'camisa') { camino('M-84 214L0 330L84 214C150 236 196 250 218 268C276 308 292 400 306 640L-306 640C-292 400-276 308-218 268C-196 250-150 236-84 214Z', k.tela); camino('M-84 206L-108 262L-40 330L0 296Z', cla(k.tela, 0.25)); camino('M84 206L108 262L40 330L0 296Z', osc(k.tela, 0.1)); linea('M0 330L0 640', osc(k.tela, 0.22), 5); for (const y of [390, 470, 550]) { p.fillStyle = osc(k.tela, 0.35); p.beginPath(); p.arc(0, y, 6, 0, 7); p.fill(); } }
  if (k.ropa === 'tirantes') { camino('M-132 640C-150 470-150 400-138 344C-110 372-60 392 0 392C60 392 110 372 138 344C150 400 150 470 132 640Z', k.tela); linea('M-136 352C-130 300-120 262-104 230', k.tela, 15); linea('M136 352C130 300 120 262 104 230', k.tela, 15); linea('M-70 268C-40 280-26 282-8 280M70 268C40 280 26 282 8 280', ps, 6); }
  if (k.ropa === 'chaqueta') { camino('M-90 640L-60 250C-30 276 30 276 60 250L90 640Z', cla(k.tela, 0.86)); camino('M-78 214C-160 238-214 250-236 280C-286 340-300 440-312 640L-60 640C-64 480-74 360-96 262Z', k.tela); camino('M78 214C160 238 214 250 236 280C286 340 300 440 312 640L60 640C64 480 74 360 96 262Z', k.tela); camino('M-78 208L-122 296L-62 390C-72 320-84 270-78 208Z', cla(k.tela, 0.16)); camino('M78 208L122 296L62 390C72 320 84 270 78 208Z', cla(k.tela, 0.1)); }
  if (k.ropa === 'cuello') { camino('M-66 168C-30 190 30 190 66 168L76 236C150 244 200 254 222 274C280 316 292 410 306 640L-306 640C-292 410-280 316-222 274C-200 254-150 244-76 236Z', k.tela); linea('M-70 224C-30 246 30 246 70 224', cla(k.tela, 0.16), 5); }
  // Cara
  cabeza(() => {
    p.fillStyle = ps; for (const s of [-1, 1]) { p.beginPath(); p.ellipse(s * 112, 10, 17, 30, s * 0.15, 0, 7); p.fill(); }
    camino('M-112-60C-116 20-108 78-74 122C-46 156-22 168 0 168C22 168 46 156 74 122C108 78 116 20 112-60C104-156-104-156-112-60Z', k.piel);
    if (k.barba) { p.globalAlpha = 0.86; camino('M-111 10C-108 82-86 122-56 146C-30 168 30 168 56 146C86 122 108 82 111 10C96 44 84 58 58 62C30 50-30 50-58 62C-84 58-96 44-111 10Z', osc(k.pelo, 0.1)); p.globalAlpha = 1; }
    // mejillas y sombra de la nariz
    p.globalAlpha = 0.24; p.fillStyle = '#C2353F'; p.filter = 'blur(14px)'; for (const s of [-1, 1]) { p.beginPath(); p.ellipse(s * 66, 48, 26, 18, 0, 0, 7); p.fill(); } p.filter = 'none'; p.globalAlpha = 1;
    linea('M-4-18C-8 16-20 34-16 44C-10 52 8 52 16 44', osc(k.piel, 0.34), 5);
    for (const s of [-1, 1]) {
      camino(`M${s * 24} -6C${s * 36} -24 ${s * 64} -24 ${s * 78} -6C${s * 64} 8 ${s * 38} 8 ${s * 24} -6Z`, '#F6EEE8');
      p.fillStyle = '#2B1A14'; p.beginPath(); p.arc(s * 51 + 3, -8, 12.5, 0, 7); p.fill(); p.fillStyle = '#fff'; p.beginPath(); p.arc(s * 51 + 8, -13, 3.6, 0, 7); p.fill();
      linea(`M${s * 23} -6C${s * 36} -25 ${s * 64} -26 ${s * 80} -7`, '#1B100D', k.labio ? 7 : 5); if (k.labio) linea(`M${s * 78} -9L${s * 89} -18`, '#1B100D', 5);
      linea(`M${s * 20} -42C${s * 38} -56 ${s * 66} -56 ${s * 86} -40`, osc(k.pelo === '#BFB2FF' ? '#5B4A6B' : k.pelo, 0.15), k.labio ? 8 : 12);
    }
    const lab = k.labio ?? osc(k.piel, 0.38); // sonrisa
    camino('M-42 88C-26 82-10 80 0 85C10 80 26 82 42 88C30 116 14 124 0 124C-14 124-30 116-42 88Z', lab); camino('M-32 90C-14 95 14 95 32 90C22 106 12 109 0 109C-12 109-22 106-32 90Z', '#FFF6EF');
    if (k.lentes) { p.strokeStyle = '#17131C'; p.lineWidth = 7; for (const s of [-1, 1]) { p.beginPath(); p.roundRect(s * 52 - 38, -40, 76, 62, 26); p.stroke(); } linea('M-14-16C-6-22 6-22 14-16', '#17131C', 7); }
    if (k.aros) { p.strokeStyle = '#F5C96B'; p.lineWidth = 6; for (const s of [-1, 1]) { p.beginPath(); p.arc(s * 116, 62, 20, 0, 7); p.stroke(); } }
    // Pelo de adelante
    if (k.estilo === 'largo') { camino('M-10-150C-90-160-138-90-134 10C-130 90-138 170-150 260C-118 230-104 150-108 60C-108 0-96-60-10-112Z', k.pelo); camino('M-10-150C80-166 140-90 134 10C130 90 138 170 150 260C118 230 104 150 108 60C108 0 86-70-10-112Z', k.pelo); linea('M-20-134C-84-120-114-60-118 20M20-134C84-120 110-60 118 20', brillo, 6); }
    if (k.estilo === 'ondas') { camino('M30-156C-80-176-150-96-138 0C-150 60-118 90-140 150C-104 120-100 60-110 10C-100-50-40-96 30-112Z', k.pelo); camino('M30-156C110-150 150-80 138 0C150 60 118 90 140 150C104 120 100 60 110 10C106-50 80-90 30-112Z', k.pelo); linea('M10-136C-70-126-116-70-120-10M50-134C96-116 116-70 122-10', brillo, 7); }
    if (k.estilo === 'melena') { camino('M-134-20C-140 40-134 90-126 130C-106 110-104 40-108-30C-60-34 60-34 108-30C104 40 106 110 126 130C134 90 140 40 134-20C130-190-130-190-134-20Z', k.pelo); linea('M-84-126C-40-150 40-150 84-126', brillo, 8); for (const x of [-60, -20, 24, 62]) linea(`M${x}-108L${x * 1.08}-46`, osc(k.pelo, 0.16), 3); }
    if (k.estilo === 'mono') { camino('M-116-34C-118-120-70-168 0-168C70-168 118-120 116-34C96-88 60-108 0-110C-60-108-96-88-116-34Z', k.pelo); linea('M-60-132C-24-152 24-152 60-132', brillo, 6); }
    if (k.estilo === 'corto') { camino('M-118-20C-132-110-96-172-20-176C70-190 134-130 118-20C108-52 100-72 88-88C40-70-20-76-70-96C-92-80-106-56-118-20Z', k.pelo); linea('M-54-136C-10-160 50-156 82-126', brillo, 8); }
    if (k.estilo === 'fade') { p.globalAlpha = 0.75; camino('M-116-6C-122-80-104-130-70-150L70-150C104-130 122-80 116-6C108-40 100-62 90-78L-90-78C-100-62-108-40-116-6Z', osc(k.piel, 0.55)); p.globalAlpha = 1; camino('M-94-84C-110-140-70-186 0-186C74-186 112-140 94-84C50-98-50-98-94-84Z', k.pelo); linea('M-46-150C-14-164 24-164 50-150', brillo, 7); }
    if (k.estilo === 'rizado') for (let i = 0; i < 19; i++) { const a = Math.PI * (1.06 + (i / 18) * 0.88), r = 116 + azar(i + 30) * 14; p.fillStyle = i % 3 ? k.pelo : cla(k.pelo, 0.08); p.beginPath(); p.arc(Math.cos(a) * r, -26 + Math.sin(a) * r, 33, 0, 7); p.fill(); p.strokeStyle = brillo; p.globalAlpha = 0.5; p.lineWidth = 3; p.beginPath(); p.arc(Math.cos(a) * r, -26 + Math.sin(a) * r, 18, 3.6, 5.2); p.stroke(); p.globalAlpha = 1; }
  });
  // Luz: sombra general, un color por cada lado y más oscuridad hacia abajo.
  p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'source-atop';
  const luz = (x0: number, x1: number, col: string, modo: GlobalCompositeOperation, alfa: number) => { const l = g.createLinearGradient(x0, 0, x1, 0); l.addColorStop(0, col); l.addColorStop(1, 'rgba(0,0,0,0)'); const o = lienzo(), q = o.getContext('2d')!; q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = l; q.fillRect(0, 0, W, H); p.globalCompositeOperation = modo; p.globalAlpha = alfa; p.drawImage(o, 0, 0); p.globalAlpha = 1; };
  luz(W * 0.98, W * 0.4, osc(k.b, 0.5), 'multiply', 0.75); luz(W * 0.12, W * 0.52, k.a, 'soft-light', 0.95); luz(W * 0.14, W * 0.44, k.a, 'screen', 0.42); luz(W * 0.9, W * 0.66, k.b, 'screen', 0.62);
  p.globalCompositeOperation = 'source-atop'; const s = p.createLinearGradient(0, 520, 0, H); s.addColorStop(0, 'rgba(10,6,20,0)'); s.addColorStop(1, 'rgba(10,6,20,.72)'); p.fillStyle = s; p.fillRect(0, 0, W, H);
  g.save(); g.shadowColor = k.b; g.shadowBlur = 46; g.globalAlpha = 0.9; g.drawImage(c, 0, 0); g.restore(); g.drawImage(c, 0, 0);
  const v = g.createRadialGradient(W / 2, 430, 260, W / 2, 480, 720); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(6,3,14,.7)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
export const foto = (k: Look, escena = 0) => new Promise<Blob>((si) => { const c = lienzo(); pintar(c.getContext('2d')!, k, escena * 2.3, escena); c.toBlob((b) => si(b!), 'image/jpeg', 0.86); });

export function camaraDelEspejo() {
  const c = lienzo(), g = c.getContext('2d')!; let t = 0; pintar(g, LOOKS.yo);
  const s = c.captureStream(12), i = setInterval(() => { if (s.getTracks().every((p) => p.readyState === 'ended')) return clearInterval(i); pintar(g, LOOKS.yo, (t += 0.09)); }, 90);
  return s;
}
