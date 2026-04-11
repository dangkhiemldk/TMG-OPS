/**
 * UoM Converter — Quy đổi đơn vị Pack ↔ Base
 * VD: 1 túi = 500 gram → packToBase(3, 500) = 1500
 */

/** Đổi từ quy cách đóng gói sang ĐVT nhỏ nhất */
export function packToBase(qtyPack: number, conversionRate: number): number {
  return Math.round(qtyPack * conversionRate * 100) / 100;
}

/** Đổi từ ĐVT nhỏ nhất sang quy cách (trả packs + phần dư) */
export function baseToPack(qtyBase: number, conversionRate: number): { packs: number; remainder: number } {
  if (conversionRate <= 0) return { packs: 0, remainder: qtyBase };
  const packs = Math.floor(qtyBase / conversionRate);
  const remainder = Math.round((qtyBase % conversionRate) * 100) / 100;
  return { packs, remainder };
}

/** Format hiển thị: "3 túi + 250 gram" hoặc "1500 gram" */
export function formatUom(qtyBase: number, baseUom: string, packUom?: string, conversionRate?: number): string {
  if (!packUom || !conversionRate || conversionRate <= 1) {
    return `${qtyBase} ${baseUom}`;
  }
  const { packs, remainder } = baseToPack(qtyBase, conversionRate);
  if (packs === 0) return `${remainder} ${baseUom}`;
  if (remainder === 0) return `${packs} ${packUom}`;
  return `${packs} ${packUom} + ${remainder} ${baseUom}`;
}
