"use client";
import Link from "next/link";
import { SalesChart } from "@/components/sales-chart";
import { Empty, LevelTag } from "@/components/ui";
import { fillScale, receiveShipment, requestShipment } from "@/lib/actions";
import { ago, show, useQuery, won } from "@/lib/hooks";
import { lowScales, movements, products, salesByDay, shipments } from "@/lib/queries";
import { levelOf } from "@/lib/types";

const KIND = { sale: "판매", in: "입고", adjust: "조정" };

export default function Today() {
  const low = useQuery(lowScales);
  const sent = useQuery(() => shipments().filter((s) => s.status === "sent"));
  const days = useQuery(() => salesByDay(14));
  const recent = useQuery(() => movements(8));
  const soon = useQuery(() => products().filter((p) => p.daysLeft !== null && p.daysLeft < 4).sort((a, b) => a.daysLeft! - b.daysLeft!).slice(0, 6));
  const today = days.at(-1)!;
  return (
    <>
      <h1 className="title">{low.length ? `지금 ${low.length}칸이 비어갑니다` : "매대가 모두 채워져 있습니다"}</h1>
      <p className="mt-2 text-dim">오늘 {today.qty}개를 팔아 매출 {won(today.amount)}입니다.</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-6">
          <section className="panel">
            <h2 className="subtitle border-b border-line px-5 py-3.5">채워야 할 칸</h2>
            {low.length === 0 && <Empty>부족한 칸이 없습니다. 위의 모의 영업을 누르면 가상의 손님이 상품을 사 갑니다.</Empty>}
            <ul>{low.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-3.5 last:border-0">
                <span className="h-8 w-2 shrink-0 rounded-sm" style={{ background: s.tint! }} />
                <div className="min-w-0 flex-1"><p className="flex items-center gap-2 font-semibold">{s.productName}<LevelTag level={levelOf(s)} /></p>
                  <p className="text-sm text-dim">{s.shelfName}, {s.capacity}개 중 {s.qty}개 남음. 창고 {s.stock}개</p></div>
                {s.stock > 0 ? <button className="btn-main" onClick={() => show(fillScale(s.id))}>창고에서 채우기</button>
                  : s.open ? <span className="text-sm font-semibold text-dim">입고 진행 중</span>
                    : <button className="btn-line" onClick={() => show(requestShipment(s.productCode!, s.capacity))}>입고 요청</button>}
              </li>))}</ul>
          </section>
          <section className="panel px-5 py-4"><h2 className="subtitle mb-4">최근 14일 판매 수량</h2><SalesChart data={days} /></section>
        </div>
        <div className="space-y-6">
          <section className="panel">
            <h2 className="subtitle border-b border-line px-5 py-3.5">도착할 상품</h2>
            {sent.length === 0 && <Empty>오고 있는 상품이 없습니다.</Empty>}
            <ul>{sent.map((s) => (
              <li key={s.id} className="flex items-center gap-3 border-b border-line px-5 py-3.5 last:border-0">
                <div className="min-w-0 flex-1"><p className="font-semibold">{s.productName} {s.qty}개</p><p className="text-sm text-dim">{s.supplierName}, {ago(s.updatedAt)} 출발</p></div>
                <button className="btn-main" onClick={() => show(receiveShipment(s.id))}>입고 확인</button>
              </li>))}</ul>
          </section>
          <section className="panel">
            <h2 className="subtitle border-b border-line px-5 py-3.5">곧 떨어질 상품</h2>
            {soon.length === 0 && <Empty>나흘 안에 떨어질 상품이 없습니다.</Empty>}
            <ul>{soon.map((p) => (
              <li key={p.code} className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-2.5 last:border-0">
                <span className="font-semibold">{p.name}</span><span className="text-sm text-dim tabular-nums">{p.stock + p.onShelf}개, 하루 {p.perDay.toFixed(1)}개 판매</span>
                <b className="tabular-nums">{p.daysLeft! < 1 ? "하루 안" : `약 ${Math.floor(p.daysLeft!)}일`}</b>
              </li>))}</ul>
            <p className="border-t border-line px-5 py-2.5 text-sm text-dim">매대와 창고 재고를 지난 7일 평균 판매량으로 나눈 값입니다.</p>
          </section>
          <section className="panel">
            <h2 className="subtitle border-b border-line px-5 py-3.5">방금 있었던 일</h2>
            <ul className="py-2">{recent.map((m) => (
              <li key={m.id} className="flex gap-3 px-5 py-1.5"><span className="w-9 shrink-0 text-dim">{KIND[m.kind]}</span><span className="flex-1">{m.productName}</span>
                <span className="tabular-nums">{m.kind === "sale" ? -m.qty : `${m.qty > 0 ? "+" : ""}${m.qty}`}</span><span className="w-20 text-right text-sm text-dim">{ago(m.at)}</span></li>))}</ul>
          </section>
        </div>
      </div>
      <p className="mt-8 text-sm text-dim">농가에서 보는 화면은 <Link className="font-semibold text-egg underline" href="/farm/">농가 화면</Link>에서 확인할 수 있습니다.</p>
    </>
  );
}
