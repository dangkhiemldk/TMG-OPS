/// <reference types="vite/client" />
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

/** Flag để các component kiểm tra trước khi gọi Supabase */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn('⚠️ VITE_SUPABASE_URL hoặc VITE_SUPABASE_ANON_KEY chưa được thiết lập.');
  console.warn('→ Trên Vercel: Settings → Environment Variables → Thêm 2 biến → Redeploy.');
}

// Tạo client — nếu thiếu URL/Key dùng dummy URL để tránh SDK throw ngay lập tức
let _supabase: SupabaseClient;
try {
  _supabase = createClient(
    supabaseUrl || 'https://dummy.supabase.co',
    supabaseAnonKey || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder'
  );
} catch (err) {
  console.error('Supabase createClient failed:', err);
  // Create absolute minimum client to prevent app crash
  _supabase = createClient(
    'https://dummy.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder'
  );
}

export const supabase = _supabase;
