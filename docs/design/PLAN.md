# Design pass: the build plan

Branch: `design-pass`. Kit committed as `e729ec9` ("docs: add design kit").

This plan maps every screen in `SCREEN_INDEX.md` to code, names every engine
change, says where every asset goes, and breaks the work into milestones with
one owner per file. Nothing here is built until Tanish approves it, and the
questions in section 8 are answered.

Read with: `DESIGN_BUILD_GUIDE.md` (the brief), `SCREEN_INDEX.md` (the 74
screens), `ANIMATIONS.md` (keyframes), `claude.md` (house rules).

---

## 0. What exists today

| Layer | State |
|---|---|
| `src/engine/` | 15 modules, pure. 283 tests green, including `tests/fullGame.test.ts` which plays a whole Gala. |
| `src/components/` | 24 files, unstyled structure, `data-*` attributes as state hooks. `App.tsx` (507 lines) is the router. |
| `src/theme/` | `tokens.css` (212), `base.css` (391), `skin.css` (566) — the old mockup's look. |
| Data | `public/data/*.json` + `public/media/{images,audio}`. 8 of 10 categories written. |

The old look will be **replaced**, not extended: `base.css` and `skin.css` are
rewritten against the new design. The component API (class names +
`data-*`) is mostly reusable; where the design needs new structure, the
component changes and `docs/THEMING.md` records it.

---

## 1. Screen map: every screen → component + state

"Exists" = the component is there and needs restyling only. "Extend" = new
structure or sub-states. "New" = a new component.

### Opening (milestone M7)

| Screen | Component | Engine state |
|---|---|---|
| `Opening-Gate` | `OpeningGate.tsx` (stage `gate`) **New** | `opened === false` |
| `Opening-Names` | `OpeningGate.tsx` (stage `names`) **New** | `SET_TEAM_NAME` per input |
| `Opening-Open` | `OpeningGate.tsx` (stage `opening`) **New** | `OPEN_GATES` fires when the animation ends or is skipped |

### The boards (M2)

| Screen | Component | Engine state |
|---|---|---|
| `Main` | `App.tsx` header + `Board.tsx` + `TeamBar.tsx` — **extend** (flip tiles, contract scrolls, curio box) | `data-phase="appetizers"` |
| `AfterMidnight` | same components, `data-phase="main"` | `gamePhase(state)` |
| `Dessert-Ready` | `DessertReady.tsx` **New** (board clears behind it) | derived: `completedCount === 50 && !isFinalUsed(state)` |
| `TeamName` / `Midnight-TeamName` | `TeamBar.tsx` inline edit **extend** + autosave chip in `SaveStatus.tsx` **extend** | `SET_TEAM_NAME` |
| `Reset` / `Midnight-Reset` | `ConfirmDialog.tsx` **extend** (adds *Download a backup*) | `RESET_GAME` |
| `OpenSave` / `Midnight-OpenSave` | `SaveFileDialog.tsx` **New** | `LOAD_SAVE` |
| `Resume` / `Midnight-Resume` | `SaveFileDialog.tsx` (mode `resume`) **New** | `useFileAutoSave` reconnect |

### Deal with the Devil (M3)

| Screen | Component | Engine state |
|---|---|---|
| `Deal` | `SigningPanel.tsx` **extend** (sigil, fire, team grid) | `open.kind==='question' && stage==='signing'` |
| `Deal-Saturn` | same + Saturn banner | `USE_CURIO` Saturn from the signing stage (exists) |

### Questions and answers, 6 types × 2 phases (M3)

| Screens | Component |
|---|---|
| `Q-Image`, `Q-Text`, `Q-ImageText`, `A-*`, and all `Midnight-` twins | `QuestionView.tsx` **extend** (header buttons, footer contract chips) |
| `Q-Match`, `Q-MatchImages`, `A-Match`, `A-MatchImages` (+ night) | `MatchOptions.tsx` / `MatchPairs.tsx` **extend** (numbers/letters, arrow) |
| `Q-Audio`, `A-Audio` (+ night) | `Gramophone.tsx` **New** (SVG + transport) inside `QuestionView` |
| `Midnight-Q-Saturn` | `QuestionView` footer pill, `data-saturn` (exists) |

### Scoring (M3)

| Screens | Component |
|---|---|
| `Award`, `Midnight-Award` | `VerdictPanel.tsx` **extend** (4×2 grid, Right/Wrong, effect chips, footer sentence) |
| `Award-Match`, `Midnight-Award-Match` | same, `data-mode="count"` + "Matches left" pip row |
| `Award-Parts`, `Midnight-Award-Parts` | same, `data-mode="parts"` (2-column part toggles) |
| `Midnight-Award-Chalice`, `Midnight-Award-Saturn` | same, effect chips from `settleAwards()` (exists) |
| `Adjust`, `Midnight-Adjust` | `AdjustDialog.tsx` **extend** (Now → change → After, quick chips) |

### Midnight and the auction (M4)

| Screen | Component | Engine state |
|---|---|---|
| `Midnight-Strikes` | `MidnightStrikes.tsx` **New** (15s, once) | plays on `appetizers → midnight` |
| `Auction-Curios` | `AuctionView.tsx` **extend** (gallery sub-state) | `auctionIndex === 0 && no holdings` |
| `Auction-Lot` | `AuctionView.tsx` **extend** (buyer grid, price, `saleProblem()` reasons) | `SELL_CURIO`, `NO_SALE` |
| `Auction-Sold` | `AuctionView.tsx` (gavel + stamp) | after `SELL_CURIO`; `UNSELL_CURIO` = Undo sale |
| `Auction-Closed` | `AuctionView.tsx` (six cards + score strip) | `CLOSE_AUCTION` |
| `Curtain` | `CurtainTransition.tsx` **New** (6.5s, once) | plays on `CLOSE_AUCTION` |

### Curios in play (M5)

| Screen | Component | Engine state |
|---|---|---|
| `Curio-Use` | `CurioWindow.tsx` **New** (replaces `TargetDialog` for curios) | opened from the team card's curio box |
| `Curio-Mask` | `CurioMoment.tsx` **New**, variant `mask` | `USE_CURIO` jesters-mask |
| `Curio-Chalice` | `CurioMoment.tsx`, variant `chalice` | `USE_CURIO` + `targetTeamId` |
| `Curio-Chain` | `CurioMoment.tsx`, variant `chain` (counting numbers) | `USE_CURIO` + `targetTeamId`, `soulChainAwards` |
| `Curio-Dance`, `-Verdict`, `-Ended`, `-Complete` | `DanceView.tsx` **rework** (4 steps) | new dance state, see 3.2 |

### Dessert (M6)

| Screen | Component | Engine state |
|---|---|---|
| `Dessert-Bets` | `FinalView.tsx` + `ScoringPanel.tsx` **extend** (masked inputs) | stage `wager` |
| `Dessert-Offer` | `OfferPanel.tsx` **extend** | stage `offer` |
| `Dessert-Clue` | `FinalView.tsx` **extend** (3 dealt cards, pot) | stage `clue`, `final.json.prompts` |
| `Dessert-Jester` | `JesterHand.tsx` **New** | **new stage `jester`**, `final.json.obviousList` |
| `Dessert-Counts` | `CountsPanel.tsx` **extend** (masked inputs, own step) | **new stage `counts`** |
| `Dessert-Reveal` | `DessertResults.tsx` **extend** (slow card flips) | stage `results`, `REVEAL_NEXT` |
| `Dessert-Winner` | `DessertWinner.tsx` **New** | all revealed; `dessertWinners`, `dessertResult` |
| `Dessert-Winner-Tie` | same component, 2+ winners on the pedestal | ties already split by the engine |
| `Dessert-Thanks` | `ThanksCurtain.tsx` **New** (9s, once) | after *End the Gala* |

---

## 2. Token plan: six looks

### Mechanism

Two attributes decide the look:

1. `data-phase` on the app root (exists): `appetizers | midnight | main | dessert`.
2. `data-look` on a **screen root** for screens that ignore the phase.

`src/theme/tokens.css` keeps **primitives** (raw palette, type scale, spacing,
radii, shadows, z-index) and then assigns **semantic tokens** per look:

```css
[data-look='day']    { --surface-page: #f4ebd9; --ink: #3b2f1c; --gold: …; --negative: #0028ff; }
[data-look='night']  { --surface-page: #120b0b; --ink: #f6ecd6; --gold: #efcd74; --negative: #ff92a4; }
[data-look='hell']   { … }
[data-look='velvet'] { … }
[data-look='felt']   { … }
[data-look='castle'] { … }
```

The app root maps phase → look: `appetizers → day`, `midnight / main /
dessert → night` (the board behind an overlay is already past midnight).
Overlays set their own: signing → `hell`, auction + curtains + curio moments →
`velvet`, the Last Dance → `ballroom` (a velvet variant, dark rose), Dessert →
`felt`, the opening → `castle`. Nothing reads `data-phase` for colour except
the root mapping, so a new screen only has to pick a look.

Every component in a look inherits it, so one rule set styles a button
everywhere. Night values are the **boosted** ones from the guide (§2):
text `#f6ecd6`, muted `#e0ccb8`, gold text `#efcd74`, panel `#2c1518`.

### Theme files (one owner each)

| File | Holds | Owner |
|---|---|---|
| `tokens.css` | primitives + the six look blocks + type scale | orchestrator |
| `base.css` | layout, grid, resets, reduced-motion base | orchestrator |
| `fonts/fonts.css` | the 12 `@font-face` rules (from the kit) | orchestrator |
| `parts/buttons.css` | primary / secondary / ghost, icons | orchestrator (M1) |
| `parts/dialogs.css` | overlay backdrop, card, bottom sheet | orchestrator (M1) |
| `screens/board.css` | header, title, categories, tiles, team cards | M2 |
| `screens/question.css` | deal, question, answer, gramophone, award sheet, adjust | M3 |
| `screens/auction.css` | midnight strikes, auction, curtains, curio windows and moments, dance | M4+M5 |
| `screens/dessert.css` | every `Dessert-*` screen | M6 |
| `screens/opening.css` | gate, names, gates opening | M7 |
| `keyframes.css` | every `@keyframes` from `ANIMATIONS.md`, named as in the source | shared, append-only |

