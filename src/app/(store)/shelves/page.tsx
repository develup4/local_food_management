"use client";
import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { Bell, BellOff, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { Crate } from "@/components/crate";
import { ConfirmButton, Field, LevelTag, Sheet } from "@/components/ui";
import { addShelf, clearScale, deleteShelf, fillScale, placeProduct, renameShelf, requestShipment, saveScale, swapScales } from "@/lib/actions";
import { show, useQuery } from "@/lib/hooks";
import { products, shelves } from "@/lib/queries";
import { levelOf, pct, type Product, type Scale, type Shelf } from "@/lib/types";

export default function Shelves() {
  const list = useQuery(shelves);
  const items = useQuery(products);
  const [openId, setOpenId] = useState<number | null>(null);
  const [renaming, setRenaming] = useState<Shelf | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }), useSensor(KeyboardSensor));
  const scales = list.flatMap((s) => s.scales);
  const current = scales.find((s) => s.id === openId);

  function drop({ active, over }: DragEndEvent) {
    setDragging(null);
    if (!over) return;
    const [kind, key] = String(active.id).split(":") as [string, string], target = Number(over.id);
    if (kind === "p") show(placeProduct(target, key));
    else if (Number(key) !== target) show(swapScales(Number(key), target));
  }
  return (
    <DndContext id="shelves" sensors={sensors} onDragStart={(e) => setDragging(String(e.active.data.current?.name ?? ""))} onDragCancel={() => setDragging(null)} onDragEnd={drop}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="title">매대</h1><p className="mt-2 text-dim">상자에 담긴 만큼이 지금 남은 양입니다. 흰 점선 아래로 내려가면 농가에 입고를 요청합니다.</p></div>
        <button className="btn-line" onClick={() => show(addShelf())}><Plus size={18} />매대 추가</button>
      </div>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_15rem]">
        <div className="space-y-9">
          {list.map((shelf) => (
            <section key={shelf.id} aria-label={shelf.name}>
              <div className="mb-2 flex items-center gap-1"><h2 className="subtitle text-2xl">{shelf.name}</h2>
                <button className="p-3 text-dim hover:text-ink" aria-label={`${shelf.name} 편집`} onClick={() => setRenaming(shelf)}><Pencil size={16} /></button></div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-4 border-b-[10px] border-box-deep pb-1 sm:grid-cols-4">
                {shelf.scales.map((s) => <Slot key={s.id} scale={s} onOpen={() => setOpenId(s.id)} />)}
              </div>
            </section>))}
          {list.length === 0 && <p className="panel p-10 text-center text-dim">매대가 없습니다. 매대 추가를 눌러 시작하세요.</p>}
        </div>
        <aside className="panel hidden lg:sticky lg:top-20 lg:block">
          <h2 className="subtitle border-b border-line px-4 py-3">창고</h2>
          <p className="px-4 pt-3 text-sm text-dim">상품을 끌어 빈 칸에 놓으세요.</p>
          <ul className="max-h-[65vh] overflow-y-auto p-2">{items.map((p) => <StockItem key={p.code} p={p} />)}</ul>
        </aside>
      </div>
      <DragOverlay dropAnimation={null}>{dragging ? <div className="w-fit rounded bg-egg px-4 py-2 font-semibold text-white">{dragging}</div> : null}</DragOverlay>
      {current && (current.productCode
        ? <ScaleSheet key={current.id} scale={current} onClose={() => setOpenId(null)} />
        : <PickSheet items={items} onClose={() => setOpenId(null)} onPick={async (code) => { if (await show(placeProduct(current.id, code))) setOpenId(null); }} />)}
      {renaming && (
        <Sheet title="매대 편집" onClose={() => setRenaming(null)}>
          <form className="space-y-5" onSubmit={async (e) => { e.preventDefault(); if (await show(renameShelf(renaming.id, String(new FormData(e.currentTarget).get("name"))))) setRenaming(null); }}>
            <Field label="매대 이름"><input name="name" className="field" defaultValue={renaming.name} required /></Field>
            <div className="flex justify-between"><ConfirmButton confirm="정말 치우기" onConfirm={async () => { if (await show(deleteShelf(renaming.id))) setRenaming(null); }}>매대 치우기</ConfirmButton><button className="btn-main">저장</button></div>
          </form>
        </Sheet>)}
    </DndContext>
  );
}

