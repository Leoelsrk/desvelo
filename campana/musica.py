# Música y efectos originales, hechos con números: sin derechos de autor que pagar ni permisos que pedir. Uso: python3 musica.py salida.wav historia '{"dura":18,...}'
import sys, json, wave
import numpy as np
R = 44100; salida, cual, dat = sys.argv[1], sys.argv[2], json.loads(sys.argv[3]); DUR, G = dat['dura'], dat['golpe']; N = int(R * DUR); az = np.random.default_rng(7)
raiz = {'fila': 0, 'control': -2, 'match': 3, 'cumple': 5, 'acceso': 1}.get(cual, 2); nota = lambda n: 220 * 2 ** ((n + raiz) / 12)
ACORDES = [(0, 3, 7, 10), (-4, 0, 3, 7), (3, 7, 10, 14), (-2, 2, 5, 9)] if cual in ('fila', 'control') else [(-4, 0, 3, 7), (-2, 2, 5, 9), (0, 3, 7, 10), (3, 7, 10, 14)]
pistas = {k: np.zeros((N, 2)) for k in ('bat', 'bajo', 'arm', 'fx')}
def pon(p, t, s, v=1., pan=0.):
    i = int(t * R)
    if i >= N or i < 0: return
    s = s[:N - i]; pistas[p][i:i + len(s), 0] += s * v * (1 - max(0, pan)); pistas[p][i:i + len(s), 1] += s * v * (1 + min(0, pan))
T = lambda d: np.arange(int(R * d)) / R
def pasa(x, lo, hi): F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / R); F *= 1 / (1 + (np.maximum(f, 1) / hi) ** 4) * (1 - 1 / (1 + (np.maximum(f, 1) / lo) ** 4)); return np.fft.irfft(F, len(x))
t = T(.34); bombo = np.sin(2 * np.pi * (48 * t + 95 * (1 - np.exp(-t * 32)) / 32)) * np.exp(-t * 9) + .25 * np.exp(-t * 400)
t = T(.22); palma = pasa(az.normal(size=len(t)), 900, 5200) * (np.exp(-t * 24) + .7 * np.exp(-((t - .012) % .013) * 260) * (t < .036)); palma /= abs(palma).max()
t = T(.07); platillo = pasa(az.normal(size=len(t)), 6500, 15000) * np.exp(-t * 70); platillo /= abs(platillo).max(); t = T(.22); abierto = pasa(az.normal(size=len(t)), 6000, 14000) * np.exp(-t * 17); abierto /= abs(abierto).max()
def teclado(f, d): t = T(d); return sum(np.sin(2 * np.pi * f * h * t + 1.6 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 9)) / h ** 1.6 for h in (1, 2, 3)) * np.exp(-t * 4.2) * np.minimum(1, t * 300)
def grave(f, d): t = T(d); return np.tanh(1.7 * (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t))) * np.minimum(1, t * 200) * np.minimum(1, (d - t) * 60)
CORTE = DUR - 2.75  # el acorde final suena 0,75 s antes de terminar
for b in np.arange(0, DUR, .5):
    lleno, fin = b >= G - .01 and not any(x <= b < y for x, y in dat.get('pausas', [])), b >= CORTE + 2
    ac = ACORDES[int(b // 2) % 4]
    if fin: continue
    if lleno: pon('bat', b, bombo, .95); pon('bat', b + .25, abierto, .2, .2)
    elif b % 1 == 0: pon('bat', b, bombo, .3)
    if lleno and b % 1 == .5: pon('bat', b, palma, .42)
    for k in range(2 if not lleno else 4): pon('bat', b + k * (.25 if not lleno else .125), platillo, (.07 if not lleno else .13) * (1 if k % 2 else .7), -.3)
    if lleno:
        for d, l in ((.25, .13), (.375, .11)): pon('bajo', b + d, grave(nota(ac[0]) / 4, l), .42)
    # teclado sincopado: más suave antes del cambio
    for q in ((.0, .375) if b % 1 == 0 else (.25,)):
        for i, n in enumerate(ac): pon('arm', b + q, teclado(nota(n), .5), (.085 if lleno else .06), (i - 1.5) * .25)
mel = [12, 15, 19, 15, 22, 19, 15, 10] if cual in ('fila', 'control') else [19, 22, 24, 22, 19, 15, 17, 19]
for i, b in enumerate(np.arange(G, CORTE + 1.6, .25)):
    if (i * 5) % 8 in (0, 1, 3, 6): pon('arm', b, teclado(nota(mel[i % 8]) * 1, .4), .085, .35 if i % 2 else -.35)
for i, n in enumerate((0, 3, 7, 12, 19)): pon('arm', CORTE + 2 + i * .035, teclado(nota(n - 12 if i == 0 else n), .74), .15)
pon('bat', CORTE + 2, bombo, .9)
t = T(1.2); sube = pasa(az.normal(size=len(t)), 1500, 9000) * (t / 1.2) ** 2.5; pon('fx', G - 1.2, sube / abs(sube).max(), .16)
for c in dat['brochazos']: t = T(.5); r = pasa(az.normal(size=len(t)), 500, 4200) * np.sin(np.pi * t / .5) ** 2; pon('fx', c - .25, r / abs(r).max(), .3)
for i, c in enumerate(dat['pops']): t = T(.09); pon('fx', c, np.sin(2 * np.pi * (420 + i % 3 * 90) * t * (1 + 5 * t)) * np.exp(-t * 38), .3, .2 if i % 2 else -.2)
tt = np.arange(N) / R; baja = np.where((tt >= G) & (tt < CORTE + 2), 1 - .55 * np.exp(-(tt % .5) * 9), 1)[:, None]
m = pistas['bat'] + pistas['bajo'] * baja + pistas['arm'] * baja + pistas['fx']; eco = np.zeros_like(m); k = int(.375 * R); eco[k:] = pistas['arm'][:-k, ::-1] * .28; m = np.tanh((m + eco) * 1.15); m *= .7 / abs(m).max(); m[-int(.25 * R):] *= np.linspace(1, 0, int(.25 * R))[:, None]
with wave.open(salida, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((m * 32767).astype('<i2').tobytes())
print(f'{cual}: antes {np.sqrt((m[:int(G*R)]**2).mean()):.3f}, después {np.sqrt((m[int(G*R):int((CORTE+2)*R)]**2).mean()):.3f}, máximo {abs(m).max():.2f}')
