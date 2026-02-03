(function () {
  function $(sel) {
    return document.querySelector(sel);
  }

  function setHidden(el, hidden) {
    if (!el) return;
    if (hidden) el.classList.add("app-hidden");
    else el.classList.remove("app-hidden");
  }

  function setNavLoggedIn(loggedIn) {
    var linkNew = document.querySelector('[data-nav="new"]');
    var linkAccount = document.querySelector('[data-nav="account"]');
    setHidden(linkNew, !loggedIn);
    setHidden(linkAccount, !loggedIn);
  }

  function showLoggedOut() {
    setHidden($("#auth-root"), false);

    setHidden($("#app-main"), true);
    setHidden($("#app-listing-detail"), true);
    setHidden($("#app-listing-form"), true);
    setHidden($("#app-account"), true);

    setNavLoggedIn(false);
  }

  function showLoggedIn() {
    setHidden($("#auth-root"), true);
    setNavLoggedIn(true);
  }

  function setAuthMessage(kind, text) {
    var box = document.getElementById("auth-msg");
    if (!box) return;
    box.classList.remove("auth-error", "auth-success", "app-hidden");
    box.textContent = text || "";
    if (kind === "error") box.classList.add("auth-error");
    if (kind === "success") box.classList.add("auth-success");
    if (!text) box.classList.add("app-hidden");
  }

  function setActiveAuthTab(which) {
    var tabSignin = document.querySelector('[data-auth-tab="signin"]');
    var tabSignup = document.querySelector('[data-auth-tab="signup"]');
    var panelSignin = document.querySelector('[data-auth-panel="signin"]');
    var panelSignup = document.querySelector('[data-auth-panel="signup"]');

    if (!tabSignin || !tabSignup || !panelSignin || !panelSignup) return;

    var isSignin = which === "signin";

    tabSignin.setAttribute("aria-selected", isSignin ? "true" : "false");
    tabSignup.setAttribute("aria-selected", isSignin ? "false" : "true");

    setHidden(panelSignin, !isSignin);
    setHidden(panelSignup, isSignin);

    setAuthMessage("", "");
  }

  async function handleSignIn(form) {
    var sb = window.__sb__;
    var email = String(form.email.value || "").trim();
    var password = String(form.password.value || "");
    if (!email || !password) {
      setAuthMessage("error", "Email and password are required.");
      return;
    }
    setAuthMessage("success", "Signing in...");
    var res = await sb.auth.signInWithPassword({ email: email, password: password });
    if (res.error) {
      setAuthMessage("error", res.error.message);
      return;
    }
    setAuthMessage("", "");
  }

  async function handleSignUp(form) {
    var sb = window.__sb__;
    var email = String(form.email.value || "").trim();
    var password = String(form.password.value || "");
    if (!email || !password) {
      setAuthMessage("error", "Email and password are required.");
      return;
    }
    if (password.length < 8) {
      setAuthMessage("error", "Password must be at least 8 characters.");
      return;
    }
    setAuthMessage("success", "Creating your account...");
    var res = await sb.auth.signUp({ email: email, password: password });
    if (res.error) {
      setAuthMessage("error", res.error.message);
      return;
    }
    setAuthMessage("success", "Account created. You can sign in now.");
    setActiveAuthTab("signin");
  }

  function bindAuthUI() {
    var tabSignin = document.querySelector('[data-auth-tab="signin"]');
    var tabSignup = document.querySelector('[data-auth-tab="signup"]');

    if (tabSignin) tabSignin.addEventListener("click", function () { setActiveAuthTab("signin"); });
    if (tabSignup) tabSignup.addEventListener("click", function () { setActiveAuthTab("signup"); });

    var signinForm = document.querySelector('[data-auth-form="signin"]');
    var signupForm = document.querySelector('[data-auth-form="signup"]');

    if (signinForm) {
      signinForm.addEventListener("submit", function (e) {
        e.preventDefault();
        handleSignIn(signinForm);
      });
    }

    if (signupForm) {
      signupForm.addEventListener("submit", function (e) {
        e.preventDefault();
        handleSignUp(signupForm);
      });
    }

    setActiveAuthTab("signin");
  }

  async function init() {
    if (!window.__sb__) throw new Error("Supabase client not initialized");
    bindAuthUI();

    var sb = window.__sb__;
    var sessionRes = await sb.auth.getSession();
    var session = sessionRes && sessionRes.data ? sessionRes.data.session : null;

    if (session) showLoggedIn();
    else showLoggedOut();

    sb.auth.onAuthStateChange(function (_event, newSession) {
      if (newSession) showLoggedIn();
      else showLoggedOut();

      if (window.__router__ && window.__router__.refresh) window.__router__.refresh();
      if (window.__listingsUI__ && window.__listingsUI__.refreshIfVisible) window.__listingsUI__.refreshIfVisible();
      if (window.__accountUI__ && window.__accountUI__.refreshIfVisible) window.__accountUI__.refreshIfVisible();
    });
  }

  window.__authGate__ = { init: init, showLoggedIn: showLoggedIn, showLoggedOut: showLoggedOut };
})();