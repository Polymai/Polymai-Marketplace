(function () {
  function setHidden(el, hidden) {
    if (!el) return;
    if (hidden) el.classList.add("app-hidden");
    else el.classList.remove("app-hidden");
  }

  function setStatus(el, kind, msg) {
    if (!el) return;
    el.classList.remove("is-error", "is-ok", "app-hidden");
    el.textContent = msg || "";
    if (kind === "error") el.classList.add("is-error");
    if (kind === "ok") el.classList.add("is-ok");
    if (!msg) el.classList.add("app-hidden");
  }

  async function refreshAccountFields() {
    var sb = window.__sb__;
    var emailEl = document.querySelector("[data-account-email]");
    var dnInput = document.getElementById("account-display-name");

    var res = await sb.auth.getUser();
    var user = res && res.data ? res.data.user : null;

    if (emailEl) emailEl.textContent = user && user.email ? user.email : "";
    if (dnInput) dnInput.value = user && user.user_metadata && user.user_metadata.display_name ? String(user.user_metadata.display_name) : "";
  }

  function bindAccountUI() {
    var sb = window.__sb__;
    var logoutBtn = document.querySelector("[data-account-logout]");
    var profileForm = document.querySelector("[data-account-profile-form]");
    var passwordForm = document.querySelector("[data-account-password-form]");

    var profileStatus = document.getElementById("account-profile-status");
    var passwordStatus = document.getElementById("account-password-status");

    if (logoutBtn) {
      logoutBtn.addEventListener("click", async function () {
        await sb.auth.signOut();
        window.location.hash = "#/";
      });
    }

    if (profileForm) {
      profileForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        setStatus(profileStatus, "ok", "Saving...");
        try {
          var dn = String(profileForm.display_name.value || "").trim();
          var upd = await sb.auth.updateUser({ data: { display_name: dn } });
          if (upd.error) throw upd.error;
          setStatus(profileStatus, "ok", "Saved.");
          await refreshAccountFields();
        } catch (err) {
          setStatus(profileStatus, "error", err && err.message ? err.message : "Save failed");
        }
      });
    }

    if (passwordForm) {
      passwordForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        setStatus(passwordStatus, "ok", "Updating...");
        try {
          var pw = String(passwordForm.password.value || "");
          if (pw.length < 8) throw new Error("Password must be at least 8 characters.");
          var upd = await sb.auth.updateUser({ password: pw });
          if (upd.error) throw upd.error;
          passwordForm.password.value = "";
          setStatus(passwordStatus, "ok", "Password updated.");
        } catch (err) {
          setStatus(passwordStatus, "error", err && err.message ? err.message : "Update failed");
        }
      });
    }
  }

  async function showAccount() {
    var profileStatus = document.getElementById("account-profile-status");
    var passwordStatus = document.getElementById("account-password-status");
    setStatus(profileStatus, "", "");
    setStatus(passwordStatus, "", "");
    await refreshAccountFields();
  }

  function refreshIfVisible() {
    var el = document.getElementById("app-account");
    if (el && !el.classList.contains("app-hidden")) showAccount();
  }

  function init() {
    bindAccountUI();
  }

  window.__accountUI__ = {
    init: init,
    showAccount: showAccount,
    refreshIfVisible: refreshIfVisible
  };
})();