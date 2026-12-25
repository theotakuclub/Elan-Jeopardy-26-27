# Design pass: build log

One entry per commit that changes code. Written at the commit, not after.
Plan: [`PLAN.md`](./PLAN.md). Branch: `design-pass`.

| Field | Meaning |
|---|---|
| Tests | `npx vitest run` count at the commit |
| Build | `npm run build` |
| Screens | which `design/screens/*.jpg` were compared, and how |
| Deferred | anything left for a later milestone, named |

---

## 2026-12-25 — M1a: Undo restored (engine only)

**What changed.** `git revert --no-commit ac511d4` brought back `src/engine/history.ts`,
`GameState.history` (30 steps, memory only, never persisted), the `UNDO` action,
the reducer's recording wrapper, the curio `name` kept on a holding so a sale
label reads properly, and `tests/undo.test.ts`.

Then the two deliberate changes from PLAN.md §3.5:

- The board-header Undo button the revert re-added was **removed again**
  (`App.tsx`), with its `undoableLabel` import. Guide §6.9 asked for it; Tanish
  chose to leave the board header as the design draws it.
- README and `docs/THEMING.md` now say Undo lives on the Dessert steps and the
  curio screens. The `data-undo` row was dropped from THEMING until the button
  is actually drawn.

`claude.md` rule 7 now points at `design/` and `docs/design/` instead of the old
mockup, and a new rule 8 states the offline requirement.

**Tests** 312 passed (283 + the 29 that came back with Undo). **Build** green,
CSS unchanged at `index-Dvg6WB6j.css 34.21 kB` — no visual change in this commit.

**Screens** none; engine-only.

**Deferred.** Undo has **no UI at all** between here and M5/M6: the engine
records it and the tests cover it, but nothing on screen dispatches `UNDO` until
the curio windows (M5) and the Dessert steps (M6) get their button. Called out
here so it is not mistaken for a regression.

---

## 2026-12-25 — M1b: the castle gate flag, and a reset that asks

**What changed.** `GameState.opened` (PLAN.md §3.1), fresh games start shut.
New action `OPEN_GATES`. `RESET_GAME` now carries `toGate: boolean` and lands
the reset where the host chose.

Persistence writes `opened` and reads it back as `parsed.opened ?? true`, so a
save written before today loads **onto the board**, never onto the ceremony.
`STORAGE_VERSION` is untouched at 1, as it must be.

The Reset confirmation grew the choice: `ConfirmDialog` takes an optional
`choice` (label + checked + onChange) and `App.tsx` passes *Start again from the
castle gate*, unticked by default and forgotten whichever way the dialog closes.
New classes `.confirm-dialog__choice`, `__choice-input`, `__choice-label` and
`data-checked`, all recorded in `docs/THEMING.md` as UNSKINNED.

Every existing `RESET_GAME` call site had to name its choice — the type error
listed all eight, and the six tests that reset mid-suite now say `toGate: false`.

**Tests** 322 passed (+10: `tests/opening.test.ts`). **Build** green, CSS
unchanged at `index-Dvg6WB6j.css 34.21 kB`.

**Screens** none yet; `Reset` is compared against its picture in M3, when
`ConfirmDialog` is skinned.

**Deferred.** Nothing reads `opened` yet, so a fresh game still opens on the
board rather than the gate — `OpeningGate.tsx` is M7. The flag, the action and
the reset choice are all in place and tested underneath it.

---

## 2026-12-25 — M1c: the Last Dance becomes four questions

**The rule change** (guide §6.2, PLAN.md §3.2). One dance now runs all four
questions in `last-dance.json`, in order. Right pays both partners +500 and
they dance on; wrong costs both 500 and the music stops there, with the
remaining questions never asked. All four right is 2,000 each. No third
outcome — Tanish chose Right and Wrong only.

**Data and schema, in one change.** `DANCE_QUESTIONS = 4` replaces
`MIN/MAX_DANCE_QUESTIONS`; the Zod schema takes `.length(4)`;
`schema/last-dance.schema.json` takes `minItems`/`maxItems` 4;
`public/data/last-dance.json` holds four placeholders shaped like the real
ones; `docs/SCHEMA.md` and README say why four. `public/data/curios.json`
carries the new effect text, so the gallery, the lot and the curio box all
read the new rule from the data.

**Engine.** `state.dance` is now
`{ partnerTeamId, questionIds, step, results }`. `AWARD_DANCE` is gone;
`AWARD_DANCE_STEP { verdict }` scores the step on the floor, filing it under
its own `danceKey(questionId)` so each step is exact and re-scoring the step
replaces it, and `NEXT_DANCE_STEP` moves on — only once the step is scored,
and never past a wrong answer.

