"use client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { getSnapshot, open, subscribe } from "./db";
import type { Result, Session } from "./types";

const zero = () => 0;
export function useDb() {
  const version = useSyncExternalStore(subscribe, getSnapshot, zero);
  const [error, setError] = useState(false);
  useEffect(() => { open().catch((e) => { console.error(e); setError(true); }); }, []);
  return { ready: version > 0, error };
}
/** DB가 바뀔 때마다 다시 읽는다. DB가 열린 화면 안에서만 쓴다. */
export function useQuery<T>(fn: () => T, deps: unknown[] = []): T {
  const version = useSyncExternalStore(subscribe, getSnapshot, zero);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(fn, [version, ...deps]);
}
export async function show(p: Promise<Result>): Promise<boolean> {
  const r = await p;
  if (r.ok) toast.success(r.message); else toast.error(r.message);
  return r.ok;
}

const KEY = "localfood-session";
export function getSession(): Session | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch { return null; }
}
export function setSession(s: Session | null) {
  try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch {}
}
export const ago = (t: number) => {
  const m = Math.floor((Date.now() - t) / 60_000);
  if (m < 1) return "방금";
  if (m < 60) return `${m}분 전`;
  if (m < 1440) return `${Math.floor(m / 60)}시간 전`;
  return `${Math.floor(m / 1440)}일 전`;
};
export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
