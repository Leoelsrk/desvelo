import { createElement, CSSProperties, ReactNode } from 'react';
type P = Record<string, unknown> & { children?: ReactNode };
export default function Svg({ style, ...p }: P) { return <svg style={{ flexShrink: 0, display: 'block', ...(style as CSSProperties) }} aria-hidden="true" {...p} />; }
const nodo = (n: string) => (p: P) => createElement(n, p);
export const Path = nodo('path'), Circle = nodo('circle'), Ellipse = nodo('ellipse'), Rect = nodo('rect'), G = nodo('g'), Defs = nodo('defs'), LinearGradient = nodo('linearGradient'), Stop = nodo('stop');
