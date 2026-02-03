(function () {
  async function boot() {
    await window.__mounts__.mountAll();

    window.__supabaseClient__.initSupabase();

    window.__listingsUI__.init();
    window.__accountUI__.init();
    window.__router__.init();

    await window.__authGate__.init();

    await window.__router__.refresh();
  }

  boot();
})();