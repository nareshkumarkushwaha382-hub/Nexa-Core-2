import { createClient } from 
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://hatzbtpcdgduyucdjsad.supabase.co';

// Apni existing Supabase anon/public key yahan paste karo.
const SUPABASE_ANON_KEY = 'sb_publishable_gyNur8Bx4eBr5o40hbtAwg_liwlRB08';

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);
