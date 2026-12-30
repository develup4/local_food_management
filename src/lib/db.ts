/**
 * 브라우저 안에서 도는 SQLite(sql.js, WASM).
 * DB 파일 전체를 IndexedDB에 저장하고, Web Locks + BroadcastChannel로 여러 탭을 맞춘다.
 */
import initSqlJs, { type Database, type SqlJsStatic, type SqlValue } from "sql.js";
import { SCHEMA, seed } from "./schema";

const NAME = "localfood-v2";
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
interface Saved { version: number; bytes: Uint8Array }

let SQL: SqlJsStatic;
let db: Database | null = null;
let version = 0;
let opening: Promise<void> | null = null;
let durable = true;
let channel: BroadcastChannel | null = null;
const listeners = new Set<() => void>();
let snapshot = 0;

const notify = () => { snapshot++; listeners.forEach((l) => l()); };
export const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getSnapshot = () => snapshot; // 0이면 아직 열리지 않음
export const isDurable = () => durable;

/* ---------- IndexedDB ---------- */
function idb<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(NAME, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("file");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("file", mode);
      const req = run(tx.objectStore("file"));
      tx.oncomplete = () => { open.result.close(); resolve(req.result); };
      tx.onerror = tx.onabort = () => { open.result.close(); reject(tx.error); };
    };
  });
}
async function read(): Promise<Saved | undefined> {
  try { return await idb("readonly", (s) => s.get("db") as IDBRequest<Saved | undefined>); }
  catch { durable = false; return undefined; }
}
async function write() {
  const bytes = db!.export();
  db!.run("PRAGMA foreign_keys = ON"); // export()가 연결 설정을 초기화한다
  try { await idb("readwrite", (s) => s.put({ version, bytes }, "db")); durable = true; }
  catch { durable = false; }
}
const locked = <T>(fn: () => Promise<T>): Promise<T> =>
  navigator.locks ? (navigator.locks.request(NAME, fn) as Promise<T>) : fn();

function load(saved: Saved) {
  db?.close();
  db = new SQL.Database(saved.bytes);
  db.run("PRAGMA foreign_keys = ON");
  version = saved.version;
}
function fresh() {
  db?.close();
  db = new SQL.Database();
  db.run(SCHEMA);
  db.run("BEGIN"); seed(db); db.run("COMMIT");
}

/* ---------- 공개 API ---------- */
export function open(): Promise<void> {
  return (opening ??= (async () => {
    SQL = await initSqlJs({ locateFile: (f) => `${base}/${f}` });
    await locked(async () => {
      const saved = await read();
      if (saved) load(saved);
      else { fresh(); version = 1; await write(); }
    });
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(NAME);
      channel.onmessage = async () => {
        const saved = await read();
        if (saved && saved.version !== version) { load(saved); notify(); }
      };
    }
    notify();
  })().catch((e) => { opening = null; throw e; }));
}

export function query<T>(sql: string, params: SqlValue[] = []): T[] {
  const st = db!.prepare(sql);
  try {
    st.bind(params);
    const rows: T[] = [];
    while (st.step()) rows.push(st.getAsObject() as T);
    return rows;
  } finally { st.free(); }
}
export const run = (sql: string, params: SqlValue[] = []) => { db!.run(sql, params); };

/** 쓰기는 모두 이 함수를 거친다: 잠금 → 최신본 확인 → 트랜잭션 → 저장 → 다른 탭에 알림 */
export function mutate<T>(fn: () => T): Promise<T> {
  return locked(async () => {
    const saved = await read();
    if (saved && saved.version !== version) load(saved);
    db!.run("BEGIN");
    let out: T;
    try { out = fn(); db!.run("COMMIT"); }
    catch (e) { db!.run("ROLLBACK"); throw e; }
    version++;
    await write();
    channel?.postMessage(version);
    notify();
    return out;
  });
}

async function replace(make: () => void) {
  await locked(async () => {
    const saved = await read();
    make();
    version = Math.max(version, saved?.version ?? 0) + 1;
    await write();
  });
  channel?.postMessage(version);
  notify();
}
export const reset = () => replace(fresh);
export const exportFile = () => { const b = db!.export(); db!.run("PRAGMA foreign_keys = ON"); return b; };
export async function importFile(bytes: Uint8Array) {
  const next = new SQL.Database(bytes);
  try {
    if (next.exec("PRAGMA user_version")[0]?.values[0]?.[0] !== 1) throw new Error();
    next.exec("SELECT a.id, p.code, s.id, m.id, h.id, l.id FROM account a, product p, scale s, movement m, shipment h, shelf l LIMIT 1");
  } catch { next.close(); throw new Error("이 앱에서 내려받은 백업 파일이 아닙니다."); }
  await replace(() => { db?.close(); db = next; db.run("PRAGMA foreign_keys = ON"); });
}
/** 사본에서 실행하므로 어떤 SQL을 넣어도 실제 데이터는 바뀌지 않는다 */
export function sandbox(sql: string) {
  const copy = new SQL.Database(exportFile());
  try { return copy.exec(sql).at(-1) ?? null; } finally { copy.close(); }
}
