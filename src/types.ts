export type Shift = 'Ca 1' | 'Ca 2';

export interface Branch {
  id: string;
  name: string;
  code?: string;
  warehouseCode?: string;
  managerEmail: string;
}

export type Role = 'Staff' | 'Leader' | 'Manager' | 'Admin';

export interface Staff {
  id: string; // Firebase UID
  employeeId: string; // Custom ID for login
  name: string;
  branchId: string;
  role: Role;
  permissions: string[]; // e.g., ['revenue', 'inventory', 'operations']
}

export interface InventoryProduct {
  id: string;
  branchId: string;
  name: string;
  sku: string;
  unit: string;
  category: string;
  costPrice: number;
  minStock: number;
  maxStock: number;
  stock: number;
  shelfLifeDays?: number;
  alertDays?: number;
}

// ─── Master Product (synced from Google Sheets) ────────────────────────
export interface MasterProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  basePrice: number;
  warningDays: number | null;
  minStock: number;
  maxStock: number;
  expirationDays: number | null;  // ShelfLife (days) — legacy alias
  shelfLifeDays: number | null;   // Shelf life in days (DB: shelf_life_days)
  alertDays: number | null;       // Alert threshold in days (DB: alert_days, default 2)
  baseUom: string;                // ĐVT nhỏ nhất (gram, ml, cái)
  packUom: string;                // Quy cách đóng gói (túi, thùng, bao)
  conversionRate: number;         // 1 pack = ? base (VD: 1 túi = 500 gram)
  packDescription: string;        // Mô tả quy cách: "1 Thùng = 24 Lon"
}

// ─── Branch-Product mapping (N-N) ──────────────────────────────────────
export interface BranchProduct {
  id?: string;
  branchId: string;
  productSku: string;
}

// ─── Product-Supplier mapping (N-N) ────────────────────────────────────
export interface ProductSupplier {
  id?: string;
  productSku: string;
  supplierCode: string;
  supplierName: string;
}

// ─── Branch-Product Config (per branch per SKU per supplier) ───────────
export interface BranchProductConfig {
  id?: string;
  branchId: string;
  productSku: string;
  supplierCode: string;
  minStock: number;
  maxStock: number;
}

// ─── PO Entry (Đặt hàng) ──────────────────────────────────────────────
export interface POEntry {
  id?: string;
  branchId: string;
  userId: string;
  poType: 'BEP' | 'KHO' | 'GIAO_THANG';
  productSku: string;
  productName: string;
  qtyPack: number;
  packUom: string;
  qtyBase: number;
  baseUom: string;
  unitPrice: number;
  totalCost: number;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED';
  notes?: string;
  createdAt?: string;
}

// ─── BOM Mapping (Định mức) ────────────────────────────────────────────
export interface BomMapping {
  id?: string;
  finishedSku: string;
  finishedName: string;
  materialSku: string;
  materialName: string;
  qtyPerUnit: number;
  materialUom: string;
}

// ─── Transaction Reasons (FAST Codes) ──────────────────────────────────
export interface TransactionReason {
  id?: string;
  transactionType: string;
  reasonName: string;
  fastTransCode: string;
  fastAccount: string;
  description?: string;
}


// ─── Flat Transaction Types (new tables) ───────────────────────────────
export interface WasteEntry {
  id?: string;
  branchId: string;
  userId: string;
  productSku: string;
  productName: string;
  wasteType: 'HUY_BO' | 'HUY_TRA';
  reason: string;
  qty: number;
  unitPrice: number;
  totalCost: number;
  missingPrice: boolean;
  createdAt?: string;
}

export interface ImportEntry {
  id?: string;
  branchId: string;
  userId: string;
  productSku: string;
  productName: string;
  qty: number;
  unitPrice: number;
  totalCost: number;
  createdAt?: string;
}

export interface AuditEntry {
  id?: string;
  branchId: string;
  userId: string;
  auditDate: string;
  productSku: string;
  productName: string;
  qty: number;
  unit: string;
  nsx?: string;
  hsd?: string;
  batchNo?: string;
  createdAt?: string;
}

// ─── Legacy types (kept for backward compat, no longer actively used) ──
export interface WasteTransaction {
  id: string;
  date: string;
  branchId: string;
  userId: string;
  userName: string;
  items: {
    productId: string;
    productName: string;
    qty: number;
    unit: string;
    price: number;
    type: 'HUY_BO' | 'HUY_TRA';
    reason: string;
  }[];
  totalCost: number;
}

export interface ImportTransaction {
  id: string;
  date: string;
  branchId: string;
  userId: string;
  userName: string;
  items: {
    productId: string;
    productName: string;
    qty: number;
    unit: string;
    price: number;
  }[];
  totalCost: number;
}

export interface AuditTransaction {
  id: string;
  date: string;
  branchId: string;
  userId: string;
  userName: string;
  items: {
    productId: string;
    productName: string;
    actualQty: number;
    unit: string;
    expiryDate?: string;
    batchNo?: string;
  }[];
}

export interface Task {
  id: string;
  layout: string; // Sảnh, Bếp, Thu Ngân...
  type: 'Check-in' | 'Check-out';
  content: string;
  isLeaderOnly: boolean;
}

export interface ShiftLog {
  id: string;
  date: string;
  branchId: string;
  staffId: string;
  staffName: string;
  shift: Shift;
  layout: string;
  checkInTime: string;
  checkInStatus: 'On-time' | 'Late';
  checkOutTime?: string;
  checkOutStatus?: 'In-progress' | 'Completed';
  notes?: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  type: 'Cash' | 'Card' | 'Transfer' | 'E-Wallet' | 'DeliveryApp';
}

export interface Product {
  id: string;
  name: string;
  groupId: string;
}

export interface ProductGroup {
  id: string;
  name: string;
  products: Product[];
}

export interface CashReport {
  id: string;
  branchId: string;
  date: string;
  shift: Shift;
  cashierName: string;
  managerName: string;
  payments: Record<string, number>; // paymentMethodId -> amount
  manualTotal: number;
  pax: number;
  billCount: number;
  // Ca 2 only
  manHours?: number;
  wasteCost?: number;
  feedbackCount?: number;
  googleStars5?: number;
  // Fund Control
  changeFundActual: number;
  pettyCashRemaining: number;
  pettyCashSpent: number;
  // Product Sales
  productSales: Record<string, number>; // productId -> quantity
  groupSales: Record<string, number>; // groupId -> totalAmount
  // Checklist
  checklistCompleted: boolean;
}

export interface Target {
  branchId: string;
  month: string; // YYYY-MM
  revenueTarget: number;
  paxTarget: number;
  dayWeights: Record<number, number>; // 0-6 (Sun-Sat) -> weight
  specialDays: Record<string, number>; // YYYY-MM-DD -> weight
}
