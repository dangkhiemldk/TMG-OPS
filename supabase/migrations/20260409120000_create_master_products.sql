-- Create master_products table to sync with Google Sheets

CREATE TABLE IF NOT EXISTS public.master_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT,
    unit TEXT,
    base_price DECIMAL DEFAULT 0,
    warning_days INT,
    min_stock DECIMAL DEFAULT 0,
    max_stock DECIMAL DEFAULT 0,
    expiration_days INT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Enable RLS
ALTER TABLE public.master_products ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to view master products
CREATE POLICY "View master products" ON public.master_products
  FOR SELECT TO authenticated
  USING (true);

-- Allow Managers and Leaders to manage master products
CREATE POLICY "Manage master products" ON public.master_products
  FOR ALL TO authenticated
  USING (
    (SELECT role FROM public.staff WHERE id = auth.uid()) IN ('Manager', 'Leader')
  );
