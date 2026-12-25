# Theming

Every visual decision lives in `src/theme/`. Nothing else in the app contains a
colour, a font, a size or an inline style. You can replace the whole folder and
re-skin the site without touching `src/engine/` or `src/components/`.

```
src/theme/
  tokens.css     every design decision: the palette, the six looks, the type
                 scale, spacing, radii, shadows, motion, layers
  fonts/         Cinzel, EB Garamond and Inter as .woff2, with their licences
                 and the @font-face rules. Bundled, never fetched: the site
                 runs with the network off on game night.
  base.css       STRUCTURE only: grid, flex, positioning, overflow, and what
                 is shown for a given state
  parts/         the pieces every screen shares — buttons.css, dialogs.css
  skin.css       the FIRST build's look, shrinking. Screens move off it one
                 milestone at a time; it goes when the last one has.
```

`src/main.tsx` imports them in that order, with `parts/` **after** `skin.css`
so a redrawn part wins over the rule it replaces.

Everything but `tokens.css` reads `var(--…)` and nothing else. A raw hex code
or a pixel value outside `tokens.css` is a bug.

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
| `.app` | The page shell: board, actions row, team bar. |
| `.app__actions` **(added)** | Row holding the Dessert and Reset buttons. The mockup had the Final button alone; the reset control needed a home. |
| `.final-button` | The big Dessert button. |
| `.reset-button` **(added)** | The board's quiet controls: the autosave buttons and "Reset game". Styled so they never compete with Dessert. |
| `.save-status` **(added)** | Which file the game is autosaving to. Carries `data-state`. |

### Board

| Class | Element |
| --- | --- |
| `.board` | The 10 × 5 grid. Markup is grouped per category (header, then its five cells) because the grid flows by column. |
| `.board__category` | A category header. |
| `.board__cell` | One clickable point value. |
| `.board__cell--used` | Modifier on a used cell, alongside `data-used="true"`. |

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
| `.question-view__answer-image` **(added)** | Optional picture beside a revealed answer (`answer.image` in the schema). |
| `.question-view__pairs` **(added)** | A matching question's revealed answer, as the pairs themselves. Carries `data-kind`. |
| `.question-view__pair` **(added)** | One pair: left side, arrow, right side. |
| `.question-view__pair-side` **(added)** | One side of a pair. Carries `data-kind`. |
| `.question-view__pair-label` **(added)** | That side's `1` / `D`. |
| `.question-view__pair-image` **(added)** | That side's picture. |
| `.question-view__pair-text` **(added)** | That side's phrase. |
| `.question-view__pair-arrow` **(added)** | The arrow between the two sides. |

### Dessert overlay

Six steps at the jester's table, one `data-stage` each: `wager`, `offer`,
`clue`, `jester`, `counts`, `results`. Mirrors the question overlay for
`.final-view`, `.final-view__header`, `__close`, `__heading`, `__label`,
`__category`, `__actions`, `__award-button`, `__done`, `__body`, `__answer`,
`__reveal-button`, `__answer-label`, `__answer-text`.

| Class | Element |
| --- | --- |
| `.final-view__steps`, `__step`, `__step-button` **(added, UNSKINNED)** | The step bar across the top. `__step` carries `data-state`; `__steps` carries `data-step` with the step the host is on. A step ahead is a `disabled` button, because the bar only walks backwards. |
| `.final-view__undo` **(added, UNSKINNED)** | Undo, top right of every step. Carries `data-undo`. |
| `.final-view__footer` **(added, UNSKINNED)** | The row of actions along the bottom: Edit bets, the step's own forward button, Settle, Home. |
| `.final-view__advance` **(added, UNSKINNED)** | The forward button, which says where it goes: "Time is up · the jester's hand" on the clue, "Count the anime" on the jester's hand. Only one is ever on screen. |
| `.final-view__prompts`, `__prompt-card`, `__prompt-letter`, `__prompt-label`, `__prompt-text` **(added, UNSKINNED)** | The three cards the jester deals, shown on `clue` alone. `__prompts` carries `data-count` and each card `data-card` (`A`, `B`, `C`), so the suits can differ. |
| `.final-view__pot`, `__pot-label`, `__pot-amount` **(added, UNSKINNED)** | Every standing team's bet added up, beside the cards. |
| `.final-view__rules`, `__rule` **(added, UNSKINNED)** | The three reminders along the bottom of the clue: romaji or English, sequels count once, the jester's list costs 1. |
| `.final-view__wager-button` **(added)** | "Enter bets" / "Edit bets". |
| `.final-view__wager-notice` **(added)** | The message shown while the bets are still being collected, in place of the clue. Shown on the bet stage alone. |
| `.final-view__match`, `__match-group`, `__match-item`, `__match-label`, `__match-text` **(added)** | As the question overlay's, for a Dessert matching clue. Hidden during the bet and Offer stages along with the clue. |
| `.final-view__pairs`, `__pair`, `__pair-side`, `__pair-label`, `__pair-image`, `__pair-text`, `__pair-arrow` **(added)** | As the question overlay's. |
| `.final-view__award-button` | Reused for "Settle the table" / "Settled". Dessert is settled from the counts, so the button runs the settlement rather than opening a sheet. Shown on the counts and reveal steps, and disabled until every standing team has a count. |

