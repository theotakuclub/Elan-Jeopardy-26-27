# Theming

Every visual decision lives in `src/theme/`. Nothing else in the app contains a
colour, a font, a size or an inline style. You can replace the whole folder and
re-skin the site without touching `src/engine/` or `src/components/`.

```
src/theme/
  tokens.css     every design decision: the palette, the six looks, the type
                 scale, spacing, radii, shadows, motion, layers
  tokens/        one file per screen for tokens only that screen uses, so a
                 screen's palette can grow without tokens.css growing with
                 it. @imported from the top of tokens.css. question.css and
                 auction.css so far.
  fonts/         Cinzel, EB Garamond and Inter as .woff2, with their licences
                 and the @font-face rules. Bundled, never fetched: the site
                 runs with the network off on game night.
  base.css       STRUCTURE only: grid, flex, positioning, overflow, and what
                 is shown for a given state
  parts/         the pieces every screen shares — buttons.css, dialogs.css
  screens/       one file per screen, structure and skin together, because
                 they are read together. board.css, question.css,
                 auction.css.
  media/         pictures and line icons the theme itself draws with: the
                 contract scrolls, the silver cloche, four mask icons. Bundled
                 like the fonts, never fetched.
  skin.css       the FIRST build's look, shrinking. Screens move off it one
                 milestone at a time; it goes when the last one has.
```

`src/main.tsx` imports them in that order: `parts/` **after** `skin.css` so a
redrawn part wins over the rule it replaces, and `screens/` last, because a
screen's own file is the final word on the screen it draws.

A screen that has moved to `screens/` takes its rules **out** of `base.css` and
`skin.css` wherever they were that screen's alone — the Dessert felt and the
question flow both had theirs cut rather than overridden, which is why
`.final-view__answer` is no longer in `skin.css`'s answer block. What stays
behind is the shared scaffolding those two files still give every screen
(layout for `.final-view__header`, `__body`, `__answer`; the question overlay's
own skin). So: **read the screen's file first, then check `base.css` and
`skin.css` for anything it did not redraw.**

Everything but `tokens.css` and `tokens/` reads `var(--…)` and nothing else. A
raw hex code or a pixel value anywhere else is a bug — including in
`screens/`, which is why the auction's eighty-odd velvet, moon, blood, stamp,
rose, chain and poison values all live in `tokens/auction.css`.

---

## The six looks

The Gala changes colour as the night goes on, and some screens have a look of
their own whatever the hour. Rather than every screen knowing about every
phase, there is **one attribute**:

```html
<div class="app-root" data-look="night" data-phase="main"> … </div>
```

`tokens.css` declares the raw palette once, then **assigns the semantic tokens
per look**. A look is inherited, so dressing an element dresses everything
inside it, and a screen with a look of its own just says so on itself:

| Look | Where | In a word |
|---|---|---|
| `day` | the Appetizers board and everything before midnight | gold on ivory |
| `night` | the main course, after the auction | wine and gold |
| `hell` | Deal with the Devil, in both phases | near-black red, embers |
| `velvet` | the Midnight Auction, the curtains, the curio screens | deep red velvet |
| `ballroom` | the Last Dance | velvet turned dark rose |
| `felt` | Dessert, at the jester's card table | green felt, ivory cards |
| `castle` | the opening gate | night stone |

The app root maps the phase (`appetizers` → day, everything after → night).
`QuestionView` carries `hell` while it is at the signing stage, `AuctionView`
`velvet`, `DanceView` `ballroom`, `FinalView` `felt`.

**Night is wine and gold, and its values are the boosted ones** — text
`#f6ecd6`, muted `#e0ccb8`, gold text `#efcd74`, panel `#2c1518`. The first
night designs were too dim on a projector. Do not darken them back.

**Negative scores** are `#0028ff` on the day board and `#ff92a4` at night.
Never plain red on the day board.

### Writing a look

A look block assigns these, and a screen only ever reads them:

| Group | Tokens |
|---|---|
| Surfaces | `--surface-page`, `--surface-page-image`, `--surface-bar`, `--surface-panel`, `--surface-raised`, `--surface-sunken`, `--surface-input`, `--surface-media` |
| Text | `--ink`, `--ink-muted`, `--ink-strong`, `--ink-on-gold`, `--ink-on-accent` |
| Gold | `--gold`, `--gold-text`, `--gold-value`, `--gold-fill` (a gradient) |
| Borders | `--border-soft`, `--border-gold`, `--border-tile`, `--border-dashed` |
| Board | `--surface-category`, `--ink-category`, `--border-category`, `--surface-tile`, `--surface-tile-hover`, `--ink-tile`, `--surface-tile-back`, `--ink-tile-back`, `--tile-back-stripes`, `--surface-team`, `--ink-team` |
| States | `--accent`, `--accent-hover`, `--negative`, `--positive`, `--negative-soft`, `--positive-soft`, `--backdrop`, `--focus`, `--focus-on-accent` |
| Shadows | `--shadow-tile`, `--shadow-tile-hover`, `--shadow-tile-inset`, `--shadow-card`, `--shadow-button`, `--shadow-dialog`, `--shadow-sheet` |

Miss one and that look falls back to whatever it inherits, which is usually
day — so a new look is a copy of an existing block with the values changed,
never a partial one.

> **A trap worth knowing.** A `var()` inside a custom property is resolved
> against the element the *declaration* lands on, then inherits as a finished
> value. A token defined once on `:root` in terms of `--surface-tile` freezes
> at `:root`'s look. That is why the legacy alias block at the bottom of
> `tokens.css` is selected by `:root, [data-look]` — each look recomputes its
> own copy.

---

## One scale, two screen sizes

The designs are drawn at 1920×1080 and must stay usable at 1366×768. There is
no second design: there is **one design pixel**.

```css
--step: min(1px, calc(100vw / 1920), calc(100vh / 1080));
```

A size from the design is written in design pixels —
`font-size: calc(42 * var(--step))` for a tile value that is 42px at 1920 —
and the whole design shrinks together. Both axes are capped, so an unusually
short window shrinks rather than overflows, and `min` with `1px` means it
never grows past the drawn size on a larger screen.

It has to be a **length**. CSS cannot divide a length by a length to get a
number, so a ratio like `min(1, 100vw / 1920)` is invalid and silently takes
every size that uses it down with it.

**One place redefines `--step`: `.opening__scene`, in
`src/theme/tokens/opening.css`.** The castle gate is a
drawn picture rather than a laid-out screen — the arch, the doors, the sconces
and the flames are one assembly, and it has to stay the same assembly at
1366 × 768 as at 1920 × 1080. So the scene sets its own `--step` from its own
box and every piece inside is written against that. The scene's own geometry
tokens are declared in that same block rather than on `:root`, because a token
written on `:root` in terms of `--step` freezes at `:root`'s step. Nothing else
in the theme may do this: if you find a second override, one of them is a bug.

---

## Buttons: three tiers

`parts/buttons.css` describes the buttons once, by role, and the screens say
which role a button plays by being listed in one of three selector lists:

| Tier | Looks like | Used for |
|---|---|---|
| **primary** | gold gradient, Cinzel, lifts on hover | the one thing to do next, once per screen |
| **secondary** | outlined in gold on the panel colour, Inter | the quiet controls around it |
| **ghost** | translucent panel, soft border | Back, Cancel, Home, Undo |

Adding a screen's button to a tier means adding its class to a list, not
writing it a rule of its own. The shared shape (height, radius, transition) is
inside `:where()` so it has **no specificity**: any rule naming a button by its
own class — the board's tiles with their 42px Cinzel — beats it without having
to shout. Focus rings and the disabled state are deliberately *not* in
`:where()`: those should win.

**No `backdrop-filter` anywhere.** The game-night laptop drives a projector and
a blurred fullscreen layer is the one thing that reliably costs frames.
Backdrops are a flat translucent colour.

---

## How to replace this theme

1. Keep the file names and the import order in `src/main.tsx`.
2. Define **every token below** and every token in the look table above. The
   components do not care what the values are, but structure breaks if one is
   missing — especially `--board-columns`, `--board-rows`, `--team-columns`,
   `--scoring-columns` and `--step`.
3. Style using the class names and `data-*` hooks listed below. The components
   emit exactly these and nothing else; they will not grow a class for you.
4. Leave `src/engine/` and `src/components/` alone. A pure restyle should show
   up in `git diff` as changes under `src/theme/` only.

A quick way to prove the wiring: change `--surface-tile` in the `day` block and
watch every board tile change at once.

---

## Class names

Taken from the mockup. Added-by-the-app names are marked **(added)** and follow
the same BEM style.

### Shell

| Class | Element |
| --- | --- |
| `.app-root` **(added)** | The one element that carries `data-look`. Everything — the board and every overlay — is inside it, so one attribute dresses the lot. It holds the page colour. |
| `.app` | The page shell below the header: the board (or the Dessert card) and the team bar. |
| `.board-header` **(added)** | The 150px band across the top. |
| `.board-header__brand`, `__title`, `__course`, `__course-name`, `__rule` **(added)** | "The Banquet" in shimmering gold, and the course beneath it between two gold rules. `__rule` carries `data-side="start"` or `"end"`; its gem and its fading line are drawn as `::before`/`::after`, so the markup stays two empty spans. |
| `.board-header__actions` **(added)** | The three quiet controls at the right-hand end. |
| `.reset-button`, `.save-status__button` **(added)** | Those quiet controls: "Autosave to file…", "Open save…", "Reset game". |
| `.save-chip`, `__dot` **(added)** | The autosave status, once a file is chosen. It is a `<button>`: pressing it stops autosaving. Carries `data-state` — `saved`, `writing`, `error`, `paused`, `unsupported`. |

There is no Dessert button on the board. Dessert is reached from the
`.dessert-ready` card, which replaces the board once every plate is cleared.

### Board

| Class | Element |
| --- | --- |
| `.board` | The 10 × 5 grid. Markup is grouped per category (header, then its five cells) because the grid flows by column. |
| `.board__category` | A category header. Carries `data-picture="true"` when the category writes a `titleImage` and the header shows a picture instead of its name. |
| `.board__category-image` **(Dec 27)** | That picture, fitted whole inside the header bar. Its `alt` is the category's `name`, which stays required. |
| `.board__cell` | One clickable point value. The perspective box for the turn below. |
| `.board__cell--used` | Modifier on a used cell, alongside `data-used="true"`. |
| `.board__cell-turn` **(added)** | The card that turns over. `data-used="true"` on the cell rotates it 180°. |
| `.board__cell-face` **(added)** | One side of that card. Two of them, back to back. |
| `.board__cell-back` **(added)** | The second face: the struck-through plate left behind. |
| `.board__cell-hint` **(added)** | "↺ Restore", faded in while the host is on a played plate. |

### Question overlay

