-- Cập nhật cấu trúc bảng master_products bổ sung cấu hình đóng gói

ALTER TABLE public.master_products 
  ADD COLUMN IF NOT EXISTS pack_uom TEXT,
  ADD COLUMN IF NOT EXISTS base_uom TEXT,
  ADD COLUMN IF NOT EXISTS conversion_rate DECIMAL DEFAULT 1;

-- Cập nhật policy cho phép Admin cũng được update master_products (do policy cũ chỉ ghi Manager, Leader)
DROP POLICY IF EXISTS "Manage master products" ON public.master_products;
CREATE POLICY "Manage master products" ON public.master_products
  FOR ALL TO authenticated
  USING (
    (SELECT role FROM public.staff WHERE id = auth.uid()) IN ('Manager', 'Leader', 'Admin')
  );
