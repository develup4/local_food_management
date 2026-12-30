"use client";
import { Download, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/ui";
import { addCategory, deleteCategory } from "@/lib/actions";
import { exportFile, importFile, isDurable, reset, sandbox } from "@/lib/db";
import { save } from "@/lib/download";
import { getSession, setSession, show, useQuery } from "@/lib/hooks";
import { categories } from "@/lib/queries";

const SAMPLE = `SELECT s.name AS 공급자, SUM(m.qty) AS 판매수량, SUM(m.qty * p.price) AS 매출
FROM movement m
JOIN product p ON p.code = m.product_code
JOIN supplier s ON s.id = p.supplier_id
WHERE m.kind = 'sale'
GROUP BY s.id ORDER BY 매출 DESC`;

export default function SettingsPage() {
  const cats = useQuery(categories);
  const router = useRouter();
  const [sql, setSql] = useState(SAMPLE);
  const [out, setOut] = useState<{ columns: string[]; values: unknown[][] } | null>(null);
  const [err, setErr] = useState("");
  const add = async (e: React.FormEvent<HTMLFormElement>, parent: string | null) => { e.preventDefault(); const f = e.currentTarget; if (await show(addCategory(parent, String(new FormData(f).get("name"))))) f.reset(); };
  const execute = () => { try { setErr(""); setOut(sandbox(sql)); } catch (e) { setOut(null); setErr(e instanceof Error ? e.message : String(e)); } };
  return (
    <>
      <div className="flex items-end justify-between gap-4"><h1 className="title">설정</h1>
        <button className="btn-line" onClick={() => { setSession(null); router.replace("/"); }}>{getSession()?.name} 로그아웃</button></div>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <section className="panel p-5"><h2 className="subtitle">분류</h2>
          {cats.filter((c) => !c.parent).map((c) => (
            <div key={c.code} className="mt-4 border-t border-line pt-3"><p className="flex items-center font-semibold">{c.name}{!cats.some((x) => x.parent === c.code) && <Remove name={c.name} onClick={() => show(deleteCategory(c.code))} />}</p>
              <ul className="mt-2 flex flex-wrap gap-2">{cats.filter((x) => x.parent === c.code).map((x) => <li key={x.code} className="flex items-center rounded bg-paper pl-3">{x.name}<span className="mx-1.5 text-sm text-dim">{x.products}</span>{x.products === 0 ? <Remove name={x.name} onClick={() => show(deleteCategory(x.code))} /> : <span className="w-1.5 py-5" />}</li>)}</ul>
              <form className="mt-2 flex gap-2" onSubmit={(e) => add(e, c.code)}><input name="name" aria-label={`${c.name}의 하위 분류 이름`} placeholder="하위 분류" className="field" required /><button className="btn-line">추가</button></form></div>))}
          <form className="mt-5 flex gap-2 border-t border-line pt-5" onSubmit={(e) => add(e, null)}><input name="name" aria-label="새 대분류 이름" placeholder="새 대분류" className="field" required /><button className="btn-main">추가</button></form>
        </section>
        <div className="space-y-6">
          <section className="panel p-5"><h2 className="subtitle">데이터</h2>
            <p className="mt-2">모든 데이터는 이 브라우저 안의 SQLite 파일에 있습니다. 다른 기기로 옮기려면 백업을 내려받아 그 기기에서 불러오세요. 백업에는 계정 정보도 들어 있습니다.</p>
            {!isDurable() && <p role="alert" className="mt-3 rounded bg-persimmon-soft p-3 font-semibold text-persimmon">이 브라우저는 저장을 막고 있어 탭을 닫으면 데이터가 사라집니다. 비공개 모드라면 일반 창에서 여세요.</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn-line" onClick={() => save(exportFile() as Uint8Array<ArrayBuffer>, "localfood.sqlite", "application/vnd.sqlite3")}><Download size={18} />백업 내려받기</button>
              <label className="btn-line cursor-pointer focus-within:border-egg"><Upload size={18} />백업 불러오기<input type="file" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { await importFile(new Uint8Array(await f.arrayBuffer())); toast.success("백업을 불러왔습니다."); } catch { toast.error("이 앱에서 내려받은 백업 파일이 아닙니다."); } }} /></label>
              <ConfirmButton confirm="모두 지우고 예시로 되돌리기" onConfirm={async () => { await reset(); toast.success("예시 데이터로 되돌렸습니다."); }}>초기화</ConfirmButton>
            </div></section>
          <section className="panel p-5"><h2 className="subtitle">SQL로 살펴보기</h2><p className="mt-2 text-dim">사본에서 실행하므로 실제 데이터는 바뀌지 않습니다.</p>
            <textarea aria-label="SQL" spellCheck={false} rows={7} className="field mt-3 font-mono text-sm" value={sql} onChange={(e) => setSql(e.target.value)} />
            <button className="btn-main mt-2" onClick={execute}>실행</button>
            {err && <p role="alert" className="mt-3 font-semibold text-persimmon">{err}</p>}
            {out && <div className="mt-3 overflow-x-auto"><table className="w-full text-sm whitespace-nowrap tabular-nums"><thead><tr className="border-b border-line text-left">{out.columns.map((c, i) => <th key={i} className="py-1.5 pr-4">{c}</th>)}</tr></thead><tbody>{out.values.slice(0, 100).map((r, i) => <tr key={i} className="border-b border-line">{r.map((v, j) => <td key={j} className="py-1.5 pr-4">{String(v)}</td>)}</tr>)}</tbody></table></div>}
          </section>
          <p className="text-sm text-dim">처음 만들었던 화면은 <a className="font-semibold text-egg underline" href={`${process.env.NEXT_PUBLIC_BASE_PATH}/v1/`}>이전 버전</a>에서 볼 수 있습니다.</p>
        </div>
      </div>
    </>
  );
}
function Remove({ name, onClick }: { name: string; onClick: () => void }) {
  return <button aria-label={`${name} 분류 삭제`} className="p-3 text-dim hover:text-persimmon" onClick={onClick}><X size={16} /></button>;
}
