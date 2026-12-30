"use client";
import { AlertTriangle, Check, CircleDashed, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Level, ShipmentStatus } from "@/lib/types";

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-lg bg-white text-ink sm:m-auto sm:max-w-lg sm:rounded-lg">
      <div className="p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="subtitle text-2xl">{title}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="닫기" className="-m-2 p-3"><X size={22} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-dim">{hint}</span>}
    </label>
  );
}
const LEVEL: Record<Level, { text: string; cls: string; Icon: typeof Check }> = {
  empty: { text: "비었음", cls: "bg-persimmon text-white", Icon: AlertTriangle },
  low: { text: "부족", cls: "bg-persimmon-soft text-persimmon", Icon: AlertTriangle },
  ok: { text: "적당", cls: "bg-paper text-ink", Icon: Check },
  full: { text: "넉넉", cls: "bg-leaf-soft text-leaf", Icon: Check },
};
const tag = "inline-flex shrink-0 items-center gap-1 rounded-sm px-1.5 py-0.5 text-sm font-semibold";
export function LevelTag({ level }: { level: Level }) {
  const { text, cls, Icon } = LEVEL[level];
  return <span className={`${tag} ${cls}`}><Icon size={14} aria-hidden />{text}</span>;
}
const STATUS: Record<ShipmentStatus, { text: string; cls: string; Icon: typeof Check }> = {
  requested: { text: "농가 확인 중", cls: "bg-paper text-ink", Icon: CircleDashed },
  sent: { text: "오는 중", cls: "bg-corn text-ink", Icon: AlertTriangle },
  received: { text: "입고 완료", cls: "bg-leaf-soft text-leaf", Icon: Check },
  cancelled: { text: "취소", cls: "bg-paper text-dim", Icon: X },
};
export function StatusTag({ status }: { status: ShipmentStatus }) {
  const { text, cls, Icon } = STATUS[status];
  return <span className={`${tag} ${cls}`}>{status !== "sent" && <Icon size={14} aria-hidden />}{text}</span>;
}
/** 두 번 눌러야 실행되는 삭제 버튼 */
export function ConfirmButton({ children, confirm, onConfirm }: { children: React.ReactNode; confirm: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t); }, [armed]);
  return (
    <button type="button" className={armed ? "btn bg-persimmon text-white" : "btn-danger"}
      onClick={() => { if (armed) { setArmed(false); onConfirm(); } else setArmed(true); }}>
      {armed ? confirm : children}
    </button>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-5 py-10 text-center text-dim">{children}</p>;
}
