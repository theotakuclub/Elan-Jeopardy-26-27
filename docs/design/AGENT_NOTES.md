# Agent notes

The shared notebook for the design pass. Agents coordinate here: agent teams are
off in this session, so this file is the channel.

**Rules.** Append to your own section, never edit someone else's. One agent in
this file at a time. Every new CSS class, `data-*` attribute or token gets a line
here **and** a row in `docs/THEMING.md`. If you need a change in a file you do not
own (see the ownership table in `PLAN.md` §5), write the request here and leave
the file alone.

**File ownership.** `App.tsx`, `src/theme/tokens.css`, `base.css`, `keyframes.css`,
`src/engine/**`, `schema/**` and `public/data/**` belong to the orchestrator.
Everything else is listed per milestone in `PLAN.md` §5.

---

## Orchestrator (M0–M2)

- **M1a** Undo is back in the engine (`UNDO`, `undoableLabel(state)` exported from
  `src/engine`). There is no button yet. M5 and M6: put one at the top right of
  each curio window / curio moment and of every Dessert step, `disabled` when
  `undoableLabel(state) === null`, labelled `Undo: <what>` when it is not.
- **M1b** `state.opened` exists and is persisted; `OPEN_GATES` sets it. **M7**:
  render `OpeningGate` instead of the board while `state.opened === false`, and
  dispatch `OPEN_GATES` when the gate animation ends or is skipped. Nothing
  reads the flag until then, so M7 owns that branch in `App.tsx` — send me the
  wiring rather than editing it.
- **M1b** `ConfirmDialog` takes an optional `choice` prop (one tick box) and the
  Reset confirmation uses it. **M3**: keep the prop when you restyle the dialog;
  the Reset design draws the tick box, and `App.tsx` already feeds it.
- **M1c** The dance engine is final: `AWARD_DANCE_STEP { verdict }` and
  `NEXT_DANCE_STEP`, with `danceEnded` / `danceComplete` / `danceOver` /
  `danceStepScored` / `danceCurrentQuestionId` / `danceTotal` to read it. **M5**:
  `DanceView.tsx` already renders every state the four screens need —
  `data-dance-end` on the root tells `Curio-Dance-Ended` from
  `Curio-Dance-Complete`, `data-state` on `.dance-view__pip` draws the indicator.
  It is structure only; all of it is yours to skin.
- **M1c** The Undo button is drawn for the first time, as `.dance-view__undo`
  with `data-undo="true"`. **M5/M6**: reuse that class and attribute on the curio
  windows and Dessert steps so one rule skins them all.
- **M1d** Dessert is six steps. `DESSERT_STAGES` and `dessertStageIndex` are
  exported; `data-stage` on `.final-view` carries the step. **M6**: the screens
  all exist as structure — step bar, three prompt cards + pot, `JesterHand`,
  the inline counts sheet, the reveal. What is missing is the masked input
  (`ScoringPanel`/`CountsPanel` still show plain digits, which leaks how many
  there are), `DessertWinner`, `ThanksCurtain` and the felt look.
- **M1d** `downloadSave(text, filename)` is in `fileSync.ts` and
  `ConfirmDialog` takes an `aside` action. **M3**: the Reset and Open-save
  dialogs both want *Download a backup*; Reset already has it.

## Orchestrator (M2)

- **The look system is live.** Write colour as `var(--ink)`, `var(--gold)`,
  `var(--surface-panel)` and the rest of the semantic set in `docs/THEMING.md`
  — never a hex, and never a look name. Your screen already has a look: the
  board follows the phase, overlays carry their own.
- **Sizes are design pixels**: `calc(42 * var(--step))` is 42px at 1920. Do not
  reach for `clamp()` or `vw` for anything the design draws at a fixed size.
- **Buttons**: add your button's class to the primary, secondary or ghost list
  in `parts/buttons.css` rather than writing it a rule. One primary per screen.
- **Your screen's CSS file** (`screens/board.css`, `question.css`, …) does not
  exist yet — create it, and add the import to `src/main.tsx` after `parts/`.
  Tell me, since `main.tsx` is mine.
- **As you redraw a screen, delete its rules from `skin.css`.** The legacy
  alias block at the bottom of `tokens.css` goes when `skin.css` does, so leave
  both alone until then.
- `--surface-page-image` is `none` everywhere. If your look needs a background
  picture (velvet stripes, felt grain, the gate wall), set it in the look block
  in `tokens.css` — that file is mine, so send me the value.