**Deviation from the plan, deliberate.** PLAN.md §3.2 listed a stored
`ended: boolean`. It is derived instead (`danceEnded`, `danceComplete`,
`danceOver`, `danceStepScored`, `danceCurrentQuestionId`, `danceTotal` in
`curios.ts`). A stored flag would be a second version of the truth, and
re-scoring a step from wrong to right has to be able to start the music again
— with a flag that is a thing to remember to reset, and with a derivation it
is free.

`dancesPlayed` is gone: one dance plays every question, so there is nothing
left for it to remember. A save holding a dance in the old one-question shape
loads with the floor empty rather than half a dance nobody can finish —
`readDance()` in `persistence.ts`, with a test.

**Components.** `DanceView` rebuilt for the four steps: the "Question 2 of 4"
line, the step indicator (`data-state` per pip: right / wrong / now / ahead /
skipped), Right and Wrong with their "on to question 3" / "the dance ends"
notes, *Award the step*, *On to question N*, and the two endings — *The music
stops* and *The final bow* — each showing both partners' score before and
after. It carries the **Undo button**, the first screen to do so.

**Browser check.** Driven through the real app in headless Chrome, seeded with
the curio in Team 1's hand: used it on Team 2, right, right, wrong. Pips read
`+500 +500 −500 —`, the end panel said "A misstep on question 3 · The music
stops", both teams 1,000 → 1,500 with "Dance total +500" — the same figures the
design draws in `Curio-Dance-Ended.jpg`. Undo put the misstep back and the
waltz carried on. Harness deleted, dev server stopped.

**Fixed on the way.** The Undo label read "used the **The** Last Dance". Labels
now add the article only when the name does not already carry one, at the sale
and at the use, with a test.

**Tests** 325 passed (+1). `fullGame.test.ts` plays the dance both ways as the
brief asks: the game itself dances right-right-wrong, and the same point in the
same game is danced again, all four right, for 2,000 each. **Build** green, CSS
unchanged.

**Screens** `Curio-Dance.jpg` and `Curio-Dance-Ended.jpg` read for the state
they imply, not yet matched visually — the ballroom look is M5.

**Deferred.** All of the dance's new classes are UNSKINNED, logged in
`docs/THEMING.md`. The four real questions are still to be written.

---

## 2026-12-25 — M1d: Dessert gains its two missing steps, and a backup button

**Six steps, not four** (PLAN.md §3.3). `wager → offer → clue → jester →
counts → results`, with the order owned by `DESSERT_STAGES` in `dessert.ts` so
the reducer and the step bar read it from one place. New actions
`SHOW_JESTER_HAND` (clue → jester) and `SHOW_COUNTS` (jester → counts), each
refusing to fire from anywhere else, so a step is never skipped.
`GO_TO_DESSERT_STEP { step }` is the step bar: **backwards only**, by comparing
indices, which needs no new state and cannot walk into a step that has not
happened.

Two smaller corrections fell out of it. A recount used to drop the overlay all
the way back to the clue; it now lands on the counts, the step the host is
actually on. And `OPEN_FINAL` reopens on the furthest step the round has
reached — results if it is settled, counts if the counts are in, the clue if
the bets are — so closing Dessert by accident costs nothing.

**`final.json` grew two fields**, in one change with the Zod schema,
`schema/final.schema.json`, `docs/SCHEMA.md`, the README and the placeholder
data: `prompts` (exactly three, the cards A/B/C) and `obviousList` (1–20 names,
no two the same, case ignored). The engine never reads the lists — it settles
from counts and bets — so the sealed list is there to be read out and seen.

**Components.** `JesterHand.tsx` is new. `FinalView` is rebuilt around the six
steps: the step bar with `data-state` per step, the three prompt cards with the
pot beside them, the jester's hand, the counts sheet **inline as its own step**
rather than as a sheet floating over the clue, and the Undo button. The old
"Enter counts" header button is gone with it.

**Download a backup** (PLAN.md §3.4). `downloadSave(text, filename)` in
`fileSync.ts` — a Blob and an `<a download>`, no picker, no handle, works in
browsers that cannot autosave at all. `ConfirmDialog` takes an optional `aside`
action and the Reset confirmation offers it, so the most destructive button in
the game now sits next to a way of keeping the game first.

**Browser check.** The whole round driven in headless Chrome, four teams on
1200/1000/800/600 betting 400/300/200/100 and counting 7/5/5/2: every step
advanced on its own button, the clue showed 3 cards and a pot of 1,000, the
jester's hand showed 10, and settling paid Team 1 +600 against −300/−200/−100,
3,600 on the table before and after. The step bar walked back to the clue with
nothing unsettled, and the steps ahead were disabled. Harness deleted, dev
server stopped.

