-- =============================================
-- Nâng cấp Schema: Shelf Life, Alert Days, Branch Product Configs
-- =============================================

-- 1. Mở rộng master_products: thêm shelf_life_days & alert_days
ALTER TABLE public.master_products ADD COLUMN IF NOT EXISTS shelf_life_days INT;
ALTER TABLE public.master_products ADD COLUMN IF NOT EXISTS alert_days INT DEFAULT 2;

-- 2. Bảng cấu hình tồn kho theo Chi Nhánh × SKU × NCC
--    Cho phép 1 SKU tại 1 chi nhánh mua từ NHIỀU NCC cùng lúc
CREATE TABLE IF NOT EXISTS public.branch_product_configs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
    product_sku TEXT NOT NULL,
    supplier_code TEXT,
    min_stock DECIMAL DEFAULT 0,
    max_stock DECIMAL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(branch_id, product_sku, supplier_code)
);

-- RLS
ALTER TABLE public.branch_product_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View branch_product_configs" ON public.branch_product_configs
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Manage branch_product_configs" ON public.branch_product_configs
    FOR ALL TO authenticated
    USING (
        (SELECT role FROM public.staff WHERE id = auth.uid()) IN ('Admin', 'Manager')
    );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_bpc_branch ON public.branch_product_configs (branch_id);
CREATE INDEX IF NOT EXISTS idx_bpc_sku ON public.branch_product_configs (product_sku);
CREATE INDEX IF NOT EXISTS idx_bpc_supplier ON public.branch_product_configs (supplier_code);
