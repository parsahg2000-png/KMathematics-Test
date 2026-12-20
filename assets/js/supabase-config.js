/* Browser-safe Supabase configuration. Never place a secret/service_role key here. */
(() => {
  const SUPABASE_URL = 'https://qsbkpqtvpeevpowvxdxh.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_UIDlPZI8ylxMDSSxd6nE0Q_wh_-vPU5';
  if (!window.supabase?.createClient) {
    console.error('Supabase JS library did not load.');
    return;
  }
  window.kmSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
  );
})();