`skin.css` is deleted once every screen is moved off it.
Scale: one `--ui-scale` on the root driven by a `clamp()` of `100vw/1920`, so
1366×768 is the same design shrunk, not a redesign.

---

## 3. Engine and data changes (tests first)

Each sub-section is: write the failing tests → change the engine → green →
commit. No screen work starts on top of an unfinished engine change.

### 3.1 Opening flag — `opened`

- `GameState.opened: boolean`. `createInitialState()` → `false`.
- Persistence restores `parsed.opened ?? true`, so **every existing save loads
  straight onto the board**, never the gate.
- New action `OPEN_GATES` → `{ opened: true }`.
- **Reset is a choice** (A4): the Reset dialog gets a checkbox, *"Start again
  from the castle gate"*, unticked by default. `RESET_GAME` takes
  `{ toGate: boolean }` and sets `opened: !toGate` — unticked clears the game
  onto a fresh Appetizers board with the gates still open; ticked returns to
  the gate so the ceremony and the names can be done again.
- Tests (`tests/opening.test.ts`): fresh game is closed; `OPEN_GATES` opens it;
  an old save without the field loads opened; `RESET_GAME {toGate:true}`
  returns to the gate and `{toGate:false}` does not, both clearing everything
  else; `SET_TEAM_NAME` works before the gates open.

### 3.2 The Last Dance: four questions

Data and schema (one change, all together):
- `public/data/last-dance.json`: exactly **4** questions, each `value: 500`.
- `src/engine/schema.ts`: `LastDanceFileSchema` length `=== DANCE_QUESTIONS (4)`.
- `schema/last-dance.schema.json`, `docs/SCHEMA.md`, README: same.
- `constants.ts`: `DANCE_QUESTIONS = 4`, drop `MIN/MAX_DANCE_QUESTIONS`.
- `public/data/curios.json`: the Last Dance effect text becomes the new rule
  (the gallery, lot and curio window all read it from there).

Engine:
- `state.dance` becomes
  `{ partnerTeamId, step: 0..3, results: Array<'right'|'wrong'>, ended: boolean }`.
- `AWARD_DANCE` → **`AWARD_DANCE_STEP { verdict: 'right' | 'wrong' }`**:
  pays ±500 to both teams, appends the result, advances the step; a wrong
  answer sets `ended`. Each step is stored under its own `danceKey(questionId)`
  so re-awarding a step replaces it (the existing rule) and is exact.
- **No third outcome** (A2): the verdict sheet has Right and Wrong only, as
  the design draws it. A question nobody answers is the host's call between
  Wrong (−500, the dance ends) and backing out of the dance.
- Effects stay off the Dance: no contract, Life Orb, Chalice or Saturn.
- `UNUSE_CURIO` for the Last Dance stays allowed only while nothing is scored.
- Tests (`tests/curios.test.ts` + `tests/fullGame.test.ts`): four right pays
  +2,000 each; a wrong answer at step 2 pays −500 and ends it; re-awarding a
  step replaces it; a dance never counts as a board tile; the curio is spent.
  `fullGame.test.ts` gains **two** dance runs as the brief asks (one ended by a
  wrong answer, one all-four-right).

### 3.3 Dessert: two new stages and new data

- `OpenView.final.stage` grows: `wager | offer | clue | **jester** | **counts** | results`.
- New actions `SHOW_JESTER_HAND`, `SHOW_COUNTS`, and `GO_TO_DESSERT_STEP
  { step }` for the step-bar chips (backwards only, and only to a step already
  reached). `CLOSE_OFFER`, `SET_COUNTS`, `APPLY_DESSERT`, `REVEAL_NEXT` stay.
- `final.json` gains **`prompts: [A, B, C]`** (exactly 3) and
  **`obviousList: string[]`** (the jester's sealed list, 10 names in the
  design, schema allows 1–20). Zod + `schema/final.schema.json` +
  `docs/SCHEMA.md` + the placeholder data + README in the same commit.
  The old single `prompt` stays as the read-aloud line.
- Hidden inputs: a text input whose value lives in component state and whose
  rendered face is a fixed mask (four pips), so **the number of digits never
  leaks**. Never `type="password"`.
- Tests: the stage machine moves forward and refuses skips; the step bar
  cannot jump ahead; `prompts`/`obviousList` validate; a `final.json` with 2
  prompts is rejected; hidden-input state never reaches the DOM value.

### 3.4 Download a backup

No engine change: `serializeSave(state)` (exists) → a Blob → an `<a download>`
with the same shape the save file uses. Lives in `fileSync.ts`.

### 3.5 Undo — restored, for the Dessert and curio screens only (A1)

Undo comes back exactly as it was before `ac511d4`: `src/engine/history.ts`
(the recorded-vs-navigation rule and its plain-words labels), `GameState.history`
capped at 30 and never persisted, the `UNDO` action, the reducer's recording
wrapper, the curio `name` on a holding so a sale label reads properly, and the
29 tests in `tests/undo.test.ts`. Done as `git revert --no-commit ac511d4`
followed by two deliberate changes:

- **No Undo button in the board header.** Guide §6.9 asked for one; Tanish
  chose to leave the board header as the design draws it (Autosave to file… /
  Open save… / Reset game). The revert's `App.tsx` button is removed again.
- The button appears **only where the designs draw it**: top right of every
  Dessert step and of each curio window and curio moment.

Docs (`README.md`, `docs/THEMING.md`) say the same: Undo exists, and lives on
the Dessert and curio screens.

### 3.6 The Jester's Mask: no picker (A3)

Wearing the mask marks the curio spent and plays the moment; a line tells the
host to call the swap out loud from BuzzIn. No target is asked for and none is
stored, so there is nothing for a reload to lose and nothing the site can get
wrong about an order it does not track. `USE_CURIO` with no `targetTeamId`,
exactly as the engine already handles it.

### 3.7 Not engine changes (deliberately)

- "Which transition has played" is component state, as the guide asks.
- The auction gallery vs. the lot is component state, defaulting to the gallery
  only when `auctionIndex === 0` and nothing has sold, so a reload mid-auction
  returns to the lot.
- `Dessert-Ready` is derived from `completedCount === 50`.

---

## 4. Assets, and staying offline

| Asset | Goes to | Referenced by |
|---|---|---|
| `fonts/*.woff2` + `fonts.css` + licences | `src/theme/fonts/` | `@import './fonts/fonts.css'` in the theme; Vite hashes and bundles them |
| `curios/*.png` (6) | `public/media/curios/` | the existing optional `image` field in `curios.json` → `mediaUrl()` |
| `contracts/contract-scroll.png`, `contract-burned.png` | `src/theme/media/` | CSS `background-image` on `.team-card__contract[data-spent]` — no `<img>` in the component |
| `gate/gate-wall.webp`, `gate-door-left/right.webp` | `src/theme/media/` | CSS backgrounds on the opening screen |
| `fire/fire.webm`, `fire.mp4`, `fire-still.png` | `public/media/theme/` | a real `<video>` element needs a URL: `mediaUrl('theme/fire.webm')`; the poster and the reduced-motion still too |
| `examples/*` | stay in `design/` | mockup content only, never shipped |

`base: './'` in `vite.config.ts` means CSS must use **relative** `url()` — so
theme media lives under `src/theme/media/` and is written `url('../media/x.webp')`.
Nothing is loaded from `design/` at runtime, and nothing from the network:
the Google Fonts `<link>` in the design sources is dropped.

Offline check before every commit that touches assets: `npm run build && npm run
preview`, DevTools → Network → offline, reload.

Weight: fonts ≈ 230 KB, curios ≈ 4.8 MB (PNG; I will check whether they need
down-sizing for the projector laptop), fire ≈ 1.2 MB, gate ≈ 200 KB.

---

## 5. Milestones, owners and order

Agent teams are **off** in this session (no `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS`),
so parallel work runs as subagents that coordinate through
`docs/design/AGENT_NOTES.md`: every agent appends what it changed, what it
needs from someone else, and any decision it made. Tanish can turn teams on
(kit README step 4) if he would rather they message each other.

**File ownership is strict.** Shared files have one owner for the whole pass:

| Shared file | Owner |
|---|---|
| `src/components/App.tsx` | orchestrator (me) — agents send me the wiring they need |
| `src/theme/tokens.css`, `base.css`, `keyframes.css` | orchestrator |
| `src/engine/**`, `schema/**`, `public/data/**` | orchestrator (all engine work is M1, before the screens that need it) |
| `docs/THEMING.md`, `docs/design/BUILD_LOG.md` | every agent appends its own section; one agent at a time |

