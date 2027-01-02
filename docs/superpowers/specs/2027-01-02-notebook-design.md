# Notebook feature — design

Date: 2027-01-02
Status: approved (short design)

## Intent and why

Srimaa wants a free-form notebook of her own: somewhere to draw and colour, keep a list of personal goals, and write anything she likes without it being marked as schoolwork. The existing Writing Studio is guided school writing; the maths working-out pad is disposable. Neither is a keepsake notebook.

## Goals

- A **Notebook** area reachable from the home screen and the mobile bottom navigation.
- **Draw & Colour** tab: blank paper or a ready-made line-art picture; 12 colours, 3 brush sizes, eraser, undo, clear; tap a region of a picture to fill it; free drawing can go on top; save pages into "My drawings", reopen them to keep editing, and remove them with a two-tap confirm.
- **My Goals** tab: add a short goal, tick it off, edit it, remove it, and see progress ("2 of 5 done").
- **Free Write** tab: title and large writing area for stories, jokes, lists or diary entries; save notes, reopen/edit, read aloud, copy, and remove with a two-tap confirm.
- Everything is saved to Srimaa's synced account, works offline on the device, and survives merges when two devices were both used.

## Non-goals

- No marking, star ratings, carrots or rewards for notebook work.
- No changes to the Writing Studio's guided pieces.
- No sharing, comments, accounts or cloud file exports.
- No photo uploads or typed formatting tools.

## Constraints

- The app is one large file (`public/index.html`) with save merging in `api/_merge.js` and checks in `test.js`.
- Server save payloads should stay comfortably under the 900 KB save meter. Drawings are stored as compact operations (colour fills and brush strokes in normalised 0–1 coordinates, rounded to 3 decimals), never as images or data URLs.
- Existing saves without notebook data must load unchanged.

## Approaches considered

1. **Free drawing only** — simple, but does not match "colouring".
2. **Colouring pages only** — ready-made pictures but no blank paper.
3. **Both, in one three-tab Notebook (chosen)** — blank drawing plus six tap-to-fill pictures, goals and free writing. Reuses the app's existing save/sync and two-tap delete patterns; keeps each tab simple for a young child.

## Design decisions

- **Entry points:** a "My Notebook" card on the home screen shows counts; "Notebook" is the sixth item in the mobile bottom bar.
- **Drawing format:** each drawing is `{id, tpl, title, ops, d, u}`. `ops` is an ordered list: `{k:'s', c, w, p:[x,y,...]}` for pen strokes (`w` is a brush size index) or `{k:'fill', r, c}` for a colouring region fill (`c:''` removes a fill). Replaying `ops` reconstructs both the SVG fills and the canvas ink, so undo simply pops the last operation.
- **Colouring pictures:** six inline SVG line drawings — bunny, butterfly, flower, rocket, rainbow, fish. In "Colour" mode taps fill a region with the chosen palette colour; in "Draw" mode the transparent canvas above the picture takes strokes. Blank pages only have Draw mode.
- **No lost work:** leaving the Draw or Write tab, opening another page, or starting a new page auto-saves the current page if it has unsaved content. A saved page stays open for continued editing and updates in place.
- **Limits:** up to 30 drawings, 60 goals and 60 notes. If the notebook's serialised data exceeds about 180,000 characters, the oldest drawings (never the one just saved), then oldest notes, are dropped until it fits.
- **Merge rules:** drawings, notes and goals are keyed by id; the copy with the later `u` timestamp wins. Lists are unioned across devices and capped to the limits above.
- **Navigation:** the notebook is a normal `S.view === 'notebook'` view using the existing top bar and bottom navigation. The active tab lives in memory (`S.nb.tab`).

## Left to the builder

- Exact SVG artwork for the six pictures (clean outlines, clearly tappable regions, recognisable at small sizes).
- Responsive CSS matching the existing chunky-outline sticker style, including iPad touch drawing with `pointer` events and retina scaling.
- Gallery thumbnails, accessible labels, focus-friendly buttons and touch target sizes.
- Automated checks for merge behaviour, save defaults, notebook markup/hooks and syntax.
