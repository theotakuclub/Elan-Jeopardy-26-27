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