| # | Milestone | Owner | Files | Done when |
|---|---|---|---|---|
| **M0** | Kit in, branch, plan, `claude.md` rule 7 → `docs/design/` | me | docs, `claude.md` | committed (kit already is) |
| **M1** | **Engine + data**: Undo restored (3.5), opening flag + reset choice, 4-step Dance, Dessert stages + `final.json` shape, backup download. Tests first. | me, alone | `src/engine/**`, `schema/**`, `public/data/**`, `tests/**` | all tests green incl. the extended `fullGame`; build green |
| **M2** | **Theme foundation**: fonts, six look blocks, buttons, dialogs, overlays, reduced-motion, the `--ui-scale` | me, alone | `src/theme/tokens.css`, `base.css`, `fonts/`, `parts/*` | the existing site renders in day + night with no raw colours left in components |
| **M3** | **Boards and team cards**: header + title + course name, category headers, tiles + hover + flip-to-restore, team cards (scrolls, curio box), inline name edit, autosave chip, Reset / Open save / Resume dialogs, `Dessert-Ready` | agent A | `Board.tsx`, `TeamBar.tsx`, `SaveStatus.tsx`, `ConfirmDialog.tsx`, `SaveFileDialog.tsx`, `DessertReady.tsx`, `screens/board.css` | `Main`, `AfterMidnight`, `TeamName`, `Reset`, `OpenSave`, `Resume` (+ night twins), `Dessert-Ready` match their pictures |
| **M4** | **Question flow**: Deal (fire, sigil, signing, Saturn), 6 question + 6 answer types × 2 phases, gramophone, award sheets (binary / count / parts, effect chips), adjust dialog | agent B | `SigningPanel.tsx`, `QuestionView.tsx`, `MatchOptions.tsx`, `MatchPairs.tsx`, `Gramophone.tsx`, `VerdictPanel.tsx`, `AdjustDialog.tsx`, `screens/question.css` | 26 screens match; a wrong answer, a count and a parts award all read right |
| **M5** | **Midnight**: Midnight Strikes, auction gallery / lot / sold / closed, curtains, curio window, each curio's moment, the 4-step Dance screens | agent C | `AuctionView.tsx`, `MidnightStrikes.tsx`, `CurtainTransition.tsx`, `CurioWindow.tsx`, `CurioMoment.tsx`, `DanceView.tsx`, `screens/auction.css` | 12 screens match; transitions play once, skippable |
| **M6** | **Dessert**: bets, Offer, clue, jester's hand, counts, reveal, winner, tie, thanks (each step carries the Undo button) | agent D | `FinalView.tsx`, `ScoringPanel.tsx`, `OfferPanel.tsx`, `JesterHand.tsx`, `CountsPanel.tsx`, `DessertResults.tsx`, `DessertWinner.tsx`, `ThanksCurtain.tsx`, `screens/dessert.css` | 10 screens match; bets and counts never leak their digits |
| **M7** | **The opening**: gate, names, gates opening | agent E | `OpeningGate.tsx`, `screens/opening.css` | 3 screens match; the resting state is the *finished* look (no flash on reload) |
| **M8** | **Review pass**: every screen against its picture, reduced motion, 1366×768, offline, house-rule greps, `docs/THEMING.md` complete | agent F (reviewer) + me | notes only; fixes go back to the owner | nothing left marked UNSKINNED; §9 of the guide satisfied |

Order: M0 → M1 → M2 → then **M3, M4 in parallel**, then **M5, M6, M7 in
parallel** → M8. (M4 needs M2's buttons; M5 needs M1's dance; M6 needs M1's
stages.) I wire each finished component into `App.tsx` myself at the end of its
milestone, so two agents never edit it at once.

**Definition of done for every milestone**: `npm test` green, `npm run build`
green, each screen screenshotted at 1920×1080 and compared side by side with
`design/screens/<Name>.jpg`, `docs/THEMING.md` updated, `BUILD_LOG.md` entry
written, one commit. Before an agent touches a file another milestone
finished, it re-runs the tests; a regression is stopped and fixed or reverted,
never built over.

---

## 6. Screenshots and checking

No new package. I already drive **headless Windows Chrome from WSL** (used in
earlier rounds) to screenshot the running dev server at any size:

```
chrome.exe --headless=new --force-prefers-reduced-motion \
  --window-size=1920,1080 --screenshot=out.png http://localhost:5173/...
```

Which gives 1920×1080 and 1366×768 shots, and a reduced-motion pass for free.
A small harness page per screen drives the app into the state I need (open a
tile, sell a curio, settle Dessert) and is deleted after use. If Tanish would
rather have Playwright for pixel diffing, that is **Q4**.

---

## 7. Risks

| Risk | Mitigation |
|---|---|
| **Scale.** 74 screens, ~12 new components, 6 looks — by far the biggest step so far. | Milestones are small and committed separately; the game stays playable after every one. |
| **The 4-step Dance touches scored state.** | Engine first, tests first, `fullGame.test.ts` extended before any screen work. |
| **`final.json` shape change.** | Schema + JSON schema + docs + data + README in one commit, with `tests/data.test.ts` validating the shipped file. |
| **One-shot transitions flashing on reload** (the bug the design already hit). | Resting style = finished look, keyframes define the start, `animation-fill-mode: both`; a reduced-motion test pass for each. |
| **Projector performance**: fire video, petals, embers, shimmer. | One video element, `transform`/`opacity` only, no `backdrop-filter`, no large-area `filter` animation; check on the game-night laptop if possible. |
| **1366×768.** | One `--ui-scale`; every milestone screenshots both sizes. |
| **Agents stepping on each other.** | Strict ownership table above; `App.tsx`, tokens and the engine are mine; `AGENT_NOTES.md` records every new token/class/attribute. |
| **Content still missing** (categories 6–7, the A/B/C prompts, the 10 names, the 4 dance questions). | Placeholders that match the real shape, so dropping the real text in later changes no code. |
| **Undo was deleted and is now coming back.** | A clean `git revert` of one commit, then two small deliberate edits; its 29 tests come back with it and must be green before anything else in M1. |

---

## 8. Questions for Tanish — **answered 24 Dec**

| # | Question | Answer |
|---|---|---|
| 1 | Undo, after it was deleted | **Bring it back for the Dessert and curio screens only.** No board-header Undo (guide §6.9 is overridden). See 3.5. |
| 2 | A "no answer" outcome in the Last Dance | **No third button.** Right and Wrong only. See 3.2. |
| 3 | The Jester's Mask screen | **Just the mask moment**, no picker. See 3.6. |
| 4 | Reset game → the castle gate | **A checkbox in the Reset dialog**: ticked goes back to the gate, unticked resets onto a fresh board. See 3.1. |

Two things I am **not** asking about, and will do unless you say otherwise:

- **No Playwright** (guide §8.4). The headless-Chrome harness above needs no
  package and already does 1920×1080, 1366×768 and reduced motion. Say the
  word if you want real pixel diffing instead.
- **Placeholders** for the missing content (guide §8.5), shaped exactly like
  the real thing.

---

## 10. What M1 changed about this plan

Written after M1, as the brief asks: where the build differed from the plan,
the plan says so rather than the code quietly disagreeing with it.

- **§3.2 the Dance has no stored `ended`.** It is derived from the results
  (`danceEnded`, `danceComplete`, `danceOver`, `danceStepScored`,
  `danceCurrentQuestionId`, `danceTotal`). A stored flag would be a second
  version of the truth, and correcting a misheard "wrong" to "right" has to be
  able to start the music again — free with a derivation, a thing to remember
  to reset with a flag. `dancesPlayed` is gone for the same reason: one dance
  plays every question, so there is nothing left for it to remember.
- **§3.2 the dance is started with all four ids.** `USE_CURIO` takes
  `danceQuestionIds: string[]` and refuses anything but exactly
  `DANCE_QUESTIONS` of them, no two the same. The engine then advances the
  steps itself rather than asking the component for the next question.
- **§3.3 the counts are a step, not a sheet.** `CountsPanel` renders inline on
  `data-stage="counts"`; the "Enter counts" header button is gone. The
  settlement button moved to the footer with the other per-step actions.
- **§3.3 a recount lands on the counts.** `unsettled()` used to drop the
  overlay back to the clue; with six steps that is two steps too far.
- **M1 touched components, which the milestone table said it would not.** New
  engine states are not reachable without structure to reach them: the
  Dessert step bar and the jester's hand (M6), the four-step `DanceView` (M5),
  the Reset tick box and its backup button (M3). All of it is unstyled and
  logged UNSKINNED, so **M3, M5 and M6 restyle rather than build** those
  parts. Nothing else in their scope changed.
- **Undo has no board-header button** and, until M5/M6, appears only on the
  dance and on every Dessert step.

---

## 9. Definition of done (from the guide §9)

- Every screen in `SCREEN_INDEX.md` exists and matches its picture at
  1920×1080, and is usable at 1366×768.
- Transitions play once on their event, are skippable, and respect reduced motion.
- Section 6's behaviours are named reducer actions with tests and doc updates.
- `npm test` and `npm run build` pass; `fullGame.test.ts` plays the 4-step Dance.
- The site runs with the network off.
- `docs/THEMING.md` lists every new class, attribute and token.
- `claude.md` points at `docs/design/`.

## 11. What M3 changed about this plan

- **The board header is a component, not markup in `App.tsx`.** §1 said
  "`App.tsx` header"; it is `BoardHeader.tsx`, which takes the course name and
  the controls as children. `App.tsx` was long enough already.
- **There is no Dessert button any more.** The design draws three controls in
  the header and reaches Dessert only through the `Dessert-Ready` card, so
  `.final-button` is gone from the markup, the theme and the tokens. The
  consequence, which the plan did not state: **Dessert cannot be opened early**
  — the card appears when all 50 plates are cleared, and once Dessert has been
  played the same card says *Back to Dessert*, which is how a settled Dessert
  is reopened. A host who wants Dessert with plates still on the board has to
  clear them (open → Home) first. Flagged to Tanish at the M3 commit.
- **`useFileAutoSave` was split**, which the milestone table did not list.
  `open()` became `pickSave()` + `adoptSave()`, because the design shows the
  save's contents *before* it replaces the game. Same for the refresh case:
  the paused state now raises the `Resume` dialog on load rather than waiting
  for a button.
- **`Resume`'s quiet button says "Not now", not "Start a new game".** The
  dialog appears unprompted at startup; a mis-click on a button that wipes the
  game would be the worst possible first act of the evening. Reset is still
  one press away in the header, and it confirms.
- **`formatScore` now groups thousands and uses a real minus sign** (U+2212).
  The design writes `1,000` and `−800` everywhere, and the board tiles use the
  same formatter, so this is one engine line rather than a rule per screen.
  Two tests cover it.
- **The curio box is the Use button.** `Curio-Use.jpg` makes the picture the
  way in to a dialog that M5 owns; until then pressing it does what the old
  **Use** button did. **Undo use** survives as a small ↺ on the box's corner,
  which is not in any picture — M5 should move it into the curio dialog and
  delete it here.
