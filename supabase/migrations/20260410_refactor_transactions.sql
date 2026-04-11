-- =============================================
-- REFACTOR: Flat transaction tables for Inventory
-- Replaces old JSONB-based tables
-- =============================================

-- 1. WASTE ENTRIES (Xuất Hủy - từng dòng sản phẩm)
CREATE TABLE IF NOT EXISTS public.waste_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
    user_id UUID,
    product_sku TEXT NOT NULL,
    product_name TEXT,
    waste_type TEXT NOT NULL DEFAULT 'HUY_BO',  -- 'HUY_BO' | 'HUY_TRA'
    reason TEXT,
    qty NUMERIC(10,2) NOT NULL DEFAULT 0,
    unit_price NUMERIC(10,2) DEFAULT 0,
    total_cost NUMERIC(15,2) DEFAULT 0,
    missing_price BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. IMPORT ENTRIES (Nhập Kho - từng dòng sản phẩm)
CREATE TABLE IF NOT EXISTS public.import_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
    user_id UUID,
    product_sku TEXT NOT NULL,
    product_name TEXT,
    qty NUMERIC(10,2) NOT NULL DEFAULT 0,
    unit_price NUMERIC(10,2) DEFAULT 0,
    total_cost NUMERIC(15,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. AUDIT ENTRIES (Kiểm Kê - mỗi lô là 1 dòng)
CREATE TABLE IF NOT EXISTS public.audit_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
    user_id UUID,
    audit_date DATE NOT NULL DEFAULT CURRENT_DATE,
    product_sku TEXT NOT NULL,
    product_name TEXT,
    qty NUMERIC(10,2) NOT NULL DEFAULT 0,
    unit TEXT,
    nsx DATE,
    hsd DATE,
    batch_no TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- RLS for new tables
-- =============================================
ALTER TABLE public.waste_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Branch waste_entries" ON public.waste_entries
    FOR ALL TO authenticated
    USING (branch_id = public.get_user_branch_id());

CREATE POLICY "Branch import_entries" ON public.import_entries
    FOR ALL TO authenticated
    USING (branch_id = public.get_user_branch_id());

CREATE POLICY "Branch audit_entries" ON public.audit_entries
    FOR ALL TO authenticated
    USING (branch_id = public.get_user_branch_id());

-- =============================================
-- Indexes for performance on common queries
-- =============================================
CREATE INDEX IF NOT EXISTS idx_waste_entries_branch_created
    ON public.waste_entries (branch_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_import_entries_branch_created
    ON public.import_entries (branch_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_entries_branch_date_sku
    ON public.audit_entries (branch_id, audit_date DESC, product_sku);
