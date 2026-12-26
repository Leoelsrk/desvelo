const T = {
  chispa: 'M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9zM19 16v4M17 18h4',
  lista: 'M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2', turno: 'M4 5h16v15H4zM4 9.5h16M8 3v4M16 3v4M12 12.5v3l2 1', camion: 'M3 6h11v10H3zM14 9.5h4l3 3.5v3h-7M7 19a1.8 1.8 0 1 0 0-3.6A1.8 1.8 0 0 0 7 19zM17 19a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z', nota: 'M9 18V6l11-2v12M6.5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM17.5 18.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  lugares: 'M3 21V9l6-4v16M9 21V11l6-3v13M15 21v-9h6v9M3 21h18M6 12h.01M6 16h.01M12 14h.01M12 17.5h.01M18 15.5h.01',
  lienzo: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z', antifaz: 'M3 8.5c3-1.8 6-1.8 9 .3 3-2.1 6-2.1 9-.3 0 5-1.8 7.5-4.8 7.5-2.2 0-3-1.8-4.2-3-1.2 1.2-2 3-4.2 3C4.800 16 3 13.5 3 8.5zM6.800 11.500h2.400M14.800 11.500h2.400', sobre: 'M3 6h18v12H3zM3 7l9 7 9-7', papel: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h4',
  mesa: 'M3 9h18M5 9c0-2 3-3.5 7-3.5S19 7 19 9M12 9v10M8 19h8',
  enchufe: 'M9 3v5M15 3v5M6.5 8h11v3.5a5.5 5.5 0 0 1-11 0zM12 17v4',
  boleto: 'M4 7h16v3.5a1.5 1.5 0 0 0 0 3V17H4v-3.5a1.5 1.5 0 0 0 0-3V7zM14 7v2M14 11v2M14 15v2', instagram: 'M8 3.5h8A4.5 4.5 0 0 1 20.5 8v8a4.5 4.5 0 0 1-4.5 4.5H8A4.5 4.5 0 0 1 3.5 16V8A4.5 4.5 0 0 1 8 3.5zM12 15.8a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6zM17 7h.01', llave: 'M8 15.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12.5 11H21v3.5M17 11v3', huella: 'M12 11v3c0 2.4-.6 4.6-1.7 6.5M8.2 18.5c.6-1.4.8-2.9.8-4.5v-3a3 3 0 0 1 6 0v2.5c0 2.4-.4 4.7-1.2 6.8M5.6 16c.3-.7.4-1.4.4-2.2V11a6 6 0 0 1 9.5-4.9M18 10.5v3c0 1.7-.2 3.4-.6 5M4 7.5A9.5 9.5 0 0 1 17 3.2M20 7a9.3 9.3 0 0 1 1.2 4',
  tablero: 'M4 13a8 8 0 1 1 16 0M12 13l4-4M4 13v5h16v-5', puerta: 'M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M3 21h18M14 12h.01', barra: 'M4 4h16l-8 9-8-9zM12 13v7M8 20h8M7 7.5h10', venta: 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2V3zM9 8h6M9 12h6',
  pausa: 'M9 5v14M15 5v14', escudo: 'M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6l8-3zM12 8v5M12 16h.01', ojo: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', caja: 'M3 7h18v12H3zM3 11h18M7 15h4',
  subida: 'M4 19V5M4 19h16M8 15l4-5 3 3 5-7', vuelta: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', luna: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5zM17 2.5v4M15 4.5h4', carta: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4zM9 9h6M9 13h6', cajas: 'M3 8l9-5 9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8',
  promo: 'M4 10v4h4l8 5V5l-8 5H4zM19.5 9.5a4 4 0 0 1 0 5', corazon: 'M12 20s-7-4.3-8.8-8.6C1.9 8 4 5 7.2 5c2 0 3.6 1 4.8 2.7C13.2 6 14.8 5 16.8 5 20 5 22.1 8 20.8 11.4 19 15.7 12 20 12 20z', qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 20h2',
  equipo: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.6c2.1.8 3.5 2.7 3.5 5.4', local: 'M4 10l1.5-6h13L20 10M4 10v10h16V10M4 10h16M10 20v-5h4v5', espejo: 'M7 3h10v18H7zM10 7l4-2M10 11l4-2', menu: 'M4 7h16M4 12h16M4 17h16', camara: 'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
};
export type NombreIcono = keyof typeof T;
export const Icono = ({ n, s = 21 }: { n: NombreIcono; s?: number }) => <svg className="icono" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={T[n]} /></svg>;
/** Con marca propia se ve la del cliente, y Desvelo queda abajo en chico. */
export const Marca = ({ corta, de }: { corta?: boolean; de?: { nombre?: string; logo?: string } }) => <div className="marca">
  {/* eslint-disable-next-line @next/next/no-img-element */}
  {de?.logo ? <img src={de.logo} alt="" /> : <Icono n="luna" s={28} />}{corta ? <span className="nombre">{de?.nombre || 'Desvelo'}</span> : <span>{de?.nombre || 'Desvelo'} <small>{de?.nombre ? 'con Desvelo' : 'para el local'}</small></span>}</div>;
