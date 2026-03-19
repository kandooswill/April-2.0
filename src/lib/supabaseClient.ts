import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = `https://eewnqmiudqxxvdjthdzo.supabase.co`;
const SUPABASE_ANON_KEY = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVld25xbWl1ZHF4eHZkanRoZHpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM4NDg4MzAsImV4cCI6MjA4OTQyNDgzMH0.xWrmUB4iZAnET54F0yQTNIR6zHZfgOkz4Ze72_z7xho`;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    storageKey: 'business-hub-auth',
    autoRefreshToken: true,
    detectSessionInUrl: false,
    lock: {
      enabled: false,
    },
  },
});
