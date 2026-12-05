# Weavora — Textile & Saree ERP (Tally-Style)

## Tech Stack
- Vanilla HTML5, CSS3, ES6 Modules (`js/main.js`).
- Run on local server (Live Server / `npx serve`), not `file://`.
- Storage via `DB` in `js/db.js` (`localStorage`).

## Architecture Rules
- Every new Tally module must be a self-contained file exporting `{ render(), mount(ctx), unmount() }` rendered inside `#workspaceView`.
- Register new modules in `js/moduleRegistry.js` only. Do NOT bloat `index.html`, `js/ui.js`, or `js/tally.js`.
- Always remove document `keydown` listeners in `unmount()`.
- Jobwork modules live in `jobwork-trail/`. Other modules live in `js/modules/`.

## Strict Business Rules
- Single Godown only (never add multi-godam / `karkhanaId`).
- 100% Stock Conservation: always read stock totals from `JwtEngine.computeLiveState()` in `jobwork-trail/jwtEngine.js`.
- Strict `groupId + workerId` isolation in Job Work.
- Safe edits/deletes: validate via `JwtEngine` so stock/pending never goes negative.

## UX & Security
- 100% keyboard operable (`ArrowUp`/`ArrowDown`, `Enter`, `Accept? [Yes / No]`, `Esc` step-back).
- Never hijack keys inside `<input>`, `<textarea>`, `<select>` (`Utils.isInputElement()`).
- Escape all rendered data with `Utils.escapeHtml()`.
