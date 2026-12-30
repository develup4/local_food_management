"use client";
import { Download, Search } from "lucide-react";
import { useState } from "react";
import { ConfirmButton, Empty, Field, Sheet } from "@/components/ui";
import { deleteProduct, saveProduct } from "@/lib/actions";
import { show, useQuery, won } from "@/lib/hooks";
import { categories, products, suppliers } from "@/lib/queries";
import type { Product } from "@/lib/types";
import { save } from "@/lib/download";

const SHAPES = { round: "둥근 것", leaf: "잎", long: "길쭉한 것", bottle: "병", sack: "봉지" };
const SORT = { code: "코드순", days: "빨리 떨어지는 순", stock: "재고 적은 순", price: "가격 높은 순" };
const total = (p: Product) => p.stock + p.onShelf;

export default function Products() {
  const all = useQuery(products), cats = useQuery(categories);
  const [q, setQ] = useState(""), [cat, setCat] = useState(""), [sort, setSort] = useState<keyof typeof SORT>("code");
  const [edit, setEdit] = useState<Product | "new" | null>(null);
  const rows = all.filter((p) => p.category.startsWith(cat) && `${p.name} ${p.supplierName} ${p.code}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => sort === "days" ? (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity) || 0 : sort === "stock" ? total(a) - total(b) : sort === "price" ? b.price - a.price : a.code.localeCompare(b.code));
  function csv() {
    const cell = (v: string | number) => { const s = String(v); return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replaceAll('"', '""')}"`; };
    const lines = [["상품코드", "상품명", "분류", "공급자", "가격", "매대", "창고"], ...rows.map((p) => [p.code, p.name, p.categoryName, p.supplierName, p.price, p.onShelf, p.stock])];
    save("\ufeff" + lines.map((l) => l.map(cell).join(",")).join("\r\n"), "상품목록.csv", "text/csv");
  }
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4"><h1 className="title">상품 {all.length}가지</h1>
        <div className="flex gap-2"><button className="btn-line" onClick={csv}><Download size={18} />CSV</button><button className="btn-main" onClick={() => setEdit("new")}>상품 등록</button></div></div>
      <div className="mt-6 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <label className="relative block"><span className="sr-only">상품 검색</span><Search size={18} className="absolute top-3.5 left-3 text-dim" /><input className="field pl-10" placeholder="상품명, 공급자, 코드" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select aria-label="분류" className="field" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">전체 분류</option>{cats.map((c) => <option key={c.code} value={c.code}>{c.parent ? `\u00a0\u00a0${c.name}` : c.name}</option>)}</select>
        <select aria-label="정렬" className="field" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORT)}>{Object.entries(SORT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div>
      <section className="panel mt-3">
        {rows.length === 0 ? <Empty>조건에 맞는 상품이 없습니다.</Empty> :
          <table className="w-full text-left">
            <thead className="hidden border-b border-line text-sm text-dim md:table-header-group"><tr><th className="px-5 py-3">상품</th><th>분류</th><th>공급자</th><th className="text-right">가격</th><th className="text-right">매대</th><th className="text-right">창고</th><th className="px-5 text-right">남은 기간</th></tr></thead>
            <tbody>{rows.map((p) => (
              <tr key={p.code} onClick={() => setEdit(p)} className="cursor-pointer border-b border-line last:border-0 hover:bg-paper">
                <td className="px-5 py-3"><button className="flex items-center gap-3 text-left"><span className="h-9 w-2 rounded-sm" style={{ background: p.tint }} /><span><b className="font-semibold">{p.name}</b><span className="block text-sm text-dim">{p.code}<span className="md:hidden">, {p.supplierName}</span></span></span></button></td>
                <td className="hidden md:table-cell">{p.categoryName}</td><td className="hidden md:table-cell">{p.supplierName}</td>
                <td className="hidden text-right tabular-nums md:table-cell">{won(p.price)}</td><td className="hidden text-right tabular-nums md:table-cell">{p.onShelf}</td><td className="hidden text-right tabular-nums md:table-cell">{p.stock}</td>
                <td className="px-5 text-right tabular-nums"><span className="block text-sm text-dim md:hidden">재고 {total(p)}개</span>{p.daysLeft === null ? <span className="text-dim">판매 없음</span> : <span className={p.daysLeft < 2 ? "font-bold text-persimmon" : ""}>{p.daysLeft < 1 ? "하루 안" : `약 ${Math.floor(p.daysLeft)}일`}</span>}</td>
              </tr>))}</tbody>
          </table>}
      </section>
      {edit && <ProductSheet product={edit === "new" ? null : edit} onClose={() => setEdit(null)} />}
    </>
  );
}
function ProductSheet({ product: p, onClose }: { product: Product | null; onClose: () => void }) {
  const cats = useQuery(categories).filter((c) => c.parent), sup = useQuery(suppliers);
  return (
    <Sheet title={p ? p.name : "상품 등록"} onClose={onClose}>
      <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (await show(saveProduct(p?.code ?? null, new FormData(e.currentTarget)))) onClose(); }}>
        <Field label="상품명"><input name="name" className="field" defaultValue={p?.name} required /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="분류"><select name="category" className="field" defaultValue={p?.category}>{cats.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></Field>
          <Field label="공급자"><select name="supplier" className="field" defaultValue={p?.supplierId}>{sup.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="가격(원)"><input name="price" type="number" min="0" className="field" defaultValue={p?.price} required /></Field>
          <Field label="창고 재고"><input name="stock" type="number" min="0" className="field" defaultValue={p?.stock ?? 0} required /></Field>
          <Field label="상자에 보일 모양"><select name="shape" className="field" defaultValue={p?.shape}>{Object.entries(SHAPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="색"><input name="tint" type="color" className="field h-[2.95rem] p-1.5" defaultValue={p?.tint ?? "#e03a2f"} /></Field>
        </div>
        <div className="flex justify-between pt-2">{p ? <ConfirmButton confirm="판매 기록까지 삭제" onConfirm={async () => { if (await show(deleteProduct(p.code))) onClose(); }}>삭제</ConfirmButton> : <span />}<button className="btn-main">{p ? "저장" : "상품 등록"}</button></div>
      </form>
    </Sheet>);
}
