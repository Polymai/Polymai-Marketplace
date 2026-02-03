(function () {
  function setHidden(el, hidden) {
    if (!el) return;
    if (hidden) el.classList.add("app-hidden");
    else el.classList.remove("app-hidden");
  }

  function text(el, v) {
    if (!el) return;
    el.textContent = v == null ? "" : String(v);
  }

  function money(n) {
    var v = Number(n || 0);
    return new Intl.NumberFormat(undefined, { style: "currency", currency: "SEK", maximumFractionDigits: 0 }).format(v);
  }

  function fmtDate(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    } catch (_e) {
      return "";
    }
  }

  function categoryLabel(cat) {
    var c = String(cat || "other");
    if (c === "vehicles") return "Vehicles";
    if (c === "home") return "Home";
    if (c === "electronics") return "Electronics";
    if (c === "sports") return "Sports";
    return "Other";
  }

  function ensureTemplate() {
    var tpl = document.getElementById("tpl-listing-card");
    if (!tpl) throw new Error("Missing tpl-listing-card");
    var html = tpl.innerHTML || "";
    if (!html.trim()) throw new Error("Listing card template not mounted");
    return html;
  }

  function setListingImage(el, imageUrl) {
    if (!el) return;
    var url = String(imageUrl || "").trim();
    if (url) {
      el.style.backgroundImage = 'url("' + url.replace(/"/g, "%22") + '")';
      el.setAttribute("aria-label", "Listing image");
      el.setAttribute("data-has-image", "true");
    } else {
      el.style.backgroundImage = "";
      el.setAttribute("aria-label", "Listing image placeholder");
      el.removeAttribute("data-has-image");
    }
  }

  function renderCards(rows) {
    var container = document.getElementById("market-results");
    var empty = document.getElementById("market-empty");
    if (!container || !empty) return;

    container.innerHTML = "";
    if (!rows || rows.length === 0) {
      setHidden(empty, false);
      return;
    }
    setHidden(empty, true);

    var tplHtml = ensureTemplate();

    for (var i = 0; i < rows.length; i++) {
      var item = rows[i];
      var wrap = document.createElement("div");
      wrap.innerHTML = tplHtml.trim();
      var card = wrap.firstElementChild;

      card.setAttribute("data-id", item.id);

      text(card.querySelector("[data-title]"), item.title);
      text(card.querySelector("[data-price]"), money(item.price));
      text(card.querySelector("[data-category]"), categoryLabel(item.category));
      text(card.querySelector("[data-location]"), item.location || "—");
      text(card.querySelector("[data-created]"), fmtDate(item.created_at));

      setListingImage(card.querySelector("[data-listing-image]"), item.imageUrl);

      var snip = item.description.trim();
      if (snip.length > 90) snip = snip.slice(0, 90).trim() + "…";
      text(card.querySelector("[data-snippet]"), snip);

      card.addEventListener("click", function (e) {
        var id = e.currentTarget.getAttribute("data-id");
        window.__router__.go("/listing/" + id);
      });

      container.appendChild(card);
    }
  }

  function setCategoryPressed(activeCat) {
    var chips = document.querySelectorAll('[data-market-categories] [data-cat]');
    for (var i = 0; i < chips.length; i++) {
      var c = chips[i].getAttribute("data-cat");
      chips[i].setAttribute("aria-pressed", c === activeCat ? "true" : "false");
    }
  }

  function getUserLabel(session) {
    var u = session && session.user ? session.user : null;
    if (!u) return "";
    var md = u.user_metadata || {};
    return String(md.display_name || u.email || "");
  }

  function setDetailModel(model) {
    var root = document.querySelector("[data-detail-root]");
    if (!root) return;

    text(root.querySelector("[data-detail-title]"), model ? model.title : "");
    text(root.querySelector("[data-detail-category]"), model ? categoryLabel(model.category) : "");
    text(root.querySelector("[data-detail-location]"), model ? (model.location || "—") : "");
    text(root.querySelector("[data-detail-created]"), model ? fmtDate(model.created_at) : "");
    text(root.querySelector("[data-detail-price]"), model ? money(model.price) : "");
    text(root.querySelector("[data-detail-body]"), model ? model.description : "");
    text(root.querySelector("[data-detail-seller]"), model ? ("Seller: " + (model.seller_name || "—")) : "");

    setListingImage(root.querySelector("[data-detail-image]"), model ? model.imageUrl : "");
  }

  function setFormMessage(kind, msg) {
    var box = document.getElementById("listing-form-msg");
    if (!box) return;
    box.classList.remove("auth-error", "auth-success", "app-hidden");
    box.textContent = msg || "";
    if (kind === "error") box.classList.add("auth-error");
    if (kind === "success") box.classList.add("auth-success");
    if (!msg) box.classList.add("app-hidden");
  }

  function setFormMode(mode, id) {
    var title = document.querySelector("[data-form-title]");
    var delBtn = document.querySelector("[data-form-delete]");
    if (title) title.textContent = mode === "edit" ? "Edit listing" : "Post a listing";
    setHidden(delBtn, mode !== "edit");
    if (delBtn) delBtn.setAttribute("data-id", id || "");
  }

  function fillForm(model) {
    var form = document.querySelector("[data-listing-form]");
    if (!form) return;
    form.title.value = model ? model.title : "";
    form.price.value = model ? String(model.price || 0) : "";
    form.category.value = model ? model.category : "other";
    form.location.value = model ? (model.location || "") : "";
    form.description.value = model ? (model.description || "") : "";
    if (form.imageUrl) form.imageUrl.value = model ? (model.imageUrl || "") : "";
  }

  async function refreshMarketplace(q, cat) {
    var data = window.__listingsData__;
    if (!data) return;

    var query = (q || "").trim();
    var category = cat || "all";
    setCategoryPressed(category);

    var subtitle = document.getElementById("market-subtitle");
    if (subtitle) {
      var parts = [];
      if (category && category !== "all") parts.push("Category: " + categoryLabel(category));
      if (query) parts.push('Search: "' + query + '"');
      subtitle.textContent = parts.length ? parts.join(" · ") : "Search and filter by category.";
    }

    var rows;
    if (query || (category && category !== "all")) rows = await data.search(query, category, 60);
    else rows = await data.listLatest(60);

    renderCards(rows);
  }

  function bindMarketplaceControls() {
    var searchForm = document.querySelector("[data-market-search-form]");
    var searchInput = document.querySelector("[data-market-search]");
    var categories = document.querySelector("[data-market-categories]");
    var createBtn = document.querySelector("[data-market-create]");

    if (searchForm) {
      searchForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var q = searchInput ? String(searchInput.value || "") : "";
        var activeCat = window.__marketState__ ? window.__marketState__.category : "all";
        window.__marketState__ = { q: q, category: activeCat };
        refreshMarketplace(q, activeCat);
      });
    }

    if (categories) {
      categories.addEventListener("click", function (e) {
        var t = e.target;
        if (!t || !t.getAttribute) return;
        var cat = t.getAttribute("data-cat");
        if (!cat) return;
        var q = window.__marketState__ ? window.__marketState__.q : "";
        window.__marketState__ = { q: q, category: cat };
        refreshMarketplace(q, cat);
      });
    }

    if (createBtn) {
      createBtn.addEventListener("click", function () {
        window.__router__.go("/listing/new");
      });
    }
  }

  function bindDetailControls() {
    var backBtn = document.querySelector("[data-detail-back]");
    var editBtn = document.querySelector("[data-detail-edit]");

    if (backBtn) {
      backBtn.addEventListener("click", function () {
        window.__router__.go("/marketplace");
      });
    }

    if (editBtn) {
      editBtn.addEventListener("click", function () {
        var id = editBtn.getAttribute("data-id");
        if (id) window.__router__.go("/listing/edit/" + id);
      });
    }
  }

  function bindFormControls() {
    var cancelBtn = document.querySelector("[data-form-cancel]");
    var delBtn = document.querySelector("[data-form-delete]");
    var form = document.querySelector("[data-listing-form]");

    if (cancelBtn) {
      cancelBtn.addEventListener("click", function () {
        window.__router__.go("/marketplace");
      });
    }

    if (delBtn) {
      delBtn.addEventListener("click", async function () {
        var id = delBtn.getAttribute("data-id");
        if (!id) return;
        setFormMessage("success", "Deleting...");
        try {
          await window.__listingsData__.deleteListing(id);
          setFormMessage("", "");
          window.__router__.go("/marketplace");
          refreshIfVisible();
        } catch (e) {
          setFormMessage("error", e && e.message ? e.message : "Delete failed");
        }
      });
    }

    if (form) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        setFormMessage("success", "Saving...");

        var mode = form.getAttribute("data-mode") || "create";
        var id = form.getAttribute("data-id") || "";

        try {
          var sb = window.__sb__;
          var sessRes = await sb.auth.getSession();
          var session = sessRes && sessRes.data ? sessRes.data.session : null;
          var sellerName = getUserLabel(session);

          var input = {
            title: String(form.title.value || ""),
            price: Number(form.price.value || 0),
            category: String(form.category.value || "other"),
            location: String(form.location.value || ""),
            description: String(form.description.value || ""),
            imageUrl: form.imageUrl ? String(form.imageUrl.value || "") : "",
            seller_name: sellerName
          };

          var saved;
          if (mode === "edit") saved = await window.__listingsData__.updateListing(id, input);
          else saved = await window.__listingsData__.createListing(input);

          setFormMessage("", "");
          window.__router__.go("/listing/" + saved.id);
          refreshIfVisible();
        } catch (err) {
          setFormMessage("error", err && err.message ? err.message : "Save failed");
        }
      });
    }
  }

  async function showMarketplace() {
    var st = window.__marketState__ || { q: "", category: "all" };
    await refreshMarketplace(st.q, st.category);
  }

  async function showDetail(id) {
    var data = window.__listingsData__;
    if (!data) return;
    var model = await data.getById(id);
    if (!model) {
      setDetailModel({ title: "Not found", description: "This listing does not exist.", price: 0, category: "other", location: "", created_at: new Date().toISOString(), seller_name: "" });
      return;
    }
    setDetailModel(model);

    var editBtn = document.querySelector("[data-detail-edit]");
    if (editBtn) editBtn.setAttribute("data-id", model.id);

    try {
      var sb = window.__sb__;
      var ures = await sb.auth.getUser();
      var uid = ures && ures.data && ures.data.user ? ures.data.user.id : null;
      setHidden(editBtn, !uid || uid !== model.created_by);
    } catch (_e) {
      setHidden(editBtn, true);
    }
  }

  async function showForm(mode, id) {
    setFormMessage("", "");
    var form = document.querySelector("[data-listing-form]");
    if (!form) return;

    form.setAttribute("data-mode", mode);
    form.setAttribute("data-id", id || "");
    setFormMode(mode, id || "");

    if (mode === "edit" && id) {
      try {
        var model = await window.__listingsData__.getById(id);
        if (!model) throw new Error("Listing not found");
        fillForm(model);
      } catch (e) {
        fillForm(null);
        setFormMessage("error", e && e.message ? e.message : "Could not load listing");
      }
      return;
    }

    fillForm(null);
  }

  function refreshIfVisible() {
    var main = document.getElementById("app-main");
    if (main && !main.classList.contains("app-hidden")) showMarketplace();
  }

  function init() {
    bindMarketplaceControls();
    bindDetailControls();
    bindFormControls();
  }

  window.__listingsUI__ = {
    init: init,
    showMarketplace: showMarketplace,
    showDetail: showDetail,
    showForm: showForm,
    refreshIfVisible: refreshIfVisible
  };
})();