**Tests** 337 passed (+12). `fullGame.test.ts` now walks the real steps and
checks that a recount steps back off the reveal. **Build** green, CSS
unchanged — every new class is UNSKINNED and logged in `docs/THEMING.md`.

**Deferred.** The bet and count inputs are still plain visible `type="text"`
fields: the masked four-pip face that hides how many digits a number has is
M6's, along with the whole felt look. Everything new here is structure.

---

## 2026-12-25 — M2: the theme foundation

**Fonts, bundled.** `src/theme/fonts/` holds Cinzel, EB Garamond and Inter as
twelve `.woff2` files (304 KB) with their OFL licences, `@import`ed from the
top of `tokens.css`. Vite hashes them and rewrites the URLs relative, which
`base: './'` needs. Nothing is fetched from fonts.googleapis.com.

**`tokens.css` rewritten** in three parts: primitives (the raw palette, named
for what they are), **seven look blocks** assigning the semantic tokens, and a
legacy alias block re-pointing the first build's token names at the new
semantics — which is what makes the whole app take the Gala's colours before a
single screen has been redrawn. Looks: day, night, hell, velvet, ballroom,
felt, castle. Night uses the boosted values.

**One design pixel.** `--step: min(1px, calc(100vw / 1920), calc(100vh / 1080))`.
Sizes are written as `calc(42 * var(--step))` — "42px in the design" — so
1366×768 is the same design smaller.

**`parts/buttons.css` and `parts/dialogs.css`** describe the three button tiers
(primary, secondary, ghost) and the three container shapes (fullscreen overlay,
centred dialog, bottom sheet) once each, by role. Imported after `skin.css`, so
a redrawn part wins over the rule it replaces.

**`.app-root`** is new in `App.tsx`: one element carrying `data-look`, with the
board and every overlay inside it. `QuestionView` carries `hell` at the signing
stage, `AuctionView` `velvet`, `DanceView` `ballroom`, `FinalView` `felt`.

**Three real bugs, found by looking rather than by testing.**

1. `--ui-scale: min(1, calc(100vw / 1920))` is **invalid CSS** — a number and a
   length in one `min()`. Every size that used it fell back and the board
   collapsed into stripes. The scale has to be a length; CSS cannot divide a
   length by a length to get a number.
2. The shared button base `.app-root button` (0,1,1) outranked `.board__cell`
   (0,1,0), so every tile took the 15px UI font instead of its 42px Cinzel.
   The base now sits inside `:where()` and has no specificity at all.
3. Night changed only the page colour: the legacy aliases were declared on
   `:root`, and a `var()` inside a custom property resolves where it is
   *declared*, then inherits as a finished value. They are now selected by
   `:root, [data-look]`, so each look recomputes its own.

