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

---

## 2026-12-25 — M5: the auction, the curios, midnight and the curtain

**What changed.** The whole `midnight` phase and everything a curio does on
screen. Built by a subagent that owned `AuctionView.tsx`, `DanceView.tsx`,
`screens/auction.css` and `tokens/auction.css` and wrote four new components;
wired into `App.tsx`, checked and corrected here.

New components: `CurioWindow.tsx` (one window for all six curios, replacing
`TargetDialog.tsx`, now deleted), `CurioMoment.tsx` (the mask worn, the cup
poured, two souls chained), `MidnightStrikes.tsx` and `CurtainTransition.tsx`.
`AuctionView.tsx` grew three views the host moves through — gallery, lot,
closing summary — held in component state, because *where the host is
standing* is not game state and must not be saved. `src/theme/screens/
auction.css` is 2,700 lines; `src/theme/tokens/auction.css` holds every raw
value it uses.

Engine: one constant, `CURIO_JESTERS_MASK`. The mask changes nothing the
engine can see — the host calls the new buzz order out loud — but two screens
name it, so its id sits with the other curio ids rather than as a string in a
component. No logic, no new tests.

**Wiring.** `App.tsx` lost `aiming` / `aimTarget` / `AIM_COPY` / `TargetDialog`
and gained `using` (which curio's window is open), `moment` (what to play out,
captured at the instant the curio was spent) and two play-once flags. Pressing
any curio in the team bar now opens the window; it used to dispatch straight
through for the three that need no target.

`moment.before` is read **before** the dispatch, because the reducer moves the
scores on the spot and the Soul Chain's counter has to count up from where
they were. Everything else about a moment is looked up from the state as it is
by the time it draws.

The two transitions are plain `useState`, seeded from where the game already
is: `gamePhase(state) !== 'appetizers'` and `state.auctionClosed`. So midnight
strikes when the twenty-fifth plate is cleared and never again, and a reload
in the middle of the auction lands on the auction. Neither is persisted.

**Bugs found and fixed here.**

1. **Reduced motion blanked the Soul Chain's counter.** `base.css` squeezed
   animations to 1ms; until a 1ms animation gets a frame to run in,
   `fill-mode: both` holds the element at its *first* keyframe — the opposite
   of this theme's rule that a one-shot rests on its finished look. `base.css`
   now says `animation: none !important`, so every element falls back to its
   resting declaration. The subagent's scoped `animation-delay: 0s` workaround
   at the end of `screens/auction.css` is deleted. Documented in THEMING.md,
   because it is a rule for every animation anyone adds next.
   The counter also now hides its 33-frame reel under reduced motion and shows
   `__reel-value`, the real figure: a reel standing still is one arbitrary
   frame, and it depended on a transform landing to the pixel.
2. **Saturn could never be bound.** The window declared it `kind: 'blocked'`,
   so it had no button at all — but Saturn *is* used from a window, just only
   while the signing stage is open. It is `ready` now, and the window defers to
   the engine's `canUse` and its reason, as every other curio does.
3. **`Next lot: Saturn Devouring His Son` spilled out of its own button**,
   clipped at both ends. A lot's name is data; the button wraps now.
4. **The Undo chip overflowed the screen.** `undoableLabel()` returns a whole
   sentence and the chip rendered `Undo: <sentence>`. It reads one word, as
   the design draws it, with the sentence as its `title`.
5. **A dead Undo chip** sat in the curio window before anything had happened.
   It appears only when there is something to take back.
6. **Ineligible buyers were dimmed to 0.72** where the design keeps every team
   name fully legible and lets the dashed border carry the meaning.

**Screens compared.** Against `design/screens/`, at 1920×1080:

- **`Auction-Curios.jpg`** — matches: eyebrow and *Six curios*, the shimmering
  title, six lots with their paintings, starting-bid pills and rules.
- **`Auction-Lot.jpg`** — matches: the lot large on the left, *Record the
  sale* with eight buyer cards and their reasons, the price box, the gold Sell
  button and the strip of six along the foot.
- **`Auction-Sold.jpg` / `--frames`** — matches, including that the screen
  stays dimmed and the SOLD stamp and gavel **rest on screen** rather than
  fading: the stamp is the record.
- **`Auction-Closed.jpg`** — matches: *The hammer has fallen*, six result
  cards (the unsold one dashed and faded), the eight scores going into the
  main course with what each spent, and the gold button out.
- **`Curio-Use.jpg`** — matches, checked over the real night board: the window
  over the dimmed board, the picture and *Ready · single use*, the target
  picker without the holder, and the Soul Chain's before-and-after strip.
- **`Curio-Chain.jpg`** — matches, driven for real: 3,200 and 1,200 become
  2,200 each, *was 3,200 · −1000* / *was 1,200 · +1000*.
- **`Curio-Chalice.jpg`** — matches: the cup tipped, the target's box ringed
  green with its ☠ badge, *The cup is poured*.
- **`Curio-Mask.jpg`** — **deliberately one box, not two.** The drawing shows
  a buzz-order swap between two teams; Tanish decided the mask has no target
  ("just the mask moment"), so only the wearer is drawn. The drawing is the
  thing out of date, not the build. See PLAN §12.
- **`Midnight-Strikes--frames.jpg`** — matches: the gold dial on a starfield,
  *Twenty-five courses served. The hour draws near…*, the moon rising behind
  it and the face turning to blood under *THE CLOCK STRIKES TWELVE ·
  MIDNIGHT*. Verified live by clearing the twenty-fifth plate.
- **`Curtain--frames.jpg`** — matches: the velvet across the board, *MIDNIGHT
  HAS STRUCK · The Main Course · The table is set. Take your seats.* Verified
  live by closing the auction.

The four **Last Dance** screens are not checked yet: `DanceView` reuses
`.question-view`, which M4 is still rewriting. They are checked when M4 lands.

**A note on the tools.** Chrome's `--virtual-time-budget` does not advance CSS
animations, so a transition cannot be photographed part-way through with it.
The harness takes `?at=MS` instead and seeks every running animation with the
Web Animations API (`getAnimations()`, pause, set `currentTime`), which
respects each animation's own delay and duration. That is how the midnight and
curtain frames above were taken.

**Checks.** `npx vitest run` 339 passed. `npx tsc -b --force` clean.
`npx vite build` green — CSS 246.34 kB, JS 351.86 kB — built to a scratch
directory so the other milestone's `dist/` was left alone. The four purity
greps clean: no React or CSS in `src/engine/`, no inline styles or hex codes
in `src/components/`, and **zero** raw colours in `screens/auction.css`,
`screens/board.css`, `parts/*.css`, `base.css` and `skin.css` — they are all
in `tokens/auction.css`, where they belong. No raw `px` in `screens/
auction.css`. The M3 board was re-shot under reduced motion after the
`base.css` change: unchanged.

**1366 x 768 and offline, checked after the commit.** The auction's closing
summary, the night board and the curio window were re-shot at 1366 x 768:
everything shrinks together through `--step`, nothing is clipped and nothing
reflows. The built output fetches nothing at run time — every `url()` is a
`data:` URI (50 inlined SVGs), a relative `./` asset, or a `#id` fragment.
The only `http://` strings left in the bundle are XML namespace URIs inside
React and Zod, which are identifiers, not addresses.

**Deferred.**

- Numbers inside a curio's effect text are not coloured (the design paints
  `1.5×` gold and `200` pink). It needs rich text in data, which is a schema
  question, not a theme one.
- No halo behind the Curtain title, and the petal shower on Dance-Complete is
  thinner than drawn.
- The closing summary says *5 of 6 curios found new owners* where the design
  spells it *Five*.
- The auction adds a small ghost **‹** before the strip of lots, which the
  drawing has no room for; without it the host cannot walk back to an earlier
  lot from the strip.
- The gold buttons keep the theme's small-caps display face; the auction
  drawing sets a few of them in a bold sans. Left alone rather than making one
  screen's buttons differ from every other screen's.

## 2026-12-25 — M4: the question flow

**What changed.** Every screen between pressing a plate and handing out the
points: the Deal with the Devil, the clue in its three layouts, the revealed
answer, the scoring sheet and the hand correction.

- `SigningPanel.tsx` is now the Deal: eight cards, two contract scrolls each
  (held, staked, burned), the summoning sigil, hellfire along the foot, and
  the "Saturn unleashed · Tap to take it back" button when Saturn is bound.
- `QuestionView.tsx` reports which of three layouts the clue calls for —
  `stack` (a caption over a picture, or a card of text), `beside` (a picture
  with the instruction next to it) and `audio` — and the theme does the
  placing. A multi-paragraph clue marks its last paragraph `data-role="ask"`.
- `Gramophone.tsx` is new: the horn, the turntable, a drawn waveform and a
  transport. No timer and no buzzer — it plays a clip the host starts.
- `VerdictPanel.tsx` gained the match counter's pips, the effect chips and
  the notes above the rows.
- `AdjustDialog.tsx` is the NOW → AFTER band, six preset steps and a box.
- 18 SVG masks in `src/theme/media/`, and `public/media/theme/` for the
  hellfire (webm + mp4 + a still).

**Engine (test first).** `REVEAL_ANSWER` was a one-way door, but the design's
footer button reads "Hide answer" once the answer is up. Two tests were
written first in `tests/usedCells.test.ts` and watched fail, then
`HIDE_ANSWER` was added to `types.ts` and `state.ts`: it sets
`revealed: false` on the open cell and moves no score, so `undoEntry()`
returns null for it and no history entry is needed. **339 → 341 tests.**

**Wiring in `App.tsx`.** `onHide`, plus `saturnTeam` and `onUnbindSaturn` —
the last only while `state.results[openKey]` is empty, because taking Saturn
back after the points are on the board would rewrite what happened.

**What the screenshots changed.** Comparing against `design/screens/` found
four real differences, all fixed before the commit:

1. In `stack`, the caption sat **under** the picture; `A-Image.jpg` and
   `Q-Image.jpg` put it over. Fixed with `order: -1` on the prompt rather
   than by reordering the markup, which every other layout wants as it is.
2. The answer card ruled the full measure under a picture where the design
   draws a plaque the width of its own words. `width: fit-content` in
   `stack`, still capped by `--clue-max-width`.
3. The design composes an answer in two or three pieces: the name in display
   type, a trailing parenthetical a size down ("(Season 4)"), and anything
   after a middle dot as running words ("Galarian Stunfisk · Mimicry: …").
   `answerParts()` in `QuestionView.tsx` splits the string the data already
   carries — it never rewrites a word of it — into `__answer-text`,
   `__answer-aside` and `__answer-detail`.