| Class | Element |
| --- | --- |
| `.question-view` | The fullscreen overlay. Carries `data-type`. |
| `.question-view__header` | Top bar. |
| `.question-view__close` | "← Back" — returns **without** marking the cell used. |
| `.question-view__heading` | Wraps the category and value. |
| `.question-view__category` / `.question-view__value` | Category name, point value. |
| `.question-view__actions` | Right-hand button group. |
| `.question-view__award-button` | Opens the scoring sheet. Carries `data-awarded`. |
| `.question-view__done` | "Home" — returns **and** marks the cell used. |
| `.question-view__body` | Scrollable clue area. |
| `.question-view__media` | Wraps images and the audio player. |
| `.question-view__media--gallery` | Modifier applied automatically when a question has 2+ images. |
| `.question-view__image` | One `<figure>`. |
| `.question-view__image-frame` | The picture itself. In the mockup this was a placeholder `<div>`, which keeps the dashed edge, rounded corners and tinted panel; a real `<img>` carries the same class but drops all three, so a picture that does not fill its box has no stray border around it. |
| `.question-view__image-number` | The badge on a picture — its position, or the image's own `label` (`A`, `B`, `C`…) when it has one. Shown only in gallery mode. |
| `.question-view__gallery-group` **(added)** | One set of pictures inside `.question-view__media--gallery`: the ones sharing a kind of badge, or the ones the data put together with `group`. Numbers get their own row or rows and letters theirs, with a clear gap between, so 1 sits above A instead of A landing beside 6 — and a rebus's two words take a line each. A gallery of one kind — the usual case — is a single group. Carries `data-labels` and `data-count`. |
| `.question-view__match` **(added)** | The options teams must pair up. Carries `data-groups`. |
| `.question-view__match-group` **(added)** | One labelled group. Carries `data-labels`. |
| `.question-view__match-item` **(added)** | One option: its label and its text. |
| `.question-view__match-label` **(added)** | The generated `1` / `A`. |
| `.question-view__match-text` **(added)** | The option itself. |
| `.question-view__audio` / `.question-view__audio-label` | Audio player card. |
| `.question-view__prompt` | The clue text. |
| `.question-view__answer` | Answer box. Carries `data-revealed`. |
| `.question-view__reveal-button` | "Show answer". |
| `.question-view__answer-label` / `.question-view__answer-text` | "Answer" label and the answer. |
| `.question-view__answer-image` **(added)** | Optional picture beside a revealed answer (`answer.image` in the schema). **Not rendered** when the clue itself is a single picture: there the answer's picture takes the clue's frame while the answer is showing — the blank map becomes the filled map, same place, same size — and hiding the answer puts the clue back. |
| `.question-view__pairs` **(added)** | A matching question's revealed answer, as the pairs themselves. Carries `data-kind`, `data-image-layout` and `data-count`. |
| `.question-view__pair` **(added)** | One pair: left side, arrow, right side. |
| `.question-view__pair-side` **(added)** | One side of a pair. Carries `data-kind` and `data-role`. |
| `.question-view__pair-label` **(added)** | That side's `1` / `D`. |
| `.question-view__pair-image` **(added)** | That side's picture. |
| `.question-view__pair-text` **(added)** | That side's phrase. |
| `.question-view__pair-arrow` **(added)** | The arrow between the two sides. |
| `.question-view__prompt-line` **(M4)** | One paragraph of the clue. Carries `data-role` — `setup` for the lead paragraphs, `ask` for the last one, which the design sets heavier. |
| `.question-view__answer-aside` **(M4)** | A trailing parenthetical lifted out of `answer.text` — "(Season 4)", "(Hōrai lotus pond)" — set a size down beside the name. Presentation only: the string in the data is split, never rewritten. |
| `.question-view__answer-detail` **(M4)** | Whatever `answer.text` carries after a middle dot (`Galarian Stunfisk · Mimicry: …`), set as running words under the name. |
| `.question-view__answer-list` **(Dec 27)** | An `answer.text` written as **three or more** middle-dot-separated items — or **two or more** where the question carries `answer.count`, because a question that pays per item has no headline answer — twelve bullet effects, six characters, four numbered answers. A column grid of equals, not a headline and a note. Carries `data-items` (how many) and `data-item-length` (`short` names or `long` sentences), which choose how narrow a column may be. |
| `.question-view__answer-item` **(Dec 27)** | One item of that list. |
| `.question-view__contracts` **(M4)** | Footer strip naming who signed. Carries `data-count`. |
| `.question-view__contracts-label` / `.question-view__contracts-none` **(M4)** | "Contracts signed", and the "None on this question" stand-in. |
| `.question-view__contract-chip` **(M4)** | One signatory's name, with its scroll. |
| `.question-view__saturn-pill` **(M4)** | Footer pill naming the team Saturn feeds on this question. |
| `.question-view__edit-signing` **(M4)** | "Edit signing" — goes back to the Deal without losing the clue. |

### The Deal with the Devil (signing stage) — **M4**

| Class | Element |
| --- | --- |
| `.signing` | The whole stage. Carries `data-saturn` when Saturn is bound here. |
| `.signing__fire` / `__fire-video` / `__fire-still` | The hellfire at the foot of the screen. The `<video>` plays muted and looping; the still is what shows when video cannot play, and under reduced motion. |
| `.signing__sigil` | The summoning circle behind the title. Its two turning rings are `::before` and `::after`; the glow is its own background. |
| `.signing__sigil-scroll` **(added)** | The contract lying on the circle. A child rather than one more background layer, with a `z-index` above both rings: an element's background paints before its pseudo-elements, and `::after` is its last child, so drawn either of those ways the star's five lines ran straight across the parchment. |
| `.signing__title` | "A Deal with the Devil". |
| `.signing__saturn` / `__saturn-label` / `__saturn-text` | The banner that names Saturn's holder and what it does. |
| `.signing__teams` | The grid of eight cards. |
| `.signing__team` | One team's card. Carries `data-signed`, `data-locked` (out of contracts), `data-saturn-feeds` and `data-contracts-left`. |
| `.signing__top` / `__name` / `__score` | The card's head. `__score` carries `data-negative`. |
| `.signing__feeds` | The small "Feeds" tag on Saturn's holder. |
| `.signing__seals` / `.signing__seal` | The two contract scrolls. Each seal carries `data-state` — `left`, `staked` or `burned`. |
| `.signing__state` | "2 contracts left" / "Contract staked" / "Both burned". |
| `.signing__sign` | "Sign the contract" / "Signed in blood" / "Nothing left to sell". |
| `.signing__footer` / `__summary` / `__summary-label` / `__summary-text` | "Souls bound to this question" and the sentence under it. |
| `.signing__saturn-undo` / `__saturn-undo-title` / `__saturn-undo-hint` | "Saturn unleashed · Tap to take it back". Shown only while nothing has been scored on the cell. |
| `.signing__saturn-bind` / `__saturn-bind-title` / `__saturn-bind-hint` **(M9)** | "Unleash Saturn · <holder> devours this question". Takes the same footer slot and the same shape as `__saturn-undo` — the two are never both present. The title carries Saturn's mask (`media/saturn.svg`) on its `::before`. Shown whenever Saturn is held, unspent and the board is not locked; this is the only screen that can bind it. |
| `.signing__show` | "Show question" — the gold button that ends the stage. |
| `.signing__crest` **(M9)** | The sigil and the title as one block. They were two items of the column; wrapping them gives Saturn's ghost and its shockwave something to be placed against, and lets the pair tighten together when the slot is reserved without disturbing anything else. |
| `.signing__saturn-slot` **(M9)** | A **reserved** 96px between the title and the cards, present whenever Saturn is live on this screen — held and unspent, or already bound here. The banner is inside it either way; `data-unleashed` only makes it visible, so pressing the button moves nothing. No slot at all when nobody holds Saturn or it was spent elsewhere. Carries `data-burst`. |
| `.signing__saturn-stage` / `__saturn-ghost` / `__saturn-wave` **(M9)** | Goya's painting rising behind the sigil and the title (screen-blended, sepia-warm, radial-masked so its edges dissolve) and the golden shockwave off the sigil's centre. Absolutely placed inside `__crest` at `z-index: 0` against their `1`, `pointer-events: none`, and the team cards come later in the DOM — so the ghost is never over text. The ghost **rests** at the opacity its breathing starts and ends on; the wave rests spent. |
| `.signing__saturn` / `__saturn-art` / `__saturn-words` / `__saturn-label` / `__saturn-text` **(M9 — redrawn)** | The banner inside the slot: the painting, "SATURN DEVOURS THIS QUESTION · <holder>" and the sentence under it. It is `visibility: hidden` until unleashed rather than absent, which is the whole of the no-layout-jump rule. |
| `.signing__feeds-art` **(M9)** | The painting beside the word in the holder's *Feeds* badge. A long team name takes the ellipsis rather than the badge shrinking. |
| `.signing__actions` **(M9)** | The footer's right-hand group: Saturn, then *Show question*. Both buttons used to carry `margin-inline-start: auto` of their own, which is exactly why the Saturn button ended up stranded in the middle — the first auto pushed it right and the second shoved it back. |
| `.signing__saturn-mark` / `__saturn-bind-words` / `__saturn-undo-words` **(M9)** | The painting on the footer button, and the two lines beside it. The bind button is dark with a gold edge; the unbind button is the gold gradient with a tick. They are the same control in its two states and are never both present. They are **not** in a button tier: they carry their own look, so a tier's `:hover` cannot take the gold back off. |

### The gramophone (audio clues) — **M4**

| Class | Element |
| --- | --- |
| `.gramophone` | The horn, the turntable and the transport together. Carries `data-playing`. |
| `.gramophone__audio` | The `<audio>` element itself, never shown. |
| `.gramophone__label` | "Now playing". |
| `.gramophone__transport` | The card holding the waveform and the controls. |
| `.gramophone__wave` / `.gramophone__bar` | The drawn waveform. Bars are decorative and carry no data. |
| `.gramophone__controls` / `__play` / `__replay` | Play-pause and Replay. |
| `.gramophone__progress` / `__track` | The bar that fills as the clip runs. |
| `.gramophone__times` / `__time` | Elapsed and total, each `data-side="start"` or `"end"`. |

### Dessert overlay

Six steps at the jester's table, one `data-stage` each: `wager`, `offer`,
`clue`, `jester`, `counts`, `results`. **M6 rebuilt all of it**, so the class
lists live with the other rebuilt screens, under *Added screens*:
`.final-view__*`, `.offer__*`, `.jester-hand__*`, `.dessert-results__*`,
`.dessert-winner__*`, `.thanks__*` and the `.scoring-panel__*` additions.

Two things worth knowing before you read those rows:

- The felt shares only `.final-view`, `__header`, `__close`, `__heading`,
  `__label`, `__done`, `__body`, `__answer`, `__answer-label`,
  `__answer-text` and `__reveal-button` with the question overlay. Everything
  else on the felt is its own.
