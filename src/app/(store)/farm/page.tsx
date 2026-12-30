"use client";
import { useState } from "react";
import { Empty, StatusTag } from "@/components/ui";
import { sendShipment } from "@/lib/actions";
import { ago, show, useQuery } from "@/lib/hooks";
import { products, shipments, suppliers } from "@/lib/queries";

export default function Farm() {
  const farms = useQuery(suppliers);
  const [picked, setPicked] = useState("");
  const id = farms.some((f) => f.id === picked) ? picked : farms[0]?.id ?? "";
  const items = useQuery(() => products().filter((p) => p.supplierId === id), [id]);
  const ships = useQuery(() => shipments(id), [id]);
  const asked = ships.filter((s) => s.status === "requested");
  const send = (e: React.FormEvent<HTMLFormElement>, code: string, ship?: number) => { e.preventDefault(); show(sendShipment(code, Number(new FormData(e.currentTarget).get("qty")), ship)); };
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="title">{asked.length ? `매장에서 ${asked.length}가지를 찾습니다` : "들어온 요청이 없습니다"}</h1><p className="mt-2 text-dim">농가에서 보는 화면입니다. 다른 탭에 매대를 띄워 두면 서로 바로 반영됩니다.</p></div>
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">농가</span><select className="field min-w-44" value={id} onChange={(e) => setPicked(e.target.value)}>{farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
      </div>
      {asked.length > 0 && <section className="mt-6 grid gap-3 md:grid-cols-2">{asked.map((s) => (
        <form key={s.id} onSubmit={(e) => send(e, s.productCode, s.id)} className="border-l-8 border-corn bg-white p-5">
          <p className="font-sign text-2xl">{s.productName}</p><p className="text-sm text-dim">{ago(s.createdAt)} {s.auto ? "저울이 자동으로 요청했습니다" : "매장에서 요청했습니다"}</p>
          <div className="mt-4 flex gap-2"><input name="qty" type="number" min="1" defaultValue={s.qty} aria-label={`${s.productName} 보낼 수량`} className="field w-28" /><button className="btn-main flex-1">보냈어요</button></div>
        </form>))}</section>}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <section className="panel"><h2 className="subtitle border-b border-line px-5 py-3.5">내 상품</h2>
          {items.length === 0 && <Empty>매장에 등록된 상품이 없습니다.</Empty>}
          <ul>{items.map((p) => { const open = ships.some((s) => s.productCode === p.code && (s.status === "requested" || s.status === "sent")); return (
            <li key={p.code} className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3 last:border-0">
              <span className="h-9 w-2 rounded-sm" style={{ background: p.tint }} /><div className="min-w-36 flex-1"><p className="font-semibold">{p.name}</p><p className="text-sm text-dim">매장에 {p.stock + p.onShelf}개, 하루 {p.perDay.toFixed(1)}개 판매</p></div>
              {open ? <span className="text-sm text-dim">진행 중</span> : <form className="flex gap-2" onSubmit={(e) => send(e, p.code)}><input name="qty" type="number" min="1" defaultValue={30} aria-label={`${p.name} 보낼 수량`} className="field w-20" /><button className="btn-line">보내기</button></form>}
            </li>); })}</ul></section>
        <section className="panel"><h2 className="subtitle border-b border-line px-5 py-3.5">보낸 내역</h2>
          {ships.length === asked.length && <Empty>아직 보낸 상품이 없습니다.</Empty>}
          <ul>{ships.filter((s) => s.status !== "requested").slice(0, 12).map((s) => <li key={s.id} className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 last:border-0"><span>{s.productName} {s.qty}개 <span className="text-sm text-dim">{ago(s.updatedAt)}</span></span><StatusTag status={s.status} /></li>)}</ul></section>
      </div>
    </>
  );
}
