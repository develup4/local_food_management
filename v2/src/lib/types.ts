export type Shape = "leaf" | "round" | "long" | "bottle" | "sack";
export type ShipmentStatus = "requested" | "sent" | "received" | "cancelled";
export type Level = "empty" | "low" | "ok" | "full";

export interface Category { code: string; name: string; parent: string | null; products: number }
export interface Supplier { id: string; name: string; phone: string; address: string; products: number; open: number }
export interface Product {
  code: string; name: string; category: string; categoryName: string; supplierId: string; supplierName: string;
  price: number; stock: number; tint: string; shape: Shape;
  onShelf: number; scales: number; perDay: number; daysLeft: number | null;
}
export interface Scale {
  id: number; shelfId: number; slot: number; productCode: string | null; productName: string | null;
  supplierName: string | null; tint: string | null; shape: Shape | null; stock: number;
  capacity: number; qty: number; safe: number; fit: number; alarm: number; open: number;
}
export interface Shelf { id: number; name: string; scales: Scale[] }
export interface Shipment {
  id: number; productCode: string; productName: string; supplierId: string; supplierName: string;
  qty: number; status: ShipmentStatus; auto: number; createdAt: number; updatedAt: number;
}
export interface Movement { id: number; productName: string; kind: "sale" | "in" | "adjust"; qty: number; at: number }
export interface Session { id: string; name: string }
export type Result = { ok: true; message: string } | { ok: false; message: string };

export const pct = (s: Pick<Scale, "qty" | "capacity">) => Math.round((s.qty / s.capacity) * 100);
export function levelOf(s: Pick<Scale, "qty" | "capacity" | "safe" | "fit">): Level {
  if (s.qty <= 0) return "empty";
  const p = pct(s);
  return p < s.safe ? "low" : p >= s.fit ? "full" : "ok";
}
