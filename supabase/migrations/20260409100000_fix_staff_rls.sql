-- Migration: Allow newly registered users to insert their own staff record
-- This fixes the chicken-and-egg problem where RLS requires staff.branch_id
-- but the user hasn't created their staff record yet.

-- Drop the restrictive policy that prevents new users from creating their profile
DROP POLICY IF EXISTS "Manage staff records" ON public.staff;

-- Allow authenticated users to INSERT their own staff record (self-registration)
CREATE POLICY "Insert own staff record" ON public.staff
  FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

-- Allow viewing staff in same branch
-- (keep existing "View branch staff" policy)

-- Allow managers/leaders to update staff in their branch  
CREATE POLICY "Manage staff records" ON public.staff
  FOR UPDATE TO authenticated
  USING (
    branch_id = public.get_user_branch_id() AND
    (SELECT role FROM public.staff WHERE id = auth.uid()) IN ('Manager', 'Leader')
  );

-- Allow managers to delete staff in their branch
CREATE POLICY "Delete staff records" ON public.staff
  FOR DELETE TO authenticated
  USING (
    branch_id = public.get_user_branch_id() AND
    (SELECT role FROM public.staff WHERE id = auth.uid()) = 'Manager'
  );

-- Also allow users to view their own staff record (even before branch check)
DROP POLICY IF EXISTS "View branch staff" ON public.staff;
CREATE POLICY "View own or branch staff" ON public.staff
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR branch_id = public.get_user_branch_id());
