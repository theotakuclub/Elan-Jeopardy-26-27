# CLAUDE.md: Jeopardy Website

## Project
A locally hosted Jeopardy game: 10 categories × 5 questions, a Final Jeopardy round, and 8 teams with manually controlled scores. The visual design will be added later by the owner.

## Non-negotiable rules
1. **Two-layer separation.** `src/engine/` holds pure logic and must never import React or CSS. `src/components/` renders unstyled structure only. All visual design lives in `src/theme/`. Never add inline styles, hard-coded colors, fonts, or visual decisions to components.
2. **Never install anything without asking.** List what you want to install and why, wait for a clear yes, then install it yourself. Do not ask me to run installs manually.
3. **Questions are data, not code.** All content lives in `public/data/*.json` and `public/media/`. Never hard-code question content in components or the engine.
4. **Schema is the contract.** If you change the question shape, update all of these in the same change: the Zod schema, `schema/category.schema.json`, `docs/SCHEMA.md`, the dummy data, and the README.
5. **All state changes go through named reducer actions.** No ad-hoc state mutation from components.
6. **The host decides every outcome; the engine only does the arithmetic.** Never score a team on its own. The host says who was right, who was wrong, how many matches a team got, or which parts it answered, and the engine turns that into points using the question's own `value`. Dessert is the same: the host enters each team's bet and, once the lists are checked, how many titles each team got; the engine works out who won and moves the points between the teams. Nothing is applied until the host presses Submit, and submitting a question again replaces its previous result rather than paying twice.
7.  **The design kit is the design reference.** `design/screens/*.jpg` are the
    pictures to match, `design/source/*.dc.html` the exact markup and CSS they
    came from (reference only, never imported), and `docs/design/` holds the
    brief (`DESIGN_BUILD_GUIDE.md`), the screen list (`SCREEN_INDEX.md`), the
    keyframes (`ANIMATIONS.md`), the build plan (`PLAN.md`) and the running
    `BUILD_LOG.md`. The old `docs/reference/Jeopardy mockup.html` is history,
    not the target. All visual changes still go inside `src/theme/` only.
8.  **Offline on game night.** No Google Fonts, no CDN, no network request of
    any kind at runtime. Fonts and theme media are bundled from `src/theme/`,
    content media from `public/media/`.

## Working style
- Keep things simple. Prefer the smallest change that works, and make it easy to extend later.
- Explain a plan in 3-5 lines before making any multi-file change.
- Run the tests and `npm run build` before declaring work finished.
- Keep the README and docs accurate whenever behavior changes.
- When something is ambiguous, ask one focused question instead of guessing.
- The game is themed "Gala of the Grotesque" and these features ARE requested and will be added step by step: game phases (Appetizers tiles 1–25, a Midnight Auction, Main Course tiles 26–50, Dessert = Final Jeopardy), Deal with the Devil contracts, a Midnight Auction selling 6 curios, curio effects, and a reworked Final Jeopardy. Build only the step I ask for in each prompt. Still do not add timers, sound effects, buzz-order tracking or anything else not asked for.

## Commands
- `npm run dev`: local dev server
- `npm run build` / `npm run preview`: production build and local preview
- `npm test`: engine unit tests