- A Dessert clue is a **list** question — name as many anime as fit the
  prompt. It has no matching table and no pairs, so the `.final-view__match*`,
  `.final-view__pair*`, `.final-view__prompt`, `.final-view__category`,
  `.final-view__wager-button` and `.final-view__award-button` rules that older
  copies of this file listed have all been deleted. `FinalQuestionSchema` still
  *accepts* `match` and `answer.pairs` because it extends the board question;
  **neither renders**, so do not put them in `final.json`.

### Scoring sheet

| Class | Element |
| --- | --- |
| `.scoring-panel` | Backdrop. Carries `data-mode`. |
| `.scoring-panel__sheet` | The sheet docked to the bottom. |
| `.scoring-panel__header` / `__title` / `__context` | Title and "Category · value". |
| `.scoring-panel__rows` | Grid of team rows. |
| `.scoring-panel__row` | One team. |
| `.scoring-panel__team` / `__name` / `__score` | The label line: name on the left, current score on the right. |
| `.scoring-panel__custom-input` | The typed number. Carries `data-invalid`. Only Dessert's bet sheet and its counts sheet use it. |
| `.scoring-panel__verdict` **(added)** | The controls for one team on a board question. |
| `.scoring-panel__verdict-button` **(added)** | Right / Wrong. Carries `data-verdict` and `data-selected`. |
| `.scoring-panel__count` **(added)** | The how-many-correct control on a matching question. |
| `.scoring-panel__count-step` **(added)** | Its − and + buttons. |
| `.scoring-panel__count-value` **(added)** | The running "5 / 7". |
| `.scoring-panel__part` **(added)** | One part of a split answer. Carries `data-selected`. |
| `.scoring-panel__part-points` **(added)** | What that part is worth, inside its button. |
| `.scoring-panel__delta` **(added)** | What this team will gain or lose. Carries `data-negative`. |
| `.scoring-panel__footer` / `__summary` / `__cancel` / `__submit` | Footer. `__summary` carries `data-invalid`. |
| `.scoring-panel__limit` **(M4)** | Under a Dessert bet box: what this team may stake, worded as `betProblem()` would refuse it. |
| `.scoring-panel__left` / `__left-label` / `__left-count` **(M4)** | On a question whose answers are one shared pool — a matching question's matches, a tally's answers — how many are still to be handed out. Carries `data-left`. |
| `.scoring-panel__pips` / `.scoring-panel__pip` **(M4)** | That count, drawn. Each pip carries `data-state` — `left` or `given`. |
| `.scoring-panel__custom-input[data-invalid='true']` on the felt **(M9)** | Drawn in `--color-negative` with `--negative-soft` bled round it, not the card's `--card-pip-red`, which vanishes into the dark box. A refused box also loses the `✓ Sealed` tick: the `:has()` that draws it now excludes `[data-invalid='true']`. |
| `.scoring-panel__effect[data-effect='saturn']` **(M9)** | The one chip whose text is team names rather than a fixed label, so the one chip allowed to wrap to a second line. `.scoring-panel__outcome` wraps with it, dropping the figure onto its own line rather than clipping it. |
| `.scoring-panel__notes` / `.scoring-panel__note` **(M4)** | What is in force on this question, above the rows. Each note carries `data-effect` — `contract`, `chalice` or `saturn`. |
| `.scoring-panel__count-got` / `__count-of` **(M4)** | The two halves of the running "5 / 7". `__count-value` carries `data-some` once the count is above zero. |
| `.scoring-panel__outcome` **(M4)** | The right-hand end of a row: the chips, then the delta. |
| `.scoring-panel__effects` / `.scoring-panel__effect` **(M4)** | What actually fired for this team, chip by chip, each carrying `data-effect`. |
| The row itself **(M4)** | Carries `data-selected`, `data-verdict` (`right` / `wrong` / `count` / `parts`), `data-signed` and `data-effects`. |

### Adjust a score by hand — **M4**

| Class | Element |
| --- | --- |
| `.adjust__band` | The "NOW → AFTER" band. Carries `data-adjust` once an amount is picked. |
| `.adjust__side` / `__side-label` / `__score` | One end of the band, carrying `data-side="now"` or `"after"`. |
| `.adjust__change` | The signed amount in the middle of the arrow. Carries `data-negative`. |
| `.adjust__quick` / `__quick-button` | The six preset steps. Each button carries `data-negative` and `data-selected`. |
| `.adjust__field` / `__field-label` / `__input` / `__hint` | "Or type any amount", its box and the line under it. `__input` carries `data-invalid`. |
| `.adjust__error` | Why the typed amount will not stand. |

The dialog reuses `.confirm-dialog` for its shell, so it inherits the sheet,
the eyebrow and the two footer buttons from `parts/dialogs.css`.

### Teams

| Class | Element |
| --- | --- |
| `.team-bar` | The bottom bar. |
| `.team-card` | One team. |
| `.team-card__top` **(added)** | The name and the contracts, on one line. |
| `.team-card__name` | The name as plain text — a `<button>`, because one click starts renaming. |
| `.team-card__name-input` **(added)** | The same name while it is being typed. Enter saves, Esc puts the old one back. The card carries `data-editing` meanwhile. |
| `.team-card__name-hint` **(added)** | "Enter to save · Esc to cancel", floating above the card being renamed. |
| `.team-card__contracts` | The two Deal with the Devil contracts, drawn as scroll pictures. |
| `.team-card__contract` **(added)** | One of them. `data-spent` swaps the scroll for the burned one. |
| `.team-card__row` **(added)** | The score and the curio box, on one line. |
| `.team-card__score` | The score, and the way in to adjusting it by hand. A `<button>` rather than the mockup's `<span>`, styled to read as the same plain text. Carries `data-negative`. |
| `.team-card__curio-image` **(added)** | The curio's own picture, lit by the glow its `data-curio` picks. |

### Added screens

None of these exist in the mockup; they are built from the same tokens.