### The jester's hand

Shown inside the Dessert overlay on `data-stage="jester"`: the sealed list,
opened. Its content is `final.json`'s `obviousList`, never hard-coded.

| Class | Element |
| --- | --- |
| `.jester-hand`, `__title`, `__lead` **(added, UNSKINNED)** | The step and its two lines of copy. |
| `.jester-hand__cards`, `__card`, `__number`, `__name`, `__cost` **(added, UNSKINNED)** | One card per title, numbered, each showing the −1 it costs. `__cards` carries `data-count`, so a list of six and a list of twenty can be laid out differently. |
| `.jester-hand__rule`, `__rule-label` **(added, UNSKINNED)** | The line along the bottom restating what the list does. |
| `.jester-hand__count` **(added, UNSKINNED)** | **Count the anime →**, on to the counts. |

### The jester's Offer

Shown inside the Dessert overlay on `data-stage="offer"`. One row per team; the
bottom three (ties included) are the ones that may fold.

| Class | Element |
| --- | --- |
| `.offer` **(added)** | The Offer block. |
| `.offer__lead` **(added)** | The line explaining who is being offered a way out. |
| `.offer__teams` / `__team` **(added)** | The list, and one team in it. The row carries `data-offer-eligible` and `data-folded`. |
| `.offer__name` / `__score` / `__bet` **(added)** | The team's name, its score (carrying `data-negative`) and what it bet. |
| `.offer__state` **(added)** | The fold toggle for an eligible team, or the word standing in for it. |
| `.offer__footer` / `__summary` / `__close` **(added)** | How many have folded, and **Close the Offer**. |

### Dessert results

Shown inside the Dessert overlay on `data-stage="results"`, after Apply.

| Class | Element |
| --- | --- |
| `.dessert-results` **(added)** | The results block. Carries `data-revealed`: the number face up, or `all`. |
| `.dessert-results__lead` **(added)** | The line above the list. |
| `.dessert-results__list` / `__row` **(added)** | The standing teams, lowest count first. A row carries `data-revealed` (`true` / `false`) and, once it is face up and has won, `data-winner`. A row that is not face up shows `—` and `? titles` in place of its name and count. |
| `.dessert-results__name` / `__count` / `__bet` / `__score` **(added)** | The team, its count, its bet and the score it ends on. |
| `.dessert-results__delta` **(added)** | What the settlement moved for that team. Carries `data-negative`. Only shown once every team is face up. |
| `.dessert-results__verdict` **(added)** | The closing line, once every team is out: who takes it, or who shares it. |
| `.dessert-results__folded` **(added)** | The folded teams, listed apart: they took the Offer and are untouched. |
| `.dessert-results__next` **(added)** | **Reveal next**: turns one more team over. |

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

### Teams

| Class | Element |
| --- | --- |
| `.team-bar` | The bottom bar. |
| `.team-card` | One team. |
| `.team-card__name` | Editable name input. |
| `.team-card__score` | The score, and the way in to adjusting it by hand. A `<button>` rather than the mockup's `<span>`, styled to read as the same plain text. Carries `data-negative`. |

### Added screens

