// En el teléfono cada fila de una tabla se ve como una tarjeta. Para eso cada celda necesita saber el nombre de su columna.
const poner = (t: Element) => { const n = [...t.querySelectorAll('thead th')].map((x) => x.textContent?.trim() ?? ''); if (n.length) for (const f of t.querySelectorAll('tbody tr')) [...f.children].forEach((c, i) => { if (c.getAttribute('data-t') !== (n[i] ?? '')) c.setAttribute('data-t', n[i] ?? ''); }); };
/** Se usa como `ref` del marco: anota las tablas que haya y las que vayan apareciendo. */
export function etiquetar(caja: HTMLElement | null) {
  if (!caja) return; const todas = () => caja.querySelectorAll('.tabla table').forEach(poner); todas();
  let pide = 0; const o = new MutationObserver(() => { pide ||= requestAnimationFrame(() => { pide = 0; todas(); }); }); o.observe(caja, { childList: true, subtree: true, characterData: true }); return () => { o.disconnect(); cancelAnimationFrame(pide); };
}
