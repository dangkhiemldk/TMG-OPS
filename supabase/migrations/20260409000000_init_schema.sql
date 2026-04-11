-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: branches
CREATE TABLE public.branches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    manager_email TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Enum cho Staff Role
CREATE TYPE staff_role AS ENUM ('Staff', 'Leader', 'Manager');

-- Table: staff (ánh xạ id sang auth.users)
CREATE TABLE public.staff (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    employee_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    branch_id UUID REFERENCES public.branches(id) ON DELETE RESTRICT,
    role staff_role NOT NULL DEFAULT 'Staff',
    permissions TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: product_groups
CREATE TABLE public.product_groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: products
CREATE TABLE public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID REFERENCES public.product_groups(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: inventory_products
CREATE TABLE public.inventory_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    sku TEXT,
    unit TEXT,
    category TEXT,
    cost_price NUMERIC(10, 2) DEFAULT 0,
    min_stock NUMERIC(10, 2) DEFAULT 0,
    max_stock NUMERIC(10, 2) DEFAULT 0,
    stock NUMERIC(10, 2) DEFAULT 0,
    shelf_life_days INTEGER,
    alert_days INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Transactions: waste_transactions
CREATE TABLE public.waste_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    date DATE NOT NULL,
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.staff(id) ON DELETE SET NULL,
    user_name TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_cost NUMERIC(15, 2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Transactions: import_transactions
CREATE TABLE public.import_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    date DATE NOT NULL,
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.staff(id) ON DELETE SET NULL,
    user_name TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_cost NUMERIC(15, 2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Transactions: audit_transactions
CREATE TABLE public.audit_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    date DATE NOT NULL,
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.staff(id) ON DELETE SET NULL,
    user_name TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tasks
CREATE TYPE task_type AS ENUM ('Check-in', 'Check-out');

CREATE TABLE public.tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    layout TEXT NOT NULL,
    type task_type NOT NULL,
    content TEXT NOT NULL,
    is_leader_only BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Shift Logs
CREATE TYPE shift_enum AS ENUM ('Ca 1', 'Ca 2');
CREATE TYPE checkin_status AS ENUM ('On-time', 'Late');
CREATE TYPE checkout_status AS ENUM ('In-progress', 'Completed');

CREATE TABLE public.shift_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    date DATE NOT NULL,
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
    staff_id UUID REFERENCES public.staff(id) ON DELETE SET NULL,
    staff_name TEXT,
    shift shift_enum NOT NULL,
    layout TEXT,
    check_in_time TIMESTAMP WITH TIME ZONE,
    check_in_status checkin_status,
    check_out_time TIMESTAMP WITH TIME ZONE,
    check_out_status checkout_status,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Payment Methods
CREATE TYPE payment_type AS ENUM ('Cash', 'Card', 'Transfer', 'E-Wallet', 'DeliveryApp');

CREATE TABLE public.payment_methods (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    type payment_type NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Cash reports
CREATE TABLE public.cash_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    shift shift_enum NOT NULL,
    cashier_name TEXT,
    manager_name TEXT,
    payments JSONB DEFAULT '{}'::jsonb,
    manual_total NUMERIC(15, 2) DEFAULT 0,
    pax INTEGER DEFAULT 0,
    bill_count INTEGER DEFAULT 0,
    man_hours NUMERIC(5, 2),
    waste_cost NUMERIC(15, 2),
    feedback_count INTEGER,
    google_stars_5 INTEGER,
    change_fund_actual NUMERIC(15, 2) DEFAULT 0,
    petty_cash_remaining NUMERIC(15, 2) DEFAULT 0,
    petty_cash_spent NUMERIC(15, 2) DEFAULT 0,
    product_sales JSONB DEFAULT '{}'::jsonb,
    group_sales JSONB DEFAULT '{}'::jsonb,
    checklist_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Targets
CREATE TABLE public.targets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
    month VARCHAR(7) NOT NULL, -- YYYY-MM
    revenue_target NUMERIC(15, 2) DEFAULT 0,
    pax_target INTEGER DEFAULT 0,
    day_weights JSONB DEFAULT '{}'::jsonb,
    special_days JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT target_branch_month_unique UNIQUE (branch_id, month)
);

-- =========================================================================
-- SECURE WITH ROW LEVEL SECURITY (RLS)
-- =========================================================================

-- 1. Helper function để lấy branch_id của nhân viên đang đăng nhập
CREATE OR REPLACE FUNCTION public.get_user_branch_id()
RETURNS UUID
LANGUAGE sql
STABLE SECURITY DEFINER -- Security Definer để lấy đúng quyền bỏ qua RLS của staff bảng nếu cần
SET search_path = public
AS $$
    SELECT branch_id FROM public.staff WHERE id = auth.uid() LIMIT 1;
$$;

-- 2. ENABLE RLS cho tất cả các bảng
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waste_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shift_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.targets ENABLE ROW LEVEL SECURITY;

-- 3. RLS POLICIES
-- Lưu ý: Những user có vai trò quản lý cao hơn có thể có các quy tắc rộng hơn,
-- mặc định dưới đây đảm bảo tính cô lập dữ liệu theo từng chi nhánh (branch_id).

-- Branches: Nhân viên có thể xem chi nhánh của mình hoặc tất cả.
CREATE POLICY "View branches" ON public.branches FOR SELECT TO authenticated USING (true);

-- Staff: Xem nhân sự cùng chi nhánh.
CREATE POLICY "View branch staff" ON public.staff FOR SELECT TO authenticated USING (branch_id = public.get_user_branch_id());
CREATE POLICY "Manage staff records" ON public.staff FOR ALL TO authenticated USING (
    branch_id = public.get_user_branch_id() AND 
    (SELECT role FROM public.staff WHERE id = auth.uid()) IN ('Manager', 'Leader')
);

-- Master Data: Products, Groups, Payment Methods (Được đọc bởi tất cả authenticated)
CREATE POLICY "View product_groups" ON public.product_groups FOR SELECT TO authenticated USING (true);
CREATE POLICY "View products" ON public.products FOR SELECT TO authenticated USING (true);
CREATE POLICY "View payment_methods" ON public.payment_methods FOR SELECT TO authenticated USING (true);
CREATE POLICY "View tasks" ON public.tasks FOR SELECT TO authenticated USING (true);

-- Inventory Products: Dữ liệu bị cắm cờ mốc chi nhánh
CREATE POLICY "Branch inventory_products" ON public.inventory_products FOR ALL TO authenticated 
USING (branch_id = public.get_user_branch_id()) 
WITH CHECK (branch_id = public.get_user_branch_id());

-- Transactions & Logs & Reports & Targets (CRUD dựa vào branch_id)
CREATE POLICY "Branch waste_transactions" ON public.waste_transactions FOR ALL TO authenticated 
USING (branch_id = public.get_user_branch_id());

CREATE POLICY "Branch import_transactions" ON public.import_transactions FOR ALL TO authenticated 
USING (branch_id = public.get_user_branch_id());

CREATE POLICY "Branch audit_transactions" ON public.audit_transactions FOR ALL TO authenticated 
USING (branch_id = public.get_user_branch_id());

CREATE POLICY "Branch shift_logs" ON public.shift_logs FOR ALL TO authenticated 
USING (branch_id = public.get_user_branch_id());

CREATE POLICY "Branch cash_reports" ON public.cash_reports FOR ALL TO authenticated 
USING (branch_id = public.get_user_branch_id());

CREATE POLICY "Branch targets" ON public.targets FOR ALL TO authenticated 
USING (branch_id = public.get_user_branch_id());
