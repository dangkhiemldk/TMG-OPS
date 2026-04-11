/// <reference types="vite/client" />
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Debug: log actual env values on init
console.log('[Supabase Init]', {
  url: supabaseUrl ? supabaseUrl.substring(0, 30) + '...' : 'EMPTY',
  keyPrefix: supabaseAnonKey ? supabaseAnonKey.substring(0, 20) + '...' : 'EMPTY',
});

/** Flag để các component kiểm tra trước khi gọi Supabase */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn('⚠️ VITE_SUPABASE_URL hoặc VITE_SUPABASE_ANON_KEY chưa được thiết lập.');
}

// Hardcoded fallback — ensures auth works even if env injection fails on Vercel
const FALLBACK_URL = 'https://wmswvgugvfcrfezuquxo.supabase.co';
const FALLBACK_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indtc3d2Z3VndmZjcmZlenVxdXhvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU3MjQ4OTcsImV4cCI6MjA5MTMwMDg5N30.GzGfrCVyh-JbcU6D13m9qB2TiKEg0fe3JBjx-vlWuuw';

const finalUrl = supabaseUrl || FALLBACK_URL;
const finalKey = supabaseAnonKey || FALLBACK_KEY;

export const supabase: SupabaseClient = createClient(finalUrl, finalKey);