None of these exist in the mockup; they are built from the same tokens.

| Class | Element |
| --- | --- |
| `.confirm-dialog`, `__sheet`, `__title`, `__text`, `__actions`, `__cancel`, `__confirm` | The "Reset the game?" confirmation, the adjust-a-score box and the "that save could not be loaded" message. `__confirm` carries `data-adjust` on the adjust box, where the action is not destructive and so reads as the accent rather than the warning colour. |
| `.confirm-dialog__choice`, `__choice-input`, `__choice-label` **(added, UNSKINNED)** | One tick box inside a confirmation, for a choice made with it. Only the Reset confirmation has one today: *Start again from the castle gate*. The `<label>` wraps both, so the whole row is clickable. |
| `.confirm-dialog__aside` **(added, UNSKINNED)** | One more thing the host can do in a confirmation instead of confirming, which does not close it. Today that is **Download a backup**, offered before a reset. It sits in `__actions` beside Cancel, and should read as the quietest thing there. |
| `.adjust__quick`, `__quick-button`, `__input`, `__error`, `__score` **(added)** | Correcting one team's score by hand. `__quick-button` and `__score` carry `data-negative`; `__input` carries `data-invalid`. |
| `.error-screen`, `__inner`, `__title`, `__intro`, `__list`, `__item`, `__file`, `__field`, `__problem`, `__hint` | Shown instead of the board when a JSON file is missing or malformed. |
| `.loading-screen` | Shown while the data is being fetched. |
| `.signing`, `__lead`, `__teams`, `__team`, `__name`, `__score`, `__state`, `__footer`, `__summary`, `__show` **(added, UNSKINNED)** | The Deal with the Devil signing stage, shown in place of the clue. `__team` carries `data-signed` and `data-contracts-left`, `__score` carries `data-negative`. **No skin has been written for these yet** — they are structure awaiting a design pass. |
| `.team-card__contracts` **(added, UNSKINNED)** | How many contracts the team has left, in words. |
| `.auction`, `__sheet`, `__header`, `__title`, `__position`, `__lot`, `__image`, `__name`, `__effect`, `__flavour`, `__bid`, `__bid-value`, `__sold`, `__sold-line`, `__undo`, `__record`, `__lead`, `__teams`, `__team`, `__team-name`, `__team-score`, `__team-note`, `__price`, `__price-label`, `__price-input`, `__problem`, `__actions`, `__no-sale`, `__sell`, `__footer`, `__prev`, `__next`, `__close` **(added, UNSKINNED)** | The Midnight Auction. The root carries `data-sold`; `__team` carries `data-selected` and `data-curio`; `__price-input` and `__problem` carry `data-invalid`. **No skin yet.** |
| `.dance-view`, `__pair`, `__step-count`, `__undo`, `__steps`, `__pip`, `__pip-mark`, `__pip-label`, `__scoring`, `__lead`, `__verdicts`, `__verdict`, `__verdict-note`, `__preview`, `__delta`, `__submit`, `__next`, `__applied` **(added, UNSKINNED)** | The Last Dance, four questions deep. It reuses `.question-view`'s markup and classes, so it inherits that skin; these add the pair of names, the "Question 2 of 4" line, the Undo button, the four-step indicator, the two-way verdict with its "on to question 3" note, the preview of what awarding would do, the line saying what it did, and the button on to the next step. `__verdict` carries `data-verdict` and `data-selected`, `__scoring` carries `data-awarded` and `data-picked`, `__delta` carries `data-negative`, `__pip` carries `data-state`. |
| `.dance-view__end`, `__end-where`, `__end-title`, `__end-text`, `__end-teams`, `__end-team`, `__end-name`, `__end-score`, `__end-total`, `__end-note`, `__end-back` **(added, UNSKINNED)** | How a dance finishes: *The music stops* after a wrong answer, *The final bow* after all four. Shows each partner's score before and after and what the dance paid. The root carries `data-dance-end`, so the two endings can look as different as they read. |
| `.team-card__curio-unuse` is absent entirely for a curio that can never be called back (the Soul Chain), and present-but-disabled for one that is merely too late to undo. | |
| `.team-card__curio-lost` **(added, UNSKINNED)** | "Lost at Dessert", on a curio that was never used. |
| `.team-card__curio`, `__curio-name`, `__curio-use`, `__curio-unuse`, `__curio-note` **(added, UNSKINNED)** | The curio a team bought, the buttons that aim it and call it back, and a line saying what it is doing. The Life Orb shows no buttons: it is always on. |
| `.target__teams`, `__team`, `__name`, `__score` **(added, UNSKINNED)** | Choosing who the Poisoned Chalice is aimed at. Sits inside `.confirm-dialog__sheet`, so it inherits that skin. `__team` carries `data-selected`. |
| `.scoring-panel__effects`, `__effect` **(added, UNSKINNED)** | Which curios touched a team's award on this question. `__effect` carries `data-effect`. Replaces the earlier `__contract` marker. |

