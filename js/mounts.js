(function () {
  function isTemplateEl(el) {
    return el && el.tagName && el.tagName.toUpperCase() === "TEMPLATE";
  }

  async function mountOne(id, fragmentPath) {
    var target = document.getElementById(id);
    if (!target) throw new Error("Mount target not found: " + id);

    var res = await fetch(fragmentPath, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to load fragment: " + fragmentPath);
    var html = await res.text();

    if (isTemplateEl(target)) {
      target.innerHTML = html;
      return;
    }
    target.innerHTML = html;
  }

  async function mountAll() {
    await mountOne("app-header", "html/header.html");
    await mountOne("auth-root", "html/auth.html");
    await mountOne("app-main", "html/marketplace.html");
    await mountOne("app-listing-detail", "html/listingDetail.html");
    await mountOne("app-listing-form", "html/listingForm.html");
    await mountOne("app-account", "html/account.html");
    await mountOne("app-footer", "html/footer.html");
    await mountOne("tpl-listing-card", "html/listingCard.html");
  }

  window.__mounts__ = {
    mountAll: mountAll
  };
})();