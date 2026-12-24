# Gala of the Grotesque: design build guide

This is the full brief for skinning the Elan Jeopardy website ("Gala of the Grotesque") to match the finished design, and for the handful of small features the design added. The game logic is done (full test suite, a full-game test, Undo). This job is mostly the **design pass** (step 9 in the build progress), plus the new behaviours listed in section 6.

Read this whole file before planning. Then read `SCREEN_INDEX.md`, open the screenshots, and read the source of any screen you are about to build.

---

## 0. What is in this kit

The kit's `repo/` folder is copied into the root of the repo as is, so the paths below are repo paths.

```
docs/design/
  DESIGN_BUILD_GUIDE.md      this file
  SCREEN_INDEX.md            every screen: name, purpose, picture, animation strip
  ANIMATIONS.md              every animation and keyframe, per screen, pulled from the source
design/
  screens/<Name>.jpg         1920×1080 render of each screen (end state)
  screens/<Name>--frames.jpg 6 frames of the animation, start → end (left→right, top→bottom)
  source/<Name>.dc.html      exact markup + CSS of each screen (read it for values)
  source/canvas.json         how the screens were grouped on the design canvas
  tools/gen_gate_tex.py      the script that generated the stone wall and oak doors (Python, numpy, Pillow)
  assets/
    fonts/                   Cinzel, EB Garamond, Inter as local woff2 + fonts.css + OFL licences
    curios/                  the six curio pictures (Tanish's originals)
    contracts/               contract-scroll.png, contract-burned.png (the miniature scrolls)
    fire/                    fire.webm, fire.mp4, fire-still.png (Deal with the Devil + torches)
    gate/                    gate-wall.webp (arch opening is transparent), gate-door-left.webp, gate-door-right.webp
    examples/                pictures used only as example content in the mockups (not site assets)
```

`design/` is reference material and the master copy of the assets. The site must not load anything from `design/` at runtime: copy what it needs into `src/theme/` or `public/media/` (see the plan).

