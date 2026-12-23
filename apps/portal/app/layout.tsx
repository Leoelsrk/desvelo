import '@fontsource-variable/inter';
import '@fontsource-variable/bricolage-grotesque';
import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = { title: 'Desvelo para el local', description: 'Administración, puerta y barra', robots: { index: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#1B1429' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="es"><body>{children}</body></html>;
}