- **A confirmation's size is driven by its eyebrow**, through `:has()`. Reset
  is the full-size dialog the design draws; the adjust box and the "that save
  could not be used" message keep the small one, so M4/M5 can restyle them
  without inheriting a 44px title today.

---

## 12. What M5 changed about this plan

- **The Jester's Mask has no target, and the drawing does.**
  `Curio-Mask.jpg` draws two team boxes and a buzz-order swap
  (*Buzzed 2nd → now 1st*). Plan A3 gives the mask no target, and Tanish
  decided the same when asked: *"just the mask moment"*. Built with one box —
  the wearer's. **The drawing is the thing out of date.** If the swap is
  wanted later it is a real engine change, not a theme one: the app would
  have to know the buzz order, which it does not and was never meant to.
- **`TargetDialog` is gone**, replaced by `CurioWindow`. The plan had the
  curio dialog as a restyle of the target dialog. It could not be: a
  confirmation with a list of team names cannot say *which curio* it is
  about, and three of the six need no target at all. One window now serves
  all six, and the three that need a second team put their picker inside it.
- **The auction has three views, not one.** The plan described the lot sheet.
  The drawings also give a gallery of all six lots before the hammer is
  lifted (`Auction-Curios.jpg`) and a closing summary after the last one
  (`Auction-Closed.jpg`). Both are built. They live in component state, not
  the engine: *where the host is standing* is not game state, and a reload
  mid-auction should land on the lot rather than back at the introduction.
- **The two transitions are not persisted, but they are seeded.** The plan
  said "play once, plain `useState`, must not survive a reload". Taken
  literally that replays the fifteen-second clock every time the host
  refreshes mid-auction. They are seeded from where the game already is
  instead — `gamePhase(state) !== 'appetizers'` and `state.auctionClosed` —
  so each plays once when the game actually crosses that line, and never on a
  reload. Still nothing in the save file.
- **One engine constant was added**, `CURIO_JESTERS_MASK`. The engine does not
  use it; two screens do. It is in `constants.ts` because that file exists so
  that renaming a curio is one edit, and a string in a component would break
  that.
- **`base.css`'s reduced-motion rule turns animations off** rather than
  squeezing them to 1ms. This is a correction to M2, not to M5: a 1ms
  animation whose `fill-mode` is `both` sits on its *first* keyframe until it
  gets a frame to run in, which is the opposite of the house rule that a
  one-shot rests on its finished look. It cost a blank score on the Soul
  Chain before it was found. **Anything added from here declares its resting
  style outside the keyframes**; `fill-mode: forwards` is not a way to reach
  one.
- **The corner ↺ on the curio box is still there.** M3 called it a bridge for
  M5 to delete. It stays: the window is reached by *pressing the curio*, so
  the only place a one-press "I aimed that wrong" can live is the box itself,
  and the window's own Undo appears only after something has happened.

## 13. What M4 changed about this plan

1. **One engine action was added, after its tests.** `HIDE_ANSWER`. The plan
   assumed the question flow needed no engine change; the design's footer
   button reads "Hide answer" once the answer is up, and `REVEAL_ANSWER` only
   ever set `revealed: true`. Two tests were written and watched fail first.
   It moves no score, so `undoEntry()` leaves it alone.

2. **The clue has three layouts, not one.** `data-layout` is `stack`,
   `beside` or `audio`, chosen by the component from what the clue carries: a
   caption of 64 characters or fewer over a picture is `stack`, a longer
   instruction beside one picture is `beside`, a clip is `audio`. The plan
   had the question overlay as a single column.

3. **An answer is composed, not printed.** The design sets a trailing
   parenthetical a size down and anything after a middle dot as running words
   under the name. `answerParts()` splits the string the data already
   carries. This is presentation: no schema field was added and no answer
   text was edited. Where the design hand-composed an answer that cannot be
   derived — breaking `A-Text.jpg` at the "&" and dropping it — ours wraps
   the sentence instead.

4. **"Pays ×2" is gone from the scoring sheet's header note**, by the host's
   own instruction, even though the design pictures still carry it. The
   effect itself is unchanged and still shown: the row's Contract ×2 chip and
   the doubled delta.

5. **Deferred to Tanish, not decided here**: the `Q-ImageText` kicker (needs
   a schema field), the green ring on the poisoned team in
   `Midnight-Award-Chalice.jpg`, and `Award-Match.jpg`'s "100 a match"
   subtitle, which no real matching question can print.

6. **Screenshots are taken at `--window-size=1938,1176 --hide-scrollbars`.**
   Headless Chrome's window size is not its viewport: 1920 × 1080 gives
   1902 × 984, which shrinks `--step` and the whole screen with it. The plan's
   §6 figure of 1920 × 1080 means the **viewport**, and this is how to get it.

## 14. What M7 changed about this plan

1. **The gate is drawn, not laid out.** `.opening__scene` redefines `--step`
   from its own box, so the arch, the doors, the sconces and the flames stay
   one assembly at 1366 × 768 as at 1920 × 1080. The plan's §"One scale"
   rule — one `--step`, set once on `:root` — now has exactly one documented
   exception, and no other screen may take it.

2. **Where the host is standing is not game state.** The three stages live in
   the component. The engine learns two things only: `SET_TEAM_NAME` per
   table that changed, and `OPEN_GATES` once. No action and no state field
   was added for M7 — `opened` and `OPEN_GATES` were already there from the
   logic rounds, unused.

3. **The board stays mounted behind the gate.** The plan had the opening as a
   screen the app switches *to*. It is an overlay inside `.app-root`: the
   last stage pushes the gate through the camera, and what the doors open
   onto has to be the real board rather than a picture of one.

4. **The names panel sets a typed name at the clue face's normal weight**,
   not bold. Changed against what the component's first draft did, on the
   strength of `Opening-Names.jpg`.

## 15. What M6 changed about this plan

1. **Where the host is standing is never game state — now three times over.**
   The auction's view, the opening's stage, and now the payout (the winner
   lives inside `DessertResults`) and the last curtain (a flag in `App`). The
   engine learns only what actually happened.

2. **The plan sized Dessert for the design's pictures; the engine allows
   more.** Two places had to be taught to give: the reveal row (six drawn,
   eight seated) and the payout (one or two champions drawn, up to eight
   possible). Both keep the drawn look at the drawn numbers. Worth applying
   to anything else drawn at fewer than eight.

3. **The counts sheet has one action, not three.** The design draws one, and
   the step bar is the way back. The cost is that typed counts are lost if
   the host steps away before settling — accepted, and logged.

4. **Two pictures were overruled on the brief's own rules**: the password
   field that leaks a digit count, and the team names on face-down reveal
   cards. Both were raised before being built.

## 16. What M8 changed about this plan

1. **A design pass leaves litter, and the litter lies.** Seven classes, three
   button names and 27 tokens outlived the code that used them, and
   `docs/THEMING.md` still described the Dessert screens M6 had replaced. None
   of it broke anything; all of it would have sent the next person the wrong
   way. A review pass at the end is not optional — and the cheapest part of it
   is mechanical: every `var(--x)` matched against every `--x:`, every
   documented class matched against the markup.

2. **Verify the verifier.** Two of this pass's own checks were wrong before
   they were right: the token sweep missed the `var(--x, fallback)` form and
   Prettier's line-wrapped `var(\n --x\n )`, and the screenshot harness had
   been writing `used: 1` where `isUsed()` tests `=== true`, so `?used=all`
   had silently done nothing. Both were caught by looking at what the check
   claimed rather than trusting the number it printed.

3. **Reduced motion is a correctness bug, not a nicety.** A one-shot that
   finishes on `animationend` never finishes when animations are off, and the
   overlay it leaves behind eats every click for the rest of the night. Any
   future one-shot uses `useFinishWithoutMotion()`; there is now one place to
   get it right.

4. **Fix the layout, not the schema, when the data is allowed to vary.** The
   auction was drawn for six lots and the schema permits any number. Making
   the grids give was three lines of CSS; narrowing the schema would have
   pulled in Zod, the JSON schema, SCHEMA.md, the dummy data and the README.
   Reach for the schema only when the extra cases are genuinely nonsense.

## 17. Saturn: the one path that was never drawn

