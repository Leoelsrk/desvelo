/** Un código al azar, sin letras que se confundan. */
export const azar = () => { const l = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => l[b % l.length]).join(''); };
