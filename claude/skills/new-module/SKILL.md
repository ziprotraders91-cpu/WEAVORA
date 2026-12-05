---
name: new-module
description: Create a new Tally workspace module for Weavora following the plugin pattern, central DB, 100% stock math, and keyboard-first UX.
---

# New Weavora Tally Module

Follow these steps strictly when creating any new module:

1. **Plan First:** Confirm `js/db.js` collection, fields, and Tally keyboard flow before editing.
2. **Single File Module:**
   - Put jobwork files in `jobwork-trail/`, other modules in `js/modules/`.
   - Export `{ render(), mount(context), unmount() }`.
   - Render inside `#workspaceView` and register 1 line in `js/moduleRegistry.js`.
   - Remove all `document` `keydown` listeners inside `unmount()`.
3. **Tally Keyboard Rules:**
   - Support `ArrowUp` / `ArrowDown` + `Enter` on lists and side pickers.
   - Advance fields with `Enter`; confirm save with `Accept? [Yes / No]` (`Y`/`Enter`, `N`/`Esc`).
   - Handle `Escape` step-by-step back to `context.onExit()`.
   - Guard shortcuts with `Utils.isInputElement(e.target)`.
4. **Data & Stock Safety:**
   - Use `DB` (`js/db.js`) only; single godown only (no `karkhanaId`).
   - All stock totals must come from `JwtEngine.computeLiveState()`.
   - Escape all HTML output with `Utils.escapeHtml()` and show messages with `Toast`.
