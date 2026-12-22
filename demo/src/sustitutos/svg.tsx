import type { SVGProps } from 'react';
export default function Svg(p: SVGProps<SVGSVGElement>) { return <svg style={{ flexShrink: 0 }} aria-hidden="true" {...p} />; }
export const Path = (p: SVGProps<SVGPathElement>) => <path {...p} />;
