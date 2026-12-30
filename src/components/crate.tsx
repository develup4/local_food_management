import type { Shape } from "@/lib/types";

const COLS = 7, ROWS = 4, N = COLS * ROWS;
const jitter = (i: number, k: number) => (((i * 73 + k * 37) % 11) / 11 - 0.5);

function Crop({ shape, x, y, i, tint }: { shape: Shape; x: number; y: number; i: number; tint: string }) {
  const turn = jitter(i, 3) * 40;
  const p = { fill: tint, stroke: "rgb(42 26 53 / .28)", strokeWidth: 0.8 };
  switch (shape) {
    case "leaf": return (
      <g transform={`translate(${x} ${y}) rotate(${turn - 10})`}>
        <path d="M0 11C-11 6-11-8 0-12C11-8 11 6 0 11Z" {...p} /><path d="M0 9V-8" stroke="rgb(255 255 255 / .45)" strokeWidth="1.2" />
      </g>);
    case "long": return <rect x={x - 12} y={y - 5} width="24" height="10" rx="5" transform={`rotate(${turn} ${x} ${y})`} {...p} />;
    case "bottle": return (
      <g transform={`translate(${x} ${y})`}><rect x="-7" y="-7" width="14" height="18" rx="2.5" {...p} fill="#fff" /><rect x="-7" y="-1" width="14" height="7" fill={tint} /><rect x="-4" y="-12" width="8" height="5" rx="1" {...p} /></g>);
    case "sack": return (
      <g transform={`translate(${x} ${y})`}><rect x="-10" y="-9" width="20" height="20" rx="4" {...p} /><rect x="-6" y="-3" width="12" height="7" fill="rgb(255 255 255 / .75)" /></g>);
    default: return (
      <g><circle cx={x} cy={y} r="10" {...p} /><circle cx={x - 3.5} cy={y - 3.5} r="2.4" fill="rgb(255 255 255 / .45)" /></g>);
  }
}

/** 상자에 담긴 상품 수가 곧 저울의 잔량이다. 점선은 안전재고량. */
export function Crate({ level, safe, tint, shape }: { level: number; safe: number; tint: string | null; shape: Shape | null }) {
  const count = level <= 0 ? 0 : Math.max(1, Math.round((Math.min(level, 100) / 100) * N));
  const safeY = 98 - (safe / 100) * 80;
  return (
    <svg viewBox="0 0 160 112" className="block w-full" aria-hidden>
      <rect x="4" y="8" width="152" height="100" rx="3" fill="#8a6235" />
      <rect x="9" y="8" width="142" height="96" fill="#5e4020" />
      {tint && shape && Array.from({ length: N }, (_, i) => {
        const row = Math.floor(i / COLS), col = i % COLS;
        const x = 20 + col * 20 + (row % 2 ? 5 : -2) + jitter(i, 1) * 4, y = 92 - row * 20 + jitter(i, 2) * 4;
        const on = i < count;
        return <g key={i} className="crop" style={{ opacity: on ? 1 : 0, transform: on ? "none" : "scale(.4)" }}><Crop shape={shape} x={x} y={y} i={i} tint={tint} /></g>;
      })}
      {tint && <g><line x1="9" x2="151" y1={safeY} y2={safeY} stroke="#fff" strokeWidth="1.6" strokeDasharray="5 4" /></g>}
      <path d="M2 96H158V110H2Z" fill="#d6ad75" /><path d="M2 96H158" stroke="#b98c50" strokeWidth="1.5" />
      <path d="M0 4H10V112H0ZM150 4H160V112H150Z" fill="#c79a5e" />
    </svg>
  );
}