Saturn Devouring His Son was built everywhere except the one place a host
reaches for it. The engine binds it (`saturnCell`, `USE_CURIO`), settles it
(`effects.ts` hands every other team's losses to the holder), persists it and
unbinds it; the Deal screen draws the banner and the "Feeds" chip; the clue
screen draws the pill; the award sheet names it in the header. What is missing
is a way to *bind* it, and the names on the award sheet.

**Why it is unreachable.** Saturn may only be bound from a signing stage —
`App.tsx` offers `canUse: signingOpen && !locked`, and `state.ts` refuses the
action outright from anywhere else, because binding it is a bet on a question
nobody has seen. The only entry to a curio's window is its chip on the
TeamBar, and `.question-view` is `position: fixed; inset: 0`. The Deal screen
covers the only door to the room it must be used from.

The design does not settle it either: `Deal.jpg`'s footer carries only *Show
question*, and `Deal-Saturn.jpg` shows Saturn already bound. The button is not
drawn anywhere, so its words are a ruling, not a reading. The host has chosen
**"Unleash Saturn"**, so that pressing it turns it into the *"Saturn unleashed ·
Tap to take it back"* button that already exists, and that it shows **whenever
Saturn is held and unspent** rather than waiting for a signature.

**1. The bind button.** `SigningPanel` gains `saturnOffer` and `onBindSaturn`,
rendered in the footer slot the unbind button already occupies — the two are
the same control in its two states. New class `.signing__saturn-bind`, built
on `.signing__saturn-undo`'s shape. `App.tsx` dispatches the existing
`USE_CURIO`; the engine does not change for this.

**2. Who fed whom.** `effects.ts` marks only the holder today, so a team that
lost into the pot gets no chip and the holder's reads a bare "Saturn".
`Midnight-Award-Saturn.jpg` wants *"Devoured from Teams 4, 5"* on the holder
and *"Fed to Team 1"* on each team that paid. The engine marks the feeders as
well — a change to `settle`, so the test comes first — and `VerdictPanel`
writes the two wordings and appends *"(devoured)"* to the holder's figure in
the summary line.

**What is NOT in scope.** The numbers are already right and are not touched:
Saturn still takes what the others finally lost, after contracts and the
Chalice, and still does not spare them. This milestone adds a door and two
labels.

---

## 18. The board burns open into the Deal

Clicking a tile cuts straight to the Deal today: one frame the Appetizers board
is a sheet of bright gold, the next it is a black hall full of fire. The design
kit answers it with `Deal-Enter--frames.jpg` and `design/source/Deal-Enter.dc.html`,
which carry the exact keyframes. 1.9s, once, skippable.

**What plays.** 0–0.3s the board sinks under a radial vignette, darkest at the
edges, while the clicked tile glows red-hot and shudders. At 16% (0.3s) a circle
opens from the centre of that tile and grows — slowly at first, then fast
(`cubic-bezier(.55,0,.75,.4)`, radius stops 0 → 60 → 220 → 560 → 1100 → 2300) —
with a cream rim and an orange glow riding its edge and 34 embers thrown
outward. At 70% (1.33s) the circle has swallowed the screen; the ring fades and
the Deal is in its ordinary resting state.

**Where the trigger lives.** `Board` already knows which tile was pressed; it
now also knows *where* it was. Its `onOpen` gains a third argument, the clicked
tile's bounding box, read from `event.currentTarget` at click time — so it is
right for any tile at any size, which no amount of grid arithmetic in the theme
would be. `App` keeps it in `enterFrom` state and dispatches the same
`OPEN_QUESTION` it dispatches today. **No reducer change, no new state field,
nothing persisted**: a transition is not something a save file should remember.

The transition renders only while `enterFrom !== null && signingOpen`, and an
effect clears `enterFrom` the moment the signing stage is not up. That is what
keeps it off the screens it must not play on: a **played tile** reopens at
`stage: 'clue'` (`state.ts` decides that, not the component), so the condition
is false and nothing plays; the **Last Dance** and **Dessert** never go through
`Board.onOpen` at all. Both boards play it — the look is the hell look either
way, and nothing in it reads `data-look`.

**How the board stays visible underneath.** It already does. `.question-view`
is `position: fixed; inset: 0; z-index: var(--z-overlay)`, a sibling of
`<main>`, so the board is painted under it for as long as the question is open
and unmounts exactly as it does today — which is never, until Dessert. The
circle only uncovers the Deal that is already there. So the layers are:

| Layer | z-index |
| --- | --- |
| board, header, team bar | the page |
| `.deal-enter__dim`, `.deal-enter__tile` | `var(--z-transition)` — above the board, under the Deal |
| `.question-view[data-entering]` | `var(--z-overlay)`, clipped to the circle |
| `.deal-enter__ring`, `__embers` | `calc(var(--z-overlay) + 1)` |
| `.deal-enter__catch`, `__skip` | `+ 2`, `+ 3` |

`.deal-enter` itself is `display: contents`, so its children's `z-index` is
measured against `.app-root` and can straddle `.question-view`. A positioned
wrapper would have trapped them all in a stacking context of its own and the
dim would have covered the Deal it is supposed to sit behind.

**New classes** — `.deal-enter`, `__dim`, `__tile`, `__ring`, `__embers`,
`__ember`, `__catch`, `__skip`. **New data attribute** — `data-entering` on
`.question-view`, which is the whole of the clip. The 34 embers carry no index
of their own; each gets its vector from `:nth-child`, the way the ballroom's
petals and the winner's flecks already do.

**The one measurement that has to reach the CSS.** The circle, the vignette,
the ring and the embers all centre on the tile, and the hot tile needs its box.
Four numbers — `--deal-enter-x`, `--deal-enter-y`, `--deal-enter-w`,
`--deal-enter-h` — are published on `.app-root` by `App` and removed when the
transition ends. This is the only place in `src/components/` that touches
`.style`, and it is worth naming: rule 1 says never put inline styles in a
component, and the brief says take the origin from the clicked tile's box at
click time. **Both cannot hold.** The reading taken here is that the rule bans
*visual decisions* — a colour, a size, a duration — and a measured coordinate
is not one: every radius, colour, delay and easing still lives in the theme,
and the component says only *where the tile was*. Four numbers, no units of
design in them.

**Skipping.** A full-screen `__catch` above the Deal swallows the click, so the
click that skips can never also press *Sign the contract*. Space and Enter are
caught on `window` with `preventDefault()` — the pressed tile still has focus,
and without that the key would re-fire the tile. Esc is left alone and keeps
its meaning (back to the board); the effect that watches `signingOpen` clears
the transition behind it.

**Resting on the finished look.** `base.css` switches animations off entirely
under `prefers-reduced-motion`, so fill-modes are dead there: every piece rests
where it ENDS — dim and ring and embers invisible, catch hidden, the Deal
unclipped — and the keyframes say where it began. `useFinishWithoutMotion`
(already shared by Midnight, the Curtain and the gate) unmounts it on a machine
with motion off, so reduced motion is an instant cut, exactly as asked.

---

## 19. Saturn on the Deal, redrawn

Three faults, from `Deal-Saturn--off.jpg`, `Deal-Saturn.jpg` and
`Deal-Saturn--frames.jpg`:

1. The banner is **inserted** between the title and the cards, so unleashing
   Saturn pushes everything down and the footer falls off the bottom.
2. The button sits in the middle of the footer with no picture — both it and
   *Show question* carry `margin-inline-start: auto`, so the first is pushed
   right and then shoved back to the middle by the second.
3. Nothing happens when it is unleashed. The screen simply has a banner it
   did not have before.

**Measured first.** At 1920x1080 with no banner at all, `.signing` is already
945 tall in a 940 box and the footer's bottom edge is at 1085 of 1080 — the
Deal overflows by 5px *today*. The slot adds another ~126. So the fit is a
real constraint, not a formality, and it is fixed here rather than worked
around.

**1. A slot, not an insertion.** `.signing__saturn-slot`, a fixed
`--saturn-slot-height` (96px) between the title and the cards, rendered
whenever Saturn is live on this screen — held and unspent (the bind button is
offered) or already bound here. The banner lives inside it always and is
`visibility: hidden` until unleashed, so toggling moves nothing. When nobody
holds Saturn, or it was spent on another question, there is no slot and the
Deal is exactly the screen it is today.

`.signing` carries `data-saturn-slot`, which is what lets the screen tighten
*only* in that state: a smaller sigil and smaller gaps buy the 96px back. The
ordinary Deal keeps its proportions. Both are measured at 1920x1080 and
1366x768 — `--step` is uniform, so a screen that fits one fits the other.

**2. A crest, so the ghost has something to stand behind.** The sigil and the
title move into `.signing__crest`, a positioned wrapper (the design has the
same one). `.signing__saturn-stage` sits inside it, absolutely placed and
`pointer-events: none`, holding `__saturn-ghost` (Goya's painting,
screen-blended, sepia-warm, radial-masked so the edges vanish) and
`__saturn-wave` (the shockwave). Both are behind the sigil and the title
(`z-index: 0` against their `1`), and the team cards paint over the stage
because they come later in the DOM — so the ghost is never over text.

**3. The unleash moment, and why it does not replay.** The design keys the
animation off `.sat-on`, which is just as true after a reload. A ref in
`SigningPanel` remembers what Saturn was when the screen opened and notices
the null → holder step *within this screen's own life*; a reload mounts with
it already bound and plays nothing. That is `data-burst`, and it adds the
one-shots: the wave (scale 0.4 → 5, 1.1s), the ghost's fade-in (scale 1.18 →
1, 1.4s) and the banner's wipe (`clip-path: inset(0 50%)` → `inset(0)`, 0.9s
at 0.25s). The **resting** look is the finished one — banner visible, ghost
breathing at its settled opacity, wave gone — so reduced motion lands on the
unleashed screen with no animation at all, and taking Saturn back is an
instant change, as asked.

**4. The holder's card** keeps `data-saturn-feeds`; it gains the gold outline
and warm glow, and `.signing__feeds` gains the painting beside the word.
Nothing about its signing changes.

**5. The footer** gains `.signing__actions`, a right-hand group holding the
Saturn button and *Show question* in that order. Both `margin-inline-start:
auto` rules go; the footer's own `space-between` does the work. The button
carries the painting, and when unleashed it is the gold gradient with a tick.

**6. The painting is data, not theme.** `media/curios/saturn-devouring-his-son.png`
is content, named by `curios.json`, exactly like the curio window's picture. It
arrives as a `saturnImage` prop and is rendered as an `<img>` the theme then
blends, masks and animates. Copying it into `src/theme/media/` would have put a
piece of the question data in the theme, which rule 3 forbids.

**No reducer change.** `USE_CURIO` / `UNUSE_CURIO` bind and unbind Saturn
exactly as they do today; this milestone is the screen around them.

## 20. The Dessert fix pass

Five numbered items, one commit each, in the order the brief gives them. The
new kit (`4207d8d`) is the reference; where it argues with the old
`DESIGN_BUILD_GUIDE.md`, the new files win, because they were drawn after it.

### The fixture

The design's example table, run through OUR engine, is the fixture for both
the tests and the screenshots:

| | T1 | T2 | T3 | T4 | T5 | T6 | T7 | T8 |
|---|---|---|---|---|---|---|---|---|
| score | 3,400 | 2,200 | 5,100 | 900 | −600 | 4,200 | 2,800 | 1,500 |
| bet | 1,500 | 1,000 | 800 | 500 | 1,000 | 2,000 | 2,800 | 1,000 |
| | | | | *folded* | | | | *folded* |
| count | 9 | 6 | 11 | — | **13** | 4 | 10 | — |
| final | 2,400 | 1,200 | **4,300** | 900 | 4,200 | 3,200 | 1,800 | 1,500 |

