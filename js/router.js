(function () {
  function $(id) {
    return document.getElementById(id);
  }

  function setHidden(el, hidden) {
    if (!el) return;
    if (hidden) el.classList.add("app-hidden");
    else el.classList.remove("app-hidden");
  }

  function isLoggedIn() {
    var sb = window.__sb__;
    var u = sb && sb.auth ? sb.auth.getUser : null;
    return !!(window.__session__ && window.__session__.user);
  }

  function parseHash() {
    var h = (window.location.hash || "").replace(/^#/, "");
    if (!h) return { route: "marketplace" };

    var parts = h.split("/").filter(Boolean);
    if (parts.length === 0) return { route: "marketplace" };

    if (parts[0] === "marketplace") return { route: "marketplace" };
    if (parts[0] === "account") return { route: "account" };

    if (parts[0] === "listing") {
      if (parts[1] === "new") return { route: "listingForm", mode: "create" };
      if (parts[1] === "edit" && parts[2]) return { route: "listingForm", mode: "edit", id: parts[2] };
      if (parts[1]) return { route: "listingDetail", id: parts[1] };
    }

    return { route: "marketplace" };
  }

  function setView(view) {
    setHidden($("app-main"), view !== "marketplace");
    setHidden($("app-listing-detail"), view !== "listingDetail");
    setHidden($("app-listing-form"), view !== "listingForm");
    setHidden($("app-account"), view !== "account");
  }

  async function refreshSessionCache() {
    var sb = window.__sb__;
    if (!sb) return;
    var res = await sb.auth.getSession();
    window.__session__ = res && res.data ? res.data.session : null;
  }

  async function applyRoute() {
    await refreshSessionCache();

    if (!window.__session__) {
      setView("marketplace");
      setHidden($("app-main"), true);
      setHidden($("app-listing-detail"), true);
      setHidden($("app-listing-form"), true);
      setHidden($("app-account"), true);
      return;
    }

    var parsed = parseHash();

    if (parsed.route === "marketplace") {
      setView("marketplace");
      if (window.__listingsUI__ && window.__listingsUI__.showMarketplace) window.__listingsUI__.showMarketplace();
      return;
    }

    if (parsed.route === "account") {
      setView("account");
      if (window.__accountUI__ && window.__accountUI__.showAccount) window.__accountUI__.showAccount();
      return;
    }

    if (parsed.route === "listingDetail") {
      setView("listingDetail");
      if (window.__listingsUI__ && window.__listingsUI__.showDetail) window.__listingsUI__.showDetail(parsed.id);
      return;
    }

    if (parsed.route === "listingForm") {
      setView("listingForm");
      if (window.__listingsUI__ && window.__listingsUI__.showForm) window.__listingsUI__.showForm(parsed.mode, parsed.id || null);
      return;
    }

    setView("marketplace");
    if (window.__listingsUI__ && window.__listingsUI__.showMarketplace) window.__listingsUI__.showMarketplace();
  }

  function init() {
    window.addEventListener("hashchange", function () {
      applyRoute();
    });
  }

  function go(path) {
    window.location.hash = path;
  }

  function refresh() {
    applyRoute();
  }

  window.__router__ = { init: init, go: go, refresh: refresh };
})();