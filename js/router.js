/* ============================================================
   THE LOUD LAB — client-side hash router (app-shell pattern)
   ------------------------------------------------------------
   HOW TO ADD A PAGE (the whole point of this design):
     1. Drop a fragment file in /tools (e.g. tools/my-thing.html)
     2. Add ONE line to the PAGES array below.
   Nothing else changes — the tab strip, routing, deep-linking,
   reload-persistence and back/forward all keep working.
   ============================================================ */

// --- 1. THE REGISTRY -----------------------------------------
// id   → used in the URL hash (#dots) and as the tab key
// label→ text shown on the tab button
// file → fragment to fetch when this page is active
// init → name of the global init fn the fragment defines (optional)
const PAGES = [
  { id: "manifesto", label: "No. 001 — Print It Loud",  file: "tools/loud.html",          init: "initLoud" },
  { id: "patterns",  label: "No. 002 — Seamless & Loud", file: "tools/pattern-beast.html", init: "initPatternBeast" },
  // { id: "next", label: "No. 003 — Your Thing", file: "tools/next.html", init: "initNext" },
];

// --- 2. ELEMENT HANDLES --------------------------------------
const tabsEl = document.getElementById("tabs");
const viewEl = document.getElementById("view");

// Simple cache so re-visiting a tab doesn't re-fetch.
const cache = new Map();

// --- 3. BUILD THE TAB STRIP FROM THE REGISTRY ----------------
// Done once. Add a page → a tab appears automatically.
function buildTabs() {
  PAGES.forEach(function (page) {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "tab";
    tab.id = "tab-" + page.id;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", "false");
    tab.setAttribute("aria-controls", "view");
    tab.textContent = page.label;
    tab.addEventListener("click", function () {
      // Navigation = change the hash. The hashchange handler does the work.
      // Using a real hash means Cmd/Ctrl+click & "copy link" behave correctly.
      if (location.hash !== "#" + page.id) {
        location.hash = page.id;
      } else {
        render(page.id); // same tab clicked — just ensure it's shown
      }
    });
    tabsEl.appendChild(tab);
  });
}

// --- 4. MARK THE ACTIVE TAB ----------------------------------
function setActiveTab(id) {
  const tabs = tabsEl.querySelectorAll(".tab");
  Array.prototype.forEach.call(tabs, function (t) {
    t.setAttribute("aria-selected", t.id === "tab-" + id ? "true" : "false");
  });
}

// --- 5. LOAD + SHOW A FRAGMENT -------------------------------
async function render(id) {
  const page = PAGES.find(function (p) { return p.id === id; });
  if (!page) { return renderNotFound(id); }

  setActiveTab(id);

  // Cached? Inject instantly, no network.
  if (cache.has(id)) {
    inject(cache.get(id), page);
    return;
  }

  viewEl.innerHTML = '<p class="view-loading">Loading…</p>';

  try {
    const res = await fetch(page.file, { cache: "no-cache" });
    if (!res.ok) { throw new Error("HTTP " + res.status); }
    const html = await res.text();
    cache.set(id, html);
    inject(html, page);
  } catch (err) {
    renderError(id, err);
  }
}

// --- 6. INJECT HTML + RUN THE FRAGMENT'S SCRIPTS -------------
// Scripts inserted via innerHTML do NOT execute. We re-create them
// so the tool's <script> actually runs each time it mounts.
function inject(html, page) {
  viewEl.innerHTML = html;
  runScripts(viewEl);

  // Call the fragment's init fn if it exposed one globally.
  if (page.init && typeof window[page.init] === "function") {
    try { window[page.init](viewEl); }
    catch (e) { console.error("init failed for " + page.id, e); }
  }

  // Move keyboard focus to the panel so SR users land in the new content.
  viewEl.focus();
}

function runScripts(container) {
  const scripts = container.querySelectorAll("script");
  Array.prototype.forEach.call(scripts, function (old) {
    const s = document.createElement("script");
    Array.prototype.forEach.call(old.attributes, function (a) {
      s.setAttribute(a.name, a.value);
    });
    s.textContent = old.textContent;
    old.parentNode.replaceChild(s, old);
  });
}

// --- 7. ERROR / NOT-FOUND STATES -----------------------------
function renderError(id, err) {
  viewEl.innerHTML =
    '<div class="view-error">Couldn\u2019t load this tool.<br>' +
    'Check your connection, then retry.' +
    '<br><button type="button" class="retry" id="retry-btn">Try Again</button></div>';
  const btn = document.getElementById("retry-btn");
  if (btn) btn.addEventListener("click", function () { cache.delete(id); render(id); });
  console.error("Load error for " + id + ":", err);
}

function renderNotFound(id) {
  // Unknown hash → fall back to the first page (fixes "reload dumps me to start"
  // by instead routing any bad/empty hash to a real default).
  console.warn("Unknown route:", id, "→ redirecting to", PAGES[0].id);
  location.replace("#" + PAGES[0].id);
}

// --- 8. ROUTING: read the hash, show the page ----------------
function currentId() {
  return location.hash.replace(/^#/, "");
}

function route() {
  const id = currentId();
  if (!id) {
    // No hash at all (first visit / bare URL) → default page, written to URL
    // so a reload from here stays put.
    location.replace("#" + PAGES[0].id);
    return;
  }
  render(id);
}

// --- 9. WIRE IT UP -------------------------------------------
window.addEventListener("hashchange", route);
buildTabs();
route(); // initial paint — respects the hash on load (deep-link + reload safe)
