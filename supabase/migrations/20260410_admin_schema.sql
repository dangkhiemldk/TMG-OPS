-- =============================================
-- Admin Dashboard: Schema upgrades
-- =============================================

-- 1. Mở rộng role enum thêm 'Admin'
ALTER TYPE staff_role ADD VALUE IF NOT EXISTS 'Admin';

-- 2. Thêm pack_description vào master_products
ALTER TABLE public.master_products ADD COLUMN IF NOT EXISTS pack_description TEXT;
-- VD: "1 Thùng = 24 Lon", "1 Bao = 25 Kg"

-- 3. Thêm warehouse_code vào branches
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS warehouse_code TEXT;
UPDATE public.branches SET warehouse_code = 'TM-Q7'   WHERE name ILIKE '%PHÚ MỸ HƯNG%';
UPDATE public.branches SET warehouse_code = 'DN-CLON'  WHERE name ILIKE '%CHỢ LỚN%';
UPDATE public.branches SET warehouse_code = 'DD-SALA'  WHERE name ILIKE '%THISO%';
UPDATE public.branches SET warehouse_code = 'DH-CVL'   WHERE name ILIKE '%CHÂU VĂN LIÊM%';

-- 4. Branch ↔ Product mapping (SKU nào được bán ở chi nhánh nào)
CREATE TABLE IF NOT EXISTS public.branch_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
    product_sku TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(branch_id, product_sku)
);

ALTER TABLE public.branch_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View branch_products" ON public.branch_products
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Manage branch_products" ON public.branch_products
    FOR ALL TO authenticated
    USING ((SELECT role FROM public.staff WHERE id = auth.uid()) IN ('Admin', 'Manager'));

-- 5. Product ↔ Supplier mapping (SKU nào thuộc NCC nào)
CREATE TABLE IF NOT EXISTS public.product_suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_sku TEXT NOT NULL,
    supplier_code TEXT NOT NULL,   -- 'BEP_HANG_BEP', 'BEP_HANG_KHO', 'PEPSICO', 'RAU'
    supplier_name TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(product_sku, supplier_code)
);

ALTER TABLE public.product_suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View product_suppliers" ON public.product_suppliers
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Manage product_suppliers" ON public.product_suppliers
    FOR ALL TO authenticated
    USING ((SELECT role FROM public.staff WHERE id = auth.uid()) IN ('Admin', 'Manager'));

-- Indexes
CREATE INDEX IF NOT EXISTS idx_branch_products_branch ON public.branch_products (branch_id);
CREATE INDEX IF NOT EXISTS idx_branch_products_sku ON public.branch_products (product_sku);
CREATE INDEX IF NOT EXISTS idx_product_suppliers_sku ON public.product_suppliers (product_sku);
CREATE INDEX IF NOT EXISTS idx_product_suppliers_code ON public.product_suppliers (supplier_code);