4. The chosen row in the scoring sheet had no ring. The rule was there but
   `.scoring-panel__row[data-verdict='right']` lost on specificity to
   `.scoring-panel[data-mode='binary'] .scoring-panel__row`. Prefixed with
   `.scoring-panel`; probed with `getComputedStyle` afterwards to be sure.

**Also.** The header note read "Team 2 signed · pays ×2". The host's own list
of changes says no "Pays ×2", so it now reads "signed in blood" — the row's
Contract ×2 chip and the doubled delta already say what it does.

**A screenshot-harness fix worth keeping.** `--window-size=1920,1080` gives
headless Chrome a **1902 × 984** viewport, which shrinks `--step` to 0.911 and
every screen with it, while still writing a 1920 × 1080 PNG. Every M4 shot is
taken at `--window-size=1938,1176 --hide-scrollbars`, which is a true
1920 × 1080 viewport. Earlier milestones' shots were a shade small; nothing
they concluded changes, because the whole screen scales together.

**Checked against the pictures** at a true 1920 × 1080: `Deal.jpg` ✓,
`Deal-Saturn.jpg` ✓, `Q-Text.jpg` / `A-Text.jpg` ✓ (driven on Retro 600, the
same clue the design used), `Q-Image.jpg` / `A-Image.jpg` ✓, `Q-ImageText.jpg`
/ `A-ImageText.jpg` ✓ except the kicker (below), `Q-Audio.jpg` / `A-Audio.jpg`
✓, `Q-Match.jpg` / `A-Match.jpg` ✓, `Q-MatchImages.jpg` / `A-MatchImages.jpg`
✓, `Award.jpg` ✓, `Award-Match.jpg` ✓, `Award-Parts.jpg` ✓, `Adjust.jpg` ✓,
and the night halves `Midnight-A-Image.jpg` ✓, `Midnight-Award.jpg` ✓,
`Midnight-Award-Parts.jpg` ✓, `Midnight-Adjust.jpg` ✓.

**Tests and build.** `npx vitest run` — **341 passed (17 files)**.
`tsc -b --force` and `vite build` were run against the **staged tree**, not
the working tree, because M6 and M7 are mid-flight in the same checkout.

**Deferred, and for Tanish to rule on.**

- `Q-ImageText.jpg` draws a kicker over the instruction — **GUESS THAT
  POKÉMON!** — and no schema field carries one. Deriving it from the
  punctuation would fit exactly one question in the data, so it is left out
  until there is a field for it.
- `Midnight-Award-Chalice.jpg` rings the poisoned team in green where M4 kept
  the gold ring plus the chalice chip. The poison-green tokens exist in
  `tokens/auction.css` if the ring is wanted.
- `Award-Match.jpg`'s subtitle "100 a match" never prints, because no real
  matching question divides evenly (200/6, 400/6, 600/7, 800/7, 1000/7).
- A category name whose longest word is long — "Famous Firsts in Space
  **Exploration**" — breaks mid-word on its board plate. It is a placeholder
  category (the real sixth and seventh are still to come), and the plate is
  M3's committed work, so it is logged rather than patched.
- `A-Text.jpg` sets the answer on two lines and drops the "&" between them.
  That is hand composition, not something derivable from the string, so ours
  wraps the one sentence the data carries.

## 2026-12-25 — M4b: the Last Dance, checked at last

The four dance screens were deferred from M5 because `DanceView` borrows
`.question-view`, which M4 was rewriting at the time. Checked now against
`Curio-Dance.jpg`, `Curio-Dance-Verdict.jpg`, `Curio-Dance-Complete.jpg` and
`Curio-Dance-Ended.jpg`, and they were hiding three real faults:

1. **The music box was never on the floor.** `DanceView` takes an optional
   `curio` prop and draws the box from it — and `App.tsx` never passed one,
   so both the dance and the final bow had an empty left column where the
   design puts the music box. One line in `App.tsx`.
2. **An empty gold frame under every dance clue.** `screens/question.css`
   hid an unrevealed answer with
   `.question-view:not([data-dance='true'])[data-revealed='false']`, so the
   dance kept the box and `base.css` hid only its contents. The exemption is
   gone: an answer not yet shown is not there at all, on the floor as much as
   on the board.
3. **The two team cards sat underneath the footer** on both end screens. The
   foot is `position: absolute; bottom: 0`, and the panel that centres above
   it did not reserve its strip. The panel now pads itself by the new
   `--dance-end-foot`, and the music box came down from 250 to 200 to match
   the drawing.

Also: "1 steps right, then a wrong answer" is now "1 step right", and a
misstep on the very first question reads "A wrong answer on the first step"
instead of "0 steps right".

**Checked**: `npx vitest run` — 341 passed. `tsc -b` and `vite build` green
on the staged tree. All four dance screens re-shot at a true 1920 x 1080 and
compared.

**Deferred.** The design spells its numbers — "ALL FOUR QUESTIONS RIGHT",
"Four answers, four steps" — where ours prints digits. Same nit already
logged against the auction's closing summary; it wants one small
number-to-words helper, applied in both places at once.

**Worth knowing for every screenshot from here.** The first shot after a CSS
edit can be the **old** CSS: Vite's watcher has not caught up. Two of these
three faults appeared fixed and then did not, until the shot was repeated.
Shoot twice, or probe `getComputedStyle` to confirm.

## 2026-12-25 — M7: the castle gate

The opening ceremony: a shut castle gate in torchlight, the naming of the
eight tables, and the gates swinging open on the board. Three stages
(`gate`, `names`, `opening`) held in **component** state — where the host is
standing is not something to save, and the only thing the game remembers is
`opened`.

What landed:

- `src/components/OpeningGate.tsx` — structure only. It dispatches
  `SET_TEAM_NAME` once per table whose name actually changed and `OPEN_GATES`
  exactly once, however the transition ended (animation end, a click, or any
  key). Eight drafts live in the component until *Open the gates* is pressed;
  a blank seat falls to the engine's own default (`Team 6`) rather than
  blanking a card, and Esc puts one field back.
- `src/theme/screens/opening.css`, `src/theme/tokens/opening.css`, and three
  WebPs: the stone wall and the two door leaves.
- `App.tsx` renders it over everything inside `.app-root`, with the board
  **left mounted behind it** — the last stage pushes the gate through the
  camera, and what the doors open onto has to be the real board.
- M7's button block moved out of `screens/opening.css` into
  `parts/buttons.css` as the M7 tier block: `__start` and `__open` are
  primary, `__back` and `__skip` ghost. The gate's own sizes and its torchlit
  gold edge stay in `screens/opening.css`, written as `.opening .opening__start`
  so they still win — `parts/` is imported before `screens/`.

**No new engine action and no new state.** `OPEN_GATES` and `opened` already
existed; this screen is the first thing to use them.

**Checked.** `npx vitest run` — 341 passed, no change (the ceremony is
component state and dispatches actions the engine already had). `tsc -b` and
`vite build` green on the staged tree. `Opening-Gate.jpg` and
`Opening-Names.jpg` compared at a true 1920 x 1080 and again at 1366 x 768;
the six `Opening-Open--frames.jpg` frames photographed by seeking the
timeline by hand. Reduced motion checked separately: the gates are already
open and the board is there at once, with no animation to wait on.

**Changed on sight.** The names panel set a typed name in bold; the design
sets it at the clue face's normal weight. A bold name reads as a heading
rather than as something you can edit.

**Worth knowing.** `.opening__scene` is the **one** place in the theme that
redefines `--step`. The gate is a drawn picture rather than a laid-out
screen, so the whole assembly scales off the scene's own box. Noted in
THEMING.md under *One scale, two screen sizes*; a second override anywhere
would be a bug.

**New harness switches** in `__o4.html` (untracked, deleted before the design
pass closes): `?gate=1` seeds `opened: false`, and `?seek=<ms>` pauses every
running animation at that point on its timeline — `--virtual-time-budget`
does not advance CSS animations, so a transition can only be photographed
mid-flight by seeking it by hand.

## 2026-12-25 — M6: Dessert, and the gala's last curtain

The nine Dessert screens, built by the M6 agent and wired, finished and
verified here. `FinalView`, `OfferPanel`, `JesterHand`, `CountsPanel` and
`DessertResults` rewritten; `DessertWinner` and `ThanksCurtain` new;
`tokens/dessert.css` (186 properties) and `screens/dessert.css` (~1,840
lines, 13 sections) rewritten. M6's button block merged into
`parts/buttons.css` as the M6 tier block — Dessert's primary is larger than
the rest of the game's, because the room reads it from the back.

**Wiring (App.tsx, orchestrator's file).** `FinalView` lost `awarded`,
`canApply`, `onApply`, `onEnterWagers` and `onShowCounts` and gained `pot`
and `undoLabel`. `CountsPanel` lost `onCancel` and `onSubmit` for a single
`onSettle`, which dispatches `SET_COUNTS` then `APPLY_DESSERT` — the reducer
applies them in order, so the settlement sees the counts just written.
`DessertResults` gained `pot` and `onEndGala`; ending the gala puts Dessert
away like any other plate and raises `ThanksCurtain`, which is component
state, not game state: a reload after the thanks lands on the board.

**Three faults found here, after M6 reported.**

1. **The reveal row overflowed at eight teams.** Eight cards at the drawn
   size is 2,154 design px against 1,760 of room; the first and last ran off
   the screen. The design draws six. The row is flex now and the cards give
   together, staying square. Checked at 1920 × 1080 and 1366 × 768.
2. **The payout overflowed at three winners or more.** Every standing team
   can land on the same count, and eight champion cards beside the standings
   do not fit at any readable size. Three or more now wrap onto the plinth at
   a compact size; one and two are untouched and still match
   `Dessert-Winner.jpg` and `Dessert-Winner-Tie.jpg` exactly.
3. **A long jester's-hand title spilled off its card.** The ten names are
   data. They break now instead.

**Three differences from `Dessert-Bets.jpg` fixed in `ScoringPanel.tsx`**,
which M6 could not edit: the placeholder reads *Type the bet*, the footer is
the design's eyebrow pair (*BETS SEALED* / *6 of 8 · bets stay hidden until
the reveal*) rather than a generic instruction, and the Cancel the design
does not draw is gone — Board, in the header, is the way out.

**Two rulings recorded.** Both were raised before they were built and both
go against the picture on purpose:

- `Dessert-Counts.jpg` draws a password field, one dot per digit. That leaks
  how many digits a team typed, which the brief forbids outright. Shipped: a
  `type="text"` input whose face is a FIXED row of pips whatever is behind
  it. Verified by shooting a one-digit and a two-digit count — the two PNGs
  are byte-identical.
- `Dessert-Reveal.jpg` prints the team name on face-DOWN cards. `revealOrder`
  sorts by count ascending, so that hands the room the whole ranking before
  the first card turns. Shipped: a face-down card says NEXT or LAST.

**Checked.** `tsc -b --force` clean, `npx vitest run` 341 passed,
`vite build` green. No inline styles, hex or bare `px` in the seven
components; 0 raw colours and 0 bare `px` in `screens/dessert.css`; nothing
imported into `src/engine/`; no timer, no `Audio`. All nine screens compared
against their pictures at a true 1920 × 1080, and the reveal again at
1366 × 768.

**Deferred.** The pot's three chips are gradient discs where the design
engraves them; the crown's three jewels are missing; the tie's per-team note
reads "Paid 1,500 into the split pot" rather than naming each winner, because
re-deriving the engine's per-pair transfers in a view would risk a figure
that disagrees with `dessertAwards`. The header also keeps a **Home** button
no Dessert picture draws: it was a route out before this pass and removing
the only one-press exit to the board seemed worse than an extra button.

**Cost of the pass.** While clearing its own `__*` harness files the M6 agent
also deleted `__drive.html`, `__o4.html`, `__probe4.html` and `__probe5.html`
— M4's and M7's untracked harnesses. Both milestones were already committed,
so nothing of value was lost; `__o4.html` was rebuilt here, with the board's
real 50 cells (its used-cell map still listed five retired categories), a
`?gate=1` switch, `?seek=<ms>`, and `type:<selector>=<value>` as an ordered
step in the click chain.

## 2026-12-25 — The three rulings, settled

Three things M4 deliberately left undecided, now ruled on by Tanish.

1. **The `Q-ImageText` kicker — left out.** The design prints *GUESS THAT
   POKÉMON!* above the instruction and no schema field carries one. We ship
   the instruction line the data already has; nothing to add and nothing to
   fill in. If a kicker is ever wanted it needs a real optional field (Zod,
   JSON schema, SCHEMA.md, dummy data and README together), not a line
   hard-coded against one category.
2. **The poisoned team is ringed in green, as drawn.** New
   `--ring-award-poison` in `tokens/question.css`, built from the Chalice's
   own `--poison-edge` / `--poison-halo` in `tokens/auction.css` so the ring
   and the cup always agree. Applied with
   `.scoring-panel__row[data-effects~='chalice'][data-verdict]`, last and one
   attribute heavier than the gold and the red above it, so it wins whichever
   way the verdict went. The row's *Chalice ½ · 200 → 100* chip stays — the
   ring is what the room reads from the back. This is the only second ring
   colour anywhere in the theme.
3. **"100 a match" is gone.** No real matching question divides evenly
   (200/6, 400/6, 600/7, 800/7, 1000/7), so the line could only ever print a
   figure no team would be awarded. The per-team counts and deltas already
   say what each match was worth. The *parts* note ("four parts, 250 each")
   is untouched — that one is true and does print.

**Checked.** 341 tests pass, `tsc -b` and `vite build` green, 0 raw colours
in `screens/question.css`. The green ring photographed on a poisoned team at
a true 1920 × 1080.

---

## 2026-12-25 — M8: the review pass, and the numbers nit

The design pass's own review, run over everything M2–M7 left behind. Five
findings were confirmed and fixed, one was examined and **rejected**, and the
rest of the pass was dead weight: selectors, tokens and documentation that no
longer described the code.

**Bugs fixed.**

1. **The Dessert scoring rule drew as a gold slab.** Pressing *Scoring rule*
   on the felt turned the quiet footer chip into a solid `#d9b45e` block with
   its own eyebrow unreadable on top of it: `skin.css`'s
   `.question-view__answer[data-revealed="true"]` block still named
   `.final-view__answer` and won on specificity. Dessert is out of those three
   lists now — `screens/dessert.css` draws that chip from scratch. Probed
   before (`background-color: rgb(217, 180, 94)`) and after
   (`rgba(0, 0, 0, 0)`, `border-style: none`), and re-shot.
2. **Two one-shots never finished under reduced motion.** `MidnightStrikes`
   and `CurtainTransition` ended only on `animationend`, which never fires
   when `base.css` sets `animation: none !important` — so an invisible overlay
   and an invisible Skip button swallowed every click for the rest of the
   night. The probe `OpeningGate` already carried is now the shared
   `useFinishWithoutMotion()` in `src/components/oneShot.ts`, and all three
   use it. Verified with Chrome's `--force-prefers-reduced-motion`: midnight
   completes at once and lands on the auction. `ThanksCurtain` needed no fix —
   it never auto-dismisses and its way out is always on screen.
3. **A long team name could spill its row.** Names are host-typed, up to 24
   characters; `.auction__team-name`, `.auction__score-name`, `.signing__name`
   and `.scoring-panel__name` now clip with an ellipsis rather than pushing
   the score off the card.
4. **The auction was hard-wired to six lots** while `CuriosFileSchema` is
   `.min(1)` with no maximum. Fixed in the CSS rather than the schema: the
   gallery is `repeat(auto-fit, minmax(440 * step, 1fr))` — four columns would
   need 1,832 design px against 1,808 of wall, so six still land as the drawn
   3 × 2 and a seventh adds a row; the results row is the same trick at 270;
   the lot ribbon is `grid-auto-flow: column`, one equal column per lot.
   `--auction-strip-columns` is gone.
5. **The harness marked cells used with `1`.** `isUsed()` tests `=== true`, so
   `?used=all` had quietly stopped working. `__o4.html` writes `true` now, and
   gained `?index=` for the auction.

**Rejected.** The review called `.final-view__header`'s `skin.css` background
"in none of the Dessert pictures". It is in all of them —
`Dessert-Bets.jpg`, `Dessert-Counts.jpg` and the rest all draw a dark header
band, and the probe returns the felt's own `rgb(7, 32, 25)` with a
`--felt-row-edge` underline. No change made.

**Dead weight removed.** `.final-view__match*`, `__pair*`, `__pairs`,
`__prompt`, `__category`, `__wager-button` and `__award-button` out of
`base.css` and `skin.css` (a Dessert clue is a list question — it has no
matching table and no pairs); `.target`/`.target__sheet` out of
`parts/dialogs.css` (`TargetDialog` became `CurioWindow` in M5);
`.auction__buy`, `.auction__nav`, `.adjust-dialog__quick` out of
`parts/buttons.css` (the real names are `__sell`, `__next`,
`.adjust__quick-button`); and **27 custom properties** that nothing read,
including the whole `--color-cell*` / `--color-category` / `--shadow-board`
bridge block the board stopped using when it moved to `screens/board.css`, and
`--chip-gold-disc` / `--chip-copper-disc` / `--chip-rim-silver` /
`--chip-silver`, left over from the engraved-coin attempt this log defers.
Every token was checked for the `var(--x, fallback)` form before deleting —
two (`--font-size-question-category`, `--font-size-question-value`) are used
only that way and were put straight back.

**The numbers nit.** Small numbers are spelled out in prose, in digits
everywhere the design draws a figure. New `src/components/words.ts`
(`numberWord`, `numberWordCapitalised`, nought to twelve, anything else
returns the digits). Wired into `DanceView` ("Question two of four", "Three
steps right, then a wrong answer"), `AuctionView` ("Six curios", "Lot one of
six", "All six lots"), `OfferPanel` ("eight teams in the pot"),
`VerdictPanel` ("Three matches left to hand out") and `ErrorScreen`. Counters
the design draws as figures — *3 of 8 entered*, *2 contracts left*, *ALL 50
PLATES ARE CLEARED* — are untouched.

**Two dead hooks dropped.** `data-scoring` on `.dance-view` and `data-petal`
on each petal: no CSS read either, and the petals are placed and timed by
`:nth-child`. An attribute nothing reads is a hook that looks live and is not.

**`docs/THEMING.md` brought back in line.** The four stale Dessert sections
(written before M6 rebuilt the felt) replaced with a pointer to the rebuilt
rows and a note on what a Dessert clue is *not*; every remaining **UNSKINNED**
label removed — the signing stage, the Last Dance, the confirmation tick box,
the aside and the effects row are all dressed; the Last Dance's 31 undocumented
classes written up in three rows; `data-phase`, `data-dialog`, `data-size`,
`data-over`, `data-skipped`, `data-drop` and `data-link` added to the attribute
table; the jester's cards corrected from `data-card` to `data-seat`; the
`--step` override's **file** named (`tokens/opening.css`, not
`screens/opening.css`); the claim that screens' rules are always *deleted*
from `base.css`/`skin.css` softened to what is true; the claim that the type
scale is fluid `clamp()` replaced with the `--step` scale that actually
governs it; and the token table pruned of the deleted rows, with
`--preview-columns` added.

