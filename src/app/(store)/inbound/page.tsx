"use client";
import { useState } from "react";
import { ConfirmButton, Empty, Field, Sheet, StatusTag } from "@/components/ui";
import { cancelShipment, receiveShipment, requestShipment } from "@/lib/actions";
import { ago, show, useQuery } from "@/lib/hooks";
import { products, shipments } from "@/lib/queries";
import type { ShipmentStatus } from "@/lib/types";

const TABS: { label: string; has: ShipmentStatus[] }[] = [{ label: "진행 중", has: ["requested", "sent"] }, { label: "완료", has: ["received"] }, { label: "취소", has: ["cancelled"] }];

export default function Inbound() {
  const all = useQuery(() => shipments());
  const items = useQuery(products);
  const [tab, setTab] = useState(0);
  const [adding, setAdding] = useState(false);
  const rows = all.filter((s) => TABS[tab]!.has.includes(s.status));
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="title">입고</h1><p className="mt-2 text-dim">입고를 확인하면 창고에 더해지고 매대가 적정재고까지 채워집니다.</p></div>
        <button className="btn-main" onClick={() => setAdding(true)}>입고 요청</button></div>
      <div className="mt-6 flex gap-1" role="group" aria-label="입고 상태">{TABS.map((t, i) => (
        <button key={t.label} aria-pressed={tab === i} onClick={() => setTab(i)} className={`min-h-11 rounded-t px-4 font-semibold ${tab === i ? "border-x border-t border-line bg-white" : "text-dim hover:text-ink"}`}>{t.label} {all.filter((s) => t.has.includes(s.status)).length}</button>))}</div>
      <section className="panel">
        {rows.length === 0 && <Empty>{tab === 0 ? "진행 중인 입고가 없습니다. 상품이 부족해지면 자동으로 요청됩니다." : "내역이 없습니다."}</Empty>}
        <ul>{rows.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-4 last:border-0">
            <div className="min-w-48 flex-1"><p className="flex flex-wrap items-center gap-2 font-semibold">{s.productName} {s.qty}개 <StatusTag status={s.status} /></p>
              <p className="text-sm text-dim">{s.supplierName}, {ago(s.createdAt)} {s.auto ? "저울이 자동 요청" : "직접 등록"}</p></div>
            {s.status === "sent" && <button className="btn-main" onClick={() => show(receiveShipment(s.id))}>입고 확인</button>}
            {TABS[0]!.has.includes(s.status) && <ConfirmButton confirm="정말 취소" onConfirm={() => show(cancelShipment(s.id))}>취소</ConfirmButton>}
          </li>))}</ul>
      </section>
      {adding && <Sheet title="입고 요청" onClose={() => setAdding(false)}>
        <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); if (await show(requestShipment(String(fd.get("code")), Number(fd.get("qty"))))) setAdding(false); }}>
          <Field label="상품"><select name="code" className="field">{items.map((p) => <option key={p.code} value={p.code}>{p.name} ({p.supplierName})</option>)}</select></Field>
          <Field label="수량"><input name="qty" type="number" min="1" defaultValue={40} className="field" required /></Field>
          <button className="btn-main w-full">입고 요청</button>
        </form></Sheet>}
    </>
  );
}
