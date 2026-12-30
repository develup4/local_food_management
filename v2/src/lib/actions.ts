/** 화면에서 호출하는 모든 쓰기 동작. 서버로 옮길 때는 이 파일이 서버 액션이 된다. */
import { mutate, query, run } from "./db";
import type { Result, Scale, Session, Shape, ShipmentStatus } from "./types";

class Invalid extends Error {}
const fail = (m: string): never => { throw new Invalid(m); };
async function act(fn: () => string): Promise<Result> {
  try { return { ok: true, message: await mutate(fn) }; }
  catch (e) {
    if (e instanceof Invalid) return { ok: false, message: e.message };
    console.error(e);
    return { ok: false, message: "저장하지 못했습니다. 새로고침한 뒤 다시 시도하세요." };
  }
}
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const int = (fd: FormData, k: string, label: string, min = 0, max = 10_000_000) => {
  const n = Number(str(fd, k));
  if (str(fd, k) === "" || !Number.isInteger(n) || n < min || n > max) fail(`${label}은(는) ${min.toLocaleString()} 이상의 정수로 입력하세요.`);
  return n;
};
const one = <T>(sql: string, p: (string | number | null)[]) => query<T>(sql, p)[0];

/* ---------- 계정 ---------- */
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function derive(pw: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bytes = Uint8Array.from(salt.match(/../g)!, (h) => parseInt(h, 16));
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes, iterations: 100_000 }, key, 256));
}
export async function login(fd: FormData): Promise<{ session?: Session; error?: string }> {
  const a = one<{ id: string; name: string; salt: string; hash: string }>("SELECT * FROM account WHERE id = ?", [str(fd, "id")]);
  if (!a || (await derive(String(fd.get("pw") ?? ""), a.salt)) !== a.hash) return { error: "아이디 또는 비밀번호가 맞지 않습니다." };
  return { session: { id: a.id, name: a.name } };
}
export async function register(fd: FormData): Promise<{ session?: Session; error?: string }> {
  const id = str(fd, "id"), name = str(fd, "name"), pw = String(fd.get("pw") ?? "");
  if (!id || !name) return { error: "아이디와 이름을 입력하세요." };
  if (pw.length < 4) return { error: "비밀번호는 4자 이상으로 입력하세요." };
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await derive(pw, salt);
  const r = await act(() => {
    if (one("SELECT id FROM account WHERE id = ?", [id])) fail("이미 있는 아이디입니다.");
    run("INSERT INTO account VALUES (?,?,?,?)", [id, name, salt, hash]);
    return "";
  });
  return r.ok ? { session: { id, name } } : { error: r.message };
}

/* ---------- 재고 ---------- */
type Row = { id: number; product_code: string; qty: number; capacity: number; safe: number; fit: number; alarm: number };
const log = (code: string, kind: "sale" | "in" | "adjust", qty: number) =>
  run("INSERT INTO movement(product_code,kind,qty,at) VALUES (?,?,?,?)", [code, kind, qty, Date.now()]);

function fill(row: Row): number {
  const stock = one<{ stock: number }>("SELECT stock FROM product WHERE code = ?", [row.product_code])!.stock;
  const n = Math.min(stock, Math.max(0, Math.ceil((row.capacity * row.fit) / 100) - row.qty));
  if (n > 0) {
    run("UPDATE scale SET qty = qty + ? WHERE id = ?", [n, row.id]);
    run("UPDATE product SET stock = stock - ? WHERE code = ?", [n, row.product_code]);
  }
  return n;
}
const hasOpen = (code: string) => !!one("SELECT id FROM shipment WHERE product_code = ? AND status IN ('requested','sent')", [code]);
const request = (code: string, qty: number, auto: 0 | 1, status: ShipmentStatus = "requested") => {
  const now = Date.now();
  run("INSERT INTO shipment(product_code,qty,status,auto,created_at,updated_at) VALUES (?,?,?,?,?,?)", [code, qty, status, auto, now, now]);
};
/** 저울이 안전재고 아래로 내려가면 공급자에게 자동으로 입고를 요청한다 */
function autoRequest(row: Row): boolean {
  if (!row.alarm || Math.round((row.qty * 100) / row.capacity) >= row.safe || hasOpen(row.product_code)) return false;
  request(row.product_code, row.capacity, 1);
  return true;
}
const rowOf = (id: number) => one<Row>("SELECT * FROM scale WHERE id = ?", [id]) ?? fail("없어진 저울입니다.");