**Checked.** `tsc -b --force` clean, `npx vitest run` 341 passed,
`vite build` green. 0 inline styles and 0 hex in `src/components/`; 0 raw
colours in `parts/`, `screens/`, `base.css`, `skin.css`; the only bare `px`
left are two `max-width: 1100px` media queries and one comment. After the
deletions, **no custom property is defined and never read, and none is read
and never defined** (bar the six set inline on an element: `--icon`,
`--curio-glow`, `--drop-x/y`, `--fleck-x/y`). Screens re-shot at a true
1920 × 1080 and compared: the curio wall (3 × 2 intact, "SIX CURIOS"), a lot
on the block (six-column ribbon, "LOT ONE OF SIX"), the closing summary
("ALL SIX LOTS"), a revealed matching question (pairs grid unharmed by the
`skin.css` cuts), the jester's Offer ("eight teams in the pot"), the Dessert
clue with its scoring rule showing (a quiet gold eyebrow, not a slab), the
counts sheet (eight identical hidden faces), and both Last Dance endings —
*The music stops* ("A misstep on question one") and *The final bow* ("All
four questions right · Four answers, four steps, not one misstep").

**Deferred.** `FinalQuestionSchema` still inherits `match` and `answer.pairs`
from the board question and neither renders. Narrowing it is a schema change
— Zod, JSON schema, SCHEMA.md, dummy data and README together — and the
content pass has not happened yet, so it is written down in THEMING.md
instead: do not put them in `final.json`.

## 2026-12-25 — Midnight Strikes and the Main Course curtain play on their events

**The bug.** Neither transition played. Both were armed by a `useState`
initialiser seeded from the saved game — `seenMidnight` from the phase,
`seenCurtain` from `auctionClosed` — so that a refresh would not make the host
sit through midnight twice. That part was right. What was missing was the other
half: nothing ever set either flag back to `false`. A `useState` initialiser
runs once per page load, so **any** load that found the game already past the
trigger left that transition dead for the whole life of the tab — through a
Reset, through a save opened from earlier in the evening, and through every
later crossing of the trigger. A host who had been clicking around the auction
and then reloaded never saw the clock again.

It was not the animation. Measured on a fresh load at twenty-four plates,
closing the twenty-fifth mounts `.midnight` at 1920×1080 with
`animation-name: midnight-stage`, `play-state: running`, over the auction at
`z-index: 300`. The keyframes, the `both` fill and the reduced-motion path were
all already correct, and the `useFinishWithoutMotion` probe added in M8 matches
real `@keyframes` for both.

**The fix.** Keep the seeding, and re-arm on the falling edge: `seenMidnight`
goes back to `false` whenever the phase returns to `appetizers`, `seenCurtain`
whenever `auctionClosed` goes back to `false`. The trigger is an edge, not a
level. Setting state to the value it already holds is a no-op in React, so the
two effects cost nothing on the renders where the game has not moved.

The hooks sit **above** the `loading` / `error` early returns. They did not at
first, and React counts hooks per render: "Rendered more hooks than during the
previous render", and a white screen the moment the board finished loading.
`gamePhase(state)` needs no loaded content, so it moves up with them.

**Dev replay.** `src/components/devReplay.ts`, reached as `?replay=midnight`
and `?replay=curtain`. `import.meta.env.DEV` is substituted with a literal when
Vite builds, so the production bundle reads `if (!false) return null` and the
minifier drops the rest — confirmed on `dist/`: `replayFromUrl` 0 hits,
`URLSearchParams` 0 hits, the `['midnight','curtain']` literal 0 hits. An
unknown value is ignored.

**Checked.** Six frames of each against `design/screens/Midnight-Strikes--frames.jpg`
and `Curtain--frames.jpg`, at a true 1920×1080, seeking with the Web Animations
API: midnight at 0.8 / 4.2 / 6.2 / 9.0 / 12.6 / 14.9 s — empty clock with the
moon below, moon rising with the minute hand climbing, moon settled at XII with
the ring flashing, blood-red moon under MIDNIGHT, curtains parting, the gallery.
Curtain at 0.3 / 1.6 / 2.9 / 4.3 / 5.5 / 6.4 s — closed velvet, the glowing
title, the title gone, the board through the gap, wider, the night board whole.
Both skip buttons dismiss and land on the right screen. Neither overlay
dispatches anything, so the undo history is untouched. Refreshing past either
trigger still stays silent.

341 tests, `tsc -b --force` and `vite build` green.

**Deferred.** Re-arming after a Reset or an opened save is not reachable by
clicking in a headless run — nothing in the UI re-opens a closed auction
(`.auction__reopen` only walks the stage back to the lot), and the save picker
needs the File System Access API. The edge itself is verified by the three
cases that are reachable: the live trigger plays, and neither reload replays.

## 2026-12-25 — Picture matches: a box layout, the JoJo 600 left alone, and no scrolling

**What was wrong.** Measured at a true 1920×1080, `.question-view__body` is
840px tall and every picture match overflowed it: the 200 at 1503/840, the
600, 800 and 1000 at 955/840 each. The prompt was pushed up under the header
and the lettered row fell off the bottom. Three causes, not one:

1. `.question-view[data-layout='stack'] .question-view__image { height: auto }`
   (0,3,1) outranked the gallery's own
   `.question-view__media--gallery .question-view__image { height: … }` (0,2,0).
   One picture and seven pictures share `data-layout="stack"`, so every card
   stretched to the flex row and `object-fit: cover` cropped whatever did not
   fit — Re:Zero's subtitles, a wide screenshot squeezed into a tall strip.
2. The body is a centred flex column that simply overflowed.
3. The 200's numbered and lettered pictures shared one wrapping row, so A sat
   beside 6; and on its answer screen both `__pair-label`s were absolutely
   positioned at the same corner of the same card, so the letter covered the
   number.

**Two layouts, chosen in the data.** New optional `imageLayout`, `"box"` or
`"tall"`, defaulting to `"box"`. Zod, `schema/category.schema.json`,
`docs/SCHEMA.md`, the board data and the README together, as the house rule
asks. Only the JoJo 600 (`mtf-3`) is `"tall"`. It reaches the question itself
rather than the `match` block, because the 200 has no `match` block at all.

- **box** — every picture in its own cream panel (the night panel after
  midnight), 8px of padding, a 16px radius, a gold border and a soft shadow,
  the badge over the top-left corner. All boxes the same size, landscape 4:3,
  the picture `contain`ed whole on a plain mat — white by day, dark by night.
  Never cropped, never stretched.
- **tall** — what the 600 has always looked like: portrait cards in one row,
  the picture filling the card, chips underneath. Only its height is new.

**How a box is sized.** `galleryGroups()` splits the gallery into its numbered
and lettered sets (labelling itself is untouched: a picture still wears its
own `label` or its index in the WHOLE array, so no `answer.pairs` entry moves).
Each set is a wrapping flex line — a grid leaves an incomplete last row hard
against the left, and seven pictures are drawn as four over a *centred* three.
A small table in `base.css` turns `data-count` into a column and row count: up
to six in one row, seven and up over two, thirteen and up over three.

The box itself is the largest 4:3 rectangle that fits **both** ways:

```
width: min(column share, (height budget) * 4 / 3, --gallery-box-max)
```

The second term is the point. Clamping the width alone leaves the height
untouched, and the 200's boxes stood on end at 282×342. Turning the height
budget back into a width through the ratio is the only form that survives the
clamp. The budget comes from `100cqh` of the media row, which is a size
container — so the row, not the group, carries `container-type: size`: a group
sized by its contents cannot also be what its contents are measured against.

**The answer screen** is the same boxes with the answers written in. It uses
the same column table, the same size-container maths and the same 4:3 picture.
Where the lettered half is text (800, 1000) the matched letter chip and name
sit under the picture; where it is pictures (200) the matched box sits under a
↓, smaller, with a gold glow. `data-role="clue"|"match"` is what lets the two
badges stop sharing a corner.

Three things had to be undone for it to fit: `width: fit-content` from the
"short answer under a picture is a plaque" rule, which shrink-wrapped the whole
grid to a quarter of the screen; `margin: auto` on the card, which switches a
grid item off stretch in *both* axes and collapsed the picture inside it to
nothing; and `.question-view__pair-image`'s fixed `--pair-image-width`, which
held every answer picture at a third of its card.

**Shared markup.** The gallery lived in two hand-synchronised copies, in
`QuestionView` and in `DanceView`. It is one `Gallery` component now.

**Checked.** Question and answer, day and night, at 1920×1080 and 1366×768,
for the 200, 600, 800 and 1000 — sixteen measurements, every one with
`scrollHeight === clientHeight`. No scrollbar, the prompt fully visible under
the header, every box the same size (the 200's at 282×211, the 800's and
1000's at 367×275, both 4:3 to a third of a percent), nothing cropped, 1 above
A on the 200, and the 600 unchanged at 239×270 apart from the height cap. A
single-picture clue is untouched at 1187×680. 350 tests, `tsc -b --force` and
`vite build` green; no inline styles or hex in components, no raw colours in
the theme's structural files.

**Deferred.** The sports-trivia 1000 also carries seven pictures and now draws
as boxes by default. The host has said that category is temporary, so it was
left alone rather than tuned.

## 2026-12-26 — The contract lies on the sigil, not under it

The summoning circle on the Deal screen drew the scroll as one layer of
`.signing__sigil`'s own `background`, with the turning ring on `::before` and
the pentagram on `::after`. An element's background is painted before its
pseudo-elements, so both rings and all five of the star's lines were drawn
across the parchment.

Moving the scroll into a child span is half the fix: `::after` is the
element's *last* child and still paints over an ordinary one. The span carries
`z-index: 1`, which puts it above both.

`.signing__sigil-scroll` is the one new class; `--sigil-scroll-width` is
unchanged and still sizes it. Checked on the Deal screen at 1920×1080: the
parchment is clean and the rings still turn behind it. 350 tests,
`tsc -b --force` and `vite build` green.

## 2026-12-26 — "Next lot" reads as active once the hammer has landed

The sold scrim is `.auction__block::after` at `inset: 0`, and
`.auction__actions` lives inside that block — so the one button left to press
was painted over along with the lot behind the stamp, and came out the dull
olive of a disabled control. It was never actually disabled: the scrim carries
`pointer-events: none`, so the button always worked. It just did not look it.

The scrim stays — quieting the lot so the word SOLD is what gets read is the
point of it. The actions row is lifted above it with `position: relative;
z-index: 1`, so "Next lot" (and "Undo sale" beside it) sit in full gold while
everything else stays down. Checked on lot one of the auction at 1920×1080
against the dimmed shot. 350 tests, `tsc -b --force` and `vite build` green.

## 2026-12-26 — Saturn gets a way in, and the sheet says which way it fed

Saturn was built everywhere but the one place it had to be pressed. The
reducer takes `USE_CURIO` only from a question's signing stage, the banner,
the question pill, the unbind button and the award note all existed — and the
only control that dispatched it was the curio chip in the team bar, which
`.question-view { position: fixed; inset: 0 }` covers the moment a question is
open. So the path was closed: nothing on screen could bind it.

The design never drew the button. `Deal.jpg`'s footer carries only *Show
question*, and `Deal-Saturn.jpg` shows Saturn already bound. Raised with the
host rather than invented: the copy is **"Unleash Saturn"**, and it is shown
whenever Saturn is held and unspent (not only when the holder is about to
sign).

`.signing__saturn-bind` takes the footer slot `.signing__saturn-undo` takes,
with the same shape and the same secondary skin — the two are never both
there, so the footer's balance does not move when Saturn is let loose. Its
title carries `media/saturn.svg` as a mask, so the button reads as the curio
and not as a second way to show the question.

The second half is the award sheet. `settle()` marked only the holder, so a
team that lost 600 had no way to tell an ordinary wrong answer from one that
was handed away. The test came first (`tests/effects.test.ts`): every team
whose loss fills the pot is now marked `saturn` too, nobody is marked when
there is nothing to devour, and the holder's own loss does not feed itself.
`VerdictPanel` reads the direction off that: **"Devoured from Shadow Hokage,
Crimson Fang"** on the holder's row, **"Fed to Zero Requiem"** on the rows it
ate, and `(devoured)` after the holder's figure in the footer sentence —
`Midnight-Award-Saturn.jpg`'s three lines.

That chip is the only one carrying team names rather than a fixed label, and
at eight teams it ran past the card and clipped the figure. `__outcome` now
wraps and the saturn chip may take a second line, so the figure drops under it
instead of off the edge. Measured with the sheet open and two teams wrong:
`478/478` at 1366×768 and `669/669` at 1920×1080 — no scroll either way.

Checked against `Deal.jpg`, `Deal-Saturn.jpg`, `Midnight-Q-Saturn.jpg` and
`Midnight-Award-Saturn.jpg` at 1920×1080: pressing the button raises the
banner, marks the holder's card *Feeds*, swaps the footer to *Saturn
unleashed*, carries the pill onto the clue, and pays out the way the award
screen draws it. **352 tests**, `tsc -b --force` and `vite build` green.

Deferred: nothing. The numbers on `Midnight-Award-Saturn.jpg` are the design's
own worked example, not board data, so they are not chased.

## 2026-12-26 — "anime" stays on the card

The revealed count is set at 76px beside an 18px "anime". One digit fits; a
three-digit count (134) pushed the unit clean off the card's right edge, and
two digits sat on the line.

`.dessert-results__count` now carries `data-digits` (1–4, capped), and the
theme steps the figure down with it — 76, 62, 48, 38 — while the unit is
pinned `flex: 0 0 auto` so it is the figure that gives way, never the word.
Component decides nothing visual: it counts characters, the theme picks the
size. Checked on the Reveal with counts 3, 7, 9, 12, 16, 25, 48 and 134 at
1920×1080 and 1366×768 — every card holds its own. 352 tests, `tsc -b --force`
and `vite build` green.

## 2026-12-26 — The clue is dealt, and the jester's hand is turned

Two reports, one cause in the second case.

**The clue had no animation at all.** `Dessert-Clue--frames.jpg` opens on an
empty table and shows cards leaving a deck at its centre to land in their
seats; the app simply had them there. `.final-view__prompt-card` now runs
`dessert-deal-prompt`: each card starts from the middle of the row and
travels out to its own place (`--deal-from-x` is +330 for seat one, 0 for the
middle, −330 for seat three), and the pot settles after the last card.

**The jester's hand was dealt, but not shuffled the way the strip draws it.**
Two faults. The cards arrived face up out of the sky; the design deals them
FACE DOWN out of a deck at the foot of the table and turns them over one at a
time. And `dessert-deal` carried no `animation-fill-mode`, so every card after
the first sat finished in its seat for the length of its delay and then
snapped back to the start — a stutter, not a deal.

So: the li travels and the span inside it rotates (one element cannot run two
animations on the same transform), each card carries `--deal-wait` and its
turn waits `--duration-deal + --duration-hand-pause` past it, and both
animations are `backwards`. The deal now comes up out of `.jester-hand__deck`
rather than down from nowhere, and the deck goes once it is spent — spent
being its RESTING state, so reduced motion lands on a dealt table with no
deck left on it.

Frames seeked and compared against both strips at 1920×1080: the clue at
0.12/0.42/0.70/1.0/1.4/1.9 s (A down, B in flight, C arriving, pot settling)
and the hand at 0.3/0.9/1.6/2.3/3.0/5.0 s (deck alone, five down and three in
the air, all ten face down, the first row turning, card seven mid-turn, the
opened hand). The hand re-checked at 1366×768. 352 tests, `tsc -b --force` and
`vite build` green.

## 2026-12-26 — The bet limit was enforced; it just said so too late

Reported as missing. It was not: `betProblem()` has refused a bet above a
team's score since M6, `state.ts` refuses `SET_WAGERS` outright when any bet
has a problem, and the sheet already prints "Up to 2,400" under every box.
Driven headlessly — 99,999 typed against a 2,400 score, then *Reveal the
Offer* pressed — the submit is refused and the Offer never opens.

What was wrong was when and how loudly it said so. Three things:

1. **It waited for Submit.** `showErrors` was only set by `submit()`, so a
   host could type an impossible figure and get no answer until the end of
   the table. A box the host has typed into now speaks the moment it is
   wrong; boxes still empty stay quiet, or an untouched sheet would open
   shouting at all eight teams.
2. **It wrote the figure in a second spelling.** "has only 2400 to bet" under
   a card reading "Up to 2,400". `betProblem()` now runs its figures through
   `formatScore`, test first; the broke cap is formatted the same way.
3. **It was drawn in the card's printing red on a near-black box**, where
   nothing could be seen of it. The refused box takes the same colour the
   footer says it in, with a little bled round it, and loses its green
   "✓ Sealed" tick — a box cannot be both sealed and refused.

353 tests, `tsc -b --force` and `vite build` green.

## 2026-12-26 — The board burns open into the Deal

**Milestone:** the entrance transition from `Deal-Enter--frames.jpg`.

Clicking a tile cut straight to the Deal: one frame a sheet of bright gold,
the next a black hall full of fire. It now takes 1.9s. The hall sinks under a
radial vignette while the pressed tile goes red-hot and shudders; at 0.3s a
circle opens from the centre of that tile, slowly then fast, with a cream rim
and thirty-four embers riding out of it; by 1.33s it has swallowed the board
and the Deal is simply there.

**What changed.** New `DealEnter` component (dim, hot tile, ring, embers, a
click-catcher and a Skip pill) and a `deal-enter` block in
`screens/question.css` with its tokens in `tokens/question.css`. `Board`'s
`onOpen` now carries the pressed tile's bounding box; `App` holds it in
`enterFrom`, publishes it on `.app-root` as four custom properties and clears
it the moment the signing stage is not up. `.question-view` gained
`data-entering`, which is the whole of the clip.

**No engine change, no reducer change, nothing persisted** — so there was no
test to write first. A transition is not something a save file should
remember, and a reload is not a second entrance.

**The rule about when it plays** is enforced by that one condition rather than
by the component repeating the reducer's reasoning: a played tile reopens at
the clue (`state.ts` decides that), so nothing plays; the Last Dance and
Dessert never go through `Board.onOpen` at all.

**Tests:** 353 passing, 17 files. `tsc -b --force` clean, `vite build` green.
0 inline styles and 0 hex literals in `src/components/`.

**Screenshots compared** against the six frames at 1920x1080: `de-day-50`
(board still bright, the tile just blushing), `de-day-300` (hall dusky, tile
red-hot with its bright core), `de-day-600` (the ring open on a team card —
design frame 3), `de-day-800` ("A DEAL WITH" inside the circle — frame 4),
`de-day-1050` (the ring at the edge, hellfire under it — frame 5),
`de-day-1400` (the Deal at rest, no ring, no pill — frame 6). Also checked:
the night board (`de-night-800b`), a corner tile (`de-corner-800`,
`de-corner-1250`, `de-corner-1340` — covered by 1.34s from the far corner),
and the same at 1366x768 (`de-1366-600`, `de-1366-corner-1340`).

**Two behaviours proved by hand.** Skipping lands on the Deal with *No souls
bound yet* and eight unsigned cards (`de-skip`) — the catcher swallowed the
click. A tile that has already been signed for reopens straight at the clue
with no transition at all (`de-played`).

**Raised, not decided silently:** rule 1 bans inline styles in components and
the brief asks for the origin to be read from the clicked tile's box at click
time. Both cannot hold. Four measured numbers are published on `.app-root`;
every radius, colour, delay and easing still lives in `src/theme/`. Written up
in PLAN.md section 18.

**Deferred:** nothing.

## 2026-12-26 — Saturn gets a slot, a moment and a glow

**Milestone:** the Deal redrawn against `Deal-Saturn--off.jpg`,
`Deal-Saturn.jpg` and `Deal-Saturn--frames.jpg`.

**What was wrong.** The banner was *inserted* between the title and the cards,
so unleashing Saturn pushed everything down and the footer off the screen. The
button sat in the middle of the footer with no picture. And nothing happened
when it was unleashed — the screen simply had a banner it did not have before.

**Measured first, and found a fourth fault.** With no banner at all, `.signing`
was 945 tall in a 940 box and the footer's bottom edge was at 1085 of 1080: the
Deal already overflowed, before Saturn was ever in it.

**What changed.**
- `.signing__saturn-slot`, a reserved 96px that is there whether or not Saturn
  is unleashed. The banner inside it is only made visible, so toggling moves
  nothing. No slot at all when nobody holds Saturn.
- `.signing[data-saturn-slot]` tightens the sigil (260 → 180) and the gaps
  (30 → 18, crest 30 → 6) to pay for the slot, and only in that state. The
  base padding went 20 → 6, which is what fixed the pre-existing overflow.
- `.signing__crest` wraps the sigil and the title so `.signing__saturn-stage`
  (the ghost and the shockwave) has something to be placed against, behind
  both and behind the cards.
- The moment plays on `data-burst`, which `SigningPanel` sets only when the
  host presses the button: a ref remembers what Saturn was when the screen
  opened, so a reload — which mounts already bound — plays nothing. The
  design's `.sat-on` could not do this; it is just as true after a refresh.
- The holder's card gets the gold outline and glow; the *Feeds* badge gets the
  painting; the footer gets `.signing__actions` and the two Saturn buttons get
  the painting and their own look.
- The painting is **content**, named by `curios.json` and passed in as
  `saturnImage` — the same file the curio window draws. Copying it into
  `src/theme/media/` would have put question data in the theme.

**No reducer change**, so there was no engine test to write first:
`USE_CURIO` / `UNUSE_CURIO` bind and unbind exactly as before.

**Tests:** 353 passing, 17 files. `tsc -b --force` clean, `vite build` green.
0 inline styles, 0 hex literals and 0 theme-media references in
`src/components/`.

**Fit, measured in all four states.** At 1920x1080 and at 1366x768, held and
unleashed and with nobody holding: `.signing` scrollHeight equals its client
height, the footer's bottom edge is exactly the viewport's, and the page does
not scroll. Nothing is cut.

**Screenshots compared:** `sat-off` against `Deal-Saturn--off.jpg` (empty slot,
dark gold-edged button beside *Show question*), `sat-on` against
`Deal-Saturn.jpg` (ghost, banner, gold holder card, gold button with its tick),
`sat-burst-100` / `-400` / `-700` / `-1000` / `-1400` / `-2000` against the
strip (wave out of the sigil with no banner; the ghost arriving; the banner
wiping open from its middle; settled). `sat-back` is pixel-for-pixel the
off state again, with the cards on exactly the same line — the layout never
jumped. Also `sat-night` (same in the Main Course), `sat-nocontracts` (the
holder out of contracts still reads *Both burned · Nothing left to sell*),
`sat-none`, and `sat-off-1366` / `sat-on-1366`.

**Noted, not changed:** a long team name on the holder's card takes an
ellipsis to make room for the *Feeds* badge — "Zero Requi…". The design's own
badge costs the same width; its teams are called "Team 1".

**Deferred:** nothing.

---

## 2026-12-26 — Dessert fix 1: the frame matches the pictures

**What changed.** The chrome around every Dessert screen, against the new kit.

- **Home is gone** from the Dessert header (`FinalView`, and the dead
  `.final-view__done` rules in `skin.css` and `parts/buttons.css`). It is not
  on every phase of the app — only the two full-screen overlays carry one — so
  by the brief's own test it comes off. `← Board` still leaves without marking
  Dessert played; **End the Gala** still marks it.
- **The header floats on the felt.** `parts/dialogs.css` bars the top of an
  overlay; the Dessert header now turns that background, rule and shadow off,
  as every picture draws it.
- **The inner panel is gone.** The bets sheet inherited a bottom sheet's gold
  top edge, rounded shoulders and shadow, which drew a panel around the cards
  under the title. The counts sheet already cleared them; the bets sheet does
  now too.
- **The current step is gold.** `.app-root button:disabled` was dimming it —
  the step the host is on is disabled because it is not a target — so the
  `now` pill sets `opacity: 1`.
- **The jester's cards** centre their title and leave the corners to the pip
  and the `−1`, as `Dessert-Jester.jpg` draws them; the grid centres in the
  room between subtitle and footer instead of hugging the subtitle.
- **The reveal** centres the pot and the cards together as one block, rings
  the current leader (`data-leader`, new) and drops the "Folded, and
  untouched" line, which the picture does not draw.
- **The pot** is now the drawing from the kit: `src/theme/media/pot-chips.svg`,
  eleven engraved sigil chips lifted out of `Dessert-Clue.dc.html`, in place of
  three flat CSS circles. The `--chip-*` tokens went with them.
- **Bets copy**: "In debt · may bet up to 1,000", the words the picture uses.

**Tests.** 353 pass (17 files) — no engine change. **Build** green.

**Screens.** `Dessert-Ready`, `-Bets`, `-Offer`, `-Clue`, `-Jester`, `-Counts`,
`-Reveal`, `-Winner` all shot at 1920×1080 through Playwright, with the design's
own example table (`?plain=1` in the harness), and held against
`design/screens/Dessert-*.jpg`. Nothing scrolls on any of them.

**Kept on purpose, and flagged to Tanish.** The clue's **Scoring rule** chip
(the picture draws three rule chips, not four, but it is the only way to see
`final.answer.text`), and a face-down reveal card saying **NEXT / LAST** rather
than the team name (the picture prints the name; the order is lowest count
first, so the name would hand the room the ranking before a card turns).

**Deferred.** The winner screen's content is item 4; the riffle is item 2.

---

## 2026-12-26 — Dessert fix 2: a real riffle before every deal

**What changed.** One reusable deck, `<RiffleDeck>` + `src/theme/parts/riffle.css`,
shuffled with the design's own two-pass riffle and then dealt from, on both the
clue and the jester's table.

- `src/theme/parts/riffle.css` is **generated** by `design/tools/gen_riffle_css.py`
  straight from `Dessert-Jester.dc.html`'s `riffle()` stops, so the ten
  `@keyframes riffle-k0…k9` are the design's timings, not a re-reading of them:
  cut (card *k* goes left when *k* + pass is even, halves to ±56% of the card
  width at ±7°), bend (±12° and a lift), riffle (cards drop back centre one at a
  time bottom-up, alternating sides, over ~0.5 s, landing interleaved), twice,
  then a 6 px tap. 2.75 s from `--delay-riffle` 0.3 s. `z-index` is fixed at
  *k* + 1 and each card sits x +0.5 px, y −1.4 px off the one below.
- `src/components/RiffleDeck.tsx` is an `<li>`, because both lists it joins are
  `<ol>`s, and carries `data-size` (`full` on the hand, `half` on the clue).
  The hosting screen sets `--riffle-card-w/-h` and `--take-0…--take-9`.
- **Clue**: deals A, C, B off the half-size deck that stands where B will land;
  each card turns face up after it lands; the pot drops in after B. The prompt
  card is now a bare slot — the stock, the letter, the pip, the label, the text
  and the upside-down corner all moved onto `.final-view__prompt-face[data-face='front']`,
  inside the turning wrapper, which is the same fix item 3 wants on the reveal.
- **Jester's hand**: deals 1 2 4 5 6 7 9 10 then 3 and 8 off the full-size deck
  in the middle of the grid, then turns all ten in list order. The deal order is
  a `--deal-wait` per `data-seat` — **nothing in state is shuffled**, so Undo and
  a replay deal the same way every time. The old `.jester-hand__deck` is gone.
- Every card now **rests** at `transform: none` in its own seat and the deck's
  backs rest invisible, so row 2 is no longer left skewed and reduced motion
  lands on a squared, face-up table.
- `App.tsx` holds one piece of UI state, `dealAnimate`: a forward move
  (`CLOSE_OFFER`, `SHOW_JESTER_HAND`) arms it, a backward one (the step bar,
  Undo) disarms it. The view then carries `data-deal="running"` or `"done"`, and
  `done` switches every one-shot on the screen off. `.riffle-skip` sets it too.

**Tests** 353 passed, 17 files (unchanged — this commit is theme and structure).
**Build** green, `index-DgjN5c7Q.css 374.28 kB`, `index-CwFyPKqC.js 373.91 kB`.
`npx tsc -b --force` clean. No inline styles and no raw colours in `src/components/`.

**Screens.** `Dessert-Clue.jpg` and `Dessert-Jester.jpg` shot at 1920×1080 after
the whole deal and compared with the pictures: both rest dealt, square and face
up, nothing scrolls. The shuffle itself was pinned at 300 / 750 / 1100 / 1400 /
2000 / 3000 ms with `document.getAnimations()` and checked against
`Dessert-Riffle--steps.jpg` — 750 ms the two halves cut apart at ±7°, 1400 ms
the deck squared between passes, 2000 ms the mirrored second cut.
A scripted check drove all four ways in: **running** (riffle playing, deck backs
up, Skip showing, pot still hidden), **Skip**, **arriving backwards** and
**`prefers-reduced-motion`** — the last three all land with every card and every
turn at identity, the deck empty and the pot at full opacity.

**Deferred.** The reveal's pips are item 3, the Gala winner item 4, Undo item 5.
The placeholder prompts and jester names are longer than the real ones, so the
text overruns the card on both screens — that is the parked content, not layout.

---

## 2026-12-26 — Dessert fix 3: the pips turn with the card

**What changed.** The reveal card's corner pips — the seat number over its
suit at the top left, the same suit upside down at the bottom right — were
drawn by `.dessert-results__row::before` / `::after`. The row is the grid
cell, not the card, so they stood still while the card rotated behind them:
at every angle in between, a face-down back with a corner pip floating over
it, and nothing to hide them but an opacity toggle on `data-revealed`.

They are children of the card's front face now. `.dessert-results__face[data-face='front']`
joins the shared corner rule the rest of the Dessert's cards already use, and
the component puts `data-seat` on the face as well as the row so the rule can
read it. The face already had `backface-visibility: hidden` inside a
`preserve-3d` wrapper, so the pips turn, and vanish, with the card. The
opacity toggles are gone — a face-down card simply has no front face showing.

**Tests** 353 passed, 17 files. **Build** green, `index-BS1G6kGr.css 373.63 kB`.
New browser check `tests/e2e/reveal-pips.spec.ts` (`npm run test:e2e`): it
seeds a save, walks to the reveal, turns a card, **pauses the flip at 50%**
and asserts (a) the row draws no pips and the face draws both, and (b) all
twelve pip boxes — measured through CDP, since a pseudo-element has no DOM
node — sit inside their card's box. Checked against the old code: it fails
both ways there.

**Screens** `Dessert-Reveal.jpg` at 1920×1080: pips on the turned cards, the
face-down backs blank, nothing scrolls.

**Deferred.** The Gala winner is item 4, Undo item 5.

---

## 2026-12-26 — Dessert fix 4: the pedestal shows the GALA winner

**What changed.** The payout crowned whoever counted the most anime. That is
the POT. The Gala goes to whoever is in front once the pot has been paid, and
the design's own fixture is the case that proves they are different prizes:
Team 5 takes the pot and Team 3 still wins the night.

- **The rule lives in one selector**, `selectGalaWinners(state)` in
  `src/engine/dessert.ts`: every team on the highest score, in board order.
  Beside it `galaPedestal(winners, max = 3)`, because a whole table can
  finish level and eight cards side by side would be unreadable — three
  stand up and the rest are counted. `App.tsx` reads it once and hands it to
  the Winner screen, the tie layout, the footer line and the Thanks curtain
  (which closes over the same footer, so it needs no change of its own).
- **Hero card**: *Wins the Gala* / *Shares the Gala*, the team name, a FINAL
  SCORE caption and the score in gold. No count, no bet, no payout figure.
  The plinth is there whether the Gala is shared or not, as the design draws
  it, and `__more` says "and N more on the same score" when the pedestal is
  capped.
- **The pot is a chip under the plinth** (`__pot`): a gold coin, "The pot",
  "Team 5 took it · 13 anime" and "+4,850" — and a green "♦ Took the pot"
  tag (`__tag`) on that team's standings row. Split: "A and B split it ·
  N anime each" and "+A each", with the tag on both rows.
- **Standings**: heading "Final standings · highest score wins the Gala";
  places are shared on a tie (1, 1, 3); the gold row is now `data-gala`, so
  every team on the top score gets it and the pot winner does not get it for
  free. Notes: the pot winner reads "13 anime · bet 1,000", folded teams
  "Folded · bet returned", everyone else "Paid 1,000 to Team 5".

**Tests** 362 passed, 17 files (**9 new**, written before the engine change):
the design fixture (pot Team 5, Gala Team 3 on 4,300); two teams level share
the pedestal; a pot winner who finishes last is not on it; a whole table on
nothing ties eight ways; negative scores rank like any other; an empty table
crowns nobody; and `galaPedestal` at one, three, eight and none.
**Build** green, `index-C38NSVI4.js 375.25 kB`. No inline styles, no raw
colours in `src/components/`.

**Screens.** `Dessert-Winner.jpg` against the picture: hero Team 3 on 4,300,
plinth, pot chip, tag on Team 5, gold row on Team 3 alone. A tie was built by
hand (Team 3 bets 850, so both finish on 4,250) and compared with
`Dessert-Winner-Tie.jpg`: two crowns, ranks 1, 1, 3, both rows gold, "Team 3
and Team 5 share the Gala of the Grotesque". The eight-way tie was shot too —
three champions, "and 5 more on the same score", nothing scrolls.

**Deferred.** Undo is item 5. The design's pot coin carries a pentacle; ours
is a plain gold disc.

---

## 2026-12-26 — Dessert fix 5: Undo goes back exactly one step

**What changed.** Dessert is the one place the host walks a sequence rather
than opening and closing a sheet, so Undo there has to mean "back one step".
It did not: every move between steps was navigation and never recorded, so a
single press jumped past the whole reveal to the last thing that moved a
score. Each of these is its own history entry now, with a plain-words label:

| Action | Label |
|---|---|
| `SET_WAGERS` | Entered the Dessert bets |
| `TOGGLE_FOLD` | Team 4 folded / is back in |
| `CLOSE_OFFER` | Closed the jester's Offer |
| `SHOW_JESTER_HAND` | Opened the jester's sealed list |
| `SHOW_COUNTS` | Went to the counts |
| `SET_COUNTS` | Entered the Dessert counts |
| `SHOW_REVEAL` *(new)* | Turned to the reveal |
| `REVEAL_NEXT` | Turned over a card |
| `APPLY_DESSERT` | Paid out the pot: Team 1 −1000, Team 2 −1000 and 4 more |
| `GO_TO_DESSERT_STEP` | Stepped back to the clue |
| `EDIT_WAGERS` | Went back to the bets |

**The payout moved to the payout.** "Settle the pot" used to dispatch
`SET_COUNTS` **and** `APPLY_DESSERT` together, so every score moved before the
first card turned. It dispatches `SET_COUNTS` + the new `SHOW_REVEAL` now; the
cards turn with nothing on the line, and **The house pays out** at the end of
them is what settles. `APPLY_DESSERT` no longer winds `dessertRevealed` back
to 0, so undoing it leaves the room looking at the same full table.
`DessertResults` lost its local `payout` state: which of the two pages shows
is `awards !== null`, so a reload lands where the host actually is, and
**"Back to the reveal" dispatches `UNDO`** — the button and the header's Undo
cannot disagree. `OPEN_FINAL` reopens on the reveal once any card is turned.

**Tests** 368 passed, 17 files (**6 new**, written before the engine change).
The big one walks the whole Dessert — sixteen moves from `OPEN_FINAL` to the
payout — keeping the state before each, then presses Undo back through it
asserting every state equals the snapshot one step earlier, and that one more
press does nothing. Plus: every label in order; undoing a `REVEAL_NEXT` hides
exactly one card; undoing the payout gives every team its score back and
leaves the reveal complete, and the next press takes the last card down;
a step back along the step bar is itself undoable; reopening mid-reveal lands
on the reveal. **Build** green, `index-qnx8sPBX.js 376.04 kB`.
`npx playwright test` green.

**Screens.** The whole walk driven in the browser: counts → Settle the pot
(Undo now says "Turned to the reveal") → six cards → The house pays out
(Undo: "Paid out the pot: …") → Back to the reveal (six cards still up) →
Undo (five) → Undo (four). All eight Dessert screens re-shot at 1920×1080;
nothing scrolls.

**Deferred.** Nothing from the five items. The design's example arithmetic
differs from ours on purpose (their pot pays +4,000, ours +4,850 under the
per-pair rule), so the figures on screen will not match the pictures digit
for digit — the layout and the rule do.

---

## 2026-12-27 — Rias Gremory Pics: a tally, a category, a picture title

Four commits, from the user's dropped `AGENT_HANDOFF.md` and category file.
Plan first: PLAN.md §21, written and committed before a line of code.

**`97c55c9` engine: score a question by a tally of what was named.** rg-5
pays 100 a bullet up to 12, so a right answer can pay **1,200 on a 1,000
question**, and a wrong one still costs the whole 1,000. `answer.count:
{ points, max }` in the schema becomes a `tally` scoring plan — deliberately
not `count`, which scales one shared pool out of the question's value. The
two sit side by side in `scoring.ts` with a table saying which is which.
Zod, `schema/category.schema.json`, SCHEMA.md, `VerdictPanel` and
`data-mode="tally"` in the theme moved together. While there: `answer.parts`
had never been mirrored into the JSON schema. It is now. **Tests** 381 (13
new): the arithmetic, the 1,200, the −1,000, a signed team on 12 taking
2,400 through `settleAwards`, clamping at both ends, and the schema refusing
`count` beside `parts` or `pairs`.

**`fbf9b18` data: Rias Gremory Pics takes slot 6 of the board.** The category
file, its pictures under `public/media/images/rias-gremory-pics/<value>/`,
and `board.json` slot 6 swapped off `famous-firsts-in-space.json` (left on
disk, off the board). rg-1 arrived as **seven separate rebus pieces** rather
than one picture, so it is a seven-picture gallery in reading order. rg-2's
`answer-combined.png` was **not** in the handoff: it is the two supplied
stills joined with ffmpeg (installed already — nothing was added). The
`fullGame` test's Saturn tile moved to `rg-5`, and "covers every question
type" now reads every file in `categories/` rather than only the ten on the
board.

**`7a2bec1` board: a category may head its column with a picture.**
`titleImage` on a category file. `name` stays required as its alt text and
as what every spoken label reads. **Open question answered by building it:**
the picture is a square portrait and the header bar is wide and short, so
`cover` cropped it to a band across her eyes; it is fitted whole instead,
felt either side, which sits with the nine written headers. One word of CSS
if the user wants the crop. **Tests** 384 (3 new).

**`d46e77a` question: an answer that is a list is read as a list.** Found by
looking at all ten clue/answer screens rather than trusting that they fit.
Three fixes, none of them to the user's words:

| What was wrong | What it does now |
| --- | --- |
| `answerParts` split at the first ` · ` and set the head in display type, so the first of twelve bullets read as the answer | Three or more items is a list: one size, a column grid of equals. Two parts unchanged, so the design's own title-and-note answers do not move |
| rg-3's filled relationship map was 268px wide in the answer plaque | A picture answering a single-picture clue takes the clue's frame; hiding the answer puts the clue back |
| rg-2's answer picture hung below its gold border when the card was squeezed | `min-height: 0` lets it give way |

rg-1's answer text is reworded — mine, not the user's: it had middle dots
between the rebus pieces, so the split cut it mid-phrase.

**Checks.** `npx vitest run` 384 passed, 17 files. `npm run build` green.
`npx playwright test` green. The board and all five cells, clue and answer,
driven in the browser at **1920×1080 and 1366×768**: nothing scrolls, nothing
is cut, every picture loads, no console error and no failed request. rg-4's
`•` bullets and line breaks show at both sizes. On rg-5 the real sheet reads
"100 each, up to 12"; 12 for Team 1 previewed and paid **+1,200** and Wrong
for Team 2 **−1,000**, stored in `results` as `{kind:'tally',correct:12}` and
`{kind:'wrong'}`.

**Deferred / reported, not changed.** rg-2's answer picture is the one tight
spot: the clue above it runs 460 characters, so the picture ends up 627×224
at 1920×1080 and 447×159 at 1366×768 — whole and inside its card, but the
subtitles in the stills are small. `clockwork.png` and `Zafkiel.png` were
left out as the handoff says. The dropped source files are still loose in the
repo root: removing them was refused as a destructive action, so they are the
user's to delete.

## 2026-12-28 — The rebus reads as two words, and pays for each

The user, looking at the built 200: *"In this 1,2,3 is one anime and 4,5,6 is
another. So arrange them in two lines and give 100 for each answer."* Planned
in `PLAN.md` §21.F before any code, as the brief asks.

The second word is spelled by **four** pictures, not three — 4 nuke + 5 it +
6 Ash + 7 E is *Nukitashi*, which the user's own answer text already says as
"pictures 4–7". So the lines are 1–3 and 4–7, and "4,5,6" is read as "the
rest". Called out rather than silently dropping picture 7.

**`data: a clue may say which pictures belong together`.** `media.images[]`
gains an optional **`group`** — a free key; pictures sharing it are drawn on
their own line, the sets in the order they first appear. Until now a gallery
was only ever split by what the *labels* implied, numbers above letters, and
a rebus has no letters: both its words are numbered. Badges do not move —
a picture still wears its own `label` or its position in the whole array —
so `answer.pairs` still points where it did, and a gallery with no `group`
anywhere splits exactly as before. Zod + `schema/category.schema.json` +
`docs/SCHEMA.md` + `README.md` together, per the house rule. Five new tests
written first (two schema, three for `galleryGroups`), red before green.

Also in it: `.question-view__gallery-group`'s React key was the label style,
which is no longer unique now two sets can both be numbered; and the theme
learned `data-groups="3"` and `"4"` so a later three-line clue does not leave
`--gallery-groups` undefined.

**`data: the rebus pays 100 an anime`.** `rg-1` gets `answer.count: {points:
100, max: 2}` — the tally plan built for rg-5, no engine change. And because
a question that pays per item has no headline answer, `answerParts()` starts
its list rule at **two** items when `answer.count` is present: rg-1's two
anime now read side by side as equals instead of one name with the other as
a note. Only rg-1 is affected; rg-5's twelve were already a list.

`playwright.config.ts` gained `--bypass-lock`: Vite 8 refuses a second dev
process for the same project whatever port it asks for, so the browser checks
could not run with the app open in front of you.

**Checks.** `npx vitest run` **390 passed, 17 files**. `npm run build` green.
`npx playwright test` green. In the real app at **1920×1080 and 1366×768**:
the two lines, boxes the same size on both, nothing scrolls, nothing cut.
`mtf-1`–`mtf-3` reshot to confirm the numbers-over-letters split is untouched.
On the real sheet — subtitle "Rias Gremory Pics · 200 · 100 each, up to 2" —
2 for Team 1 paid **+200**, 1 for Team 2 **+100**, Wrong for Team 3 **−200**,
stored in `results` as two `tally` verdicts and a `wrong`.

Shots in `docs/design/compare/rias-gremory/`: `rg-1-*` reshot at both sizes,
plus `rg-1-scoring--1920.jpg`.

## 2026-12-28 (later) — Three notes from the host, on the real sheets

Planned in `PLAN.md` §21.G. All three came from the host driving the built
sheets rather than from a design picture.

**`scoring: the figure in the stepper joins the row it is in`.** "The 0 is
looking out of place. Make it Uniform." It was dark ink among gold controls,
and it rode high in its box: `align-items: baseline` hangs a flex line's
items from the top of the line box however tall it is, so the figure sat
with a gap beneath it while − + and Wrong sat centred. Now centred, gold
(`--gold-text`, the step buttons' own colour), and 22 rather than 26 — the
size of the team's score at the head of the same row. Checked in both looks
and in the filled (gold) state.

**`scoring: every box on a parts row is one size`.** "For pokemon 1000 make
the boxes for the answers smaller so that each of the box is uniform." The
four part buttons had a `flex: 1 1 130px` basis, grew to 182.5 each and left
Wrong at its 84px minimum — narrower than its own label, which spilled over
the card's edge. Shared five ways instead (`flex: 1 1 0`): **162.8 each at
1920, 115.7 at 1366**, Wrong included, nothing clipped. `icr-4`'s three parts
come out 206 each. A label too long to fit still cannot be squeezed; the row
wraps instead.

**`scoring: the twelve bullets are one pool`.** "There is no check for
ensuring only 12 points are given." True of the table, not the team: each
team stopped at 12, but 12 + 12 + 5 = 29 could be handed out. Put to the
host before any code, because the handoff had written the opposite rule
down ("no shared pool — each team's tally is its own"); the ruling was to
share them, as a matching question's matches are shared. `allottedCount`
counts tally verdicts, `remainingCount` reads the tally's ceiling, the sheet
clamps a team against what the rest of the table has taken, the **+** stops
when the pool is empty, and the header grows the pip strip it already draws
for matches. One test rewritten, red before green. It pools **rg-1** too:
the rebus has two anime, so two teams with one each is as far as it goes —
which is how it read when driven.

**Checks.** `npx vitest run` **391 passed, 17 files**; `npm run build` green;
`npx playwright test` green. Driven in the real app: rg-5 with 7 + 5 →
**+700 / +500** and "No answers left to hand out", a 13th refused; rg-1 with
one anime each → **+100 / +100**; mtf-1's 6 matches still hand out 6 and
refuse the 7th; pkmn-5 and icr-4 measured at 1920 and 1366.

Shots: `docs/design/compare/scoring-sheet/` (new) and two reshot sheets in
`docs/design/compare/rias-gremory/`.

## 2026-12-28 (third pass) — The 1000's pictures, the 400's second answer

Planned in `PLAN.md` §21.H.

**`data: the 1000 shows the clock and the clockmaker`.** `clockwork.png` and
`Zafkiel.png`, left out by the handoff, are in: `public/media/images/
rias-gremory-pics/1000/`. The clue names them both in its first sentence.
The 400's two loose originals are deleted — `answer-combined.png` is what the
question shows.

**`question: a picture may illustrate rather than pose`.** Adding them broke
the answer: the media row takes what the words leave, and a 600-character
clue over twelve bullets left ~100px — stamps smaller than their badges. New
question field **`imageRole: "clue" | "illustration"`** (default `clue`,
sibling of `imageLayout`): an illustration carries no badge and stands down
while the answer is up. Zod + `schema/category.schema.json` + `SCHEMA.md` +
`README.md` + `THEMING.md` together; three tests written first. Every other
picture on the board is a clue picture and is untouched.

**`data: the 400 has two answers, not an answer and a footnote`.** "Both
dragon ball and Pokemon are the answer." It was `answerParts` reading two
middle-dotted parts as a name and its note — right for the design's own
answers, wrong here. `rg-2` now carries `count: {points: 200, max: 2}`, so
the two read as equals and the host can award one reference without the
other. **Reported to the user as a scoring change**, since it was not asked
for: 2 of 2 is still the full 400, Wrong is still −400, and the two are a
shared pool like every other counted question.

**Checks.** 394 tests (3 new), build green. In the real app at 1920×1080 and
1366×768: rg-5's clue shows both stills at ~330px and ~250px, its answer
shows the twelve bullets with the stills stood down, nothing scrolls at
either size; rg-2's answer reads "Dragon Ball" and "Pokémon" at one size with
the joined still beneath. The 400's sheet reads "200 each, up to 2" and pays
+200 / +200 for one reference each.

Shots: the four `rg-2-*` and `rg-5-*` files in
`docs/design/compare/rias-gremory/`, reshot at both sizes.

## 2026-12-28 (fourth) — A reset forgets a paused autosave

"This button should reset when we reset game" — the *Autosave paused ·
reconnect* chip. It is offered when a file from a previous sitting is
remembered but the browser will not write to it until the host clicks. Reset
cleared the scores, the tiles and the save in localStorage and left that
offer standing, so a new game opened wearing the last one's file.

`Reset everything` now calls `sync.stop()` when the status is `paused`: the
handle is dropped from IndexedDB and the chip goes back to *Autosave to
file…*. A **live** autosave is deliberately kept — the host picked that file
for tonight, and the reset is written to it like any other change.

**Checks.** 394 tests, build green. The paused state itself cannot be reached
in a headless browser: it needs a real file-permission prompt. So it was
driven with a stubbed `showSaveFilePicker` — picking a file gives
*Autosaving · saved*, which survives a reset as intended; widening the guard
to every connected state for one run showed the chip return to *Autosave to
file…* after the reset, which is the branch the paused case takes. The guard
itself is one readable line.

## 2026-12-30 — Manga and Manhwa Panels, and a picture shown whole

Five panels arrived named by their point value, so the mapping needed no
guessing. The category takes slot 7 from the `wordplay.json` placeholder,
which stays on disk and leaves the board.

Two things followed from that.

**The board test follows the board.** `tests/fullGame.test.ts` plays the real
shipped data, and five of its tiles were `wordplay:wp-1..5`. The new column is
scored the same way — plain binary, the same five values — so the ids moved
and not one expected figure changed.

**A panel is not a photograph.** One picture in the stack layout is drawn in
a fixed 1187×680 gold window with `object-fit: cover`, which is right for a
Geoguessr street view and ruinous for a page of manga. Shot as it stood, the
200 panel (1080×1858) was a mouth; the 1000 lost 41% of its height; even the
landscape 800 lost 17%. Rather than change the default and move every screen
already signed off, the question now says which it wants:
**`imageFit: "frame" | "whole"`**, default `frame`, which is today's
behaviour. All five panels ask for `whole` — shown entire, own proportions,
bounded by a new `--clue-panel-height` (716) and `--clue-panel-height-revealed`
(520). Nothing else on the board sets it, so nothing else moved.

**Checks.** 398 tests (4 new: the default, the opt-in, a rejected value, and
the shipped column), build green. All five clues and all five answers driven
in the real app at 1920×1080 and 1366×768: every panel whole, the gold edge
cut to the picture, `page 1080/1080` and `768/768` — nothing scrolls. The 800
renders at its own 900×620 rather than being blown up to the ceiling; that is
deliberate, and noted in the compare README.

Shots: `docs/design/compare/manga-and-manhwa/` — ten clue/answer files at
1920, five clues at 1366, the board at both.

---

## 2026-12-30 (later) — How to Play: a practice round the Banquet never sees

Commits `346ac98` (the kit and the plan), `cbabd66` (the data), `3d927cc`
(the state), `6f98d89` (the way in and the board), `af96a44` (the coach band
and the calm Deal), and this one (the checks and the docs).

**The whole point is that nothing counts.** A gold *How to play* sits at the
left of the Appetizers header, appetizers only, and opens a second game: its
own `useReducer` over `createPracticeState(teams)` — tonight's team names,
every score 0, two contracts each, no curios. It is never written to
`localStorage` and never to the autosave file, it never touches the real
history, phase or Midnight counter, and leaving throws it away. `Back to the
Banquet` returns to the real board exactly as it was. The proof is a test,
not a promise: `tests/practice.test.ts` snapshots the real state, plays every
tile with signatures and awards, leaves, and asserts the real state is
deep-equal and that nothing was saved.

**Ten questions as data, loaded on their own.** `public/data/tutorial.json`
is two columns of five in the real question shape, plus **one** added
optional field — `coach: { question, answer }`, the two lines the band
speaks. It has its own Zod schema, its own `schema/tutorial.schema.json`, its
own section in SCHEMA.md, and `loadTutorial()` is deliberately separate from
`loadContent()`: a broken lesson breaks **only** How to play, and the ten
real categories still load. Three tests hold that line.

**The real components do the work.** The practice shows the same
`QuestionView`, the same `SigningPanel`, the same `VerdictPanel` — so a team
sees contracts doubling against practice scores. Four small slots were added
rather than a second set of screens: `banner`, `footerAction`, `dealRules`
and `calm`. `calm` is the quiet Deal of `Tutorial-Deal.jpg` — the same
signing and the same contract rule with no fire video, no embers and no
entry animation.

**Three things the screen told us and the kit did not.** The coach band
landed on top of the question body, because `.question-view` is a three-row
grid — `[data-practice]` makes it four. *Hide answer* was stranded mid-footer
by `space-between` with three children — the reveal button now takes
`margin-left: auto`. And the practice Deal overflowed 1080: the 260px crest
and title ate 352px and clipped the rules card, so the crest lies on its side
at 132px with a 60px title. Re-measured: crest 242→374, rules 478→852, teams
468→863, footer 956→1080, nothing overlapping.

**Two clips are the club's to add.** `practice-opening.mp3` and
`practice-piano.mp3` in `public/media/tutorial/`. Until they land the
gramophone draws a dashed box reading *Clip not added yet:
public/media/tutorial/practice-opening.mp3* and nothing breaks. The README
says where they go.

**Checks.** 416 tests (20 new: 11 schema and loader, 9 practice state and
tile kinds), build green, and `tests/e2e/practice.spec.ts` — 7 Playwright
tests, which click How to play, play one tile of each type, and assert the
coach band's text and `data-coach-stage` change when the answer shows.
All ten tiles were then driven by hand through Deal → clue → answer at
1920×1080: 30 screens, every one `page 1080/1080`, every coach line correct
and different between clue and answer. Signing and awarding in practice took
Team 1 to 400 in the practice bar, and after leaving, the real board read its
original scores while `localStorage` still held `score: 0`.

Shots: `docs/design/compare/tutorial/` — 24 files at 1920, with a README
naming the five places the build deliberately differs from the kit.
