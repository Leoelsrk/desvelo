// Personas dibujadas para la demo: nadie real. También hacen de cámara del espejo, que en una página como esta no se puede abrir.
export type Look = { piel: string; pelo: string; largo: boolean; ropa: string; abajo: string; luz: string };
export const LOOKS: Record<string, Look> = {
  Cami: { piel: '#D9A07A', pelo: '#2B1A17', largo: true, ropa: '#FF7A7A', abajo: '#22304F', luz: '#7B4BD1' }, Diego: { piel: '#C58B63', pelo: '#1C1614', largo: false, ropa: '#E9E3D2', abajo: '#2B2B33', luz: '#1F6F8B' },
  Fran: { piel: '#EBC0A0', pelo: '#9A4B2A', largo: true, ropa: '#7CE0B5', abajo: '#1B1A22', luz: '#B03A6E' }, Javi: { piel: '#B97F58', pelo: '#3A2A20', largo: false, ropa: '#3E63D8', abajo: '#3B3530', luz: '#C2702E' },
  Vale: { piel: '#E3B08C', pelo: '#C4B5FD', largo: true, ropa: '#1E1B26', abajo: '#5B3FD9', luz: '#2C8C74' }, yo: { piel: '#D3996F', pelo: '#241A16', largo: false, ropa: '#C4B5FD', abajo: '#23202E', luz: '#5B3FD9' },
};
export function pintar(g: CanvasRenderingContext2D, k: Look, t = 0) {
  const W = 540, H = 960, x = 270 + Math.sin(t * 1.3) * 6; g.clearRect(0, 0, W, H);
  const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#15101F'); f.addColorStop(0.6, k.luz); f.addColorStop(1, '#0E0B16'); g.fillStyle = f; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { g.globalAlpha = 0.12 + 0.1 * Math.abs(Math.sin(t + i)); g.fillStyle = i % 3 ? '#fff' : '#FF7A7A'; g.beginPath(); g.arc((i * 137) % W, (i * 71) % 620, 10 + (i % 5) * 9, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, 925, 130, 18, 0, 0, 7); g.fill();
  const caja = (a: number, b: number, c: number, d: number, r: number, col: string) => { g.fillStyle = col; g.beginPath(); g.roundRect(a, b, c, d, r); g.fill(); };
  if (k.largo) caja(x - 78, 250, 156, 250, 74, k.pelo);
  caja(x - 72, 640, 64, 280, 26, k.abajo); caja(x + 8, 640, 64, 280, 26, k.abajo); caja(x - 82, 900, 78, 28, 14, '#F4F1FA'); caja(x + 4, 900, 78, 28, 14, '#F4F1FA');
  g.lineCap = 'round'; g.lineWidth = 42; g.strokeStyle = k.ropa; g.beginPath(); g.moveTo(x - 88, 480); g.quadraticCurveTo(x - 150, 580, x - 108, 670); g.moveTo(x + 88, 480); g.quadraticCurveTo(x + 150, 580, x + 104, 640); g.stroke();
  g.fillStyle = k.piel; for (const [a, b] of [[x - 106, 690], [x + 98, 656]]) { g.beginPath(); g.arc(a, b, 21, 0, 7); g.fill(); }
  caja(x - 24, 400, 48, 70, 20, k.piel); caja(x - 108, 445, 216, 235, 52, k.ropa); g.fillStyle = k.piel; g.beginPath(); g.ellipse(x, 448, 34, 24, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(x, 335, 62, 78, 0, 0, 7); g.fill();
  g.fillStyle = k.pelo; g.beginPath(); g.ellipse(x, 292, 70, 50, 0, Math.PI, 0); g.quadraticCurveTo(x + 66, 318, x + 52, 322); g.quadraticCurveTo(x + 20, 282, x - 50, 312); g.quadraticCurveTo(x - 68, 316, x - 70, 292); g.fill();
  g.fillStyle = '#1A1218'; for (const s of [-24, 24]) { g.beginPath(); g.ellipse(x + s, 340, 6, 8, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#7A3B34'; g.lineWidth = 5; g.beginPath(); g.arc(x, 362, 20, 0.35, Math.PI - 0.35); g.stroke();
}
export const lienzo = () => { const c = document.createElement('canvas'); c.width = 540; c.height = 960; return c; };
export const foto = (k: Look) => new Promise<Blob>((si) => { const c = lienzo(); pintar(c.getContext('2d')!, k); c.toBlob((b) => si(b!), 'image/jpeg', 0.85); });

export function camaraDelEspejo() {
  const c = lienzo(), g = c.getContext('2d')!; let t = 0; pintar(g, LOOKS.yo);
  const s = c.captureStream(20), i = setInterval(() => { if (s.getTracks().every((p) => p.readyState === 'ended')) return clearInterval(i); pintar(g, LOOKS.yo, (t += 0.06)); }, 50);
  return s;
}
