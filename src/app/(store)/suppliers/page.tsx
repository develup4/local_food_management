"use client";
import { useState } from "react";
import { ConfirmButton, Empty, Field, Sheet } from "@/components/ui";
import { deleteSupplier, saveSupplier } from "@/lib/actions";
import { show, useQuery } from "@/lib/hooks";
import { products, suppliers } from "@/lib/queries";
import type { Supplier } from "@/lib/types";

export default function Suppliers() {
  const list = useQuery(suppliers), items = useQuery(products);
  const [edit, setEdit] = useState<Supplier | "new" | null>(null);
  const s = edit === "new" ? null : edit;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4"><h1 className="title">공급자 {list.length}곳</h1><button className="btn-main" onClick={() => setEdit("new")}>공급자 등록</button></div>
      <section className="panel mt-6">
        {list.length === 0 && <Empty>등록된 공급자가 없습니다.</Empty>}
        <ul>{list.map((x) => (
          <li key={x.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line px-5 py-4 last:border-0">
            <div className="w-40"><p className="font-sign text-xl">{x.name}</p><p className="text-sm text-dim">{x.id}</p></div>
            <div className="min-w-52 flex-1"><p>{items.filter((p) => p.supplierId === x.id).map((p) => p.name).join(", ") || <span className="text-dim">등록된 상품이 없습니다</span>}</p>
              <p className="text-sm text-dim">{[x.phone, x.address].filter(Boolean).join(", ")}</p></div>
            {x.open > 0 && <span className="text-sm font-semibold">입고 {x.open}건 진행 중</span>}
            <button className="btn-line" onClick={() => setEdit(x)}>수정</button>
          </li>))}</ul>
      </section>
      {edit && <Sheet title={s ? s.name : "공급자 등록"} onClose={() => setEdit(null)}>
        <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (await show(saveSupplier(s?.id ?? null, new FormData(e.currentTarget)))) setEdit(null); }}>
          {!s && <Field label="공급자 ID"><input name="id" className="field" autoCapitalize="off" placeholder="farm05" required /></Field>}
          <Field label="이름"><input name="name" className="field" defaultValue={s?.name} required /></Field>
          <Field label="연락처"><input name="phone" type="tel" className="field" defaultValue={s?.phone} /></Field>
          <Field label="주소"><input name="address" className="field" defaultValue={s?.address} /></Field>
          <div className="flex justify-between pt-2">{s ? <ConfirmButton confirm="정말 삭제" onConfirm={async () => { if (await show(deleteSupplier(s.id))) setEdit(null); }}>삭제</ConfirmButton> : <span />}<button className="btn-main">{s ? "저장" : "공급자 등록"}</button></div>
        </form></Sheet>}
    </>
  );
}