| Class | Element |
| --- | --- |
| `.confirm-dialog`, `__sheet`, `__title`, `__text`, `__actions`, `__cancel`, `__confirm` | The "Reset the game?" confirmation, the adjust-a-score box and the "that save could not be loaded" message. `__confirm` carries `data-adjust` on the adjust box, where the action is not destructive and so reads as the accent rather than the warning colour. |
| `.confirm-dialog__choice`, `__choice-input`, `__choice-label` **(added)** | One tick box inside a confirmation, for a choice made with it. Only the Reset confirmation has one today: *Start again from the castle gate*. The `<label>` wraps both, so the whole row is clickable. |
| `.confirm-dialog__head`, `__eyebrow`, `__warning`, `__warning-icon`, `__warning-text` **(added)** | What a full-size confirmation says before it asks: the small line naming it, and the one thing that cannot be taken back, in its own red box. A confirmation that carries an eyebrow is styled as the full-size kind (820px, 44px Cinzel title) via `:has()`; one without keeps the small, quiet head. The root carries `data-tone="danger"`, which paints the confirming button red. |
| `.save-dialog`, `__sheet`, `__head`, `__eyebrow`, `__title`, `__text`, `__file`, `__file-head`, `__file-icon`, `__file-names`, `__file-name`, `__file-when`, `__badge`, `__teams`, `__team`, `__team-name`, `__team-score`, `__actions`, `__cancel`, `__other`, `__confirm` **(added)** | What is in a save file, shown before it is used — on **Open save…**, and on the offer to reconnect after a refresh. The root carries `data-mode="open"` or `"resume"`, which is the only difference between the two. `__team-score` carries `data-negative`. |
| `.dessert-ready`, `__card`, `__cloche`, `__eyebrow`, `__title`, `__lead`, `__serve`, `__pip` **(added)** | The card that replaces the board once all 50 plates are cleared: a silver cloche on green felt, and the one button into Dessert. |
| `.confirm-dialog__aside` **(added)** | One more thing the host can do in a confirmation instead of confirming, which does not close it. Today that is **Download a backup**, offered before a reset. It sits in `__actions` beside Cancel, and should read as the quietest thing there. |
| `.adjust__quick`, `__quick-button`, `__input`, `__error`, `__score` **(added)** | Correcting one team's score by hand. `__quick-button` and `__score` carry `data-negative`; `__input` carries `data-invalid`. |
| `.error-screen`, `__inner`, `__title`, `__intro`, `__list`, `__item`, `__file`, `__field`, `__problem`, `__hint` | Shown instead of the board when a JSON file is missing or malformed. |
| `.loading-screen` | Shown while the data is being fetched. |
| `.signing__*` **(M4 — dressed)** | The Deal with the Devil signing stage, shown in place of the clue. The full class list is in *The Deal with the Devil* above; there is no `.signing__lead`. |
| `.auction`, `__header`, `__where`, `__eyebrow`, `__position`, `__title`, `__start`, `__review`, `__reopen`, `__gallery`, `__gallery-card`, `__gallery-lot`, `__gallery-art`, `__gallery-image`, `__gallery-text`, `__gallery-name`, `__gallery-effect`, `__block`, `__art`, `__image`, `__told`, `__lot-line`, `__name`, `__effect`, `__flavour`, `__bid`, `__bid-pill`, `__record`, `__record-title`, `__buyers`, `__field-label`, `__teams`, `__team`, `__team-head`, `__team-name`, `__team-score`, `__team-note`, `__price`, `__price-input`, `__problem`, `__actions`, `__sell`, `__no-sale`, `__next`, `__undo`, `__icon`, `__stamp`, `__stamp-word`, `__stamp-line`, `__gavel`, `__gavel-svg`, `__gavel-group`, `__gavel-head`, `__gavel-band`, `__gavel-cap`, `__gavel-shaft`, `__flash`, `__ring`, `__flecks`, `__fleck`, `__closing`, `__closing-head`, `__closing-title`, `__closing-lead`, `__results`, `__result`, `__result-art`, `__result-image`, `__result-name`, `__result-rule`, `__result-buyer`, `__result-price`, `__scores`, `__scores-label`, `__score-strip`, `__score`, `__score-name`, `__score-value`, `__score-spent`, `__close`, `__strip`, `__prev`, `__strip-lots`, `__strip-lot`, `__strip-art`, `__strip-image`, `__strip-text`, `__strip-name`, `__strip-line` **(added)** | The Midnight Auction, in three views the host moves through rather than game state: the **gallery** of six lots before the hammer is lifted, the **lot** on the block with the sheet that records the sale, and the **closing** summary — the last chance to undo a sale before the auction is shut. The root carries `data-look="velvet"`, `data-stage` and `data-sold`. `__team` carries `data-selected`, `data-curio`, `data-negative` and `data-note`-style wording in `__team-note` (`data-buyer` marks the one that bought it). `__price-input` and `__problem` carry `data-invalid`; `__strip-lot` carries `data-state`; `__score-spent` carries `data-spent`; `__icon` carries `data-icon`. The SOLD stamp and its gavel **rest on screen** — they are the recorded sale, not a flourish that disappears. |
| `.dance-view` **(added)**: `__petals`, `__petal`, `__scrim`, `__floor`, `__floor-label`, `__floor-foot`, `__meta`, `__lead`, `__chip`, `__chip-score`, `__step-count`, `__steps`, `__pip`, `__pip-mark`, `__pip-label`, `__undo`, `__undo-mark`, `__clue`, `__box`, `__box-image`, `__box-line`, `__rule`, `__award` | The Last Dance, four questions deep, in the `ballroom` look. It reuses `.question-view`'s markup for the clue itself, so it inherits that skin; these add the ballroom around it — the drifting petals and the floor, the pair of partners and their scores, the "Question two of four" line, the four-step indicator, Undo, and the gold **Award the step** button. `__pip` carries `data-state`; `__chip`/`__chip-score` carry `data-negative`. The petals are placed and timed by `:nth-child` and carry no index of their own. Their skin lives in `screens/auction.css` — ballroom and velvet are read together. |
| `.dance-view__scoring` **(added)**: `__scoring-head`, `__scoring-title`, `__scoring-foot`, `__verdicts`, `__verdict`, `__verdict-label`, `__verdict-note`, `__preview`, `__delta`, `__delta-name`, `__delta-move`, `__delta-arrow`, `__delta-was`, `__delta-now`, `__delta-scores`, `__submit`, `__cancel`, `__next`, `__applied` | The step's scoring sheet: Right or Wrong, what it would move for each partner, and the way on. `__verdict` carries `data-verdict` and `data-selected`; `__scoring` carries `data-awarded` and `data-picked`; `__delta` carries `data-negative`. |
| `.dance-view__end` **(added)**: `__end-where`, `__over-where`, `__end-title`, `__end-text`, `__end-art`, `__end-image`, `__end-arrow`, `__end-teams`, `__end-team`, `__end-name`, `__end-score`, `__end-was`, `__end-now`, `__end-total`, `__end-foot`, `__end-note`, `__end-back` | How a dance finishes: *The music stops* after a wrong answer, *The final bow* after all four. Shows each partner's score before and after and what the dance paid. The root carries `data-dance-end` (`stopped`, `complete`), so the two endings can look as different as they read. |
| `.team-card__curio`, `__curio-use`, `__curio-image`, `__curio-name`, `__curio-unuse` **(added)** | The curio a team bought. `__curio-use` **is** the box: pressing the picture uses the curio, and it is disabled when the curio cannot be used now. `__curio-unuse` is the small ↺ on its corner, present only while a mis-aimed curio can still be called back — it is absent entirely for one that can never be (the Soul Chain). `__curio-name` stands in when the data names no picture. The card's `data-curio` picks that curio's glow; `data-curio-used` and `data-curio-lost` put the light out. |
| `.curio-window`, `__sheet`, `__head`, `__eyebrow`, `__head-actions`, `__undo`, `__close`, `__body`, `__figure`, `__art`, `__image`, `__name`, `__status`, `__told`, `__effect`, `__flavour`, `__picker`, `__pick-label`, `__targets`, `__target`, `__target-name`, `__target-score`, `__levelling`, `__level`, `__level-name`, `__level-score`, `__level-arrow`, `__level-after`, `__level-link`, `__note`, `__note-mark`, `__actions`, `__cancel`, `__use` **(added)** | Using a curio: **one window for all six**, replacing the old `TargetDialog`. The picture, what the curio does, who it is aimed at when it needs a target, and the one button that spends it. `__status` carries `data-kind` (`ready`, `passive`, `blocked`); `__target` carries `data-selected`; `__level` carries `data-side`; `__target-score` and `__level-score` carry `data-negative`. `__levelling` is drawn for the Soul Chain alone — the one curio whose result can be shown before it is used. `__undo` is rendered only when there is something to take back. |
| `.curio-moment`, `__header`, `__eyebrow`, `__undo`, `__stage`, `__art`, `__image`, `__drop`, `__teams`, `__team`, `__team-name`, `__team-score`, `__team-note`, `__tag`, `__counter`, `__reel-window`, `__reel`, `__reel-frame`, `__reel-value`, `__chain`, `__link`, `__says`, `__over`, `__title`, `__lead`, `__footer`, `__note`, `__done` **(added)** | A curio being used, played out big enough for a room to see: the mask worn, the cup poured, two souls chained. The root carries `data-variant` (`mask`, `chalice`, `chain`) and `data-look="velvet"`; `__team` carries `data-role`; `__tag` carries `data-tone`; `__drop` and `__link` carry their index. The moment is **not** game state — the reducer has already done the work — so it rests on its finished look. The Soul Chain's `__counter` is a 33-frame reel scrolled behind a one-line window; under reduced motion the reel is hidden and `__reel-value` shows the figure itself. |
| `.midnight`, `__night`, `__stars`, `__mist`, `__cloud`, `__moonwrap`, `__moon`, `__halo`, `__blood`, `__clock`, `__dial`, `__rim`, `__ring`, `__face`, `__numeral`, `__tick`, `__hand`, `__hand-svg`, `__hand-shape`, `__hand-ring`, `__hand-jewel`, `__pin`, `__strike`, `__strike-label`, `__strike-word`, `__card`, `__card-eyebrow`, `__card-title`, `__card-lead`, `__flash`, `__shake`, `__spot`, `__beam`, `__shade`, `__panel`, `__wait`, `__skip` **(added)** | Midnight strikes: the room goes dark, a moon-faced clock rises and turns to blood, and the velvet opens on the auction behind it. `__numeral` carries `data-hour`, `__tick` `data-long`, `__hand` `data-hand`, `__cloud` `data-cloud`, `__panel` `data-side`, `__rim`/`__ring` their own index, `__night` `data-layer`. It is a **transition, not a clock the teams race**: nothing counts down and nothing makes a sound. |
| `.deal-enter`, `__dim`, `__tile`, `__ring`, `__embers`, `__ember`, `__catch`, `__skip` **(M9)** | The board burning open into the Deal: the hall sinks under a dusky-red vignette while the pressed tile goes red-hot and shudders, then a circle opens out of that tile and swallows the screen with a cream rim riding its edge and thirty-four embers thrown after it. `.deal-enter` is `display: contents`, which is what lets `__dim` and `__tile` sit UNDER `.question-view` (`--z-transition`) while `__ring`, `__embers`, `__catch` and `__skip` sit over it — a positioned wrapper would have trapped them all in one stacking context. `__catch` covers the Deal so the click that skips cannot also press *Sign the contract*; `__ember` carries no index, each is given its vector by `:nth-child`. Like Midnight and the Curtain it runs once, any click or Space or Enter skips it, and every piece rests on its FINISHED look, so reduced motion is an instant cut. **Four numbers reach the theme from the component**: `--deal-enter-x` / `-y` / `-w` / `-h`, the pressed tile's centre and size, published on `.app-root` at click time and removed when it ends. They are the only values in the whole theme that `src/components/` sets, and they say *where*, never *what it looks like*. |
| `.curtain`, `__shade`, `__beam`, `__panel`, `__spot`, `__card`, `__eyebrow`, `__title`, `__lead`, `__skip` **(added)** | The velvet closes, says what is coming, and opens again on it — used when the auction shuts and the main course is served. `__panel` carries `data-side` (`start`, `end`). Like Midnight it runs once, any click or key skips it, and there is a visible way out. |
| `.opening`, `__scene`, `__behind`, `__door`, `__seam`, `__wall`, `__sill`, `__warm`, `__torch`, `__flame`, `__flame-video`, `__flame-still`, `__flame-core`, `__sconce`, `__sconce-wood`, `__sconce-cup`, `__sconce-arm`, `__sconce-plate`, `__night`, `__rays`, `__flash`, `__dim`, `__brand`, `__eyebrow`, `__title`, `__gate-actions`, `__start`, `__names`, `__names-head`, `__names-title`, `__names-lead`, `__fields`, `__field`, `__field-numeral`, `__field-input`, `__names-footer`, `__back`, `__open`, `__skip` **(added)** | The opening: a shut castle gate in torchlight, the naming of the eight tables, and the gates swinging open on the board. The root carries `data-look="castle"` and `data-stage` (`gate`, `names`, `opening`); `__door`, `__warm` and `__torch` carry `data-side` (`start`, `end`). The board stays mounted behind it — the last stage pushes the gate through the camera, and what the doors open onto is the real board. Like Midnight and the Curtain it runs once, a click or any key skips it, there is a visible way out (`__skip`), and `OPEN_GATES` fires exactly once however it ends. `.opening__scene` sets its own `--step`; see *One scale, two screen sizes*. |
| `.final-view` **(M6 — rebuilt)**: `__edge`, `__header`, `__exits`, `__close`, `__steps`, `__step`, `__step-button`, `__actions`, `__undo`, `__heading`, `__label`, `__title`, `__lead`, `__body`, `__table`, `__prompts`, `__prompt-card`, `__prompt-letter`, `__prompt-pip`, `__prompt-label`, `__prompt-text`, `__pot`, `__pot-chips`, `__pot-label`, `__pot-amount`, `__footer`, `__note`, `__rules`, `__rule`, `__advance`, `__wager-notice` | Dessert's table: the gold frame, the six-step bar the host walks, the heading, whichever panel is showing, and the clue's three prompt cards with the pot beside them. Root carries `data-look="felt"`, `data-stage` and `data-revealed`. The step bar is the way BACK — `__step` carries `data-state` (`done`, `now`, `ahead`); `now` is the filled gold pill, and it keeps full opacity although the markup disables it. **(M9 fix)** There is no Home: the design's header is `← Board`, the step bar and `↶ Undo`, floating on the felt with no bar behind it, and **End the Gala** is what marks Dessert played. `__pot-chips` is one drawing, `media/pot-chips.svg`, lifted out of the design. |
| `.offer__*` **(M6)**: `__head`, `__eyebrow`, `__title`, `__lead`, `__teams`, `__team`, `__line`, `__name`, `__score`, `__choice`, `__fold`, `__stay`, `__state`, `__footer`, `__note`, `__summary`, `__close` | The jester's Offer. Offered teams are dealt FIRST, in the order `offerEligible()` names them (lowest score first); everyone else follows in board order and each card keeps its own `data-seat`. `__team` carries `data-offer-eligible`, `data-folded` and `data-seat`; `__fold`/`__stay` carry `data-selected`. |
| `.jester-hand__*` **(M6)**: `__head`, `__eyebrow`, `__title`, `__lead`, `__cards`, `__card`, `__number`, `__pip`, `__name`, `__cost`, `__footer`, `__note`, `__rule-label`, `__rule`, `__count` | The sealed list, ten cards dealt off the deck. `__card` carries `data-seat` (1–10), which picks its suit. The ten names are data, so `__name` breaks rather than spilling off its card. |
| `.jester-hand__turn` / `__face` **(M9 fix)** | The deal of `Dessert-Jester--frames.jpg`, now off a real deck (`.riffle`). `__turn` rotates; `__face` carries `data-face="back"` / `"front"` with `backface-visibility: hidden`, the same pattern `.dessert-results__face` uses. The card stock and the corner pip moved from `__card` to `__face[data-face='front']`. Every card RESTS with `transform: none` in its own seat; the flight is written into the keyframes, so reduced motion lands on a squared, face-up table. `__card` keeps `data-seat` (1–10), and the deal order (1, 2, 4, 5, 6, 7, 9, 10, then 3 and 8) is a `--deal-wait` per seat, not a shuffle of the list. The old `.jester-hand__deck` is gone. |
| `.final-view__prompt-card` / `__prompt-turn` / `__prompt-face` **(M9 fix)** | The three prompts, dealt A, C, B off the half-size deck that sits where B will land, each turning face up after it lands. `__prompt-card` is now only the slot (it holds the `perspective`); the card stock, the letter, the pip, the label, the text and the upside-down corner all live on `__prompt-face[data-face='front']`, which carries `data-card`. `--deal-from-x` / `--deal-from-turn` / `--deal-wait` per `data-seat`; the pot settles after the last card lands. |
| `.riffle`, `__card`, `__take` **(M9 fix — `parts/riffle.css`)** | One reusable face-down deck, shuffled with a real two-pass riffle before every deal: cut, bend, drop back interleaved, twice, then a tap, ~2.75 s starting 0.3 s after the screen opens — `Dessert-Riffle--steps.jpg`. Ten cards, `data-card` 0–9, `z-index` fixed at `k + 1`, each offset x +0.5 px and y −1.4 px so the stack reads as paper. `.riffle` carries `data-size` (`full` on the jester's table, `half` on the clue); the screen that hosts it sets `--riffle-card-w` / `--riffle-card-h` and `--take-0`…`--take-9`, the moment each card is taken off the top. `__take` is the card back: it RESTS invisible and the keyframes hold it on the deck, so the deck has already emptied when the animation is off. The order is visual only — nothing in state is shuffled. |
| `.riffle-skip` **(M9 fix)** | The one way out of a deal. It RESTS hidden and the keyframes show it, so it is there only while the deal runs; the screen sets `--riffle-skip-life`. Pressing it puts `data-deal="done"` on the view, which switches every one-shot on the screen off — and because each of them rests on its finished look, what is left is the dealt table. |
| `.scoring-panel__*` **(M6 additions)**: `__eyebrow`, `__lead`, `__state`, `__secret`, `__limit`, `__note`, `__settle` | New members of the shared scoring-panel family, styled only under `[data-mode='wager']` (the bets) and `[data-mode='counts']` (the counts). **Neither sheet ever reveals how many digits were typed**: the input is `type="text"`, the value lives in component state, and the face it draws is a FIXED row of pips whatever is behind it. Never `type="password"`. |
| `.dessert-results__*` **(M6)**: `__head`, `__eyebrow`, `__title`, `__lead`, `__pot`, `__pot-chips`, `__pot-label`, `__pot-amount`, `__list`, `__row`, `__turn`, `__face`, `__queue`, `__name`, `__count`, `__count-value`, `__count-unit`, `__bet`, `__footer`, `__note`, `__summary`, `__verdict`, `__next`, `__payout`, `__pip-mark` | The reveal, lowest count first. `__face` carries `data-face` (`back`, `front`), `__row` carries `data-revealed`, `data-winner`, `data-leader` and `data-seat`, `__queue` carries `data-queue` (`next`, `last`). **(M9 fix)** The front face carries `data-seat` too, because the corner pips are drawn from it and they must be CHILDREN OF THE FACE: they used to hang off the row — the grid cell — and so stood still, pinned to the page, while the card turned behind them. `tests/e2e/reveal-pips.spec.ts` stops the flip half way and measures every pip against its card. **A face-down card shows NEXT or LAST and no team name**: the order is by count ascending, so printing the names would hand the room the ranking before the first card turns. The row of cards shrinks to fit — the design draws six and the game seats eight. |
| `.dessert-winner__*` **(M6, M9 fix)**: `__fall`, `__fleck`, `__head`, `__eyebrow`, `__title`, `__lead`, `__body`, `__pedestal`, `__champions`, `__champion`, `__crown`, `__card`, `__takes`, `__name`, `__line`, `__score`, `__nobody`, `__plinth`, `__more`, `__pot`, `__pot-coin`, `__pot-who`, `__pot-label`, `__pot-line`, `__pot-amount`, `__standings`, `__standings-label`, `__list`, `__row`, `__rank`, `__who`, `__row-head`, `__tag`, `__row-name`, `__row-note`, `__row-delta`, `__row-score`, `__footer`, `__note`, `__verdict`, `__back`, `__end`, `__pip-mark` | The payout. **Two different prizes, and the screen must never let them be mistaken for each other.** THE GALA is the pedestal, the gold standings rows and the line in the footer: whoever holds the highest FINAL score once the pot has been paid — `selectGalaWinners()`, and a team that folded at the Offer can win it. THE POT is smaller and separate: `__pot`, a chip under the plinth, and `__tag`, a green ♦ Took the pot beside one name. Root carries `data-shared` when the Gala is shared; `__row` carries `data-gala` (the gold row), `data-pot` (the tag) and `data-folded`. The plinth is always there now, and `__more` counts the champions that would not fit — `galaPedestal()` stands three up at most, because a whole table can finish level. `__takes` reads *Wins the Gala* / *Shares the Gala*, `__line` is the FINAL SCORE caption and `__score` the figure, in gold: it is a score, not a payout. The design draws one champion or two; **three or more fall back to a compact card and the row wraps**. `__fleck` carries `data-fleck` (1–12); the confetti RESTS fallen and invisible, so reduced motion simply gets none. |
| `.thanks__*` **(M6)**: `__panel`, `__spot`, `__mote`, `__card`, `__eyebrow`, `__title`, `__rule`, `__lead`, `__suits`, `__exit` | The last curtain. `__panel` carries `data-side`, `__mote` its own index. Root carries `data-look="velvet"`. Like Midnight and the Curtain it runs once, a click or any key skips it, and `__exit` is the visible way out. |
| `.scoring-panel__effects`, `__effect` **(added)** | Which curios touched a team's award on this question. `__effect` carries `data-effect`. Replaces the earlier `__contract` marker. |
| `.how-to-play-button` **(Dec 30)** | The gold pill at the LEFT of the board header that opens the practice round. It is rendered only in the appetizers phase, through `BoardHeader`'s `lead` slot — the actions slot would have put it in the right-hand cluster, on top of *The Banquet*. |
| `.practice-root`, `.practice`, `__header`, `__brand`, `__title`, `__rule`, `__subtitle`, `__subtitle-text`, `__leave`, `__restart`, `__main`, `__columns`, `__column`, `__category`, `__tile`, `__tile-value`, `__tile-tag`, `__tile-played`, `__aside`, `__steps-card`, `__steps-head`, `__steps-title`, `__progress`, `__steps`, `__step`, `__step-number`, `__step-words`, `__step-title`, `__step-text`, `__hint`, `__ready`, `__ready-words`, `__ready-title`, `__ready-text`, `__ready-button`, `__teams`, `__escape`, `__escape-note` **(Dec 30)** | The practice board behind **How to play** — `Tutorial.jpg`. Two columns of five tiles, the five-step lesson beside them, and the real `TeamBar` at the foot. `.practice` carries `data-done` once all ten are tried; `__rule` carries `data-side`; `__tile` carries `data-played` and `data-kind`. A played tile goes dashed and faded and says ✓ Played — and is still pressable, because practice is for repeating. The tile's icon is drawn by `__tile-tag::before` as a mask fed by `--icon`, which `data-kind` picks from `theme/media/tile-*.svg`; `__leave` and `__restart` get theirs the same way. `__hint` is the dashed line that `__ready` — *You are ready for the feast.* — replaces at ten of ten. **Nothing here is game state the Banquet can see**: the practice runs its own reducer and is never saved. |
| `.coach`, `__stamp`, `__divider`, `__label`, `__text` **(Dec 30)** | The coach band between the question's header and its body on a practice question. `__stamp` is the *Practice* mark; `__label` reads the kind's name on the clue, *How it is scored* once the answer is up, and *Every question starts here* on the Deal, with the bulb drawn by `__label::before` from `media/bulb.svg`; `__text` is the sentence itself, which comes from the question's own optional `coach` field in `tutorial.json` — copy, not code. The root carries `data-coach-stage`. The band is why `.question-view[data-practice='true']` has a **four**-row grid: with three rows the band and the body landed in the same cell. |
| `.signing__rules`, `__rules-label`, `__rules-list`, `__rule`, `__rule-number`, `__rule-words`, `__rule-title`, `__rule-text` **(Dec 30)** | The four numbered rules on the practice Deal — `Tutorial-Deal.jpg`. Present only when `SigningPanel` is given `rules`, which puts `data-rules` on the root and lays the stage out in two columns: the rules card at the left, the eight team cards at the right. |
| `.practice__done` **(Dec 30)** | *Done · next tile →* in the question footer, reading *Finish practice ✓* on the last untried tile. It marks the tile played and goes back to the practice board; so does Home. |
| `.gramophone__missing` **(Dec 30)** | What a clip that has not been added yet looks like: a dashed box naming the file the club still has to drop in (`public/media/tutorial/practice-opening.mp3`). The transport is stood down beside it and nothing breaks. |

---

## Data attributes

These are the state hooks. The components set them; the theme decides what they
look like. **If you drop one from your CSS, that state stops being visible.**

| Attribute | On | Values | Meaning |
| --- | --- | --- | --- |
| `data-type` | `.question-view` | `text`, `image`, `audio`, `image_audio` | Decides which media blocks are displayed. The components always render whatever media exists; **this attribute is what hides the rest.** |
| `data-saturn-slot` | `.signing` | `"true"` or absent | Saturn is live on this screen, so its 96px slot is reserved. It also **tightens the screen** — a smaller sigil and smaller gaps — because the slot costs 126px and the Deal had 5 to spare. The ordinary Deal keeps the proportions it has always had. |
| `data-unleashed` | `.signing__saturn-slot` | `"true"` or absent | Saturn is bound to this question. Shows the banner that is already in the slot; nothing moves. |
| `data-burst` | `.signing__saturn-slot`, `.signing__saturn-stage` | `"true"` or absent | The host just unleashed it, as against walking back into a screen where it was already unleashed. **This is the only thing that plays the moment** — the wave, the ghost's fade-in and the banner's wipe. A reload never sets it, which is why the design's own `.sat-on` could not be used: it is just as true after a refresh. |
| `data-entering` | `.question-view` | `"true"` or absent | The board is burning open onto this screen right now. **This is the whole of the clip**: the overlay is cut to the growing circle while it is there, and the attribute is gone the moment the transition ends. Set only when an unplayed tile opened into the signing stage. |
| `data-used` | `.board__cell` | `"true"` or absent | The question has been played. **This is what turns the plate over** — `.board__cell-turn` is rotated 180° by it, nothing else. |
| `data-revealed` | `.question-view__answer`, `.final-view__answer`, and **(added)** the `.question-view` / `.final-view` root | `"true"` / `"false"` | `false` shows only the reveal button; `true` shows the answer. It is on the root as well so the clue can step aside when the answer takes its place. |
| `data-negative` | `.team-card__score`, `.scoring-panel__score` | `"true"` or absent | The score is below zero. |
| `data-awarded` | `.question-view__award-button`, `.final-view__award-button` | `"true"` / `"false"` | Points have been submitted for this question. |
| `data-look` **(added)** | `.app-root`, and any screen with a look of its own | `day`, `night`, `hell`, `velvet`, `ballroom`, `felt`, `castle` | Which palette is in force. The app root maps the phase to day or night; `QuestionView` carries `hell` at the signing stage, `AuctionView` `velvet`, `DanceView` `ballroom`, `FinalView` `felt`. **This is the one attribute the whole colour system hangs on** — drop it and everything falls back to day. |
| `data-stage` **(added)** | `.question-view` | `signing`, `clue` | `signing` is the Deal with the Devil stage: the component renders the signing panel **instead of** the clue, so the question cannot leak even with no CSS. The attribute is there so the theme can dress the stage differently. |
| `data-stage` **(added)** | `.dance-view` | `clue`, `over` | `over` is a dance that has finished, one way or the other: the component shows `.dance-view__end` and the theme hides the clue behind it. |
| `data-deal` **(M9 fix)** | `.final-view` (only at the `clue` step), `.jester-hand` | `running`, `done` | Is this deal playing? `running` while the riffle and the deal go; `done` once the host pressed Skip, or arrived here backwards (Undo or the step bar), and the table must simply BE dealt. `done` turns every one-shot on the screen off. The clue emits it only at its own step, because the jester's table is a descendant of `.final-view` and would otherwise be switched off with it. |
| `data-size` **(M9 fix)** | `.riffle` | `full`, `half` | Which deck this is: the full-size pile in the middle of the jester's table, or the half-size one on the clue that sits where card B will land. |
| `data-stage` **(added)** | `.final-view` | `wager`, `offer`, `clue`, `jester`, `counts`, `results` | Which of the six steps is showing. `wager` and `offer` both hide the clue and answer; `wager` alone shows `.final-view__wager-notice`. Each of `offer`, `jester`, `counts` and `results` renders its own panel in place of the cards, and `clue` renders the three prompt cards and the pot. |
| `data-mode` **(added, M10)** | `.scoring-panel` | `binary`, `count`, `parts`, `tally`, `wager`, `counts` | Which job the sheet is doing. The first four are how a board question is scored (all-or-nothing, how-many-of-the-matches, tick-the-parts, how-many-did-they-name); `parts` widens the rows to `--scoring-columns-parts`. **`tally` wears `count`'s stepper and every one of its rules** — it reads the same to the host, shared pool and all — but its ceiling may be above the question's value and its figure is flat rather than a share of it, so the two are separate modes rather than one. `wager` is Dessert's bet sheet and `counts` its how-many-titles sheet, which accepts negative numbers. |
| `data-checked` **(added)** | `.confirm-dialog__choice` | `"true"` or absent | The tick box is ticked. On the `<label>`, so the whole row can show it rather than only the box. |
| `data-undo` **(added)** | `.dance-view__undo`, `.curio-window__undo`, `.curio-moment__undo` | `"true"` | The Undo button. It reads **one word**; what it would take back is its `title`, because `undoableLabel()` returns a whole sentence and a chip cannot hold one. On the curio window it is rendered only when there is something to take back; on a curio moment there always is. Undo is drawn on the curio screens and the Dessert steps, never in the board header. |
| `data-state` **(added)** | `.save-chip` | `saved`, `writing`, `error`, `paused`, `unsupported` | How the autosave is doing. `saved` is the green chip and `error` the red one; the rest read as muted, so the host only notices it when something is wrong. |
| `data-editing` **(added)** | `.team-card` | `"true"` or absent | This team's name is being typed. The card shows the input and the keyboard hint instead of the name. |
| `data-spent` **(added)** | `.team-card__contract` | `"true"` or absent | This contract has been signed away: the scroll becomes the burned one, and at night it keeps an ember glow. |
| `data-side` **(added)** | `.board-header__rule` | `start`, `end` | Which side of the course name this rule is on, so its gem sits on the outside and its line fades towards the words. |
| `data-phase` **(added)** | `.app-root`, `.app` | `appetizers`, `midnight`, `main`, `dessert` | Where the evening is. `data-look` is derived from it; nothing in the theme reads `data-phase` itself today, but it is the hook to reach for if a phase ever needs its own dressing. |
| `data-dialog` **(added)** | `.confirm-dialog` | `adjust` | Marks the adjust-a-score box, which is a confirmation in shape only: the sheet is narrower, the title quieter and the confirming button reads as the accent rather than the warning colour. |
| `data-size` **(added)** | `.dance-view__steps` | `large`, `small` | The four-step track is drawn twice — big on the floor, small in the header — from the same markup. |
| `data-over` **(added)** | the Last Dance's `.question-view__header` | `"true"` / `"false"` | The music has stopped. The header empties out behind the ending card. |
| `data-skipped` **(added)** | `.thanks` | `"true"` or absent | The last curtain was skipped rather than watched: every moving part is cut to its finished look at once. |
| `data-drop`, `data-link` **(added)** | `.curio-moment__drop`, `.curio-moment__link` | index | Which drop of the poured cup, which link of the chain. Used to stagger them. |
| `data-tone` **(added)** | `.confirm-dialog` | `default`, `danger` | `danger` paints the confirming button red. Only Reset uses it. |
| `data-mode` **(added)** | `.save-dialog` | `open`, `resume` | Which moment this is: a file the host picked, or the file the browser remembers from before a refresh. |
| `data-verdict` **(added)** | `.scoring-panel__verdict-button` | `right`, `wrong` | Which way the button scores. Picked, `right` takes the positive colour and `wrong` the negative one. |
| `data-selected` **(added)** | `.scoring-panel__row` | `"true"` or absent | A team the host has decided something about. Also on `__verdict-button` and `__part` for the picked ones. |
| `data-offer-eligible` **(added)** | `.offer__team` | `"true"` or absent | This team is low enough to be offered a way out. |
| `data-folded` **(added)** | `.offer__team` | `"true"` or absent | This team took the Offer. |
| `data-revealed` **(added)** | `.dessert-results` | a number, or `all` | How many teams have been turned over. `0` is every row still hidden; `all` means the settlement is on screen. Each `.dessert-results__row` carries its own `true` / `false`. |
| `data-winner` **(added)** | `.dessert-results__row` | `"true"` or absent | This team took the pot. Ties mark more than one row. |
| `data-leader` **(M9)** | `.dessert-results__row` | `"true"` or absent | The highest count among the cards already face up. It wears the gold ring the design draws, and because the cards turn lowest first it ends on the team that took the pot. |
| `data-image-count` **(added)** | `.question-view__media` | the number of pictures | How many pictures the clue carries. |
| `data-image-layout` **(added)** | `.question-view__media--gallery`, `.question-view__pairs` | `box`, `tall` | Which of the two gallery shapes this question asked for, straight from its `imageLayout` field (`box` by default). `box` gives every picture the same landscape 4:3 panel and shows it whole on a mat; `tall` stands portrait cards in one row and lets the picture fill them. The answer grid carries the same value so it takes the same shape. Set only in gallery mode. |
| `data-groups` **(added)** | `.question-view__media--gallery` | `1`–`4` | How many sets the gallery holds — the two the badges imply, or the ones the data named with `group`. The theme divides the height budget by it. |
| `data-image-role` **(Dec 28)** | `.question-view__media` | `illustration` (absent when the pictures are the clue) | The pictures only set the scene. The theme drops their badges and hides the row once `data-revealed="true"`, so a long answer is not sharing its room with stills nothing refers to. |
| `data-image-fit` **(Dec 30)** | `.question-view__media` | `whole` (absent when the picture takes the frame) | One picture is to be shown entire rather than cropped to the clue's wide window — a page of manga, not a photograph. The theme lets the picture keep its own proportions and bounds it with `--clue-panel-height` (and `--clue-panel-height-revealed` once the answer is up). Never set in gallery mode, where the boxes already show their pictures whole. |
| `data-labels` **(added)** | `.question-view__gallery-group` | `numeric`, `alpha` | Which kind of badge this set wears. `alpha` only when every badge in it is a letter, so two named sets of a rebus both read `numeric`. |
| `data-count` **(added)** | `.question-view__gallery-group`, `.question-view__pairs` | 1–16 | How many boxes. The theme keeps a small table from this to a column and row count — up to six stand in one row, seven and up wrap into two, thirteen and up into three. Both groups of a question use the same count, so the boxes come out the same size and the numbers line up over the letters. |
| `data-groups` **(added)** | `.question-view__match`, `.final-view__match` | `1`, `2` | How many labelled groups of options. **`2` lays them out as two columns** (both halves are text); **`1` lays the group out as a wrapping row** under the numbered picture gallery. |
| `data-answer` **(added)** | `.question-view`, `.final-view` | `pairs` or absent | This question answers by lining up pairs. Together with `data-revealed="true"` it hides the clue gallery and the option list, which hold the same pictures. |
| `data-kind` **(added)** | `.question-view__pairs`, `.final-view__pairs` | `images`, `mixed`, `text` | What the pairs are made of. Each wants a different column width: two pictures, a picture against a phrase, or two phrases. |
| `data-kind` **(added)** | `.question-view__pair-side`, `.final-view__pair-side` | `image`, `text` | What this side of the pair shows. |
| `data-role` **(added)** | `.question-view__pair-side`, `.final-view__pair-side` | `clue`, `match` | Which half this is: the picture the room was looking at, or what it turned out to go with. The two render identically otherwise, and both badges used to be pinned to the same corner of the same card, so the letter sat on top of the number. |
| `data-labels` **(added)** | `.question-view__match-group`, `.final-view__match-group` | `numeric`, `alpha` | How that group is labelled. No styling is attached by default; it is there as a hook. |
| `data-prompt-length` **(added)** | `.question-view`, `.final-view` | `short`, `long` | Whether the clue is longer than `LONG_PROMPT_CHARS` (120). A match-the-following clue carries a list of options and a list for an answer; `long` sets both smaller so the answer box still fits one screen. The component reports the fact; the theme decides the size. |
| `data-signed` **(added)** | `.scoring-panel__row`, `.signing__team` | `"true"` or absent | This team signed a contract on this question, so its award doubles. |
| `data-contracts-left` **(added)** | `.team-card`, `.signing__team` | `0`, `1`, `2` | How many contracts the team has left. `0` is the hook for showing a team as spent. |
| `data-curio` **(added)** | `.team-card`, `.auction__team` | a curio id, or absent | The curio this team holds. |
| `data-curio-used` **(added)** | `.team-card` | `"true"` / `"false"` | Whether the held curio has been spent. |
| `data-effects` **(added)** | `.scoring-panel__row` | space-separated: `contract`, `life-orb`, `chalice`, `saturn` | Which effects changed this team's award. Several can apply at once, so this is a list, not one value. **(M9)** `saturn` is now set on BOTH sides: the holder's row and every row whose loss fed it. The chip says which — "Devoured from …" on the holder, "Fed to …" on the rows it ate. |
| `data-effect` **(added)** | `.scoring-panel__effect` | one of the four above | Which effect this marker names. |
| `data-chalice-target` **(added)** | `.app` (the team id), `.team-card` (`"true"`) | | The team the Poisoned Chalice is aimed at. |
| `data-dance-partner` **(added)** | `.team-card` | `"true"` or absent | This team was taken onto the floor by the Last Dance. |
| `data-dance` **(added)** | `.dance-view` | `"true"` | Marks the overlay as a dance rather than a board question. The root also carries `.question-view`, so every clue rule still applies. |
| `data-dance-end` **(added)** | `.dance-view` | `stopped`, `complete`, or absent | How the dance ended: `stopped` is a wrong answer, `complete` is all four right. Absent while it is still being danced, when `data-stage` is `clue` rather than `over`. |
| `data-state` **(added)** | `.dance-view__pip` | `right`, `wrong`, `now`, `ahead`, `skipped` | One step of the dance: danced and paid, danced and missed, on the floor now, still to come, or never reached because the music stopped first. **If you drop this, the host cannot tell which question they are on.** |
| `data-step`, `data-steps` **(added)** | `.dance-view__steps` | numbers | Which step is on the floor (from 0) and how many there are, for a theme that wants to draw the track rather than the pips. |
| `data-curio-lost` **(added)** | `.team-card` | `"true"` or absent | Dessert came and the curio was never used. |
| `data-verdict` **(added)** | `.dance-view__verdict` | `right`, `wrong` | Which way the step is scored. The dance has no third outcome. `data-selected` marks the one picked but not yet awarded. |
| `data-picked` **(added)** | `.dance-view__scoring` | `right`, `wrong`, or absent | What the host has picked and not yet awarded. |
| `data-saturn` **(added)** | `.question-view` | `"true"` or absent | Saturn is bound to the open question. |
| `data-sold` **(added)** | `.auction` | `"true"` / `"false"` | Whether the lot on screen has gone. `"true"` jolts the block once, drops a scrim over it so the stamp is what gets read, and lifts `.auction__actions` back above that scrim — the controls are not part of what goes quiet. |
| `data-stage` **(added)** | `.auction` | `gallery`, `lot`, `closing` | Which of the three auction views is showing. This is **where the host is in the evening**, not game state: it is not persisted, and a reload mid-auction lands on the lot. |
| `data-state` **(added)** | `.auction__strip-lot` | `sold`, `no-sale`, `now`, `next` | How one lot stands in the strip along the foot. |
| `data-buyer` **(added)** | `.auction__team-note` | `"true"` or absent | This team bought the lot: the note reads BUYER in caps rather than a reason. |
| `data-spent` **(added)** | `.auction__score-spent` | `"true"` or absent | This team spent points at the auction, so the figure is shown as a loss. |
| `data-icon` **(added)** | `.auction__icon` | `arrow`, `undo`, `cross` | Which mask the small icon wears. |
| `data-kind` **(added)** | `.curio-window__status` | `ready`, `passive`, `blocked` | What kind of curio this is. `ready` can be spent from the window; `passive` has nothing to press (the Life Orb); `blocked` is spent somewhere else. **The window never decides on its own whether a curio may be used now** — that is the engine's `canUse`, passed in; `blocked` only describes curios with no button at all. |
| `data-side` **(added)** | `.curio-window__level`, `.curtain__panel`, `.midnight__panel` | `start`, `end` | Which half: the two ends of the Soul Chain's preview, and the two halves of the velvet. |
| `data-variant` **(added)** | `.curio-moment` | `mask`, `chalice`, `chain` | Which of the three curios is being played out. The three moments share a skeleton and almost nothing else. |
| `data-role` **(added)** | `.curio-moment__team` | `holder`, `target` | Who this box is: the team that spent the curio, or the team it was aimed at. |
| `data-tone` **(added)** | `.curio-moment__tag` | `poison` | A badge with a meaning of its own. Today only the Poisoned Chalice has one. |
| `data-hour`, `data-long`, `data-hand`, `data-cloud`, `data-rim`, `data-ring`, `data-layer` **(added)** | the `.midnight` parts | numbers / `"true"` | Where each numeral, tick, hand, cloud and ring sits. They are indices, so the theme can stagger them; nothing reads them as state. |
| `data-invalid` **(added)** | `.scoring-panel__custom-input`, `.scoring-panel__summary` | `"true"` or absent | The typed amount could not be read. Nothing is submitted while this is set. |
| `data-layout` **(M4)** | `.question-view` | `stack`, `beside`, `audio` | Which of the three shapes the design draws a clue in: a caption over a picture (or a card of text), one picture with the instruction standing next to it, or the gramophone with the words to its right. The component reports which the clue calls for — one short caption and one picture is `stack`, a longer instruction with one picture is `beside` (over `BESIDE_PROMPT_CHARS`, 64), a clip is `audio`. **The theme does the placing.** |
| `data-role` **(M4)** | `.question-view__prompt-line` | `setup`, `ask` | Which paragraph of a multi-paragraph clue this is: the last one is the question itself, and the design sets it heavier. |
| `data-image-count` **(M4)** | `.question-view` | a number | How many pictures the clue carries. A matching question with seven of them is laid out differently from one with a single picture. |
| `data-answer` **(M4)** | `.question-view` | `text`, `pairs`, `image`, or absent | What shape the revealed answer takes. |
| `data-saturn` **(M4)** | `.signing` | `"true"` or absent | Saturn is bound to this question, so the banner and the "Saturn unleashed" button are in play. |
| `data-digits` **(M9)** | `.dessert-results__count` | `1`–`4` | How many digits the revealed count has, capped at 4. The theme steps `--font-size-dessert-count` down with it (76 → 62 → 48 → 38) so "anime" stays inside the card; at the full 76px a three-digit count pushed it off the right edge. |
| `data-saturn-feeds` **(M4)** | `.signing__team` | `"true"` or absent | This is the team Saturn feeds. |
| `data-locked` **(M4)** | `.signing__team` | `"true"` or absent | Out of contracts: nothing left to sell. |
| `data-state` **(M4)** | `.signing__seal` | `left`, `staked`, `burned` | One contract scroll: still held, staked on this question, or spent on an earlier one. |
| `data-playing` **(M4)** | `.gramophone` | `"true"` or absent | The clip is running. The record turns and the notes rise on this, and on nothing else. |
| `data-side` **(M4)** | `.gramophone__time`, `.adjust__side` | `start` / `end`, `now` / `after` | Which end of the pair. |
| `data-stage` **(M7)** | `.opening` | `gate`, `names`, `opening` | Where the host is standing in the ceremony: the shut gate, the eight name fields, the gates swinging. **Not game state** — it is component state, never saved. The only thing the game remembers is `opened`. |
| `data-side` **(M7)** | `.opening__door`, `.opening__warm`, `.opening__torch` | `start`, `end` | Which half of the gate: the two doors that swing apart, the warm light each throws on the wall, and the two sconces. |
| `data-effects` **(M4)** | `.scoring-panel__row` | a space-separated list: `contract`, `chalice`, `saturn` | Which curios touched this team's award. The theme reads it with `~=`. `chalice` also turns the row's ring the Chalice's green (`--ring-award-poison`) in place of the gold every other scored row gets — the one place a second ring colour is used. |
| `data-seat` **(M6)** | every Dessert card | `1`–`20` | The seat a card was dealt from. It picks the card's suit and its pip colour through a `--seat-suit` / `--seat-ink` table in `tokens/dessert.css`; it is NOT the team's rank and says nothing about the game. |
| `data-face` **(M6)** | `.dessert-results__face` | `back`, `front` | Which side of a reveal card is showing. Both faces are rendered and the row turns between them. |
| `data-queue` **(M6)** | `.dessert-results__queue` | `next`, `last` | All a face-down card says. Not the team's name — see the class table. |
| `data-winner`, `data-shared` **(M6, M9 fix)** | `.dessert-results__row`, `.dessert-winner` | `true` / absent | On the reveal, `data-winner` is who took the pot. On the payout, `data-shared` says the GALA is shared, and switches the pedestal from one card to several. |
| `data-gala` **(M9 fix)** | `.dessert-winner__row` | `"true"` / absent | This team is on the highest final score and wins (or shares) the Gala. It is what the gold row means. |
| `data-pot` **(M9 fix)** | `.dessert-winner__row` | `"true"` / absent | This team took (or split) the pot. It draws the green tag and nothing else — the pot is not the Gala. |
| `data-fleck`, `data-mote` **(M6)** | `.dessert-winner__fleck`, `.thanks__mote` | an index | Which piece of drifting litter this is, so each gets its own path and delay. |
| `data-selected` **(M4)** | `.scoring-panel__row`, `__verdict-button`, `__part`, `.adjust__quick-button` | `"true"` or absent | The host has picked this. **Nothing is applied until Submit** — this is a choice on screen, not a score. |
| `data-verdict` **(M4)** | `.scoring-panel__row`, `__verdict-button` | `right`, `wrong`, `count`, `parts` | How this team is being scored. On the row it is what has been chosen; on a button it is what that button chooses. |
| `data-some` **(M4)** | `.scoring-panel__count-value` | `"true"` or absent | The count is above zero. |
| `data-left` **(M4)** | `.scoring-panel__left` | a number | How many of the shared pool are still to hand out — matches on a matching question, answers on a tally. |
| `data-state` **(M4)** | `.scoring-panel__pip` | `left`, `given` | One match, still going or already given. |
| `data-adjust` **(M4)** | `.adjust__band` | `positive`, `negative`, or absent | Which way the hand correction goes, before it is applied. |
| `data-count` **(M4)** | `.question-view__contracts` | a number | How many teams signed this question. |
| `data-awarded` **(M4)** | `.question-view__award-button` | `"true"` or absent | Points have already been given on this cell. The button stays live — re-opening the sheet corrects a score rather than doubling it — but the design dims it. |
| `data-practice` **(Dec 30)** | `.question-view` | `"true"` or absent | This clue is being shown in the practice round, not the Banquet. It adds the fourth grid row that the coach band sits in, and pushes the reveal button to the right so *Hide answer* and *Done* keep their own ends of the footer. |
| `data-coach-stage` **(Dec 30)** | `.coach` | `deal`, `clue`, `answer` | Where in the question the band is speaking from — the Deal, the clue, or the answer. The component already chooses which of the three labels to read; **the theme does not key off this yet**, and it is here so a skin can give the three stages three faces without touching the component. `tests/e2e/practice.spec.ts` asserts it changes when the answer shows. |
| `data-calm` **(Dec 30)** | `.question-view`, `.signing` | `"true"` or absent | The practice Deal: the same signing stage with **no fire video, no embers and no entry animation**, the crest laid on its side, and the footer reading *Signed for this question*. |
| `data-rules` **(Dec 30)** | `.signing` | `"true"` or absent | The stage is carrying the four numbered rules, so it lays out in two columns instead of one. |
| `data-done` **(Dec 30)** | `.practice` | `"true"` or absent | All ten practice tiles have been tried, so the dashed hint gives way to *You are ready for the feast.* |
| `data-played` **(Dec 30)** | `.practice__tile` | `"true"` or absent | This practice tile has been tried. It goes dashed and faded and says ✓ Played — and stays pressable, because practice is for repeating. |
| `data-kind` **(Dec 30)** | `.practice__tile` | `words`, `words-hard`, `song`, `parts`, `match`, `picture`, `picture-clue`, `picture-set`, `match-pictures`, `picture-song` | What kind of question the tile hides. It picks the tile's icon (`--icon`) and is what `__tile-tag` names in words. Derived from the question's own shape by `practiceKind()` — it is not a field in the data. |
| `data-missing` **(Dec 30)** | `.gramophone__transport` | `"true"` or absent | The audio file did not load. The transport is stood down and `.gramophone__missing` names the file that is wanted. |

---

## Token table

Everything in `tokens.css`, grouped as the mockup grouped it. The mockup's
flat board colours (`--color-cell`, `--color-category` and the rest) are
**gone**: the board is drawn from the look's own `--surface-tile*` /
`--ink-tile*` palette in `screens/board.css`, and the bridge aliases that
stood between them were deleted once nothing read them. The per-screen
files under `tokens/` are not listed here: they are read beside the screen
that uses them, and each is headed with what it is for. `tokens/auction.css`
carries the velvet, the starfield and moon, the blood moon, the SOLD stamp and
its gavel, the rose petals, the Soul Chain's blue and the Chalice's green, in
both the day and night blocks. `tokens/dessert.css` carries the
last table: the felt and its frame, the card stock and its pips, the hidden
bet and count slots, the chips and the pot, the crown and the plinth, the
payout colours, the drifting suits, the curtain, and a seat-to-suit table.
`tokens/question.css` carries the clue overlay, and with it the gallery: the
mat a picture shown whole sits on (`--gallery-mat`, white by day and the
night panel after midnight), the cap on how big a box may grow
(`--gallery-box-max`), its padding, the gap between a numbered set and the
lettered set below it (`--gap-gallery-groups`), and on the answer side the
room an answer card keeps for what it matched (`--pair-match-room`,
`--pair-match-room-images`), the height of a matched picture
(`--pair-match-height`) and the grid's own gap (`--gap-pairs-grid`).
`tokens/opening.css` carries the castle: the
stone and the wood, the torchlight, the gold behind the doors, the sizes of
the gate and the names panel, and the one timeline the whole ceremony runs
on (`--duration-gates`).
`tokens/practice.css` carries the practice round: the board and its tiles,
the played tile's dashed edge, the lesson card and the ready line, the coach
band and its bulb, and the calm Deal's smaller crest
(`--deal-calm-sigil`, `--deal-calm-title-size`) and rules card — in both the
day and the hell look, so the practice is recognisably the same hall.

| Group | Tokens |
| --- | --- |
| Page background | `--page-background-image`, `--page-background-gradient`, `--page-background-color` |
| Surfaces | `--color-surface`, `--color-surface-raised`, `--color-border`, `--color-border-strong`, `--color-backdrop` |
| Text colour | `--color-text`, `--color-text-muted`, `--color-on-accent`, `--color-accent`, `--color-accent-hover`, `--color-negative`, `--color-positive`, `--color-placeholder` |
| States | `--color-secondary-hover`, `--color-focus`, `--color-input-bg`, `--color-media-bg`, `--color-transparent`, `--opacity-disabled` |
| Font families | `--font-sans`, `--font-display`, `--font-clue`, `--font-mono` **(added)** |
| Weight / leading | `--font-weight-regular`, `--font-weight-bold`, `--font-weight-black`, `--line-height-tight`, `--line-height-base`, `--letter-spacing-caps` |
| Type scale | `--font-size-prompt-long` **(added)**, `--font-size-category`, `--font-size-cell`, `--font-size-team-name`, `--font-size-team-score`, `--font-size-header`, `--font-size-header-value`, `--font-size-prompt`, `--font-size-prompt-media`, `--font-size-prompt-gallery`, `--font-size-answer`, `--font-size-answer-list`, `--font-size-image-number`, `--font-size-label`, `--font-size-button`, `--font-size-scoring-name`, `--font-size-scoring-score`, `--font-size-input`, `--font-size-screen-title` **(added)**, `--font-size-code` **(added)** |
| Spacing | `--space-1` … `--space-6`, `--space-page`, `--space-frame-block`, `--space-frame-inline`, `--gap-board`, `--gap-panel`, `--gap-question`, `--gap-gallery` |
| Adjusting a score | `--quick-adjust-columns`, `--gap-adjust` — both **added** |
| Save preview | `--preview-columns` **(added)** — how many team chips a save file's preview lays across, in `.save-dialog__teams`. |
| Controls | For scoring a question: `--verdict-min-width`, `--scoring-columns-parts`, `--count-value-width`, `--delta-width`, `--gap-verdict`, `--font-size-verdict`, `--color-positive-soft`, `--color-negative-soft` — all **added** |
| Revealed pairs | `--answer-max-width-pairs` (`none`: once revealed, the pairs run the full width of the clue area; before that the box keeps the standard `--answer-max-width`), `--pair-chrome-width`, `--pair-min-width-mixed`, `--pair-min-width-images`, `--pair-min-width-text`, `--pair-image-height`, `--pair-image-width`, `--gap-pairs`, `--gap-pair`, `--font-size-pair`, `--font-size-pair-arrow` — all **added** |
| Matching options | `--match-max-width`, `--match-label-width`, `--gap-match-row`, `--gap-match-column`, `--gap-match-label`, `--font-size-match` — all **added** |
| Dense gallery | `--gallery-columns-dense`, `--gallery-image-height-dense` — both **added** |
| Sizing & layout | `--board-columns`, `--board-rows`, `--board-category-min-height`, `--team-columns`, `--scoring-columns`, `--control-height`, `--control-height-small`, `--image-height`, `--image-aspect`, `--gallery-columns`, `--gallery-image-height`, `--gallery-aspect`, `--image-number-size`, `--audio-max-width`, `--prompt-max-width`, `--answer-max-width`, `--answer-min-height`, `--custom-input-min-width`, `--sheet-max-height`, `--answer-image-height` **(added)**, `--answer-list-column` / `--answer-list-column-long` **(Dec 27)**, `--screen-max-width` **(added)**, `--confirm-max-width` **(added)** |
| Borders & radius | `--border-width`, `--border-width-strong`, `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-xl`, `--radius-pill`, `--focus-ring-width`, `--focus-ring-offset` |
| Shadows | `--shadow-card`, `--shadow-overlay-bar`, `--shadow-sheet` |
| Motion | `--duration-fast`, `--duration-base`, `--easing` |
| Layers | `--z-overlay`, `--z-sheet` |

Two media queries also live in `tokens.css` and change **tokens only**:

- `prefers-reduced-motion: reduce` zeroes both durations.

`base.css` also switches animations **off** under that query —
`animation: none !important`, not a 1ms duration. The difference matters:

> Every one-shot in this theme defines its **start** inside the keyframes and
> **rests on its finished look**, which is a plain declaration outside them.
> Switch the animation off and the element lands on the finished look at
> once. Squeeze it to 1ms instead and, until it gets a frame to run in,
> `animation-fill-mode: both` pins the element to its *first* keyframe — the
> opposite. The Soul Chain's counter rendered blank that way.

So when you add an animation: **declare the resting style outside the
keyframes.** Do not reach the resting style with `fill-mode: forwards`.
- `max-width: 1100px` drops to 4 team columns, 2 scoring columns and 3 gallery
  columns. Above that — including the 1366 × 768 and 1920 × 1080 targets — the
  full 8-across layout is used.

The type scale is **not** fluid any more: every size is written in design
pixels against `--step` (see *One scale, two screen sizes*), so the whole
design shrinks as one piece and fills the screen without scrolling at either
target resolution. Seven image-height tokens still use `clamp()`; they are the
exception, not the rule.

---

## What was removed from the mockup

The mockup carried a preview harness, marked "delete" in three places. All
three are gone from the port:

1. the `.preview-switcher` nav element,
2. its CSS section (and the `--preview-*` / `--z-preview` tokens),
3. the `<script>` at the bottom that switched between preview states.

The demo scores and the hard-coded "used" cells in the mockup's markup are gone
too — real game state replaces them. The mockup's category names and point
values were kept as the seed dummy data.

## Where the result differs from the mockup

| Difference | Why |
| --- | --- |
| A "Reset game" button sits beside Dessert. | Required behaviour; the mockup has no control for it. It is deliberately quiet so the Final button still reads as the primary action. |
| Used cells are clickable (they restore the question) instead of `disabled`. | The brief asks for un-marking a mis-marked cell. They look identical — the `--used` skin applies either way, and `disabled` carries no styling in the mockup. |
| Dessert has a bet stage and an Offer stage before the clue. | Required behaviour. Both reuse existing markup — the scoring sheet in `data-mode="wager"`, and the Offer block — and both hide the clue through `data-stage`. |
| Dessert is settled from per-team counts, not by picking a winner or typing amounts. | Owner's decision: the clue is a list question, so the host enters how many titles each team got and the engine works out who won and who pays whom. The counts reuse the scoring sheet in `data-mode="counts"`; the result has its own `.dessert-results` block because it reveals one team at a time. |
| A "Reveal next" button steps through the Dessert results. | Owner's decision: the last round is read out lowest first, so the page turns teams over one at a time instead of showing the table at once. |
| Long clues and answers are set smaller than the mockup's. | The mockup's gallery assumed a one-line clue. A match-the-following clue adds a list of options and a list for an answer, which pushed the answer box off a 1366 x 768 screen. `data-prompt-length="long"` shrinks both, and `--gallery-image-height` dropped from 27vh to 24vh. |
| Clue text honours `\n`. | `white-space: pre-line` on the prompt, so a match-the-following clue can put its options on their own line. |
| The image frame is sometimes an `<img>`, not a `<div>` placeholder. | The mockup only ever showed placeholders. The same class is used, so dashed-placeholder styling still applies to anything that is not a picture. |
| A Midnight Auction overlay appears in the `midnight` phase. | Required behaviour. It is driven by the phase, not by a button, so it cannot be skipped by accident; **Close auction** is what ends it. |
| A signing stage sits in front of every unplayed question. | Required behaviour (Deal with the Devil). The clue is not rendered at all while it is up, rather than hidden with CSS, so a missing rule can never leak the question. |
| Error, loading and confirmation screens exist. | The mockup has no such state. They are built from the same tokens and follow the same BEM naming. |