/** 시뮬레이션: 손님 한 명이 아무 칸에서 1~3개를 집어 간다 */
export async function simulateSale(): Promise<string | null> {
  return mutate(() => {
    const row = one<Row & { name: string }>(
      "SELECT k.*, p.name FROM scale k JOIN product p ON p.code = k.product_code WHERE k.qty > 0 ORDER BY RANDOM() LIMIT 1", []);
    if (!row) return null;
    const n = Math.min(row.qty, 1 + Math.floor(Math.random() * 3));
    run("UPDATE scale SET qty = qty - ? WHERE id = ?", [n, row.id]);
    log(row.product_code, "sale", n);
    return autoRequest({ ...row, qty: row.qty - n }) ? row.name : null;
  });
}
export const fillScale = (id: number) => act(() => {
  const row = rowOf(id);
  if (!row.product_code) fail("상품이 없는 칸입니다.");
  const n = fill(row);
  if (!n) fail(row.qty * 100 >= row.capacity * row.fit ? "이미 적정재고만큼 채워져 있습니다." : "창고 재고가 없습니다. 입고를 요청하세요.");
  return `창고에서 ${n}개를 채웠습니다.`;
});
export const placeProduct = (scaleId: number, code: string) => act(() => {
  const row = rowOf(scaleId);
  if (row.product_code === code) fail("이미 이 칸에 있는 상품입니다.");
  if (row.product_code) run("UPDATE product SET stock = stock + ? WHERE code = ?", [row.qty, row.product_code]);
  run("UPDATE scale SET product_code = ?, qty = 0 WHERE id = ?", [code, scaleId]);
  const n = fill(rowOf(scaleId));
  const name = one<{ name: string }>("SELECT name FROM product WHERE code = ?", [code])!.name;
  return n ? `${name} ${n}개를 진열했습니다.` : `${name} 자리를 잡았습니다. 창고 재고가 없습니다.`;
});
export const swapScales = (a: number, b: number) => act(() => {
  const x = one<Scale>("SELECT shelf_id shelfId, slot FROM scale WHERE id = ?", [a]) ?? fail("없어진 저울입니다.");
  const y = one<Scale>("SELECT shelf_id shelfId, slot FROM scale WHERE id = ?", [b]) ?? fail("없어진 저울입니다.");
  run("UPDATE scale SET shelf_id = ?, slot = ? WHERE id = ?", [y.shelfId, y.slot, a]);
  run("UPDATE scale SET shelf_id = ?, slot = ? WHERE id = ?", [x.shelfId, x.slot, b]);
  return "자리를 바꿨습니다.";
});
export const saveScale = (id: number, fd: FormData) => act(() => {
  const row = rowOf(id);
  const safe = int(fd, "safe", "안전재고량", 0, 100), fit = int(fd, "fit", "적정재고량", 0, 100);
  const capacity = int(fd, "capacity", "최대 수량", 1, 10_000), qty = int(fd, "qty", "현재 수량", 0, 10_000);
  if (safe >= fit) fail("안전재고량은 적정재고량보다 낮아야 합니다.");
  if (qty > capacity) fail("현재 수량이 최대 수량보다 많습니다.");
  run("UPDATE scale SET safe=?, fit=?, capacity=?, qty=?, alarm=? WHERE id=?", [safe, fit, capacity, qty, fd.get("alarm") ? 1 : 0, id]);
  if (qty !== row.qty) log(row.product_code, "adjust", qty - row.qty);
  return autoRequest(rowOf(id)) ? "저장하고 공급자에게 입고를 요청했습니다." : "저장했습니다.";
});
export const clearScale = (id: number) => act(() => {
  const row = rowOf(id);
  run("UPDATE product SET stock = stock + ? WHERE code = ?", [row.qty, row.product_code]);
  run("UPDATE scale SET product_code = NULL, qty = 0 WHERE id = ?", [id]);
  return `상품을 내렸습니다. ${row.qty}개는 창고로 돌아갔습니다.`;
});
export const addShelf = () => act(() => {
  const id = one<{ id: number }>("SELECT COALESCE(MAX(id),0)+1 id FROM shelf", [])!.id;
  run("INSERT INTO shelf VALUES (?,?)", [id, `${id}번 매대`]);
  for (let s = 0; s < 4; s++) run("INSERT INTO scale(shelf_id,slot) VALUES (?,?)", [id, s]);
  return "매대를 추가했습니다.";
});
export const renameShelf = (id: number, name: string) => act(() => {
  if (!name.trim()) fail("매대 이름을 입력하세요.");
  run("UPDATE shelf SET name = ? WHERE id = ?", [name.trim(), id]);
  return "이름을 바꿨습니다.";
});
export const deleteShelf = (id: number) => act(() => {
  run("UPDATE product SET stock = stock + COALESCE((SELECT SUM(qty) FROM scale WHERE shelf_id = ?1 AND product_code = product.code), 0)", [id]);
  run("DELETE FROM scale WHERE shelf_id = ?", [id]);
  run("DELETE FROM shelf WHERE id = ?", [id]);
  return "매대를 치웠습니다. 상품은 창고로 돌아갔습니다.";
});

