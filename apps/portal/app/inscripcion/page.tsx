import type { Metadata } from 'next';
import Inscripcion from '@/componentes/Inscripcion';

export const metadata: Metadata = { title: 'Desvelo, activa tu acceso', robots: { index: false }, referrer: 'no-referrer' };
export default function Pagina() { return <Inscripcion />; }