function Slot({ scale: s, onOpen }: { scale: Scale; onOpen: () => void }) {
  const drop = useDroppable({ id: String(s.id) });
  const drag = useDraggable({ id: `s:${s.id}`, data: { name: s.productName }, disabled: !s.productCode });
  const level = s.productCode ? levelOf(s) : null;
  return (
    <div ref={drop.setNodeRef} className={`rounded transition-shadow ${drop.isOver ? "ring-4 ring-corn" : ""}`}>
      <button ref={drag.setNodeRef} {...(s.productCode ? drag.listeners : {})} type="button" onClick={onOpen}
        aria-label={s.productCode ? `${s.productName}, ${s.capacity}개 중 ${s.qty}개` : "빈 칸에 상품 놓기"}
        className={`block w-full touch-manipulation text-left select-none ${drag.isDragging ? "opacity-40" : ""}`}>
        <Crate level={pct(s)} safe={s.safe} tint={s.tint} shape={s.shape} />
        <span className={`mx-1.5 block min-h-[5.25rem] border-t-4 bg-white px-2.5 pt-1.5 pb-2 ${level === "low" || level === "empty" ? "border-persimmon" : level ? "border-leaf" : "border-line"}`}>
          {s.productCode ? <>
            <span className="flex items-start justify-between gap-1"><b className="font-sign text-lg leading-tight font-normal">{s.productName}</b>{s.alarm ? <Bell size={14} className="mt-1 shrink-0 text-dim" aria-label="자동 요청 켜짐" /> : <BellOff size={14} className="mt-1 shrink-0 text-dim" aria-label="자동 요청 꺼짐" />}</span>
            <span className="block text-sm text-dim">{s.supplierName}</span>
            <span className="mt-1 flex flex-wrap items-center justify-between gap-1"><LevelTag level={level!} /><span className="text-sm font-semibold tabular-nums">{s.qty}/{s.capacity}</span></span>
          </> : <span className="flex h-16 items-center gap-1 font-semibold text-dim"><Plus size={17} />상품 놓기</span>}
        </span>
      </button>
    </div>
  );
}
function StockItem({ p }: { p: Product }) {
  const d = useDraggable({ id: `p:${p.code}`, data: { name: p.name } });
  return (
    <li ref={d.setNodeRef} {...d.listeners} {...d.attributes} className={`flex cursor-grab items-center gap-2 rounded px-2 py-1.5 select-none hover:bg-paper ${d.isDragging ? "opacity-40" : ""}`}>
      <span className="h-5 w-1.5 rounded-sm" style={{ background: p.tint }} /><span className="flex-1 font-semibold">{p.name}</span><span className="text-sm text-dim tabular-nums">{p.stock}개</span>
    </li>);
}
function PickSheet({ items, onPick, onClose }: { items: Product[]; onPick: (code: string) => void; onClose: () => void }) {
  return (
    <Sheet title="어떤 상품을 놓을까요" onClose={onClose}>
      <ul>{items.map((p) => (
        <li key={p.code}><button className="flex w-full items-center gap-3 border-b border-line py-3 text-left hover:bg-paper" onClick={() => onPick(p.code)}>
          <span className="h-6 w-2 rounded-sm" style={{ background: p.tint }} /><span className="flex-1"><b className="font-semibold">{p.name}</b> <span className="text-sm text-dim">{p.supplierName}</span></span><span className="text-sm text-dim">창고 {p.stock}개</span></button></li>))}</ul>
    </Sheet>);
}
function ScaleSheet({ scale: s, onClose }: { scale: Scale; onClose: () => void }) {
  const [safe, setSafe] = useState(s.safe), [fit, setFit] = useState(s.fit);
  return (
    <Sheet title={s.productName!} onClose={onClose}>
      <div className="mb-5 grid grid-cols-[9rem_1fr] items-center gap-5">
        <Crate level={pct(s)} safe={safe} tint={s.tint} shape={s.shape} />
        <div><LevelTag level={levelOf(s)} /><p className="mt-2 font-semibold">{s.capacity}개 중 {s.qty}개 남음</p><p className="text-sm text-dim">{s.supplierName}, 창고 {s.stock}개</p></div>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-2">
        <button className="btn-main" disabled={!s.stock} onClick={() => show(fillScale(s.id))}>창고에서 채우기</button>
        <button className="btn-line" disabled={!!s.open} onClick={() => show(requestShipment(s.productCode!, s.capacity))}>{s.open ? "입고 진행 중" : "입고 요청"}</button>
      </div>
      <form className="space-y-4 border-t border-line pt-5" onSubmit={async (e) => { e.preventDefault(); if (await show(saveScale(s.id, new FormData(e.currentTarget)))) onClose(); }}>
        <Field label={`안전재고량 ${safe}%`} hint="이보다 적어지면 부족으로 표시합니다."><input name="safe" type="range" min="0" max="100" step="5" value={safe} onChange={(e) => setSafe(+e.target.value)} className="h-8 w-full accent-egg" /></Field>
        <Field label={`적정재고량 ${fit}%`} hint="채울 때 이만큼까지 채웁니다."><input name="fit" type="range" min="0" max="100" step="5" value={fit} onChange={(e) => setFit(+e.target.value)} className="h-8 w-full accent-egg" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="현재 수량"><input name="qty" type="number" min="0" className="field" defaultValue={s.qty} /></Field>
          <Field label="최대 수량"><input name="capacity" type="number" min="1" className="field" defaultValue={s.capacity} /></Field>
        </div>
        <label className="flex items-center gap-3 py-1"><input name="alarm" type="checkbox" defaultChecked={!!s.alarm} className="size-5 accent-egg" /><span>부족해지면 농가에 자동으로 입고 요청</span></label>
        <div className="flex justify-between gap-2"><ConfirmButton confirm="정말 내리기" onConfirm={async () => { if (await show(clearScale(s.id))) onClose(); }}>상품 내리기</ConfirmButton><button className="btn-main">저장</button></div>
      </form>
    </Sheet>);
}
