import type { Metadata } from 'next';
import Portal from '@/componentes/Portal';

export const metadata: Metadata = { title: 'Desvelo, puerta' };
export default function Pagina() { return <Portal puesto="recepcion" />; }