---

## Data attributes

These are the state hooks. The components set them; the theme decides what they
look like. **If you drop one from your CSS, that state stops being visible.**

| Attribute | On | Values | Meaning |
| --- | --- | --- | --- |
| `data-type` | `.question-view` | `text`, `image`, `audio`, `image_audio` | Decides which media blocks are displayed. The components always render whatever media exists; **this attribute is what hides the rest.** |
| `data-used` | `.board__cell` | `"true"` or absent | The question has been played. Also on `.final-button`. |
| `data-revealed` | `.question-view__answer`, `.final-view__answer`, and **(added)** the `.question-view` / `.final-view` root | `"true"` / `"false"` | `false` shows only the reveal button; `true` shows the answer. It is on the root as well so the clue can step aside when the answer takes its place. |
| `data-negative` | `.team-card__score`, `.scoring-panel__score` | `"true"` or absent | The score is below zero. |
| `data-awarded` | `.question-view__award-button`, `.final-view__award-button` | `"true"` / `"false"` | Points have been submitted for this question. |
| `data-look` **(added)** | `.app-root`, and any screen with a look of its own | `day`, `night`, `hell`, `velvet`, `ballroom`, `felt`, `castle` | Which palette is in force. The app root maps the phase to day or night; `QuestionView` carries `hell` at the signing stage, `AuctionView` `velvet`, `DanceView` `ballroom`, `FinalView` `felt`. **This is the one attribute the whole colour system hangs on** — drop it and everything falls back to day. |
| `data-stage` **(added)** | `.question-view` | `signing`, `clue` | `signing` is the Deal with the Devil stage: the component renders the signing panel **instead of** the clue, so the question cannot leak even with no CSS. The attribute is there so the theme can dress the stage differently. |
| `data-stage` **(added)** | `.dance-view` | `clue`, `over` | `over` is a dance that has finished, one way or the other: the component shows `.dance-view__end` and the theme hides the clue behind it. |
| `data-stage` **(added)** | `.final-view` | `wager`, `offer`, `clue`, `jester`, `counts`, `results` | Which of the six steps is showing. `wager` and `offer` both hide the clue and answer; `wager` alone shows `.final-view__wager-notice`. Each of `offer`, `jester`, `counts` and `results` renders its own panel in place of the cards, and `clue` renders the three prompt cards and the pot. |
| `data-mode` **(added)** | `.scoring-panel` | `binary`, `count`, `parts`, `wager`, `counts` | Which job the sheet is doing. The first three are how a board question is scored (all-or-nothing, how-many-correct, tick-the-parts); `parts` widens the rows to `--scoring-columns-parts`. `wager` is Dessert's bet sheet and `counts` its how-many-titles sheet, which accepts negative numbers. |
| `data-checked` **(added)** | `.confirm-dialog__choice` | `"true"` or absent | The tick box is ticked. On the `<label>`, so the whole row can show it rather than only the box. |
| `data-undo` **(added)** | `.dance-view__undo` | `"true"` | The Undo button. It is `disabled` when there is nothing to undo, and its label grows to "Undo: &lt;what&gt;" when there is — so it wants a width that can take a sentence, or an ellipsis. Undo is drawn on the curio screens and the Dessert steps, never in the board header. |
| `data-state` **(added)** | `.save-status` | `saved`, `writing`, `error`, `paused`, `unsupported` | How the autosave is doing. `saved` is the positive colour and `error` the negative one; the rest read as muted text, so the host only notices it when something is wrong. |
| `data-verdict` **(added)** | `.scoring-panel__verdict-button` | `right`, `wrong` | Which way the button scores. Picked, `right` takes the positive colour and `wrong` the negative one. |
| `data-selected` **(added)** | `.scoring-panel__row` | `"true"` or absent | A team the host has decided something about. Also on `__verdict-button` and `__part` for the picked ones. |
| `data-offer-eligible` **(added)** | `.offer__team` | `"true"` or absent | This team is low enough to be offered a way out. |
| `data-folded` **(added)** | `.offer__team` | `"true"` or absent | This team took the Offer. |
| `data-revealed` **(added)** | `.dessert-results` | a number, or `all` | How many teams have been turned over. `0` is every row still hidden; `all` means the settlement is on screen. Each `.dessert-results__row` carries its own `true` / `false`. |
| `data-winner` **(added)** | `.dessert-results__row` | `"true"` or absent | This team won the Gala. Ties mark more than one row. |
| `data-image-count` **(added)** | `.question-view__media` | the number of pictures | Eight or more switch the gallery to denser columns and shorter pictures, so two rows still fit one screen. |
| `data-groups` **(added)** | `.question-view__match`, `.final-view__match` | `1`, `2` | How many labelled groups of options. **`2` lays them out as two columns** (both halves are text); **`1` lays the group out as a wrapping row** under the numbered picture gallery. |
| `data-answer` **(added)** | `.question-view`, `.final-view` | `pairs` or absent | This question answers by lining up pairs. Together with `data-revealed="true"` it hides the clue gallery and the option list, which hold the same pictures. |
| `data-kind` **(added)** | `.question-view__pairs`, `.final-view__pairs` | `images`, `mixed`, `text` | What the pairs are made of. Each wants a different column width: two pictures, a picture against a phrase, or two phrases. |
| `data-kind` **(added)** | `.question-view__pair-side`, `.final-view__pair-side` | `image`, `text` | What this side of the pair shows. |
| `data-labels` **(added)** | `.question-view__match-group`, `.final-view__match-group` | `numeric`, `alpha` | How that group is labelled. No styling is attached by default; it is there as a hook. |
| `data-prompt-length` **(added)** | `.question-view`, `.final-view` | `short`, `long` | Whether the clue is longer than `LONG_PROMPT_CHARS` (120). A match-the-following clue carries a list of options and a list for an answer; `long` sets both smaller so the answer box still fits one screen. The component reports the fact; the theme decides the size. |
| `data-signed` **(added)** | `.scoring-panel__row`, `.signing__team` | `"true"` or absent | This team signed a contract on this question, so its award doubles. |
| `data-contracts-left` **(added)** | `.team-card`, `.signing__team` | `0`, `1`, `2` | How many contracts the team has left. `0` is the hook for showing a team as spent. |
| `data-curio` **(added)** | `.team-card`, `.auction__team` | a curio id, or absent | The curio this team holds. |
| `data-curio-used` **(added)** | `.team-card` | `"true"` / `"false"` | Whether the held curio has been spent. |
| `data-effects` **(added)** | `.scoring-panel__row` | space-separated: `contract`, `life-orb`, `chalice`, `saturn` | Which effects changed this team's award. Several can apply at once, so this is a list, not one value. |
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
| `data-sold` **(added)** | `.auction` | `"true"` / `"false"` | Whether the lot on screen has gone. |
| `data-invalid` **(added)** | `.scoring-panel__custom-input`, `.scoring-panel__summary` | `"true"` or absent | The typed amount could not be read. Nothing is submitted while this is set. |