Team 5 takes the pot (+4,800 — our engine's per-pair rule, not the design's
flat +4,000) and Team 3 still wins the Gala on 4,300, which is the number the
design's hero card draws. Team 5 is capped at 1,000 because it is in the red
(`DESSERT_BROKE_MAX_BET`), so it collects at most 1,000 from each loser.

### 1. Layout

The chrome, in `src/theme/screens/dessert.css` and `FinalView`:

- **Home goes.** It is not on every phase — only the two full-screen overlays
  carry it — so by the brief's own test it comes off Dessert. `← Board` still
  leaves without marking Dessert played; **End the Gala** still marks it.
- **The inner panel goes.** `.scoring-panel__sheet` inherits `border-top`,
  `border-radius` and `box-shadow` from `parts/dialogs.css`; the two Dessert
  sheets turn all three off, so the cards sit straight on the felt.
- **The body centres.** `.final-view__body` becomes `justify-content: center`
  and each panel's card area centres in what is left between heading and
  footer, as every picture draws it.
- **The step pill.** `[data-state='now']` becomes the filled gold pill with
  dark ink; `done` and `ahead` are outlined, differing only in ink.
- **The jester's card** is restacked: the name centred in the middle of the
  card, the number with its suit under it in the top-left, `−1` bottom-right.
- **The reveal** loses the "Folded, and untouched" line, which the picture
  does not draw.
- **The pot chips** are redrawn as the kit's engraved metal chips — gold,
  silver and bronze with sigils — as three SVG files under `src/theme/media/`
  layered by CSS. Today they are three flat CSS circles.
- **Bets copy**: "In debt · may bet up to 1,000", the words the picture uses.

One visible difference is kept on purpose and flagged: the clue's **Scoring
rule** chip. The picture draws three rule chips and no fourth; the chip is the
only way to see `final.answer.text`, so removing it would hide data the host
may need. Also kept: a face-down reveal card shows **NEXT / LAST** and not the
team name. The picture prints the name, but the order is lowest count first,
so printing it hands the room the whole ranking before a single card turns.

### 2. The riffle

One component, `src/components/RiffleDeck.tsx`, structure only: ten
`.riffle__card`s, each holding a `.riffle__take`, inside a `.riffle` that
carries `data-size="full" | "half"`. Every value is in
`src/theme/parts/riffle.css` and `tokens/dessert.css`.

The keyframes are generated from `design/source/Dessert-Jester.dc.html`'s own
`jr-k0…jr-k9` and written into the CSS as static rules, with each px turned
into `calc(N * var(--step))` so the deck scales with the room. Card k rests at
`translate(0.5k px, −1.4k px)` with `z-index: k + 1`; the animation starts at
0.3 s, runs 2.75 s, and is two mirrored passes — cut to ±140 px at ±7°, bend
to ±12°, then the cards drop back one at a time from the bottom up — followed
by a 6 px tap.

The deal follows the riffle: every dealt card's keyframe start is the deck's
position, so `--deal-wait` gains `--deal-start: 3.05s`, and as each card
leaves, the deck's top `.riffle__take` fades (0.12 s) so the deck empties.

- **Clue**: the deck is half size and sits where card B lands; order A, C, B.
- **Jester**: the deck is full size in the middle of the grid; order
  1 2 4 5 6 7 9 10, then 3 and 8. The cards turn face up afterwards, in list
  order.

Nothing about the data moves: the deal order is a per-seat animation delay and
the lists keep the order `final.json` gives them.

