import { query } from "./db";
import type { Category, Movement, Product, Scale, Shelf, Shipment, Supplier } from "./types";

const DAY = 86_400_000;
const midnight = () => new Date().setHours(0, 0, 0, 0);

export const products = () =>
  query<Omit<Product, "daysLeft">>(
    `SELECT p.code, p.name, p.category, c.name categoryName, p.supplier_id supplierId, s.name supplierName,
            p.price, p.stock, p.tint, p.shape,
            COALESCE((SELECT SUM(qty) FROM scale WHERE product_code = p.code), 0) onShelf,
            (SELECT COUNT(*) FROM scale WHERE product_code = p.code) scales,
            COALESCE((SELECT SUM(qty) FROM movement WHERE product_code = p.code AND kind = 'sale' AND at >= ?1 AND at < ?2), 0) / 7.0 perDay
     FROM product p JOIN category c ON c.code = p.category JOIN supplier s ON s.id = p.supplier_id ORDER BY p.code`,
    [midnight() - 7 * DAY, midnight()],
  ).map<Product>((p) => ({ ...p, daysLeft: p.perDay > 0 ? (p.stock + p.onShelf) / p.perDay : null }));

const SCALE = `SELECT k.id, k.shelf_id shelfId, k.slot, k.product_code productCode, p.name productName, s.name supplierName,
    p.tint, p.shape, COALESCE(p.stock, 0) stock, k.capacity, k.qty, k.safe, k.fit, k.alarm,
    (SELECT COUNT(*) FROM shipment h WHERE h.product_code = k.product_code AND h.status IN ('requested','sent')) open
  FROM scale k LEFT JOIN product p ON p.code = k.product_code LEFT JOIN supplier s ON s.id = p.supplier_id`;

export function shelves(): Shelf[] {
  const scales = query<Scale>(`${SCALE} ORDER BY k.shelf_id, k.slot`);
  return query<{ id: number; name: string }>("SELECT id, name FROM shelf ORDER BY id")
    .map((s) => ({ ...s, scales: scales.filter((k) => k.shelfId === s.id) }));
}
export const lowScales = () =>
  query<Scale & { shelfName: string }>(
    `SELECT x.*, f.name shelfName FROM (${SCALE}) x JOIN shelf f ON f.id = x.shelfId
     WHERE x.productCode IS NOT NULL AND ROUND(x.qty * 100.0 / x.capacity) < x.safe ORDER BY x.qty * 1.0 / x.capacity`);

export const shipments = (supplier?: string) =>
  query<Shipment>(
    `SELECT h.id, h.product_code productCode, p.name productName, s.id supplierId, s.name supplierName, h.qty, h.status, h.auto,
            h.created_at createdAt, h.updated_at updatedAt
     FROM shipment h JOIN product p ON p.code = h.product_code JOIN supplier s ON s.id = p.supplier_id
     WHERE ?1 IS NULL OR s.id = ?1 ORDER BY h.updated_at DESC, h.id DESC`, [supplier ?? null]);

export const suppliers = () =>
  query<Supplier>(
    `SELECT s.id, s.name, s.phone, s.address, (SELECT COUNT(*) FROM product WHERE supplier_id = s.id) products,
      (SELECT COUNT(*) FROM shipment h JOIN product p ON p.code = h.product_code WHERE p.supplier_id = s.id AND h.status IN ('requested','sent')) open
     FROM supplier s ORDER BY s.id`);

export const categories = () =>
  query<Category>(`SELECT code, name, parent, (SELECT COUNT(*) FROM product WHERE category = c.code) products FROM category c ORDER BY code`);

export const movements = (limit: number) =>
  query<Movement>(`SELECT m.id, p.name productName, m.kind, m.qty, m.at FROM movement m JOIN product p ON p.code = m.product_code ORDER BY m.at DESC, m.id DESC LIMIT ?`, [limit]);

/** 최근 n일의 날짜별 판매량과 매출 */
export function salesByDay(days = 14) {
  const start = new Date(midnight()); start.setDate(start.getDate() - days + 1);
  const rows = query<{ at: number; qty: number; amount: number }>(
    `SELECT m.at, m.qty, m.qty * p.price amount FROM movement m JOIN product p ON p.code = m.product_code WHERE m.kind = 'sale' AND m.at >= ?`, [start.getTime()]);
  const buckets = Array.from({ length: days }, (_, i) => {
    const d = new Date(start); d.setDate(d.getDate() + i);
    return { day: d.getTime(), qty: 0, amount: 0 };
  });
  for (const r of rows) {
    const b = buckets.findLast((x) => x.day <= r.at);
    if (b) { b.qty += r.qty; b.amount += r.amount; }
  }
  return buckets;
}
