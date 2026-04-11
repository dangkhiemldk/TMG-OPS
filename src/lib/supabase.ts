/// <reference types="vite/client" />
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('⚠️ VITE_SUPABASE_URL hoặc VITE_SUPABASE_ANON_KEY chưa được thiết lập.');
  console.warn('Trên Vercel: Settings → Environment Variables → Thêm 2 biến này → Redeploy.');
}

// Tạo client an toàn — nếu thiếu URL/Key thì dùng placeholder URL
// để tránh crash khi khởi tạo. Auth sẽ fail nhưng app vẫn render được.
export const supabase: SupabaseClient = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
);

/** Flag để các component kiểm tra trước khi gọi Supabase */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
