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
