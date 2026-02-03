(function () {
  function requireConfig() {
    if (!window.__DATA__ || !window.__DATA__.supabase) throw new Error("Missing window.__DATA__.supabase");
    if (!window.__DATA__.supabase.url || !window.__DATA__.supabase.anonKey) throw new Error("Invalid Supabase config");
    if (!window.supabase || !window.supabase.createClient) throw new Error("Supabase library not loaded");
    return window.__DATA__.supabase;
  }

  function initSupabase() {
    var cfg = requireConfig();
    var client = window.supabase.createClient(cfg.url, cfg.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    window.__sb__ = client;
    return client;
  }

  window.__supabaseClient__ = { initSupabase: initSupabase };
})();