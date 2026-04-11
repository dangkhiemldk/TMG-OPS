/**
 * FAST Exporter — Shared Export Service chuẩn 11 cột cho phần mềm FAST
 * Tất cả PO / Waste / Audit gọi chung exportToFAST11Cols()
 * 
 * CỘT 1:  Mã SKU
 * CỘT 2:  Tên SP
 * CỘT 3:  Base_UoM (ĐVT nhỏ nhất) — để trống theo yêu cầu FAST tự có
 * CỘT 4:  Mã Kho (auto-map từ branch)
 * CỘT 5:  (trống)
 * CỘT 6:  (trống)
 * CỘT 7:  (trống)
 * CỘT 8:  Số lượng (đã quy đổi Base_UoM)
 * CỘT 9:  Ngày chứng từ (DD/MM/YYYY — KHÔNG có Time)
 * CỘT 10: (trống)
 * CỘT 11: (trống)
 */
import * as XLSX from 'xlsx';
import { TransactionReason, BomMapping } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// COMMON HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/** Trigger download một file .xlsx từ workbook */
function downloadXLSX(wb: XLSX.WorkBook, filename: string) {
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Warehouse mapping (fallback khi DB chưa có)
const WAREHOUSE_MAP: Record<string, string> = {
  'ĐÔNG NGUYÊN PHÚ MỸ HƯNG':   'TM-Q7',
  'ĐÔNG NGUYÊN CHỢ LỚN':       'DN-CLON',
  'DONDON THISO':               'DD-SALA',
  'DONDON THISO MALL':          'DD-SALA',
  'ĐÔNG HỶ CHÂU VĂN LIÊM':    'DH-CVL',
};

/** Map mã kho viết tắt cho tên chứng từ */
const BRANCH_SHORT: Record<string, string> = {
  'TM-Q7':   'PMH',
  'DN-CLON': 'CLON',
  'DD-SALA': 'SALA',
  'DH-CVL':  'CVL',
};

export function getWarehouseCode(branchName: string): string {
  if (WAREHOUSE_MAP[branchName]) return WAREHOUSE_MAP[branchName];
  const upper = branchName.toUpperCase().trim();
  for (const [key, code] of Object.entries(WAREHOUSE_MAP)) {
    if (upper.includes(key.toUpperCase())) return code;
  }
  return branchName;
}

/** Get branch short name for auto-title */
export function getBranchShortName(warehouseCode: string): string {
  return BRANCH_SHORT[warehouseCode] || warehouseCode;
}

/** Format date string to DD/MM/YYYY — BẮT BUỘC không có giờ/phút */
export function formatDateDDMMYYYY(dateStr: string): string {
  // Parse YYYY-MM-DD only (avoid timezone shift from Date constructor)
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  // Fallback
  const d = new Date(dateStr);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/** Auto-generate tên chứng từ */
export function generateTransactionTitle(
  type: 'PO' | 'WASTE' | 'AUDIT',
  nccLabel: string,
  warehouseCode: string,
  dateStr: string
): string {
  const shortBranch = getBranchShortName(warehouseCode);
  const formattedDate = formatDateDDMMYYYY(dateStr);
  if (type === 'PO') return `PO - ĐƠN HÀNG ${nccLabel} - ${shortBranch} - ${formattedDate}`;
  if (type === 'WASTE') return `HUY - ${nccLabel} - ${shortBranch} - ${formattedDate}`;
  return `AUDIT - KIỂM TỒN - ${shortBranch} - ${formattedDate}`;
}

// ═══════════════════════════════════════════════════════════════════════════
// SHARED 11-COLUMN EXPORT — TẤT CẢ module PHẢI gọi hàm này
// ═══════════════════════════════════════════════════════════════════════════

export interface FASTExportRow {
  productSku: string;
  productName: string;
  qtyBase: number;       // Số lượng đã quy đổi về Base_UoM
}

/**
 * Xuất file .xlsx chuẩn FAST — ĐÚNG 11 cột, KHÔNG header, KHÔNG thêm bớt.
 * Đây là HÀM CHUNG duy nhất cho PO / Waste / Audit.
 */
export function exportToFAST11Cols(
  items: FASTExportRow[],
  warehouseCode: string,
  docDate: string,          // YYYY-MM-DD format
  sheetName: string,
  filename: string
) {
  const formattedDate = formatDateDDMMYYYY(docDate);

  const data: (string | number)[][] = items.map(item => [
    item.productSku,           // CỘT 1: Mã SKU
    item.productName,          // CỘT 2: Tên SP
    '',                        // CỘT 3: ĐVT — để trống (FAST tự có)
    warehouseCode,             // CỘT 4: Mã Kho
    '',                        // CỘT 5: trống
    '',                        // CỘT 6: trống
    '',                        // CỘT 7: trống
    item.qtyBase,              // CỘT 8: Số lượng (Base_UoM)
    formattedDate,             // CỘT 9: Ngày chứng từ DD/MM/YYYY
    '',                        // CỘT 10: trống
    '',                        // CỘT 11: trống
  ]);

  const ws = XLSX.utils.aoa_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  downloadXLSX(wb, filename);
}

// ═══════════════════════════════════════════════════════════════════════════
// PO EXPORT — wrapper gọi shared service
// ═══════════════════════════════════════════════════════════════════════════

export function exportPOtoFAST(
  items: { productSku: string; productName: string; qtyBase: number; baseUom: string }[],
  branchName: string,
  dbWarehouseCode: string,
  poDate: string,
  nccLabel: string = ''
) {
  const warehouseCode = dbWarehouseCode || getWarehouseCode(branchName);
  const safeDate = poDate.replace(/-/g, '');
  const nccSuffix = nccLabel ? `_${nccLabel.replace(/\s+/g, '_')}` : '';
  exportToFAST11Cols(
    items.map(i => ({ productSku: i.productSku, productName: i.productName, qtyBase: i.qtyBase })),
    warehouseCode,
    poDate,
    'PO',
    `PO_FAST_${warehouseCode}_${safeDate}${nccSuffix}.xlsx`
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// WASTE EXPORT — chuyển sang shared 11-col (không dùng BOM decompose nữa)
// ═══════════════════════════════════════════════════════════════════════════

interface WasteExportItem {
  productSku: string;
  productName: string;
  qty: number;
  unitPrice: number;
  totalCost: number;
  reason: string;
  wasteType: string;
}

export function exportWasteToFAST(
  items: WasteExportItem[],
  _bomMappings: BomMapping[],
  _transactionReasons: TransactionReason[],
  branchName: string,
  warehouseCode: string,
  docDate: string,
  _masterProducts: { sku: string; baseUom: string; basePrice: number }[]
) {
  const whCode = warehouseCode || getWarehouseCode(branchName);
  const safeDate = docDate.replace(/-/g, '');
  exportToFAST11Cols(
    items.map(i => ({ productSku: i.productSku, productName: i.productName, qtyBase: i.qty })),
    whCode,
    docDate,
    'Waste',
    `WASTE_FAST_${whCode}_${safeDate}.xlsx`
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// AUDIT EXPORT — chuyển sang shared 11-col
// ═══════════════════════════════════════════════════════════════════════════

interface AuditExportItem {
  productSku: string;
  productName: string;
  qtySystem: number;
  qtyActual: number;
  baseUom: string;
  unitPrice: number;
}

export function exportAuditToFAST(
  items: AuditExportItem[],
  _transactionReasons: TransactionReason[],
  branchName: string,
  warehouseCode: string,
  docDate: string
) {
  // Chỉ xuất dòng lệch (actual ≠ system)
  const diffItems = items
    .filter(i => i.qtyActual !== i.qtySystem)
    .map(i => ({
      productSku: i.productSku,
      productName: i.productName,
      qtyBase: Math.abs(i.qtyActual - i.qtySystem),
    }));

  const whCode = warehouseCode || getWarehouseCode(branchName);
  const safeDate = docDate.replace(/-/g, '');
  exportToFAST11Cols(
    diffItems,
    whCode,
    docDate,
    'Audit',
    `AUDIT_FAST_${whCode}_${safeDate}.xlsx`
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// MASTER DATA IMPORT/EXPORT (Admin)
// ═══════════════════════════════════════════════════════════════════════════

const TEMPLATE_HEADERS = [
  'Mã SKU', 'Tên Sản Phẩm', 'Danh Mục', 'Nhà Cung Cấp',
  'Pack_UoM', 'Pack_Description', 'Base_UoM',
  'Conversion_Rate', 'Shelf_Life_Days', 'Alert_Days'
];

/** Download template .xlsx for Admin to fill in */
export function downloadMasterDataTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, 
    ['SKU001', 'Coca Cola 24 Lon', 'Nước ngọt', 'PEPSICO', 'Thùng', '1 Thùng = 24 Lon', 'Lon', 24, 180, 2],
  ]);
  // Set column widths
  ws['!cols'] = TEMPLATE_HEADERS.map(() => ({ wch: 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template');
  downloadXLSX(wb, 'MASTER_DATA_TEMPLATE.xlsx');
}

/** Export all master data to .xlsx */
export function exportMasterData(products: {
  sku: string; name: string; category: string;
  packUom: string; packDescription: string; baseUom: string;
  conversionRate: number; shelfLifeDays: number | null; alertDays: number | null;
}[]) {
  const rows: (string | number | null)[][] = [TEMPLATE_HEADERS];
  for (const p of products) {
    rows.push([
      p.sku, p.name, p.category || '', '',
      p.packUom || '', p.packDescription || '', p.baseUom || '',
      p.conversionRate || 1, p.shelfLifeDays ?? '', p.alertDays ?? 2,
    ]);
  }
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = TEMPLATE_HEADERS.map(() => ({ wch: 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'MasterData');
  const today = new Date().toISOString().split('T')[0].replace(/-/g, '');
  downloadXLSX(wb, `MASTER_DATA_EXPORT_${today}.xlsx`);
}

/** Parse imported .xlsx file → array of row objects */
export function parseMasterDataImport(file: File): Promise<Record<string, any>[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json<Record<string, any>>(ws);
        
        // Map Vietnamese headers to DB columns
        const mapped = json.map(row => ({
          sku: String(row['Mã SKU'] || '').trim(),
          name: String(row['Tên Sản Phẩm'] || '').trim(),
          category: String(row['Danh Mục'] || '').trim(),
          supplier: String(row['Nhà Cung Cấp'] || '').trim(),
          pack_uom: String(row['Pack_UoM'] || '').trim(),
          pack_description: String(row['Pack_Description'] || '').trim(),
          base_uom: String(row['Base_UoM'] || '').trim(),
          conversion_rate: parseFloat(row['Conversion_Rate']) || 1,
          shelf_life_days: parseInt(row['Shelf_Life_Days']) || null,
          alert_days: parseInt(row['Alert_Days']) || 2,
        })).filter(r => r.sku); // Filter out empty rows

        resolve(mapped);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}
