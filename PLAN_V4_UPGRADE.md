# Cookie's Learning Burrow — Deep Audit & v4.1 Upgrade Plan

> Full engineering, UX, accessibility, and curriculum audit of the live app (`public/index.html`, 6,759 lines, ~741 KB, `api/*`, `test.js`).

---

## Executive summary of real bugs & gaps found

| # | Area | Severity | Bug / Gap | Fix shipped in v4.1 |
|---|---|---|---|---|
| 1 | Year 3 Science Lab (`labs3View`) | **High (UX)** | `#l3temp` slider called `labs3View()` on every `oninput`, destroying and recreating the DOM mid-drag so touch/mouse/keyboard users lost the thumb immediately. | Update `#l3tempbox`, label, background colour, and particle text **in-place** without re-rendering the lab grid. |
| 2 | Home screen (`render`) | **Medium (UX)** | Duplicate navigation: the old `.worlds` strip repeated `Slime Shop`, `Squishy Shop`, `Magic Shop`, and `Lesson Library` directly above the new `.wmap4` World Map. | Remove the redundant duplicate strip on Home and promote one unified **Cookie's World Map** with live badges (burrow level, labs, mocks, lessons, slimes, squishies, magic). |
| 3 | OC / NAPLAN Mock Tests (`mocksView`) | **High (Learning)** | After finishing a mock test, learners only saw a topic score table — **no review of missed questions**, their own answer, the correct answer, or the worked explanation (`why`). | Store each user answer (`picked`) and render a full **Review Missed Questions** card with question, your answer, right answer, and explanation. |
| 4 | Mock Test numeric input | **Medium (A11y/UX)** | Pressing `Enter` inside `#mknum` did nothing, and the input wasn't focused automatically. | Auto-focus `#mknum` and bind `Enter` to submit. |
| 5 | Spelling Patterns (`gSpellPat`) | **High (Data)** | `SAVE.spell[cat]` was initialized to `{ r: 0, t: 0 }` inside `gSpellPat()`, but never incremented in `settle(ok)`. Spelling pattern accuracy stayed `0 / 0` permanently. | Attach `spellCat` to generated questions and update `SAVE.spell[cat].r` / `.t` inside `settle(ok)`. |
| 6 | Parent Progress Dashboard (`parentDashHtml`) | **Medium (UI)** | `h.parentNode.insertAdjacentHTML('afterbegin', parentDashHtml())` injected a `<section class="card">` **inside** another card's inner container (double border/shadow nesting). Weak-topic buttons also opened the collapsed Lesson Library instead of the exact matching lesson. | Insert `parentDashHtml()` cleanly **before** the report card as a sibling `<section class="card">`, open the **exact matching lesson card** on click (`data-act="golesson"`), and add **Export CSV** download. |
| 7 | Accessibility | **Medium (A11y)** | No keyboard skip-to-content link, and mock timer lacked `aria-live="polite"`. | Add `.skip-link` (visible on `:focus`) pointing to `#view`, and add `aria-live="polite"` on mock progress bar. |
| 8 | Testing (`test.js`) | **Medium (Quality)** | No automated check ensuring the new v4 question generators never produce `NaN`, `undefined`, duplicate options, or missing answers. | Add a fuzz-style generator sanity test running every v4 generator 25 times inside `test.js`. |

---

## Longer-term upgrade roadmap (v5+)

- **Interactive Number Lines Lab:** drag fractions, decimals, and percentages onto the same line.
- **Full Year 5 Curriculum:** ratios, rates, coordinate grids, perimeter/area of compound shapes, persuasive text editing.
- **Writing Studio v2:** genre prompts, word-count badge, Read-aloud playback, printable mini-book export.
- **Optional Modular Build Script:** split `public/index.html` into source modules compiled back into one zero-dependency deployable HTML file if it crosses ~1 MB.
- **E2E Browser Smoke Suite:** automated Playwright check across iPad landscape, iPad portrait, and mobile (390 px) viewports.
- **Animated World Map SVG paths:** stepping-stone trail linking worlds with Cookie's avatar travelling to the active zone (honouring `SAVE.calm`).