Also: `text-transform: capitalize` was rewriting button labels ("Reset
Everything"), and the day backdrop at 0.52 left the board legible through a
dialog. Both fixed.

**Screens.** Compared at 1920×1080 against `design/screens/`:

- **`Main.jpg`** — palette, type and tiles match: ivory page, gold gradient
  category boxes with `#fff6df` caps, white tiles with 42px Cinzel gold values,
  parchment team cards, `#0028ff` on a negative score. Still missing, and all
  M3's: the 150px header with "The Banquet" and its shimmer, the APPETIZERS
  rule, contract scrolls, the curio box, the flip backs.
- **`AfterMidnight.jpg`** — wine page, wine-gradient category boxes with cream
  caps, wine tiles with the red inner glow and cream values, `#ff92a4` on the
  negative score, wine header buttons. Same gaps as above.
- **1366×768** — the same board, shrunk. Nothing clipped, nothing reflowed.
- **The Reset dialog** — gold-bordered ivory card, Cinzel title, the castle-gate
  tick box, *Download a backup* and Cancel as ghosts, *Reset everything* as the
  one primary. This is the first screen that is close to finished.
- **Deal with the Devil (signing)** — takes the hell look: near-black red with
  an ember value. Fire, sigil and the team grid are M4.

**Offline, properly.** `npm run build && npm run preview`, loaded in headless
Chrome with `--host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE localhost"`. The
board renders complete, Cinzel and all. The only `http` strings left in the
bundle are React's error-decoder message and Zod's `$schema` identifiers —
neither is a request.

**Tests** 337 passed, unchanged — M2 touched no engine. **Build** green; CSS
34.21 → 55.66 kB, which is the seven looks and the two parts.

**Deferred.** `skin.css` still carries most of the screens and will shrink
milestone by milestone. `--surface-page-image` is `none` in every look: the
velvet stripes, the felt grain and the gate wall arrive with their screens.

---

## 2026-12-25 — M3: boards and team cards

**What changed.** The board screen is now the design's board screen. The new
150px header carries "The Banquet" with its gold shimmer and the APPETIZERS /
MAIN COURSE rule between twinkling gems, and the three quiet controls sit at
its right-hand end. Played tiles turn over in 3D to a dashed, striped plate
with a *↺ Restore* hint. Team cards gained their two contract scrolls (burned
as they are spent, embers at night), inline name editing, and the square curio
box showing the curio's own painting with its own coloured glow. The autosave
status became the green chip. **Open save…** and the post-refresh reconnect
both show what is in the file first. All 50 plates cleared replaces the board
with the silver-cloche *Dessert is served* card.

**Files.** New: `BoardHeader.tsx`, `DessertReady.tsx`, `SaveFileDialog.tsx`,
`src/theme/screens/board.css` (784 lines), `src/theme/media/` (two contract
PNGs, `cloche.svg`, three line icons), `public/media/curios/` (the six curio
paintings, 4.7 MB). Changed: `Board.tsx`, `TeamBar.tsx`, `SaveStatus.tsx`,
`ConfirmDialog.tsx`, `App.tsx`, `useFileAutoSave.ts`, `scoring.ts`,
`tokens.css`, `parts/dialogs.css`, `parts/buttons.css`, `main.tsx`,
`public/data/curios.json`.

**Engine.** One line: `formatScore` groups thousands and uses U+2212 rather
than a hyphen, because the design writes `1,000` and `−800` on every screen
and the board tiles share the formatter. Two tests, written first.

**Theme.** `base.css` and `skin.css` lost their board, team-card, tile and
save-status rules outright — they live in `screens/board.css` now, structure
and skin together. `.final-button` and its two tokens are gone with the
Dessert button. tokens.css gained the board's furniture (`--border-team`,
`--surface-curio`, `--contract-burn`, `--title-fill`, `--ink-score`,
`--ink-hint`, the six `--glow-*`, the green `--surface-ok` set, the red
`--danger` set, `--surface-nested`) in the day and night looks.

**Screens compared** at 1920×1080, with `--force-prefers-reduced-motion`:

- **`Main.jpg`** — matches. Header, title shimmer, rules and gems, gold
  category boxes, white tiles, striped backs on the six played plates, team
  cards with scrolls, `−800` in `#0028ff`.
- **`AfterMidnight.jpg`** — matches. Wine page and tiles, cream values, four
  curio boxes with their paintings lit by their own glows, `−1,200` in
  `#ff92a4`.
- **`TeamName.jpg`** — matches: the name becomes a gold-ringed input with
  *Enter to save · Esc to cancel* floating above the card.
- **`Reset.jpg` / `Midnight-Reset.jpg`** — match: eyebrow, 44px Cinzel title,
  the red "Undo can't bring it back" box with its triangle, then Cancel ·
  Download a backup (with its arrow) · Reset everything in red.
- **`OpenSave.jpg` / `Midnight-OpenSave.jpg` / `Resume.jpg`** — match: file
  name and time, the course · plates badge, the eight scores in two rows of
  four, and the gold confirming button.
- **`Dessert-Ready.jpg`** — matches, down to the title breaking over two
  lines; the candlelight pool behind the card is there too.
- **1366×768** — the whole board shrinks through `--step`. Nothing clipped,
  nothing reflowed.

**Checks.** `npx vitest run` 339 passed (337 + 2 for `formatScore`).
`npm run build` green; CSS 55.66 → 79.53 kB. The three purity greps clean. The
five SVG icons are inlined as data URIs in the built CSS and the two contract
PNGs are hashed assets; the only `url()`s left are relative. Dev server and
both harness files (`__shot.html`, `__dialog.tsx`) deleted after the pass.

**Deferred.**

- The **Dessert button is gone** and with it the ability to open Dessert
  before the board is clear — see PLAN §11. Raised with Tanish.
- **Undo use** is a ↺ on the corner of the curio box, a bridge until M5's
  curio dialog takes it.
- The curio paintings are the designer's full-size PNGs (4.7 MB for six).
  They are local files on a local server, so nothing fetches them twice;
  down-sizing is M5's call when the auction shows them large.
- The day backdrop stays at `rgba(28,20,8,0.66)` rather than the design's
  `0.55` — the M2 decision, for a board that was still too readable behind a
  dialog.
- The chip says *Autosaving · saved*, not *saved just now*: nothing records
  how long ago the write was.
