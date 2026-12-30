"use client";
import { useEffect, useRef, useState } from "react";
import { won } from "@/lib/hooks";

interface Day { day: number; qty: number; amount: number }
const label = (t: number) => new Date(t).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric", weekday: "short" });

export function SalesChart({ data }: { data: Day[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(560);
  // 화면 폭에 맞춰 그려 글자 크기를 일정하게 유지한다
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => { if (e) setW(Math.max(240, Math.round(e.contentRect.width) - 36)); });
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  const H = 190, base = 160, top = 14, slot = W / data.length, bw = Math.min(20, Math.floor(slot * 0.62));
  const raw = Math.max(...data.map((d) => d.qty), 1);
  const step = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((s) => raw / s <= 4) ?? 10_000;
  const max = Math.ceil(raw / step) * step;
  const y = (v: number) => base - (v / max) * (base - top);
  const h = hover === null ? null : data[hover]!;
  return (
    <figure>
      <div className="relative" ref={box}>
        <svg viewBox={`-34 0 ${W + 36} ${H}`} className="block w-full" role="img" aria-label="최근 14일 판매 수량 막대그래프" onPointerLeave={() => setHover(null)}>
          {Array.from({ length: max / step + 1 }, (_, i) => i * step).map((t) => (
            <g key={t}><line x1="0" x2={W} y1={y(t)} y2={y(t)} stroke="#d3d8e0" strokeWidth="1" />
              <text x="-7" y={y(t) + 4} textAnchor="end" fontSize="12" fill="#645a6e">{t}</text></g>))}
          {data.map((d, i) => {
            const x = i * slot + slot / 2 - bw / 2, yy = y(d.qty), r = Math.min(4, base - yy);
            return (
              <g key={d.day} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
                <rect x={i * slot} y="0" width={slot} height={H} fill="transparent" />
                {d.qty > 0 && <path d={`M${x} ${base}V${yy + r}q0-${r} ${r}-${r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${base}Z`} fill={hover === i ? "#371849" : "#7a4a99"} />}
                {(i % 3 === 1 || i === data.length - 1) && <text x={i === data.length - 1 ? W : i * slot + slot / 2} y={H - 8} textAnchor={i === data.length - 1 ? "end" : "middle"} fontSize="12" fill="#645a6e">
                  {i === data.length - 1 ? "오늘" : `${new Date(d.day).getMonth() + 1}/${new Date(d.day).getDate()}`}</text>}
              </g>);
          })}
        </svg>
        {h && hover !== null && (
          <div className="pointer-events-none absolute top-0 z-10 rounded bg-ink px-3 py-2 text-sm whitespace-nowrap text-white"
            style={{ left: `${((34 + (hover + .5) * slot) / (W + 36)) * 100}%`, transform: `translateX(${hover > 9 ? -100 : hover < 4 ? 0 : -50}%)` }}>
            <b>{label(h.day)}</b><br />{h.qty}개, {won(h.amount)}
          </div>)}
      </div>
      <details className="mt-2 text-sm">
        <summary className="text-dim">표로 보기</summary>
        <table className="mt-2 w-full tabular-nums"><thead><tr className="border-b border-line text-left"><th className="py-1">날짜</th><th className="text-right">수량</th><th className="text-right">매출</th></tr></thead>
          <tbody>{data.toReversed().map((d) => <tr key={d.day} className="border-b border-line"><td className="py-1">{label(d.day)}</td><td className="text-right">{d.qty}개</td><td className="text-right">{won(d.amount)}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
}