**Skip and replay.** A `Skip ›` pill (the Deal's, reused) sets the screen's
`data-deal="done"`, which switches every one of these animations off; the
resting style is the dealt, face-up table, so reduced motion and a reload land
there too. Whether the deal plays at all is UI state in `App`: dispatching a
**forward** Dessert action arms it, and `UNDO` or a step-bar jump back
disarms it, so an undo shows the finished screen and only moving forward
replays. It is passed down as `animate`.

### 3. The reveal's pips

`.dessert-results__row::before/::after` draw the corner number and the two
suits on the grid cell, outside the turning wrapper, which is why they hang in
the air while the card turns. They move to
`.dessert-results__face[data-face='front']::before/::after`, inside the face
that already has `backface-visibility: hidden` within a `preserve-3d` wrapper.
The `--seat-suit` and `--seat-ink` variables inherit, so nothing in the
component changes, and the opacity toggles go: the back face hides them.

A Playwright check (`tests/e2e/reveal-pips.spec.ts`) pauses the flip at 50 %
of its timeline and asserts every pip's box sits inside its card's box.

### 4. The Gala winner

New pure selector in `src/engine/dessert.ts`:

```ts
selectGalaWinners(state): string[]   // every team on the highest FINAL score
```

It reads `state.teams`, nothing else, so it is right whenever it is asked —
before the payout it names the leader, after it the champion. `dessertWinners`
stays what it is: who took the pot.

`DessertWinner` is rebuilt around it. The pedestal carries the Gala winners
("Wins the Gala" / "Shares the Gala", the name, "Final score", the score) on
one shared plinth; the pot is the chip beneath it ("Team 5 took it · 13 anime
+4,800", or "…split it · N anime each +A each") and a green "♦ Took the pot"
tag in the standings. The standings are sorted by final score, ties share a
place (1, 1, 3), every team on the top score gets the gold row, and the
heading reads "Final standings · highest score wins the Gala". The footer and
the Thanks curtain say "<Team> wins the Gala of the Grotesque" or "<A> and <B>
share …", both from the same selector.

More than three tied: the pedestal shows the first three in board order and
"and N more".

### 5. Undo, one step at a time

Dessert is the exception to `history.ts`'s rule that navigation is not
recorded, because at the jester's table the step IS the move. `undoEntry`
gains `CLOSE_OFFER`, `SHOW_JESTER_HAND`, `SHOW_COUNTS`, `GO_TO_DESSERT_STEP`,
`EDIT_WAGERS` and `REVEAL_NEXT`, each with its own plain-words label. Bets and
counts stay one entry each, because the host fills a whole sheet and submits
it once.

**The payout moves to the payout.** Today "Settle the pot" dispatches
`SET_COUNTS` + `APPLY_DESSERT` together: the scores move before the first card
turns, and the winner screen is local component state no Undo can reach. So:

- `SET_COUNTS` takes the host to the reveal, applying nothing;
- turning cards is `REVEAL_NEXT`, one entry each;
- **The house pays out →** dispatches `APPLY_DESSERT`, which moves the scores
  and, because `dessertResult` is no longer null, shows the winner screen;
- Undo on the winner screen takes the payout back: the reveal, every card
  still turned, every score as it was. **Back to the reveal** dispatches the
  same `UNDO`.
- One more Undo hides the last card.

Reducer tests walk the whole Dessert and undo it step by step, asserting each
state equals the snapshot one step earlier.

### What the fix pass actually took (26 Dec)

All five items are built and committed one at a time; the build log has the
detail. Three things came out differently from the plan above:

1. **`SHOW_REVEAL` was needed.** Item 5 moves the payout to the end of the
   reveal, so something has to carry the host from the counts to the cards
   without settling. "Settle the pot" dispatches `SET_COUNTS` + `SHOW_REVEAL`;
   "The house pays out" dispatches `APPLY_DESSERT`. `APPLY_DESSERT` also
   stopped winding `dessertRevealed` back to 0, or undoing it would have
   dropped the room back to a blank table.
2. **`galaPedestal()` joined `selectGalaWinners()`.** The whole table can
   finish level, and eight cards side by side are unreadable, so three stand
   up and the rest are counted. It is pure, so it is tested with the rest.
3. **The Thanks curtain needed no change.** `Dessert-Thanks.dc.html` draws the
   payout screen behind a closing curtain and names no winner of its own, so
   the Gala rule reaches it through the footer it closes over.

---

## 21. Rias Gremory Pics (27 Dec)

A real category to replace the slot-6 placeholder, plus the first **picture
category title** on the board. `AGENT_HANDOFF.md` in the repo root carries the
user's own brief; this is the plan for it. Everything dropped in the root is
raw input and none of it stays there.

### What arrived

`rias-gremory-pics.json`, `rias-gremory-pics.jpeg` (the title picture), and
thirteen loose PNGs. Mapped to the questions:

| Question | Value | Pictures |
| --- | --- | --- |
| rg-1 rebus | 200 | **seven pieces**, not two rebuses: `Redo` `OF` `healer` spell *Redo of Healer*; `Nuke` `IT` `Ash` `E` spell *Nukitashi* |
| rg-2 DxD references | 400 | `400_ans_img.png` (Drago M-ball / Gon Soku) and `400_answer.png` (Zatouji), shown with the ANSWER only |
| rg-3 relationship map | 600 | `600_Question.png` (blanks) is the clue, `600_answer.png` (filled) is the answer |
| rg-4, rg-5 | 800, 1000 | text only |

`clockwork.png` and `Zafkiel.png` are the decoration beside the 1000 heading.
The handoff says to leave them out and the Zafkiel still carries no bullet
labels, so it would add nothing to the answer either. Left out, and reported.

**The handoff is wrong about one file.** It says `answer-combined.png` "comes
with this handoff" — it does not. The two source pictures are here, so the
combined one is **made** with `ffmpeg` (already on the machine; no package to
install), scaled to a common height and `hstack`ed.

### A. The engine: scoring by a tally (its own commit, tests first)

rg-5 pays **100 for each distinct effect named, up to 12**, so a right answer
can pay **1200 on a 1000 question**. Wrong still costs the full −1000. The
file already uses `answer.count: { points, max }`.

The plan kind is called **`tally`**, not `count`: `count` already means the
matching questions' *shared pool of N equal parts scaled from the value*, and
these are the opposite on all three — a fixed figure each, no pool, not scaled.
The JSON keeps the user's field name, `answer.count`; the mapping is written
down in `SCHEMA.md` so the two names cannot drift apart.

| | `count` (Match the Following) | `tally` (new) |
| --- | --- | --- |
| worth | `value × correct / parts` | `points × correct` |
| ceiling | the question's value | `points × max`, which may exceed the value |
| pool | shared across teams | per team |

Changed together, in one commit: `src/engine/schema.ts`,
`schema/category.schema.json`, `docs/SCHEMA.md` (a *Counting answers* section
beside `answer.parts`), `src/engine/scoring.ts`, `VerdictPanel.tsx`,
`src/theme/` for `data-mode="tally"`, and the tests. Validation: `count`
cannot be combined with `pairs` or `parts`, and — unlike `parts` — it does
**not** have to add up to `value`.

Tests: `points × correct`; 12 pays 1200 over a 1000 value; Wrong pays −1000;
a signed team on 12 gets 2400 through `settleAwards()`; clamping at 0 and at
`max`; the schema refusing `count` with `parts` and with `pairs`.

### B. The category on the board (its own commit)

`rias-gremory-pics.json` into `public/data/categories/`, the pictures into
`public/media/images/rias-gremory-pics/<value>/`, and slot 6 of `board.json`
swapped from `famous-firsts-in-space.json` to it. The placeholder file stays
on disk, off the board. rg-1 is rewritten for seven numbered pieces and its
`answer.text` says which pieces spell which anime.

### C. The category title as a picture (its own commit)

`CategorySchema` gains **`titleImage`**: a relative path, optional, with the
category's own `name` as its alt text — exactly the shape `curios.json`
already uses for a lot's picture. The board header renders the picture in
place of the words; `name` stays required and is still what the question
view's eyebrow, the aria-labels and the scoring sheet read, so nothing that
is spoken or announced depends on a picture loading.

Theme: `.board__category-image` inside `.board__category`, sized from a new
token. **How it sits in that wide, short bar is a question for the user** —
the picture is a square close-up, so filling the bar crops it to a band
across her eyes, and fitting it whole leaves felt either side. Build one,
show both, ask.

### D. Checks

`npm test`, `npm run build`, then the board and all five cells with their
answers at **1920×1080 and 1366×768**: three prompts run 460–600 characters
and rg-5's answer is longer still, so the clue and the revealed answer are
checked for overflow rather than assumed. Report, never shorten, the user's
text. On rg-5, 12 for one team must pay 1200 and Wrong for another −1000.

### E. What step D found, and the three fixes it asks for

All five cells open, every picture loads, no console error, nothing scrolls
at 1920×1080. Three things are wrong on the revealed answers, and none of
them is the user's text — the data is left word for word as it arrived.

**1. A list answer is read as a headline.** `answerParts()` in
`QuestionView.tsx` splits an answer at its *first* middle dot and sets the
head in display type with the remainder as quiet running words. That is the
design's "Galarian Stunfisk · Mimicry: it changes its type…" case. But six
of the questions on the board write a **list** with the same separator, and
on those the first item is blown up as if it were the answer: rg-3 shows
`Tsukiko Tachibana` at 40px with five more names beneath it, and rg-5 shows
one of twelve bullets as the title and the other eleven as a paragraph the
host has to read out of prose.

The rule gets one more case: **three or more items is a list**, rendered as
`<ul class="question-view__answer-list">` with every item at one size in a
column grid. Two items stay exactly as they are, so the design's own
title-and-explanation answers (`icr-1`, `pkmn-2`, `rg-2`, `rg-4`) do not
move. It also tidies `icr-3`, `icr-4`, `pkmn-1`, `pkmn-5` and `st-5`.

**2. A picture answer beside a picture clue is 268px wide.**
`--answer-image-height` is `14vh`, which is right for a small token under a
text clue but not for rg-3, whose answer *is* a filled-in relationship map
with twelve labels on it. Where the clue is a single picture and the answer
carries one too, the answer picture **takes the clue's frame** when the host
reveals it: the blank map becomes the filled map in place, at the same size,
and the duplicate in the answer card goes. Hiding the answer puts the clue
back. The only other question that has both is `pt-3`, dummy content with
the same flag twice.

**3. The answer picture breaks its card.** On rg-2 the card is squeezed to
413px and the image inside it is a fixed 302px that cannot shrink, so it
hangs 15px below the gold border. `min-height: 0` lets it give way; nothing
else changes.

Also rewritten: rg-1's `answer.text`, which is mine, not the user's — it was
written with middle dots between the rebus pieces, so the split cut it
mid-phrase. It becomes name-first with the pieces as a parenthetical.

### F. The rebus reads as two words, and pays for each of them

The user, looking at the built 200: *"In this 1,2,3 is one anime and 4,5,6
is another. So arrange them in two lines and give 100 for each answer."*

Two changes, one to the picture row and one to the scoring, plus the fact
that the answer is now two equals rather than a name and a note.

**The count.** The second word is spelled by **four** pictures, not three —
4 nuke + 5 it + 6 Ash + 7 E is *Nukitashi*, and the user's own answer text
says "pictures 4–7". So the two lines are **1–3** and **4–7**; the user's
"4,5,6" is read as "the rest". Worth saying out loud rather than silently
dropping picture 7 out of the second line.

**1. A clue may say which pictures belong together.** A gallery is already
drawn as groups — but only ever the two the *labels* imply, numbers above
letters (`galleryGroups` in `src/engine/match.ts`). A rebus has no letters;
its two sets are both numbered, and nothing in the data can say where one
word ends and the next begins.

So `media.images[]` gains an optional **`group`**: a free key, and pictures
that share it are drawn on their own line, groups in the order they first
appear. Numbering does not move — a picture still wears its own `label` or
its position in the whole array, so 1–7 stay 1–7 and any `answer.pairs`
still points where it did. When **no** picture carries a `group` the old
numbers-then-letters split runs exactly as before, so every other question
on the board is untouched.

The theme already stacks groups and divides the height budget between them
(`data-groups` on `.question-view__media--gallery`); it only knows `1` and
`2`, so `3` and `4` get rules too rather than leaving `--gallery-groups`
undefined if a later question wants three lines.

**2. Two answers, 100 each.** `rg-1` gets `answer.count: { points: 100,
max: 2 }` — the tally plan built for rg-5. The host enters how many of the
two anime a team named; each is 100, both are the question's full 200, and
a wrong answer still costs the whole 200. No engine change: the plan, the
sheet and the re-scoring path are the ones already in place.

**3. A tally's answer is a list.** `answerParts()` calls two middle-dotted
parts a name and its explanation, and three or more a list of equals. On a
question that pays per item, two parts **are** two equals — the host has to
read them as a checklist to score it. So on a question carrying
`answer.count` the list rule starts at two. Only rg-1 is affected today;
rg-5's twelve were already a list.

Checks: `npm test` (new engine cases for the explicit grouping and for the
schema field), `npm run build`, then the real board at 1920×1080 and
1366×768 — the two lines, the boxes the same size on both, and the sheet
paying +200 for 2, +100 for 1 and −200 for Wrong.

### G. Three things the host saw on the real sheets (28 Dec)

**1. The figure in the stepper was the one thing on the sheet that did not
belong to it.** Dark ink where every control around it is gold, and riding
high in its box: `align-items: baseline` hangs a flex line's items from the
TOP of the line box however tall it is, so the "0 / 2" sat with a gap under
it while − + and Wrong sat dead centre. Centred, gold, and the figure
dropped from 26 to 22 — the size of the team's score at the head of the same
row and of the − + beside it. One size for every number on the sheet.

**2. Pokémon's 1000 starved its own Wrong button.** Four part buttons with a
`flex: 1 1 130px` basis grew to 182 each and left Wrong 84, narrower than
its own label, which then spilled over the card's edge. The row is shared
five ways instead (`flex: 1 1 0`): every box 163 at 1920 and 116 at 1366, all
equal, Wrong included. A label too long to fit still cannot be squeezed —
the row wraps rather than clipping.

**3. The twelve bullets were not shared.** Each team was capped at 12 but the
table was not: 12 + 12 + 5 = 29 bullets could be handed out. The host's
ruling, asked before building: **share them**, exactly as a matching
question's matches are shared. So `allottedCount` counts tally verdicts and
`remainingCount` reads the tally's ceiling; the sheet clamps a team against
what the rest of the table has taken, the + stops when the pool is empty,
and the header grows the pip strip it already draws for matches ("Answers
left · 7 of 12").

This reverses the rule the handoff wrote down ("no shared pool — each team's
tally is its own"), which is why it was put to the user before any code. It
also pools **rg-1**: the rebus's two anime are two, so one each between two
teams is the furthest they go.

### H. The 1000 gets its pictures, the 400 gets its second answer (28 Dec)

Three notes from the host, one of which needed a new idea.

**1. The 400 ans images go.** They were the two stills I joined into
`answer-combined.png`; the join is what the question shows.

**2. `clockwork.png` and `Zafkiel.png` go into the 1000** — the handoff had
said to leave them out. The clue names them both in its first sentence (Joel
Gear at his bench, Zafkiel's clock face), so they sit under the words.

That works on the clue and breaks on the answer: the media row takes what
the words leave, and a 600-character clue over twelve bullet effects leaves
about 100px — stamps smaller than their own number badges.

The two pictures are not the puzzle, though. Nothing refers to "picture 1";
they set the scene. That is a fact about the content, so it goes in the data:
**`imageRole: "clue" | "illustration"`** on the question, beside the
`imageLayout` it already carries. An illustration wears no badge and stands
down while the answer is up. A clue picture — every other picture on the
board — behaves exactly as before, because the answer talks about it.

**3. The 400's answer is two answers.** "Both dragon ball and Pokemon are the
answer", and the sheet was setting Dragon Ball as the headline with Pokémon
as its footnote. That is `answerParts` reading two middle-dotted parts as a
name and a note, which is right for "Galarian Stunfisk · Mimicry: …" and
wrong here. The fix is the same one the rebus got: the question says it has
two answers — `count: {points: 200, max: 2}` — and a counted answer is set
as a list of equals from two items up.

It is also a scoring change, so it is flagged to the user: the host can now
give one reference without the other (200), and the two are a shared pool.
Both references still pay the full 400 and a wrong answer still costs it.

## 22. Manga and Manhwa Panels (30 Dec)

### What arrived

Five panels named by their point value (`200_pts.png` … `1000_pts.png`), the
category file, and a handoff. The naming makes the mapping exact, so nothing
in step 1 is a guess:

| Question | Series | Panel | Shape |
| --- | --- | --- | --- |
| mmp-1 · 200 | The Greatest Estate Developer | 1080×1858 | portrait, 0.58 |
| mmp-2 · 400 | Chainsaw Man | 973×1621 | portrait, 0.60 |
| mmp-3 · 600 | Berserk | 720×1141 | portrait, 0.63 |
| mmp-4 · 800 | Mashle | 900×620 | landscape, 1.45 |
| mmp-5 · 1000 | Tower of God | 882×857 | square, 1.03 |

The category takes **slot 7**, where `wordplay.json` was standing in. The
placeholder file stays in `public/data/categories/`; it just leaves the board.

### A. The board test follows the board

`tests/fullGame.test.ts` plays the real shipped data, and five of its tiles
were `wordplay:wp-1..5`. That column is no longer on the board, so the test
fails at load. The new column is scored the same way (plain binary, the same
five values), so the ids move and not one expected figure changes.

### B. A panel is not a photograph

This is the real work, and it is the handoff's own requirement: "make sure
each one fits the clue screen at 1920×1080 without being cropped".

One picture in the stack layout is drawn in a fixed gold frame —
`--clue-image-width` × `--clue-image-height`, 1187×680, `object-fit: cover`.
That is a 1.75 landscape window, and it is right for what has been in it so
far: Geoguessr street views, a Pokémon still. It crops anything else. Shot as
it stands, the 200 panel is a mouth: 1858 pixels of page reduced to a 680-tall
band through the middle. The 1000 would lose 41% of its height, and even the
landscape 800 loses 17% top and bottom.

Three ways out, and only one of them is right:

1. **Make `contain` the default for one picture.** Smallest diff, worst idea:
   it changes every single-picture screen already signed off against the
   design kit, and letterboxes a 4:3 photo inside a 1.75 frame.
2. **Lengthen the prompts past 64 characters** so the layout flips to
   `beside`, which already contains rather than crops. That is rewriting the
   host's words to steer the CSS, and the frame there is smaller anyway.
3. **Let the question say which it wants.** The crop is right for a photograph
   and wrong for a page of art; which one a picture is, is a fact about the
   content, so it belongs in the data — the same argument that produced
   `imageRole` two days ago.

So: **`imageFit: "frame" | "whole"`** on the question, default `"frame"`,
which is exactly today's behaviour. `"whole"` shows the picture entire, in its
own proportions, as large as the clue screen allows. All five panels ask for
`"whole"`; nothing else on the board does, so no screen that has been approved
moves by a pixel.

`imageLayout` is not reused for this. Its two values are about the shape of
the boxes in a *gallery*, it is documented as ignored for one picture, and
"tall" would be a lie on a 900×620 panel.

### C. What changes

- **Engine** — `ImageFitSchema` beside `ImageRoleSchema`; `imageFit` on the
  question, defaulting to `frame`. Tests first, as the house rule says.
- **Component** — `Gallery` passes it through as `data-image-fit`, set only
  when it is not the default, exactly as `data-image-role` is. The component
  still places nothing.
- **Theme** — one rule in `screens/question.css` for the single stack picture
  under `[data-image-fit="whole"]`: own proportions, `object-fit: contain`,
  capped by a new `--clue-panel-height` (and a shorter cap once the answer is
  up, mirroring the revealed frame). The gold edge, radius and shadow stay.
- **Data** — the five questions carry `"imageFit": "whole"`. `prompt`, `alt`
  and `answer` are untouched, as the handoff asks.
- **Docs** — `SCHEMA.md`, `schema/category.schema.json`, `THEMING.md`.

### D. Checks

`npm test`, `npm run build`, then all five clues and all five answers at
1920×1080 and 1366×768: nothing cropped, nothing scrolling, the panel's own
lettering legible.

## 23. How to Play — a practice round (30 Dec)

### What arrived

`how-to-play-addon.zip`: a brief, twelve new design screens with their
`.dc.html` sources, an updated `Main.dc.html` (one added element — a gold
"How to play" pill with `margin-right: auto`, so it sits at the left of the
board header), an updated `canvas.json`, and ten simple SVGs. All copied in;
the kit is reference and is never imported.

`Tutorial.dc.html` is the whole flow in one file: a board view, a Deal view
and a question view, switched by a `view` field, with `used` and `sig` maps
and a `Q` list carrying every tile's two coach lines. That script is the
specification for this feature, and the twenty coach lines come from it
verbatim.

### The shape of it

A practice round is a **second game**, played with the same engine, that
nobody is allowed to remember. Everything follows from that:

- **Its own reducer.** `PracticeView` mounts `useReducer(reducer, …)` of its
  own, seeded by a new pure `createPracticeState(teams, tutorial)`. Leaving
  unmounts the component, and the state is gone — there is no "throw it away"
  code to get wrong. Restart is the same seed again.
- **No persistence, by construction.** The autosave and the localStorage
  mirror live in `useGame`, which the practice never calls. Nothing in the
  practice path can reach `saveState`, so nothing can leak into the real
  save. The test proves it rather than trusting it.
- **No phase, no Midnight, no curios.** The practice state is seeded with
  `holdings: {}`, `auctionClosed: false` and every score 0, so `gamePhase()`
  reads `appetizers` for it whatever the real game is doing. The real
  Midnight counter is `completedCount(realState)` and is untouched.
- **The same actions.** `OPEN_QUESTION`, `TOGGLE_SIGNATURE`, `SHOW_CLUE`,
  `REVEAL_ANSWER`, `AWARD_POINTS`, `CLOSE_VIEW_AND_MARK_USED` — the practice
  dispatches exactly what the real board dispatches, into its own store. No
  new reducer actions, and no "practice" branch anywhere in the engine.

### T1 · The practice content (its own commit)

`public/data/tutorial.json`: two categories of five, in the question shape
the real categories use, plus `coach: { question, answer }` per question.

- `TutorialQuestionSchema = QuestionObject.extend({ coach: … })` in
  `schema.ts`, beside `FinalQuestionSchema`, which already extends the same
  object the same way. `TutorialSchema` wraps two categories of five.
- `loadTutorial()` in `loader.ts`, called **only** when How to play opens, so
  a broken `tutorial.json` cannot keep the Gala off the board. Its issues
  render in the practice screen with the same `LoadIssue` list the real
  loader produces.
- Ten SVGs copied to `public/media/tutorial/`. The two clips
  (`practice-opening.mp3`, `practice-piano.mp3`) are the club's to add: the
  Gramophone already falls back when a file is missing, and the practice
  shows `Clip not added yet: public/media/tutorial/<file>`.
- `schema/tutorial.schema.json`, `docs/SCHEMA.md`, the README, and a test
  that the shipped file passes.

### T2 · The practice state (its own commit)

`createPracticeState(teams, tutorial)` — pure, engine-side, tested first.
The isolation test the brief asks for: snapshot the real state, run a whole
practice (open, sign, show, reveal, award, mark played, restart, leave), and
assert the real state is deep-equal to the snapshot and `saveState` was never
called with a practice state.

### T3 · The button and the practice board (its own commit)

- A gold **How to play** button at the left of the board header, shown only
  while `phase === 'appetizers'`, as `Main.jpg` draws it.
- `PracticeView`: header (Back to the Banquet · How to Play · "Practice round
  · nothing counts" · Restart practice), two columns of five tiles carrying a
  value, a type icon and a type tag, the five-step panel with its "N of 10
  tried", the dashed hint that becomes "You are ready for the feast.", and a
  team bar of practice scores and contracts. A played tile is dashed, faded
  and marked "✓ Played", and clicking it plays it again.

### T4 · The Deal and the questions (its own commit)

- `PracticeCoachBand` between the header and the content: a "Practice" stamp,
  a bulb with the type name — or "How it is scored" once the answer shows, or
  "Every question starts here" on the Deal — and the coach line for the
  stage. `data-coach-stage="deal|clue|answer"`.
- The questions are the **real** `QuestionView`, so practice shows exactly
  what the night will look like. It gains one optional `banner` slot between
  its header and body; the band goes in there.
- The Deal is the real `SigningPanel` with a `practice` flag: no fire video,
  no embers, no entry animation, and the four numbered rules the design draws
  down the left. Same signing action, same contract rule.
- Award points opens the real scoring sheet against the practice scores, so
  teams see a contract double.

### T5 · Checks, shots and docs (its own commit)

`npm test`, `npm run build`, a Playwright run that opens How to play, plays
one tile of each type and checks the coach band changes when the answer
shows, screenshots of every practice screen at 1920×1080 into
`docs/design/compare/tutorial/`, then `SCREEN_INDEX.md`, `THEMING.md` and the
README.

### Two things in the kit that contradict the house

Raised rather than decided:

1. **"· pays ×2"**. `Tutorial.dc.html` line 514 puts "Team 3 · pays ×2" on
   the signed-contract chips in the question footer. That label was taken out
   of the real game on the host's instruction. The practice uses the real
   footer, so it will read without it, and the practice would be teaching a
   label the night does not show.
2. **"Teams buzz on BuzzIn.live."** Step 3 of the five names an outside
   service. It is only copy, and it is the first mention of it anywhere in
   the project; it is kept as written, since the host knows what the room
   will be using.
