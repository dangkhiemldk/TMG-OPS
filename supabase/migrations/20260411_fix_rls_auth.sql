-- ============================================================================
-- FIX RLS: Cho phép anon xem branches (cần cho form đăng ký)
-- và cho phép user mới tạo staff profile
-- ============================================================================

-- 1. Branches: Cho phép ANON đọc (cần cho dropdown đăng ký)
DROP POLICY IF EXISTS "View branches" ON public.branches;
DROP POLICY IF EXISTS "View branches anon" ON public.branches;

CREATE POLICY "View branches for all" 
  ON public.branches 
  FOR SELECT 
  TO anon, authenticated 
  USING (true);

-- 2. Staff: Cho phép INSERT cho authenticated (đăng ký tạo profile)
-- Drop old insert policy if exists
DROP POLICY IF EXISTS "Staff insert own profile" ON public.staff;
DROP POLICY IF EXISTS "Users can insert own staff profile" ON public.staff;

CREATE POLICY "Users can insert own staff profile" 
  ON public.staff 
  FOR INSERT 
  TO authenticated 
  WITH CHECK (id = auth.uid());

-- 3. Staff: Cho phép user xem chính mình (cần cho AuthContext)
DROP POLICY IF EXISTS "Staff read own profile" ON public.staff;

CREATE POLICY "Staff read own profile" 
  ON public.staff 
  FOR SELECT 
  TO authenticated 
  USING (id = auth.uid() OR branch_id = public.get_user_branch_id());
