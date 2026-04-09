export type Shift = 'Ca 1' | 'Ca 2';

export interface Branch {
  id: string;
  name: string;
  managerEmail: string;
}

export type Role = 'Staff' | 'Leader' | 'Manager';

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
  shelfLifeDays?: number;
  alertDays?: number;
}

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
