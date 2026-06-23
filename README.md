# THE LOUD LAB — multi-tool site (app-shell + hash router)

Two tools (No. 001 Manifesto, No. 002 Pattern Beast) under one persistent
header. Switching tabs loads content via `fetch` with **no page reload**.
The active tool is stored in the URL hash, so reloading or deep-linking
lands on the right tool — never dumped back to the start.

## Structure

```
index.html          ← app shell: header + tab strip + content slot (loads once)
js/router.js         ← data-driven hash router (the brain)
tools/loud.html      ← fragment: No. 001 manifesto generator
tools/pattern-beast.html ← fragment: No. 002 SVG pattern forge
vercel.json          ← static hosting config + SPA fallback
```

## Add a new page (the whole point)

1. Create `tools/your-thing.html` — copy an existing fragment's shape:
   - a `<section>` of markup
   - a scoped `<style>` block (prefix selectors, e.g. `.your-tool`)
   - a `<script>` defining one global `initYourThing(root)` function that
     scopes ALL element lookups to `root` (use `root.querySelector`, never
     bare `document.querySelector`).
2. Add ONE line to the `PAGES` array in `js/router.js`:
   ```js
   { id: "yourthing", label: "No. 003 — Your Thing",
     file: "tools/your-thing.html", init: "initYourThing" },
   ```

That's it. The tab appears, routing/deep-linking/reload-persistence all work.
Scales the same at 2 pages or 20 — header and router code never change.

## Run locally (fetch needs a server, not file://)

```bash
cd loud-lab
python3 -m http.server 8000
# open http://localhost:8000
```

Opening index.html by double-click will NOT work — browsers block fetch on
the file:// protocol. A server (local or hosted) is required.

## Deploy to Vercel

```bash
npm i -g vercel   # if needed
cd loud-lab
vercel            # follow prompts; it's a static site, no build step
```

The included `vercel.json` enables clean URLs and routes everything to
index.html (harmless for hash routing, useful if you later add path routes).

## Why hash routing

`#tool` lives entirely client-side: every reload serves the same index.html
and JS reads the hash. Works on any host with zero server config. The
tradeoff is the `#` in the address bar — accepted here for simplicity and
bulletproof reloads.
```
