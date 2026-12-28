(function () {
  "use strict";

  const STORAGE_KEY = "transcheck_final_app_v1";
  const VALID_TABS = ["home", "search", "documents", "checklist", "notifications", "profile"];
  const TAB_TITLES = {
    home: "Home",
    search: "Search & Eligibility",
    documents: "Documents & Upload",
    checklist: "Checklist",
    notifications: "Notifications",
    profile: "Profile & QA"
  };

  const GUIDES = [
    { title: "Passport Bio Page", category: "Identity", tip: "Submit a clear color scan showing the full bio page and MRZ lines." },
    { title: "University Degree Certificate", category: "Education", tip: "Include front and back if stamps or verification notes appear on the reverse." },
    { title: "Official Academic Transcript", category: "Education", tip: "Ensure every semester, grade, and grading scale legend is legible." },
    { title: "Birth Certificate", category: "Civil Record", tip: "Original official extract required with visible registrar seal and signature." },
    { title: "Apostille & Certification", category: "Legalization", tip: "Required by selected destination countries for official academic and civil filings." }
  ];

  const MAX_FILE_BYTES = 10 * 1024 * 1024;
  const ALLOWED_EXT = ["pdf", "jpg", "jpeg", "png"];

  function defaultState() {
    return {
      user: { name: "Nithya Sree", email: "demo@transcheck.app" },
      signedIn: true,
      tab: "home",
      theme: "light",
      docFilter: "all",
      checkFilter: "all",
      searchQuery: "",
      eligibility: null,
      documents: [
        { id: "d1", name: "Passport Bio Page", category: "Identity", status: "verified", meta: "PDF • Verified" },
        { id: "d2", name: "University Degree Certificate", category: "Education", status: "uploaded", meta: "PDF • Uploaded today" },
        { id: "d3", name: "Official Academic Transcript", category: "Education", status: "pending", meta: "Required before review" },
        { id: "d4", name: "Birth Certificate", category: "Civil Record", status: "pending", meta: "Required for certification" }
      ],
      checklist: [
        { id: "c1", title: "Verify passport expiration date", detail: "At least 6 months validity remaining.", done: true },
        { id: "c2", title: "Upload degree certificate scan", detail: "Clear color PDF, both sides.", done: true },
        { id: "c3", title: "Upload academic transcript", detail: "Include grading scale if present.", done: false },
        { id: "c4", title: "Upload birth certificate", detail: "Keep stamps and signatures visible.", done: false },
        { id: "c5", title: "Run eligibility check", detail: "Confirm document readiness for destination.", done: false }
      ],
      notifications: [
        { id: "n1", title: "Passport Bio Page verified", msg: "Your scan passed clarity checks.", time: "2h ago", read: false, target: "documents" },
        { id: "n2", title: "2 documents still pending", msg: "Upload Transcript and Birth Certificate to continue.", time: "5h ago", read: false, target: "documents" }
      ]
    };
  }

  let state = loadState();
  let authMode = "login";
  let toastTimer = null;

  const els = {
    authScreen: document.getElementById("authScreen"),
    appShell: document.getElementById("appShell"),
    authForm: document.getElementById("authForm"),
    authNameWrap: document.getElementById("authNameWrap"),
    authName: document.getElementById("authName"),
    authEmail: document.getElementById("authEmail"),
    authPassword: document.getElementById("authPassword"),
    authError: document.getElementById("authError"),
    authSubmitBtn: document.getElementById("authSubmitBtn"),
    demoLoginBtn: document.getElementById("demoLoginBtn"),
    authTabs: Array.from(document.querySelectorAll(".auth-tab")),
    headerTitle: document.getElementById("headerTitle"),
    welcomeName: document.getElementById("welcomeName"),
    headerNotifDot: document.getElementById("headerNotifDot"),
    sidePendingBadge: document.getElementById("sidePendingBadge"),
    sideNotifBadge: document.getElementById("sideNotifBadge"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    iconSun: document.getElementById("iconSun"),
    iconMoon: document.getElementById("iconMoon"),
    kpiDocs: document.getElementById("kpiDocs"),
    kpiChecklist: document.getElementById("kpiChecklist"),
    kpiElig: document.getElementById("kpiElig"),
    guideSearchInput: document.getElementById("guideSearchInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    guideResults: document.getElementById("guideResults"),
    eligibilityForm: document.getElementById("eligibilityForm"),
    eligCountry: document.getElementById("eligCountry"),
    eligDocType: document.getElementById("eligDocType"),
    eligOriginal: document.getElementById("eligOriginal"),
    eligReadable: document.getElementById("eligReadable"),
    eligComplete: document.getElementById("eligComplete"),
    eligResult: document.getElementById("eligResult"),
    eligResultTitle: document.getElementById("eligResultTitle"),
    eligResultDesc: document.getElementById("eligResultDesc"),
    uploadDropzone: document.getElementById("uploadDropzone"),
    fileInput: document.getElementById("fileInput"),
    chooseFileBtn: document.getElementById("chooseFileBtn"),
    uploadError: document.getElementById("uploadError"),
    documentsList: document.getElementById("documentsList"),
    checklistSummary: document.getElementById("checklistSummary"),
    checklistPercent: document.getElementById("checklistPercent"),
    checklistBar: document.getElementById("checklistBar"),
    checklistBarWrap: document.getElementById("checklistBarWrap"),
    checklistList: document.getElementById("checklistList"),
    notificationsList: document.getElementById("notificationsList"),
    markAllReadBtn: document.getElementById("markAllReadBtn"),
    profileAvatar: document.getElementById("profileAvatar"),
    profileName: document.getElementById("profileName"),
    profileEmail: document.getElementById("profileEmail"),
    signOutBtn: document.getElementById("signOutBtn"),
    sidebarSignOutBtn: document.getElementById("sidebarSignOutBtn"),
    runQaBtn: document.getElementById("runQaBtn"),
    qaList: document.getElementById("qaList"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    resetAppBtn: document.getElementById("resetAppBtn"),
    toast: document.getElementById("toast"),
    views: Array.from(document.querySelectorAll(".view")),
    sideButtons: Array.from(document.querySelectorAll(".side-item")),
    bottomButtons: Array.from(document.querySelectorAll(".bnav-item")),
    docChips: Array.from(document.querySelectorAll("[data-doc-filter]")),
    checkChips: Array.from(document.querySelectorAll("[data-check-filter]"))
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...defaultState(), ...JSON.parse(raw) } : defaultState();
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { els.toast.hidden = true; }, 2400);
  }

  function applyAuthVisibility() {
    els.authScreen.hidden = state.signedIn;
    els.appShell.hidden = !state.signedIn;
  }

  function applyTheme() {
    const dark = state.theme === "dark";
    document.documentElement.setAttribute("data-theme", state.theme);
    els.iconSun.hidden = dark;
    els.iconMoon.hidden = !dark;
  }

  function navigate(tab, updateHash = true) {
    const next = VALID_TABS.includes(tab) ? tab : "home";
    state.tab = next;
    saveState();

    els.headerTitle.textContent = TAB_TITLES[next];
    els.views.forEach((v) => {
      const active = v.dataset.view === next;
      v.hidden = !active;
      v.classList.toggle("active", active);
    });

    [...els.sideButtons, ...els.bottomButtons].forEach((btn) => {
      const active = btn.dataset.nav === next;
      btn.classList.toggle("active", active);
      if (btn.getAttribute("role") === "tab") btn.setAttribute("aria-selected", String(active));
      if (active) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    if (updateHash && window.location.hash !== `#${next}`) window.location.hash = next;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderProfileAndKpis() {
    const name = state.user?.name || "Nithya Sree";
    const first = name.split(" ")[0];
    const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "TC";
    els.welcomeName.textContent = first;
    els.profileName.textContent = name;
    els.profileEmail.textContent = state.user?.email || "demo@transcheck.app";
    els.profileAvatar.textContent = initials;

    const ready = state.documents.filter((d) => d.status !== "pending").length;
    const pending = state.documents.length - ready;
    const done = state.checklist.filter((c) => c.done).length;
    const pct = state.checklist.length ? Math.round((done / state.checklist.length) * 100) : 0;
    const unread = state.notifications.filter((n) => !n.read).length;

    els.kpiDocs.textContent = `${ready}/${state.documents.length}`;
    els.kpiChecklist.textContent = `${pct}%`;
    els.kpiElig.textContent = state.eligibility ? state.eligibility.status : "Open";

    els.sidePendingBadge.textContent = String(pending);
    els.sidePendingBadge.hidden = pending === 0;
    els.sideNotifBadge.textContent = String(unread);
    els.sideNotifBadge.hidden = unread === 0;
    els.headerNotifDot.hidden = unread === 0;

    els.checklistSummary.textContent = `${done} of ${state.checklist.length} completed`;
    els.checklistPercent.textContent = `${pct}%`;
    els.checklistBar.style.width = `${pct}%`;
    els.checklistBarWrap.setAttribute("aria-valuenow", String(pct));
    els.markAllReadBtn.disabled = unread === 0;
  }

  function renderGuides() {
    const q = state.searchQuery.trim().toLowerCase();
    const matches = GUIDES.filter(
      (g) => !q || g.title.toLowerCase().includes(q) || g.category.toLowerCase().includes(q) || g.tip.toLowerCase().includes(q)
    );
    if (!matches.length) {
      els.guideResults.innerHTML = `<div class="empty-state">No guides found for "${esc(state.searchQuery)}".</div>`;
      return;
    }
    els.guideResults.innerHTML = matches
      .map(
        (g) => `
          <div class="row-card">
            <div class="row-main">
              <strong>${esc(g.title)}</strong>
              <p>${esc(g.tip)}</p>
            </div>
            <span class="badge badge-neutral">${esc(g.category)}</span>
          </div>
        `
      )
      .join("");
  }

  function renderEligibility() {
    if (!state.eligibility) {
      els.eligResult.hidden = true;
      return;
    }
    els.eligResult.hidden = false;
    els.eligResult.className = `result-banner ${state.eligibility.ok ? "ok" : "warn"}`;
    els.eligResultTitle.textContent = state.eligibility.title;
    els.eligResultDesc.textContent = state.eligibility.desc;
  }

  function renderDocuments() {
    const list = state.documents.filter((d) => state.docFilter === "all" || d.status === state.docFilter);
    els.docChips.forEach((c) => c.classList.toggle("active", c.dataset.docFilter === state.docFilter));
    if (!list.length) {
      els.documentsList.innerHTML = `<div class="empty-state">No documents match this filter.</div>`;
      return;
    }
    const map = {
      verified: { label: "Verified", cls: "badge-success" },
      uploaded: { label: "Uploaded", cls: "badge-info" },
      pending: { label: "Pending", cls: "badge-warning" }
    };
    els.documentsList.innerHTML = list
      .map((d) => {
        const b = map[d.status] || map.pending;
        const btn = d.status === "pending"
          ? `<button class="btn btn-primary btn-sm" type="button" data-mark-upload="${d.id}">Mark Uploaded</button>`
          : `<button class="btn btn-danger-outline btn-sm" type="button" data-remove-doc="${d.id}">Remove</button>`;
        return `
          <article class="row-card">
            <div class="row-main">
              <strong>${esc(d.name)}</strong>
              <p>${esc(d.category)} &middot; ${esc(d.meta)}</p>
            </div>
            <div class="row-actions">
              <span class="badge ${b.cls}">${b.label}</span>
              ${btn}
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderChecklist() {
    const list = state.checklist.filter((c) => {
      if (state.checkFilter === "remaining") return !c.done;
      if (state.checkFilter === "done") return c.done;
      return true;
    });
    els.checkChips.forEach((c) => c.classList.toggle("active", c.dataset.checkFilter === state.checkFilter));
    if (!list.length) {
      els.checklistList.innerHTML = `<div class="empty-state">No items in this view.</div>`;
      return;
    }
    els.checklistList.innerHTML = list
      .map(
        (c) => `
          <article class="row-card">
            <label class="check-label ${c.done ? "done" : ""}">
              <input type="checkbox" data-check="${c.id}" ${c.done ? "checked" : ""} />
              <div class="row-main">
                <strong>${esc(c.title)}</strong>
                <p>${esc(c.detail)}</p>
              </div>
            </label>
          </article>
        `
      )
      .join("");
  }

  function renderNotifications() {
    els.notificationsList.innerHTML = state.notifications
      .map(
        (n) => `
          <article class="row-card ${n.read ? "" : "unread"}">
            <div class="row-main">
              <strong>${esc(n.title)}</strong>
              <p>${esc(n.msg)}</p>
            </div>
            <div class="row-actions">
              <span class="badge ${n.read ? "badge-neutral" : "badge-info"}">${n.read ? "Read" : esc(n.time)}</span>
              <button class="btn btn-secondary btn-sm" type="button" data-open-notif="${n.id}" data-nav="${n.target}">Open</button>
            </div>
          </article>
        `
      )
      .join("");
  }

  function runQaChecks() {
    const checks = [
      { label: "Login & Session State", pass: Boolean(state.user && state.user.email) },
      { label: "Search Index Loaded", pass: GUIDES.length >= 5 },
      { label: "Eligibility Engine Ready", pass: Boolean(els.eligibilityForm) },
      { label: "Document Upload Validator", pass: typeof handleFile === "function" && ALLOWED_EXT.includes("pdf") },
      { label: "Checklist Progress Sync", pass: Array.isArray(state.checklist) && state.checklist.length > 0 },
      { label: "Navigation Routes Connected", pass: VALID_TABS.every((t) => Boolean(document.getElementById(`view-${t}`))) }
    ];
    els.qaList.innerHTML = checks
      .map(
        (c) => `
          <div class="qa-item">
            <span>${esc(c.label)}</span>
            <span class="badge ${c.pass ? "badge-success" : "badge-warning"}">${c.pass ? "Passed" : "Check"}</span>
          </div>
        `
      )
      .join("");
    return checks.every((c) => c.pass);
  }

  function handleFile(file) {
    els.uploadError.hidden = true;
    if (!file) return;
    const ext = file.name.split(".").pop().toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) {
      els.uploadError.textContent = "Unsupported file type. Please upload PDF, JPG, or PNG.";
      els.uploadError.hidden = false;
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      els.uploadError.textContent = "File exceeds the 10 MB limit.";
      els.uploadError.hidden = false;
      return;
    }
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    state.documents.unshift({
      id: `d-${Date.now()}`,
      name: file.name,
      category: "Uploaded File",
      status: "uploaded",
      meta: `${ext.toUpperCase()} • ${sizeKb} KB`
    });
    state.notifications.unshift({
      id: `n-${Date.now()}`,
      title: `${file.name} uploaded`,
      msg: "Validated locally and added to your documents.",
      time: "Just now",
      read: false,
      target: "documents"
    });
    saveState();
    renderAll();
    toast("Document uploaded successfully.");
  }

  function renderAll() {
    applyAuthVisibility();
    applyTheme();
    els.guideSearchInput.value = state.searchQuery;
    renderProfileAndKpis();
    renderGuides();
    renderEligibility();
    renderDocuments();
    renderChecklist();
    renderNotifications();
    runQaChecks();
  }

  function bindEvents() {
    // Auth mode tabs
    els.authTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        authMode = tab.dataset.authMode;
        els.authTabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", String(active));
        });
        els.authNameWrap.hidden = authMode !== "register";
        els.authSubmitBtn.textContent = authMode === "register" ? "Create Account" : "Sign In";
        els.authError.hidden = true;
      });
    });

    els.authForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = els.authEmail.value.trim();
      const password = els.authPassword.value;
      const name = els.authName.value.trim();
      if (authMode === "register" && name.length < 2) {
        els.authError.textContent = "Please enter your full name.";
        els.authError.hidden = false;
        return;
      }
      if (!email.includes("@")) {
        els.authError.textContent = "Please enter a valid email address.";
        els.authError.hidden = false;
        return;
      }
      if (password.length < 6) {
        els.authError.textContent = "Password must be at least 6 characters.";
        els.authError.hidden = false;
        return;
      }
      state.user = { name: authMode === "register" ? name : (name || email.split("@")[0]), email };
      state.signedIn = true;
      els.authError.hidden = true;
      saveState();
      renderAll();
      navigate("home");
      toast(`Signed in as ${state.user.name}.`);
    });

    els.demoLoginBtn.addEventListener("click", () => {
      state.user = { name: "Nithya Sree", email: "demo@transcheck.app" };
      state.signedIn = true;
      saveState();
      renderAll();
      navigate("home");
      toast("Signed in with demo account.");
    });

    const signOut = () => {
      state.signedIn = false;
      saveState();
      applyAuthVisibility();
      toast("Signed out safely.");
    };
    els.signOutBtn.addEventListener("click", signOut);
    els.sidebarSignOutBtn.addEventListener("click", signOut);

    // Theme toggle
    els.themeToggleBtn.addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      saveState();
      applyTheme();
      toast(`Switched to ${state.theme} mode.`);
    });

    // Search
    els.guideSearchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderGuides();
    });
    els.clearSearchBtn.addEventListener("click", () => {
      state.searchQuery = "";
      els.guideSearchInput.value = "";
      renderGuides();
    });

    // Eligibility form
    els.eligibilityForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const allReady = els.eligOriginal.checked && els.eligReadable.checked && els.eligComplete.checked;
      const country = els.eligCountry.value;
      const docType = els.eligDocType.value;
      state.eligibility = {
        ok: allReady,
        status: allReady ? "Ready" : "Prep",
        title: allReady ? `Eligible for ${country}` : "Needs Preparation",
        desc: allReady
          ? `Your ${docType} meets standard requirements for certified translation for ${country}.`
          : `Please ensure you have the original, readable seals, and all pages of your ${docType} before uploading.`
      };
      const chk = state.checklist.find((c) => c.id === "c5");
      if (chk && allReady) chk.done = true;
      saveState();
      renderProfileAndKpis();
      renderEligibility();
      renderChecklist();
      toast(allReady ? "Eligibility check passed!" : "Review the missing items before upload.");
    });

    // Upload
    els.chooseFileBtn.addEventListener("click", () => els.fileInput.click());
    els.fileInput.addEventListener("change", (e) => {
      handleFile(e.target.files[0]);
      e.target.value = "";
    });
    ["dragenter", "dragover"].forEach((evt) => {
      els.uploadDropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.uploadDropzone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      els.uploadDropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.uploadDropzone.classList.remove("dragover");
      });
    });
    els.uploadDropzone.addEventListener("drop", (e) => {
      handleFile(e.dataTransfer.files[0]);
    });

    // Delegated clicks
    document.addEventListener("click", (e) => {
      const notifBtn = e.target.closest("[data-open-notif]");
      if (notifBtn) {
        const n = state.notifications.find((x) => x.id === notifBtn.dataset.openNotif);
        if (n && !n.read) {
          n.read = true;
          saveState();
          renderProfileAndKpis();
          renderNotifications();
        }
      }
      const navBtn = e.target.closest("[data-nav]");
      if (navBtn) {
        e.preventDefault();
        navigate(navBtn.dataset.nav);
        return;
      }
      const df = e.target.closest("[data-doc-filter]");
      if (df) {
        state.docFilter = df.dataset.docFilter;
        saveState();
        renderDocuments();
        return;
      }
      const cf = e.target.closest("[data-check-filter]");
      if (cf) {
        state.checkFilter = cf.dataset.checkFilter;
        saveState();
        renderChecklist();
        return;
      }
      const up = e.target.closest("[data-mark-upload]");
      if (up) {
        const doc = state.documents.find((d) => d.id === up.dataset.markUpload);
        if (doc) {
          doc.status = "uploaded";
          doc.meta = "PDF • Uploaded just now";
          saveState();
          renderAll();
          toast(`${doc.name} marked uploaded.`);
        }
        return;
      }
      const rm = e.target.closest("[data-remove-doc]");
      if (rm) {
        state.documents = state.documents.filter((d) => d.id !== rm.dataset.removeDoc);
        saveState();
        renderAll();
        toast("Document removed.");
      }
    });

    document.addEventListener("change", (e) => {
      const chk = e.target.closest("[data-check]");
      if (chk) {
        const item = state.checklist.find((c) => c.id === chk.dataset.check);
        if (item) {
          item.done = chk.checked;
          saveState();
          renderProfileAndKpis();
          renderChecklist();
        }
      }
    });

    els.markAllReadBtn.addEventListener("click", () => {
      state.notifications.forEach((n) => { n.read = true; });
      saveState();
      renderProfileAndKpis();
      renderNotifications();
      toast("All notifications marked as read.");
    });

    els.runQaBtn.addEventListener("click", () => {
      const ok = runQaChecks();
      toast(ok ? "All 6 QA checks passed!" : "Some checks need attention.");
    });

    els.exportJsonBtn.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "transcheck-final-data.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast("Exported Transcheck data as JSON.");
    });

    els.resetAppBtn.addEventListener("click", () => {
      state = defaultState();
      saveState();
      renderAll();
      navigate("home");
      toast("Demo data reset.");
    });

    window.addEventListener("hashchange", () => {
      const h = window.location.hash.replace("#", "");
      if (VALID_TABS.includes(h) && h !== state.tab) navigate(h, false);
    });
  }

  function init() {
    renderAll();
    bindEvents();
    const h = window.location.hash.replace("#", "");
    navigate(VALID_TABS.includes(h) ? h : state.tab, false);
  }

  init();
})();