---

## Token table

Everything in `tokens.css`, grouped as the mockup grouped it.

| Group | Tokens |
| --- | --- |
| Page background | `--page-background-image`, `--page-background-gradient`, `--page-background-color` |
| Surfaces | `--color-surface`, `--color-surface-raised`, `--color-board-frame`, `--color-border`, `--color-border-strong`, `--color-backdrop` |
| Board colour | `--color-category`, `--color-cell`, `--color-cell-hover`, `--color-cell-text`, `--color-cell-used`, `--color-cell-used-text` |
| Text colour | `--color-text`, `--color-text-muted`, `--color-on-accent`, `--color-accent`, `--color-accent-hover`, `--color-negative`, `--color-positive`, `--color-placeholder` |
| States | `--color-secondary-hover`, `--color-focus`, `--color-focus-on-accent`, `--color-input-bg`, `--color-media-bg`, `--color-transparent`, `--opacity-disabled` |
| Font families | `--font-sans`, `--font-display`, `--font-clue`, `--font-mono` **(added)** |
| Weight / leading | `--font-weight-regular`, `--font-weight-bold`, `--font-weight-black`, `--line-height-tight`, `--line-height-base`, `--letter-spacing-caps` |
| Type scale | `--font-size-prompt-long` **(added)**, `--font-size-category`, `--font-size-cell`, `--font-size-final-button`, `--font-size-team-name`, `--font-size-team-score`, `--font-size-header`, `--font-size-header-value`, `--font-size-prompt`, `--font-size-prompt-media`, `--font-size-prompt-gallery`, `--font-size-answer`, `--font-size-answer-list`, `--font-size-image-number`, `--font-size-label`, `--font-size-button`, `--font-size-scoring-name`, `--font-size-scoring-score`, `--font-size-input`, `--font-size-screen-title` **(added)**, `--font-size-code` **(added)** |
| Spacing | `--space-1` … `--space-6`, `--space-page`, `--space-frame-block`, `--space-frame-inline`, `--space-board-frame`, `--gap-board`, `--gap-panel`, `--gap-question`, `--gap-gallery` |
| Adjusting a score | `--quick-adjust-columns`, `--gap-adjust` — both **added** |
| Controls | `--radio-size`, and for scoring a question `--verdict-min-width`, `--scoring-columns-parts`, `--count-value-width`, `--delta-width`, `--gap-verdict`, `--font-size-verdict`, `--color-positive-soft`, `--color-negative-soft` — all **added** |
| Revealed pairs | `--answer-max-width-pairs` (`none`: once revealed, the pairs run the full width of the clue area; before that the box keeps the standard `--answer-max-width`), `--pair-chrome-width`, `--pair-min-width-mixed`, `--pair-min-width-images`, `--pair-min-width-text`, `--pair-image-height`, `--pair-image-width`, `--gap-pairs`, `--gap-pair`, `--font-size-pair`, `--font-size-pair-arrow` — all **added** |
| Matching options | `--match-max-width`, `--match-label-width`, `--gap-match-row`, `--gap-match-column`, `--gap-match-label`, `--font-size-match` — all **added** |
| Dense gallery | `--gallery-columns-dense`, `--gallery-image-height-dense` — both **added** |
| Sizing & layout | `--board-columns`, `--board-rows`, `--board-category-min-height`, `--team-columns`, `--scoring-columns`, `--control-height`, `--control-height-small`, `--final-button-height`, `--image-height`, `--image-aspect`, `--gallery-columns`, `--gallery-image-height`, `--gallery-aspect`, `--image-number-size`, `--audio-max-width`, `--prompt-max-width`, `--answer-max-width`, `--answer-min-height`, `--custom-input-min-width`, `--sheet-max-height`, `--answer-image-height` **(added)**, `--screen-max-width` **(added)**, `--confirm-max-width` **(added)** |
| Borders & radius | `--border-width`, `--border-width-strong`, `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-xl`, `--radius-pill`, `--focus-ring-width`, `--focus-ring-offset` |
| Shadows | `--shadow-board`, `--shadow-cell`, `--shadow-text-cell`, `--shadow-card`, `--shadow-overlay-bar`, `--shadow-sheet` |
| Motion | `--duration-fast`, `--duration-base`, `--easing` |
| Layers | `--z-overlay`, `--z-sheet` |

Two media queries also live in `tokens.css` and change **tokens only**:

- `prefers-reduced-motion: reduce` zeroes both durations.
- `max-width: 1100px` drops to 4 team columns, 2 scoring columns and 3 gallery
  columns. Above that — including the 1366 × 768 and 1920 × 1080 targets — the
  full 8-across layout is used.

The type scale is fluid (`clamp()` against both `vw` and `vh`), so the board
fills the screen without scrolling at either target resolution.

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