/* ---------- 입고 ---------- */
export const requestShipment = (code: string, qty: number) => act(() => {
  if (!Number.isInteger(qty) || qty < 1 || qty > 10_000) fail("수량은 1 이상의 정수로 입력하세요.");
  if (hasOpen(code)) fail("이미 진행 중인 입고가 있습니다.");
  request(code, qty, 0);
  return "공급자에게 입고를 요청했습니다.";
});
export const sendShipment = (code: string, qty: number, id?: number) => act(() => {
  if (!Number.isInteger(qty) || qty < 1 || qty > 10_000) fail("수량은 1 이상의 정수로 입력하세요.");
  if (id === undefined) request(code, qty, 0, "sent");
  else {
    if (one<{ status: string }>("SELECT status FROM shipment WHERE id = ?", [id])?.status !== "requested") fail("이미 처리된 요청입니다.");
    run("UPDATE shipment SET status='sent', qty=?, updated_at=? WHERE id=?", [qty, Date.now(), id]);
  }
  return `${qty}개를 보냈다고 매장에 알렸습니다.`;
});
export const receiveShipment = (id: number) => act(() => {
  const h = one<{ product_code: string; qty: number; status: string }>("SELECT * FROM shipment WHERE id = ?", [id]);
  if (h?.status !== "sent") return fail("이미 처리된 입고입니다.");
  run("UPDATE shipment SET status='received', updated_at=? WHERE id=?", [Date.now(), id]);
  run("UPDATE product SET stock = stock + ? WHERE code = ?", [h.qty, h.product_code]);
  log(h.product_code, "in", h.qty);
  const filled = query<Row>("SELECT * FROM scale WHERE product_code = ?", [h.product_code]).reduce((n, r) => n + fill(r), 0);
  return filled ? `${h.qty}개 입고, 매대에 ${filled}개를 채웠습니다.` : `${h.qty}개를 창고에 넣었습니다.`;
});
export const cancelShipment = (id: number) => act(() => {
  run("UPDATE shipment SET status='cancelled', updated_at=? WHERE id=? AND status IN ('requested','sent')", [Date.now(), id]);
  return "입고를 취소했습니다.";
});

