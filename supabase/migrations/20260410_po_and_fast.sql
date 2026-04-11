-- =============================================
-- PO Module + UoM + BOM + FAST Codes
-- =============================================

-- 1. Mở rộng master_products với UoM kép
ALTER TABLE public.master_products ADD COLUMN IF NOT EXISTS base_uom TEXT;
ALTER TABLE public.master_products ADD COLUMN IF NOT EXISTS pack_uom TEXT;
ALTER TABLE public.master_products ADD COLUMN IF NOT EXISTS conversion_rate NUMERIC(10,2) DEFAULT 1;
-- Migrate unit cũ → base_uom
UPDATE public.master_products SET base_uom = unit WHERE base_uom IS NULL AND unit IS NOT NULL;

-- 2. BOM Mapping (Định mức: 1 Thành phẩm → N NVL)
CREATE TABLE IF NOT EXISTS public.bom_mapping (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    finished_sku TEXT NOT NULL,
    finished_name TEXT,
    material_sku TEXT NOT NULL,
    material_name TEXT,
    qty_per_unit NUMERIC(10,4) NOT NULL DEFAULT 0,
    material_uom TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.bom_mapping ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View bom_mapping" ON public.bom_mapping FOR SELECT TO authenticated USING (true);
CREATE POLICY "Manage bom_mapping" ON public.bom_mapping FOR ALL TO authenticated
  USING ((SELECT role FROM public.staff WHERE id = auth.uid()) IN ('Manager', 'Leader'));

-- 3. Transaction Reasons (FAST Codes)
CREATE TABLE IF NOT EXISTS public.transaction_reasons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_type TEXT NOT NULL,
    reason_name TEXT NOT NULL,
    fast_trans_code TEXT NOT NULL,
    fast_account TEXT,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.transaction_reasons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View transaction_reasons" ON public.transaction_reasons FOR SELECT TO authenticated USING (true);
CREATE POLICY "Manage transaction_reasons" ON public.transaction_reasons FOR ALL TO authenticated
  USING ((SELECT role FROM public.staff WHERE id = auth.uid()) IN ('Manager', 'Leader'));

-- Seed sample FAST codes
INSERT INTO public.transaction_reasons (transaction_type, reason_name, fast_trans_code, fast_account, description) VALUES
  ('WASTE_HUY_BO', 'Hết hạn sử dụng', 'XH001', '6324', 'Xuất hủy NVL hết hạn'),
  ('WASTE_HUY_BO', 'Hỏng do bảo quản', 'XH002', '6324', 'Xuất hủy NVL hỏng'),
  ('WASTE_HUY_BO', 'Sai định lượng', 'XH003', '6325', 'Xuất hủy do sai định lượng'),
  ('WASTE_HUY_BO', 'Khách phàn nàn', 'XH004', '6325', 'Xuất hủy do khách trả'),
  ('WASTE_HUY_TRA', 'Trả NCC', 'XH005', '1561', 'Xuất trả nhà cung cấp'),
  ('WASTE_HUY_TRA', 'Trả bếp trung tâm', 'XH006', '1561', 'Xuất trả bếp trung tâm'),
  ('PO', 'Nhập kho NVL', 'NM001', '1561', 'Nhập mua nguyên vật liệu'),
  ('AUDIT_THUA', 'Thừa kiểm kê', 'NK001', '1561', 'Nhập kho do thừa kiểm kê'),
  ('AUDIT_THIEU', 'Thiếu kiểm kê', 'XK001', '6324', 'Xuất kho do thiếu kiểm kê');

-- 4. PO Entries (Đặt hàng)
CREATE TABLE IF NOT EXISTS public.po_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
    user_id UUID,
    po_type TEXT NOT NULL DEFAULT 'BEP',
    product_sku TEXT NOT NULL,
    product_name TEXT,
    qty_pack NUMERIC(10,2) NOT NULL DEFAULT 0,
    pack_uom TEXT,
    qty_base NUMERIC(10,2) NOT NULL DEFAULT 0,
    base_uom TEXT,
    unit_price NUMERIC(10,2) DEFAULT 0,
    total_cost NUMERIC(15,2) DEFAULT 0,
    status TEXT DEFAULT 'DRAFT',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.po_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Branch po_entries" ON public.po_entries FOR ALL TO authenticated
  USING (branch_id = public.get_user_branch_id());

CREATE INDEX IF NOT EXISTS idx_po_entries_branch_created ON public.po_entries (branch_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bom_finished ON public.bom_mapping (finished_sku);

-- 5. Seed sample BOM data
INSERT INTO public.bom_mapping (finished_sku, finished_name, material_sku, material_name, qty_per_unit, material_uom) VALUES
  ('MENU_COM_GA', 'Cơm Nước Cốt Gà', 'BG0003', 'Gạo cơm gà', 90, 'Gram'),
  ('MENU_COM_GA', 'Cơm Nước Cốt Gà', 'BP0056', 'Thịt gà fillet', 120, 'Gram'),
  ('MENU_COM_GA', 'Cơm Nước Cốt Gà', 'BP0041', 'Nước sốt trộn mì Đông Nguyên', 30, 'Gram'),
  ('MENU_MI_KHO', 'Mì Khô Đông Nguyên', 'DK0057', 'Mì trứng', 1, 'vắt'),
  ('MENU_MI_KHO', 'Mì Khô Đông Nguyên', 'BP0040', 'Sa tế trộn mì Đông Nguyên', 25, 'Gram'),
  ('MENU_MI_KHO', 'Mì Khô Đông Nguyên', 'BP0066', 'Tóp mỡ', 15, 'Gram');
