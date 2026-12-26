/** Va poniendo los guiones mientras se escribe: 15-03-1998. */
export const mascara = (t: string) => { const n = t.replace(/\D/g, '').slice(0, 8); return [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('-'); };