About the `.dc.html` source files: they come from a design canvas. Each one is plain HTML with **inline styles** and a small `renderVals()` script that fills in example data (`{{team.name}}`, `sc-for`, `sc-if` are the canvas's template syntax). They are a **reference for values**, not code to copy. The repo's house rule is no inline styles in components: translate every value into classes and tokens in `src/theme/`.

The example numbers in the designs (scores, bets, team names like "The Gluttons") are made up to show states. Real values always come from the engine.

---

## 1. House rules that still apply (from claude.md)

1. Two layers. `src/engine/` is pure logic, `src/components/` is unstyled structure, **all visuals live in `src/theme/`** (`tokens.css`, `base.css`, `skin.css`, and new files you add there). No inline styles or hard-coded colours in components. Components expose state through class names and `data-*` attributes; the theme styles those.
2. **Never install packages without asking Tanish first.** That includes animation libraries, font packages and test tools (Playwright etc). Everything in this design can be done with CSS animations, transitions and the Web Animations API. The fonts are already provided as files.
3. Questions are data (`public/data`, `public/media`). Never hard-code question content. This includes the Last Dance questions and the jester's obvious list.
4. Schema is a contract: any data shape change updates the Zod schema, `schema/*.schema.json`, `docs/SCHEMA.md`, the dummy data and README together.
5. Every state change is a named reducer action, with tests.
6. The host decides every outcome; nothing applies until the host confirms. Re-submitting replaces, never pays twice.
7. No unrequested features: **no timers, buzzers or sounds**. (The design has no on-screen timer anywhere, including the 90-second Dessert clue. Leave it out.)
8. Run tests and `npm run build` before declaring any step done.
9. The site must work **offline** on game night: no Google Fonts, no CDN, no network calls.

`docs/reference/Jeopardy mockup.html` was the old design reference. This kit replaces it: the kit's `docs/design/` and `design/` folders are now in the repo; update `claude.md` rule 7 to point at `docs/design/`.

---

## 2. The look, phase by phase

The app root already carries `data-phase` (`appetizers | midnight | main | dessert`). Use it to switch themes. Some screens have their own look regardless of phase (Deal with the Devil, the Auction, Dessert, the Opening). The six looks:

| Look | Used for | Background | Accent | Text |
|---|---|---|---|---|
| **Day (gold + ivory)** | Appetizers board, questions, answers, scoring, dialogs before midnight | `#f4ebd9` page, `#fdf9ef` bars, `#fffaf0` panels | gold `#c39a36 → #a77c1c → #8a6210` gradient, values `#9c7419`, labels `#8a6a1c` | `#3b2f1c`, muted `#7a6540` |
| **Night (wine + gold)** | Main course board, questions, answers, scoring, dialogs after the auction | `#120b0b` page, `#170d0d` bars, `#1f1011` panels | gold `#e3c06a → #d9b45e → #a77c22`, values `#d9b45e`, highlight `#efcd74` | `#f1e6cf`, muted `#b8a08f` (boosted, see below) |
| **Hell** | Deal with the Devil, identical in both phases | near-black red, fire video along the bottom | ember orange/red, blood-red signed state | ivory |
| **Velvet** | Midnight Auction, curtains, curio screens, Midnight Strikes | deep red velvet curtain stripes `#2a0a10 → #0c0306` | gold | ivory `#fcf5e6` |
| **Felt** | Dessert ("the Jester's card table") | green felt `#0f3a2c` with SVG grain | gold `#e3c06a`, ivory cards `#f3ead6`, red `#b3202c` | ivory |
| **Castle** | Opening gate | night stone wall picture, torches | gold | ivory |

Exact values for every element are in the source files. Some rules that are easy to miss:

- **Night is wine + gold.** Tanish tried black + crimson and an in-between "oxblood" and chose to keep wine + gold. Do not use the try-out colours.
- **Night contrast boost.** After the first night designs, all night screens had their text and panels brightened for projector legibility. The source files already contain the boosted values. The remap was: text `#e6d6b8 → #f6ecd6`, muted `#b8a08f → #e0ccb8`, gold text `#d9b45e → #efcd74`, panel `#1f0f11 → #2c1518`. If you derive night tokens from the day theme, apply this.
- **Negative scores**: day board `#0028FF` (strong blue). Night board `#ff92a4` (soft pink). Never plain red on the day board.
- **Fonts**: Cinzel (titles, values, numbers, buttons that matter), EB Garamond (questions, flavour text, italics), Inter (UI labels, small text, team names). Load them from `design/assets/fonts/fonts.css` (copy the folder into `src/theme/fonts/` and `@import` it from the theme). `font-display: block` is set on purpose so the projector never flashes a fallback font.
- **No `backdrop-filter: blur`** anywhere (performance on the game-night laptop). Overlays use a flat translucent colour.
- Design size is 1920×1080. It must stay usable at 1366×768 (the existing requirement): scale typography and gaps with `clamp()` or a root scale, do not redesign.
- Respect `prefers-reduced-motion`: every looping or decorative animation stops; one-shot transitions jump to their end state. The designs already include these rules.

---

## 3. Shared components (build these first)

**Header buttons.** Two tiers: primary (gold gradient, Cinzel, used once per screen for the main action) and secondary (outlined). Icons are inline SVG strokes, 20–22px. Ghost button in night/velvet: `rgba(31, 15, 17, 0.9)` with `#904450` border.

**Board title.** "The Banquet" in Cinzel 900 with a slow animated gold shimmer (background-clip text, 300% gradient, `banquet-shimmer`), a subtitle in letter-spaced caps under it: **APPETIZERS** before midnight, **MAIN COURSE** after, with thin gold rules and small gems either side. The title is centred; the header is taller than a normal bar ("grander").

**Board header right**: three buttons **Autosave to file…**, **Open save…**, **Reset game**. Add **Undo** (see 6.9).

**Category headers**: gold gradient boxes (day) / wine gradient (night), Cinzel caps, large enough to read from the back of the room.

**Value tiles**: horizontal rectangles (wider than tall), white (day) / wine `#33121a` (night), Cinzel 900 numbers, inner glow on night.
- Hover: lift 4px, brighter background, gold border and glow (`.tile:hover` in the source).
- **Played tiles flip.** A played tile shows its back face: diagonal stripes, dashed border, the value dimmed. Hovering the back shows a small "↺ Restore" hint. **Clicking a played tile flips it back over** with a 3D `rotateY` (it calls the existing restore action, `UNMARK_USED`). See `Main.dc.html` `.flip-tile`, `.flip-face`, `.flip-back`.

**Team cards** (8 across the bottom of the board): darker card with shadow so they stand out. Each card has:
- the team name (Inter 700) and score (Cinzel 900); negative colour as above;
- **two miniature contract scrolls** (`contract-scroll.png`); a used contract shows the **burned scroll** (`contract-burned.png`);
- a **square curio box** that is **hidden until the team holds a curio**, then shows the curio picture. If numbers collide, shrink the score font, never the box. After midnight the curio box is a button: clicking it opens the curio window (6.4). A spent curio shows dimmed; at Dessert unused ones show "Lost at Dessert" (`data-curio-lost`, already in the engine).
- Clicking the team **name** edits it inline (6.8). Clicking the **score** opens the manual adjust dialog (exists).

**Overlays and dialogs**: centred card, 24px radius, 2px gold border, flat dark backdrop. Bottom sheets (award points) slide up from the bottom edge with a coloured top border.

---

## 4. Screen by screen

Pictures for every item are in `design/screens/`. Names below are the source/picture file names.

### 4.1 Opening (new): `Opening-Gate`, `Opening-Names`, `Opening-Open`
1. **The gate.** Full-screen castle wall at night (`gate-wall.webp`, its arch is transparent), two oak doors behind the arch (`gate-door-left.webp`, `gate-door-right.webp`, positioned exactly in the opening: left door at x 590, right door at x 954, top 270, each 376×810 at 1920×1080). Two wall torches either side (iron bracket SVG + the fire video cropped and masked into a flame + a flickering warm glow on the stone). A thin line of golden light leaks through the door seam and under the doors, breathing slowly. Title at the top: small caps "GALA OF THE GROTESQUE" over "The Banquet". One button: **Start the Banquet**.
2. **Who comes to feast?** The gate dims; a dark panel with a gold border asks for the eight team names (Roman numerals I–VIII, EB Garamond inputs). A blank box keeps "Team N". **← Back** returns to the gate, **Open the gates** continues. Names go through the existing `SET_TEAM_NAME`.
3. **The gates open** (6.5s, once): doors shudder (≈10–15%), swing inward with `rotateY` to ±84° (14–58%), warm white light floods the opening, light rays spread, the view pushes through the arch (scale to 3, 42–74%), a full-screen white flash peaks (≈68–74%) and fades onto a fresh Appetizers board. Frame strip: `Opening-Open--frames.jpg`.
   - **Important bug we already hit in the design**: the resting style of every element must be its *finished* look (doors open, flash invisible, gate layer hidden) and the keyframes must define the start. Otherwise the screen shows a white flash or a closed gate whenever the animation doesn't run.
   - The flame is the fire video cropped (`object-fit: cover`, scaled) inside a 140×190 box with a radial `mask-image`, blended with `mix-blend-mode: screen`, plus a blurred core glow. Reduced motion shows `fire-still.png` instead.

### 4.2 The boards: `Main` (day), `AfterMidnight` (night)
As section 3. Example states in the pictures: some tiles played, Team 5 negative, curios held after midnight.

### 4.3 Deal with the Devil: `Deal`, `Deal-Saturn`
One design, same in both phases ("hellish"). Shown after a tile is picked, before the clue (the engine's `signing` stage).
- Header: Back (left), the **category name large** and the value, **Home** (top right).
- Centre: an intricate occult sigil (concentric circles, runes, a slowly rotating ring) with the **contract scroll in the middle of the circle**. Title "A Deal with the Devil".
- **Fire**: the fire video (`fire.webm`/`fire.mp4`, poster `fire-still.png`) along the bottom with `mix-blend-mode: screen`, plus rising ember particles. It must look like real fire, not CSS blobs.
- Eight team cards: contracts left (mini scrolls), **Sign the contract** button; signed teams turn blood red, "✓ Signed in blood", and the **contract in the sigil glows/highlights** when at least one team has signed. A team with no contracts left shows "Nothing left to sell" (disabled).
- No "Pays ×2" text anywhere.
- Footer: "Souls bound to this question" + who signed; main button **Show question →** (it was "Reveal the clue", then "Show answer"; the final wording is **Show question**).
- `Deal-Saturn`: when the holder unleashes Saturn here (6.4), a banner shows "Saturn devours this question · Team 1: every point lost on a wrong answer is fed to Team 1", and the holder's card shows a "Feeds" badge. The Saturn button sits next to Show question.

### 4.4 Question and answer screens (6 types × day/night): `Q-*`, `A-*`, `Midnight-Q-*`, `Midnight-A-*`
Types: Image, Heavy text, Match the following, Image + text, Match with pictures, Audio.
- Header: **Back** left; category (Cinzel caps) and value centred; right: **Edit signing**, **Award points** (primary), **Home**. (Award points and Edit signing sit beside Home in the top right.)
- Footer: "Contracts signed" with chips of the signed teams (or "None on this question"); bottom-right button **Show answer** (question screens) / **Hide answer** (answer screens).
- Answer screens show the answer in a highlighted panel (gold-bordered, glowing) under or beside the content; everything else stays put.
- **Audio**: an antique gramophone illustration (SVG in the source) with a spinning record, a waveform progress bar with time, play/pause and **Replay**. The horn glows gently while playing.
- Match screens number the left column (1, 2, 3…) and letter the right (A, B, C…), with an arrow between pairs on the answer screen. "Answer · one point per correct match" label.

### 4.5 Scoring: `Award`, `Midnight-Award`, `Award-Match`, `Award-Parts` (+ night versions), `Adjust`, `Midnight-Adjust`
- **Award points sheet**: a bottom sheet over the question, "Who got it right?" + category · value. Eight team cards in a 4×2 grid, each with **Right / Wrong** toggles (Right is gold; a selected Wrong uses the negative colour: blue `#0028FF` by day, red by night), the team's current score, and the **amount** this question pays the team after effects, shown large.
- **Effect chips** under the toggles show why an amount changed: "Contract ×2" (with mini scroll), "Life Orb ×1.5", "Recoil −200", "Chalice ½ · 600 → 300", Saturn "Devoured from Teams 4, 5". These come from the existing `data-effects` / `settleAwards()` preview. Top right of the sheet: which teams signed ("Team 2 signed · pays ×2").
- Footer line spells out the result in words ("Team 2 +1,200 · Team 3 +700 · Team 5 −600. Nothing changes until you press Submit.") with **Cancel** and **Submit scores**.
- **Split variants** (from the existing site's scoring): *Match the Following*: each card has a − / count / + counter ("3 / 6"), plus a shared **"Matches left"** pip row in the sheet header. *Answer in parts* (I Can't Read / Pokémon multi-part): each card has one toggle per part with its own value ("Cynthia 250", "Mewtwo 250"…) plus Wrong; parts wrap into 2 columns.
- **Adjust a score**: dialog "Adjust Team 3" with Now → change → After, quick chips −500 −200 −100 +100 +200 +500, a free amount field, Cancel / Apply.

### 4.6 Midnight Strikes (new transition): `Midnight-Strikes` (15s, once)
Plays when the 25th tile is closed and the phase becomes midnight. Night sky with stars; a gold clock face with Roman numerals appears; **the full moon rises from below and settles exactly inside the clock face** (0→40%); the minute hand ticks in 9 steps up to XII as the moon arrives; at twelve: flash, ringing circles, the **moon turns blood red**, "THE CLOCK STRIKES TWELVE · MIDNIGHT" title. Then the velvet curtains (closed) part (80–100%) onto the auction's curio gallery. Waiting text at the top: "Twenty-five courses served. The hour draws near…". Frames: `Midnight-Strikes--frames.jpg`.

### 4.7 The Midnight Auction: `Auction-Curios`, `Auction-Lot`, `Auction-Sold`, `Auction-Closed`, `Curtain`
Velvet look. Bids are run **offline** (hands up); the screen only records the result.
- **Curios gallery**: "The Midnight Auction" with all six lots (picture, name, starting bid chip, effect). **Start the auction**.
- **Lot on the block**: the curio huge, floating and glowing (each curio has its own glow colour), name, starting bid, effect, italic flavour. Right panel **Record the sale**: buyer grid of 8 teams with scores (teams that can't buy are disabled and say why: can't afford, already holds a curio, score 0 or below; this is `saleProblem()`), final price field ("At least the starting bid of 300, and no more than the buyer's score"), **Sell to Team 7 for 450**, **No sale**. Bottom strip: all six lots with status (Sold to…, No sale, On the block, Next).
- **Sold**: a big gavel slams down (stamp animation; the handle is centred on the head and the strike goes *down*, not in reverse) and a "SOLD" stamp; panel becomes "Sale recorded" with **Next lot** and **Undo sale**.
- **Closed**: "The hammer has fallen", six cards with new owner + price paid (or Unsold), a row of scores going into the main course with "−450 spent" notes, **Close the auction · serve the main course**, and **Reopen auction** top right.
- **Curtain** (6.5s, once) after Close the auction: the glowing "The Main Course" title shows first on the closed velvet curtains (≈10–38%), fades, then **the curtains open** (one piece per side, gathering into folds as they pull back, smooth easing) to reveal the night board. Must cover the whole screen at the start; both halves move together.
- **Curios float**: every curio picture drifts on a slow 7s loop (up ~26px, gentle sideways sway and tilt), each starting at a different moment, with a pulsing glow. Use the `curio-float` keyframes from the source.

### 4.8 Curios in play: `Curio-Use` + one screen set per curio
After midnight, clicking a held curio box opens **the curio window** (`Curio-Use`): picture, name, effect, flavour, a status chip ("Ready · single use"), and what the curio needs:
- **Soul Chain**: "Chain which team?" picker (7 other teams with scores) and a preview "Team 2 600 → 1,500 ⇄ Team 3 2,400 → 1,500". Button **Bind the souls**.
- **Poisoned Chalice**: "Who drinks?" picker (not the holder). **Pour the cup**.
- **The Last Dance**: "Choose a partner" picker. Note "Only between questions. No contracts on the Dance." **Begin the dance**.
- **Jester's Mask**: no target. Note "Call the swap out loud from BuzzIn. Using the mask here only marks it spent." **Wear the mask**.
- **Saturn**: blocked here: "Open a tile first. Saturn is unleashed from the Deal with the Devil screen, before the clue."
- **Life Orb**: passive, no button: "Always on. The award sheet applies it for you."

Then each curio's own moment (all velvet, one-shot, Undo top right):
- **Jester's Mask** (`Curio-Mask`): the mask spins in (360° Y turn), then two team chips swap places with "Buzzed 1st → now 2nd" tags. Since the site does not track buzz order, the two teams shown are the holder and the team the host names; **ask Tanish** whether this screen should have a "swap with which team?" picker or just show the mask moment.
- **Poisoned Chalice** (`Curio-Chalice`): the chalice tips toward the target, red drops fall onto the target's chip, which turns poison-green with "☠ Poisoned · next correct pays ½". `Midnight-Award-Chalice` shows it firing on the award sheet ("Chalice ½ · 600 → 300" chip, header pill "Team 4 is poisoned").
- **Soul Chain** (`Curio-Chain`): two soul cards, a glowing blue chain of links forms between them, then **the two scores count toward each other** (600 counts up, 2,400 counts down, fast at first and slowing near the end, ≈1.5s→4.7s, ease-out cubic) until both land on the average, flash white and turn chain-blue; "was 600 · +900" appears under each. Undo restores both exactly.
- **Saturn** (`Deal-Saturn`, `Midnight-Q-Saturn`, `Midnight-Award-Saturn`): unleashed on the Deal screen; question footer pill "Saturn feeds Team 1 · wrong answers pay them"; award sheet shows the holder's gain "Devoured from Teams 4, 5".
- **The Last Dance** (`Curio-Dance`, `Curio-Dance-Verdict`, `Curio-Dance-Ended`, `Curio-Dance-Complete`): ballroom look (dark rose, falling rose petals, floating music box). See 6.2 for the rule change.

### 4.9 Dessert, the Jester's card table: `Dessert-*`
Green felt, ivory playing-card panels with suit pips, precious-metal sigil chips (gold, silver, bronze with engraved sigils, not plain chips). A step bar at the top: **Bets · The Offer · The clue · Jester's hand · Counts · Reveal**; **Board** (left) and **Undo** (right). This maps to the engine stages bets → Offer → clue → counts → apply → reveal; the new "Jester's hand" step sits between the clue and counts.
- `Dessert-Ready`: when all 50 tiles are played the **board clears** (category headers removed too) and a single panel with the silver cloche appears: "All 50 plates are cleared · Dessert is served · One last hand at the jester's table. Bet what you dare." **Serve Dessert**. Team cards stay.
- `Dessert-Bets`: "Place your bets". One card per team with a **hidden number input** ("Sealed" badge once entered), "Up to 3,400", and for teams at 0 or below "In debt · may bet up to 1,000" (the engine's `DESSERT_BROKE_MAX_BET`). Footer "6 of 8 bets sealed · bets stay hidden until the reveal", **Reveal the Offer**. No subtitle text.
- `Dessert-Offer`: "The Jester's Offer". The bottom three (plus ties) get **Fold · 800 back** / **Stay in**; everyone else "Not offered · bet stands". **Deal the clue**.
- `Dessert-Clue` (animated): the three prompt cards **A, B, C are dealt** onto the felt and turn face up; the pot shows as a pile of sigil chips with the total. Rule chips: "Romaji or English both count · Sequels count once · Each anime on the jester's sealed list: −1". **Time is up · the Jester's hand**. Prompts come from `final.json` (currently placeholders). No timer.
- `Dessert-Jester` (animated, new screen): **the jester's final hand**. A deck sits at the **bottom** of the screen; cards are shuffled there, **dealt face-down** into two rows of five, then **flipped one by one** to reveal the 10 "obvious" anime, each marked −1. Footer "The sealed list, opened · Every answer on this list costs one from that team's count". **Count the anime**. Names come from `final.json`'s obvious list.
- `Dessert-Counts`: "Count the anime". **Hidden typed inputs** for each standing team; folded teams are greyed "500 returned · not counted". **Settle the pot**.
- `Dessert-Reveal` (animated): cards **turn one at a time, slowly** (≈1.9s flip, ≈2.4s apart), **lowest count first** (the engine's `REVEAL_NEXT`), each showing team, count, bet. The current leader gets a gold ring outline. **No "Leading" tag.** **Reveal next**.
- `Dessert-Winner`: crown over a pedestal card "Takes the pot · Team 3 · 13 anime · bet 3,000 · +8,100", and the final standings with each team's change and who paid whom. "The Gala is over · Team 3 wins the Gala of the Grotesque". **Back to the reveal**, **End the Gala**. (No payout explanation note.)
- `Dessert-Winner-Tie`: when two (or more) teams tie on the top count, **all of them stand on the pedestal** side by side, each under its own crown with "Shares the pot" and its own gain; a caption "A tie at 13 anime · the pot is split". Standings rows say "Paid 750 to Team 3 · 750 to Team 6". The engine already splits ties.
- `Dessert-Thanks` (9s, once): after **End the Gala**, the velvet curtains **close** over the winner screen, then a large "Thank you · for dining with us tonight" card.

### 4.10 Housekeeping: `TeamName`, `Reset`, `OpenSave`, `Resume` (+ `Midnight-` versions)
- **Edit a team name**: clicking a team name turns it into a small text field on the card (gold focus ring) with a tooltip above "Enter to save · Esc to cancel".
- **Autosave status chip**: once autosave to a file is on, the "Autosave to file…" button becomes a green status chip "● Autosaving · saved just now" (file name in the tooltip). Keep it short so it never collides with the title.
- **Reset game**: "Start the banquet over?" lists what is wiped (scores, played tiles, contracts, curios and the auction, Dessert), warns "Undo can't bring it back", buttons **Cancel**, **Download a backup** (new, 6.7), **Reset everything** (red).
- **Open save**: "Load this save?" with a file card (name, saved time, phase + plates played, all 8 scores) and a note that loading replaces the game and clears Undo. **Cancel**, **Pick another file**, **Load this save**.
- **Resume autosave**: after a refresh, "Pick up where you left off?" with the same file card, "Your browser needs one click to reconnect to it", **Start a new game** / **Resume autosave**.

---

## 5. Animation rules

`ANIMATIONS.md` lists every animation per screen. General rules:
- Pure CSS keyframes in the theme, started by adding a class or `data-*` attribute when the component mounts or a state changes. Use the Web Animations API only when JS must know when an animation ends (for example to move on after the curtains open).
- **Finished look is the resting style** (see 4.1). A one-shot animation must define its start in keyframes and use `animation-fill-mode: both`.
- **Transitions play once, on the event, not on reload.** If the page is refreshed in the middle of the main course, show the board, not the curtain animation. Keep "has this transition played" in component/UI state, not in the saved game (unless you and Tanish decide otherwise).
- Every transition must be **skippable** by a click or key press (the host may need to move on), and must not block Undo.
- Loops (shimmer, float, glow, flame, embers, petals) are decorative and stop under `prefers-reduced-motion`.
- Performance: animate `transform` and `opacity` only where possible; avoid animating `filter` on large areas; the fire is one video element, not hundreds of particles.

---

## 6. Behaviour changes and new features the design introduced

These need engine or component work, each as a named action with tests.

### 6.1 Opening flow
New screens 4.1. Decide (and write in the plan) how the app knows to show the gate: suggested rule "show the gate on a fresh game (no played tiles, no results, no auction, no dessert) until the host opens the gates", stored as a small additive flag in the game state (e.g. `opened`, default **true** for existing saves so a loaded mid-game save never shows the gate), set by a new action. **Reset game returns to the gate.** Names use `SET_TEAM_NAME`.

### 6.2 The Last Dance: four questions, not one (rule change)
New rule from Tanish: the holder and the partner play **up to 4 questions of 500 each**, off the board, no contracts.
- **Right** → both teams +500 and go on to the next question.
- **Wrong** → both teams −500 and **the dance ends**.
- All four right → both +2,000 total ("The final bow").
- There is no "No answer" button in the design. **Ask Tanish** whether "no answer" should exist (and whether it ends the dance without the −500).
- Data: `public/data/last-dance.json` must hold the dance questions as an ordered list of **4** (schema: value exactly 500, length 4). Update schema, `docs/SCHEMA.md`, dummy data, README. The real questions are still to be written (placeholders are fine).
- Engine: replace the single `AWARD_DANCE` with a per-step award (keep the confirm step before paying, keep Undo exact per step), store per-step results, keep effects off (no Life Orb, no Chalice on the Dance).
- Screens: question page with a 4-step indicator (✓ done +500, current "Now" glowing, upcoming dim, ✕ missed −500, skipped greyed), the verdict sheet with only **Right** ("Both teams +500 · on to question 3") and **Wrong** ("Both teams −500 · the dance ends"), and two end screens: "The music stops" (with the totals) and "The final bow".
- The Dance description text changed everywhere it appears (auction gallery, lot, curio window): "You and a partner team dance through four 500-point questions off the board. Each right answer: both +500 and on. A wrong answer: both −500 and the dance ends."

### 6.3 Phase transitions
- 25th tile closed → **Midnight Strikes** → auction gallery.
- **Close the auction** → **Curtain** → night board.
- All 50 tiles played → board clears → **Serve Dessert**.
- **End the Gala** → **Thanks** (curtains close).

### 6.4 Curio interactions
The curio box on a team card opens the curio window (4.8). Each curio's existing reducer action (`USE_CURIO`, `UNUSE_CURIO` and target pickers) drives the screens; then the curio's moment plays. Saturn is unleashed from the Deal screen (signing stage), not from the window. Life Orb has no window action.

### 6.5 Flip-to-restore tiles (4.2)
Played tiles flip back with a 3D turn on click (existing restore behaviour, new animation).

### 6.6 Dessert additions
- The **Jester's hand** step between clue and counts (no engine change needed if it is a view over `final.json`; if the reducer's stage machine needs a new stage, add it with tests).
- **Hidden inputs** for bets and counts. Note: a password field shows one dot per digit, which leaks the size of a bet. Prefer a field that shows a fixed mask (e.g. always "• • • •") once a value is entered, with the real value in state only.
- Reveal: no "Leading" tag; slow sequential flips.
- **Tie display** on the winner screen.

### 6.7 Download a backup
New button in the Reset dialog: downloads the current game as the same JSON the save file uses (reuse the existing save serialisation in `fileSync`/`saveFile`).

### 6.8 Inline team-name editing and autosave chip (4.10)
Enter saves, Esc cancels, blur saves. Typing collapses into one Undo step (already true for `SET_TEAM_NAME`).

### 6.9 Undo on the boards
The engine has Undo (`data-undo`) but the board designs only show Autosave / Open save / Reset. Add an **↶ Undo** secondary button to the board header (left of the three buttons), with the plain-words label from `history.ts` as its tooltip ("Undo: Team 3 +600"). Disabled when there is nothing to undo. Dessert and curio screens already show Undo top right.

---

## 7. Small decisions we made along the way (do not undo these)

- Deal screen: one design for both phases; Home top right; category text large; contract centred in the sigil and highlighted when signed; no "Pays ×2"; button text **Show question**.
- Question screens: **Edit signing** and **Award points** sit beside **Home** in the top right.
- Board: "The Banquet" centred with the course name under it; three buttons top right; category headers have a gradient; tiles are horizontal rectangles with brighter hover; team cards darker with shadows.
- Contracts are the two **miniature scroll pictures**, a burned one when used.
- Curio box is **square** and **hidden until a curio is held**.
- Negative scores: day `#0028FF`, night `#ff92a4`.
- Auction: no bid tracking on screen (bids are offline); only the buyer, final price, "No sale", and each team's score.
- Gavel: handle centred under the head, strike goes downward.
- Curtains (auction background and the main-course reveal) are the same velvet; no gold trim, no valance; one piece per side, folding as they open; the title appears **before** they open; plays once.
- Moon rises **into the centre of the clock** as it strikes twelve.
- All night/midnight text was contrast-boosted.
- Dessert: no subtitles on Bets or Offer; bets and counts stay hidden until the reveal; no "Leading" tag; reveal is slow; no jester figure, no juggling: the obvious list is **cards dealt from a deck at the bottom, face-down, then revealed**; no payout explanation note on the winner screen; ties share the pedestal.
- Soul Chain: numbers count toward each other until equal.
- Curios float more (7s drift, ~26px).
- Night theme stays wine + gold.

---

## 8. Open questions for Tanish (ask, don't guess)

1. Last Dance: is there a "no answer" outcome, and what does it do?
2. Jester's Mask screen: should the site ask "swap with which team?" or only show the mask moment?
3. Does Reset game return to the gate (suggested yes)?
4. May we add a dev-only screenshot test tool (e.g. Playwright) to compare screens with the design pictures? It is a new package, so it needs his yes.
5. Content still missing: categories 6 and 7 (Rias Gremory pics, Manga Panels), `final.json` prompts A/B/C and the 10-name obvious list, 4 Last Dance questions. Build with placeholders.

---

## 9. Definition of done

- Every screen in `SCREEN_INDEX.md` exists in the site and matches its picture at 1920×1080, and is usable at 1366×768.
- All transitions play once on their event, are skippable, and respect reduced motion.
- The new behaviours in section 6 have reducer actions, tests, schema/doc updates.
- `npm test` and `npm run build` pass; the full-game test still passes (extended for the 4-step Dance).
- The site runs with the network off (fonts and media all local).
- `docs/THEMING.md` lists every new class, data attribute and token; nothing is left marked UNSKINNED.
- `claude.md` points to `docs/design/` as the design reference.
