import type { Database } from "sql.js";

export const SCHEMA = `
CREATE TABLE account  (id TEXT PRIMARY KEY, name TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL);
CREATE TABLE category (code TEXT PRIMARY KEY, name TEXT NOT NULL, parent TEXT REFERENCES category(code));
CREATE TABLE supplier (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '');
CREATE TABLE product  (
  code TEXT PRIMARY KEY, name TEXT NOT NULL,
  category TEXT NOT NULL REFERENCES category(code),
  supplier_id TEXT NOT NULL REFERENCES supplier(id),
  price INTEGER NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  tint TEXT NOT NULL, shape TEXT NOT NULL);
CREATE TABLE shelf (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE scale (
  id INTEGER PRIMARY KEY, shelf_id INTEGER NOT NULL REFERENCES shelf(id) ON DELETE CASCADE, slot INTEGER NOT NULL,
  product_code TEXT REFERENCES product(code),
  capacity INTEGER NOT NULL DEFAULT 40 CHECK (capacity > 0),
  qty INTEGER NOT NULL DEFAULT 0 CHECK (qty >= 0),
  safe INTEGER NOT NULL DEFAULT 30, fit INTEGER NOT NULL DEFAULT 80, alarm INTEGER NOT NULL DEFAULT 1);
CREATE TABLE shipment (
  id INTEGER PRIMARY KEY, product_code TEXT NOT NULL REFERENCES product(code), qty INTEGER NOT NULL CHECK (qty > 0),
  status TEXT NOT NULL CHECK (status IN ('requested','sent','received','cancelled')),
  auto INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE movement (
  id INTEGER PRIMARY KEY, product_code TEXT NOT NULL REFERENCES product(code),
  kind TEXT NOT NULL CHECK (kind IN ('sale','in','adjust')), qty INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE INDEX movement_at ON movement(at);
CREATE INDEX movement_product ON movement(product_code, kind, at);
PRAGMA user_version = 1;
`;

const DAY = 86_400_000;

/** 처음 접속한 브라우저에 넣는 예시 데이터 */
export function seed(db: Database, now = Date.now()) {
  let r = 20141212; // 매번 같은 예시가 나오도록 고정된 난수
  const rand = () => ((r = (r * 1103515245 + 12345) % 2147483648) / 2147483648);
  const all = (sql: string, rows: (string | number | null)[][]) => rows.forEach((row) => db.run(sql, row));

  all("INSERT INTO category VALUES (?,?,?)", [
    ["01", "채소", null], ["0101", "잎채소", "01"], ["0102", "뿌리채소", "01"], ["0103", "열매채소", "01"],
    ["02", "과일", null], ["0201", "국산과일", "02"], ["0202", "베리류", "02"],
    ["03", "축산", null], ["0301", "계란", "03"], ["0302", "유제품", "03"],
    ["04", "곡물", null], ["0401", "쌀", "04"], ["0402", "잡곡", "04"],
  ]);
  all("INSERT INTO supplier VALUES (?,?,?,?)", [
    ["farm01", "햇살농장", "", "예시 주소"], ["farm02", "푸른들농원", "", "예시 주소"],
    ["farm03", "새벽목장", "", "예시 주소"], ["farm04", "너른논", "", "예시 주소"],
  ]);
  // 코드, 이름, 분류, 공급자, 가격, 창고 재고, 색, 모양, 하루 평균 판매량
  const products: [string, string, string, string, number, number, string, string, number][] = [
    ["01010001", "상추", "0101", "farm01", 2000, 30, "#6FA83A", "leaf", 14],
    ["01010002", "시금치", "0101", "farm01", 2500, 12, "#2F7D3B", "leaf", 9],
    ["01010003", "깻잎", "0101", "farm02", 1500, 40, "#4C8C4A", "leaf", 11],
    ["01020004", "감자", "0102", "farm02", 4000, 60, "#C99A5B", "round", 8],
    ["01020005", "당근", "0102", "farm01", 3000, 25, "#EE7B22", "long", 7],
    ["01030006", "토마토", "0103", "farm02", 5000, 18, "#E03A2F", "round", 13],
    ["01030007", "오이", "0103", "farm01", 2500, 22, "#3E9A4F", "long", 10],
    ["02010008", "사과", "0201", "farm02", 8000, 50, "#D3263A", "round", 9],
    ["02010009", "배", "0201", "farm02", 9000, 20, "#D9B458", "round", 5],
    ["02020010", "딸기", "0202", "farm01", 7500, 0, "#EB2F4F", "round", 16],
    ["03010011", "유정란", "0301", "farm03", 6500, 35, "#E2B58E", "round", 12],
    ["03020012", "목장우유", "0302", "farm03", 3500, 24, "#7FA6D6", "bottle", 11],
    ["04010013", "백미 1kg", "0401", "farm04", 5500, 45, "#B9A98A", "sack", 6],
    ["04020014", "검은콩", "0402", "farm04", 6000, 15, "#4A4152", "sack", 3],
  ];
  all("INSERT INTO product VALUES (?,?,?,?,?,?,?,?)", products.map((p) => p.slice(0, 8) as (string | number)[]));

  all("INSERT INTO shelf VALUES (?,?)", [[1, "입구 앞 매대"], [2, "과일 매대"], [3, "냉장·곡물 매대"]]);
  const scales: [number, string | null, number][] = [
    [1, "01010001", 31], [1, "01010002", 9], [1, "01030006", 26], [1, "01020005", 20],
    [2, "02010008", 33], [2, "02020010", 5], [2, "02010009", 24], [2, null, 0],
    [3, "03010011", 28], [3, "03020012", 15], [3, "04010013", 34], [3, "04020014", 21],
  ];
  all("INSERT INTO scale(shelf_id, slot, product_code, qty) VALUES (?,?,?,?)",
    scales.map(([shelf, code, qty], i) => [shelf, i % 4, code, qty]));

  const midnight = new Date(now).setHours(0, 0, 0, 0);
  for (let d = 13; d >= 0; d--) {
    const day = midnight - d * DAY;
    const weekend = [0, 6].includes(new Date(day).getDay()) ? 1.45 : 1;
    for (const p of products) {
      let qty = Math.max(1, Math.round(p[8] * weekend * (0.7 + rand() * 0.6)));
      if (d === 0) qty = Math.ceil(qty / 2);
      const at = d === 0 ? day + (now - day) * rand() : day + (9 + rand() * 10) * 3_600_000;
      db.run("INSERT INTO movement(product_code,kind,qty,at) VALUES (?,'sale',?,?)", [p[0], qty, Math.round(at)]);
    }
  }
  const H = 3_600_000;
  all("INSERT INTO shipment(product_code,qty,status,auto,created_at,updated_at) VALUES (?,?,?,?,?,?)", [
    ["01010003", 40, "received", 0, now - 52 * H, now - 48 * H],
    ["02010008", 50, "received", 0, now - 30 * H, now - 26 * H],
    ["02020010", 40, "sent", 1, now - 5 * H, now - 2 * H],
    ["01010002", 30, "requested", 1, now - 1 * H, now - 1 * H],
  ]);
  // demo / 1234
  db.run("INSERT INTO account VALUES ('demo','데모 관리자',?,?)", DEMO);
}

export const DEMO: [string, string] = ["6c6f63616c666f6f64", "6da5a3404f84957779bf23de81dfc4ba935f3a167707703cb6657065369fccd2"];