/* ---------- 상품·공급자·분류 ---------- */
export const saveProduct = (code: string | null, fd: FormData) => act(() => {
  const name = str(fd, "name"), category = str(fd, "category"), supplier = str(fd, "supplier");
  if (!name) fail("상품명을 입력하세요.");
  if (!category || !supplier) fail("분류와 공급자를 고르세요.");
  const price = int(fd, "price", "가격"), stock = int(fd, "stock", "창고 재고");
  const tint = str(fd, "tint"), shape = str(fd, "shape") as Shape;
  if (code) {
    const before = one<{ stock: number }>("SELECT stock FROM product WHERE code = ?", [code])!.stock;
    run("UPDATE product SET name=?, category=?, supplier_id=?, price=?, stock=?, tint=?, shape=? WHERE code=?", [name, category, supplier, price, stock, tint, shape, code]);
    if (before !== stock) log(code, "adjust", stock - before);
    return "상품을 저장했습니다.";
  }
  const n = one<{ n: number }>("SELECT COALESCE(MAX(CAST(substr(code, -4) AS INTEGER)), 0) + 1 n FROM product", [])!.n;
  run("INSERT INTO product VALUES (?,?,?,?,?,?,?,?)", [category + String(n).padStart(4, "0"), name, category, supplier, price, stock, tint, shape]);
  return "상품을 등록했습니다.";
});
export const deleteProduct = (code: string) => act(() => {
  run("UPDATE scale SET product_code = NULL, qty = 0 WHERE product_code = ?", [code]);
  for (const t of ["movement", "shipment"]) run(`DELETE FROM ${t} WHERE product_code = ?`, [code]);
  run("DELETE FROM product WHERE code = ?", [code]);
  return "상품을 삭제했습니다.";
});
export const saveSupplier = (id: string | null, fd: FormData) => act(() => {
  const key = id ?? str(fd, "id"), name = str(fd, "name");
  if (!key || !name) fail("공급자 ID와 이름을 입력하세요.");
  if (!id && one("SELECT id FROM supplier WHERE id = ?", [key])) fail("이미 있는 공급자 ID입니다.");
  run("INSERT INTO supplier VALUES (?1,?2,?3,?4) ON CONFLICT(id) DO UPDATE SET name=?2, phone=?3, address=?4", [key, name, str(fd, "phone"), str(fd, "address")]);
  return id ? "공급자를 저장했습니다." : "공급자를 등록했습니다.";
});
export const deleteSupplier = (id: string) => act(() => {
  if (one("SELECT code FROM product WHERE supplier_id = ?", [id])) fail("이 공급자의 상품을 먼저 삭제하거나 옮기세요.");
  run("DELETE FROM supplier WHERE id = ?", [id]);
  return "공급자를 삭제했습니다.";
});
export const addCategory = (parent: string | null, name: string) => act(() => {
  if (!name.trim()) fail("분류 이름을 입력하세요.");
  const n = one<{ n: number }>("SELECT COALESCE(MAX(CAST(substr(code,-2) AS INTEGER)),0)+1 n FROM category WHERE parent IS ?", [parent])!.n;
  if (n > 99) fail("분류는 한 단계에 99개까지 만들 수 있습니다.");
  run("INSERT INTO category VALUES (?,?,?)", [(parent ?? "") + String(n).padStart(2, "0"), name.trim(), parent]);
  return "분류를 추가했습니다.";
});
export const deleteCategory = (code: string) => act(() => {
  if (one("SELECT code FROM product WHERE category = ?", [code])) fail("이 분류를 쓰는 상품이 있습니다.");
  if (one("SELECT code FROM category WHERE parent = ?", [code])) fail("하위 분류를 먼저 삭제하세요.");
  run("DELETE FROM category WHERE code = ?", [code]);
  return "분류를 삭제했습니다.";
});
