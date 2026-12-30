# Elan Jeopardy

A locally hosted Jeopardy game for a host running one screen in front of a room:
a 10 × 5 board, a Dessert round, and 8 teams whose scores the host
controls by hand. No backend, no database, no network — the questions are JSON
files you edit, and the whole thing is a static site.

**Scoring is always manual.** Nothing is ever awarded or deducted automatically.

---

## Prerequisites

- **Node.js 20.19+ or 22.12+** (developed on Node 24). `node -v` to check.
- npm (ships with Node).

Nothing else. No fonts, CDNs or external assets are used at any point.

## Install and run

```bash
npm install
npm run dev        # http://localhost:5173
```

Other commands:

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload. |
| `npm run build` | Type-check and build into `dist/`. |
| `npm run preview` | Serve the built `dist/` locally — use this on game night. |
| `npm test` | Engine unit tests. |
| `npm run test:watch` | Tests in watch mode. |
| `npm run test:e2e` | Browser checks (layout and animation frames). Needs Playwright's Chromium; not part of `npm test`. |

The layout is built for **1920 × 1080** and stays usable at **1366 × 768**. It
fits one screen with no page scrolling.

### Running it for a real game

```bash
npm run build && npm run preview
```

Then open the printed URL and press F11 for fullscreen. Scores, team names and
used cells are saved to `localStorage`, so a refresh or an accidental browser
close does not lose the game. "Reset game" (with a confirmation) clears it.

### Autosaving to a file

`localStorage` survives a refresh but not a different machine, a cleared
browser or a laptop that gives up mid-game. So the game also writes itself to
a file on disk as you play.

Press **Autosave to file…** once and choose where the file goes. After that
there is nothing to press: every change — a score, a team name, a question
marked used, a Dessert bet — is written to that file a moment after
it settles. The header shows a green **Autosaving · saved** chip while it is
live, and turns it red if a write ever fails. Pressing the chip stops
autosaving and leaves the file as it is.

A browser cannot write to your disk unasked, which is why the one-off pick
exists. Chrome and Edge support this; in a browser that does not, the board
says so instead of offering the button.

**Open save…** picks up an existing save: it loads the game *and* keeps
writing to that same file, so resuming a game and continuing to save it are
one action. Before anything is replaced it shows you what is in the file —
its name, when it was written, how far through the board it is, and all eight
scores — so a wrong file is caught before it costs you a game. A file that is
not a save, or one from a different version, is refused with a message saying
why, and the game in front of you is untouched.

Refreshing the page does not lose the connection, but the browser will not
write to the file again without a click. So on the next load the game offers
**Resume autosave**, next to the file it remembers and the game waiting in the
browser. **Not now** leaves autosaving off; the chip in the header offers the
reconnection again whenever you want it.

The file is readable JSON. Alongside the game it records when it was written
and how far through the board you are:

```json
"savedAt": "2026-12-19T15:22:00.000Z",
"questionsCompleted": 2,
"finalPlayed": false
```

Those two figures are for you to read — loading recounts them from the used
cells rather than trusting the file, so editing them by hand changes nothing.

---

## How the host drives it

| Action | What happens |
| --- | --- |
| Click a board cell | Opens the question fullscreen, at the **signing** stage: only the category and the value show. |
| **Show question** | Closes the signing and puts the clue up. |
| **Show answer** | Reveals the answer. For a matching question it lines the pairs up — each picture beside the one it goes with — instead of reciting "1 D · 2 F". |
| **Award points** | Opens the scoring sheet: mark who got it right. Signed teams are marked and their amounts shown doubled. Nothing changes until **Submit scores**. |
| **Home** | Returns to the board **and** greys the cell out. |
| **← Back** or `Esc` | Returns to the board and leaves the cell alone. |
| Click a greyed-out cell | Puts it back on the board (for a cell marked by mistake). |
| **Serve Dessert** | Appears on the board once all 50 plates are cleared. Collects every team's bet, runs the jester's Offer, then shows the clue. Settled from the host's counts — see below. |
| A team's name | Click it to rename. Enter saves, Esc puts the old name back. |
| Click a team's **score** | Opens a box to correct that team by hand — quick ±100/200/500 buttons, or type any amount. |
| **Undo** | On the Dessert steps and the curio screens: takes back the last thing that moved a score — and inside Dessert, the last STEP, down to a single card turned over. It says what it will take back. |
| **How to play** | On the Appetizers board only. Opens a practice round so the room can learn the game before it starts — see below. |
| **Autosave to file…** | Pick a file once; from then on every change writes itself to it. |
| **Open save…** | Open an existing save, after showing you what is in it, and keep writing to that same file. |
| **Reset game** | Clears everything, after a confirmation that offers **Download a backup** first. Tick *Start again from the castle gate* in that confirmation to return to the opening ceremony; leave it unticked to land straight on a fresh board. A paused autosave is forgotten with it. |

### Undo

Every step of Dessert, and every curio window and curio moment, carries an
**Undo** button. It takes back the last thing that could have moved a score —
and says what it is about to undo, so you can read it before you press it:

> Undo: Sold the Jester's Mask to Team 3

It covers scores and re-scores, signatures, sales and un-sales, using and
un-using a curio, the Last Dance, manual adjustments, renaming a team, marking
a cell used or putting it back. Each press goes back exactly one step,
restoring the game as it stood — however many contracts and curios were
stacked on top of it.

**Inside Dessert it goes back one STEP**, not one score. The round is a walk
rather than a single sheet, so every move on it is its own entry: each step of
the six, the bets, each fold, the counts, **each card turned over**, and the
payout. On the payout screen one press lands back on the reveal with every
card still face up and the scores as they were; the next takes the last card
down. "Back to the reveal" is that same press, so the two can never disagree.

What it does **not** touch is navigation outside Dessert: opening and closing
a question, showing the answer, moving between auction lots. Those change
nothing to take back, so they are never recorded and never get in the way of
the step you actually want.

The last **30** steps are kept, and only in the browser's memory: reloading the
page clears them. The scores themselves are saved as always — it is the
*ability to undo* them that does not survive a refresh. Starting a new game or
opening a save file clears the history too, since undoing into a game that is
no longer on screen would be worse than no button at all.

A name typed letter by letter counts as one step, not twelve.

The board header does not carry Undo. It keeps the three controls the design
draws — Autosave to file…, Open save… and Reset game — and a mis-scored tile is
fixed by re-opening it and scoring it again, which the engine already undoes
exactly.

### Deal with the Devil

Before a question is shown, teams may sign a contract. Each team gets
**2 contracts for the whole game**, and the team bar shows how many it has
left.

- A signature **doubles** what that team wins **or loses** on that question —
  a right answer, a wrong one, and a partial award alike.
- A contract is spent by signing, not by answering. A team that signs and
  then says nothing has simply burned it.
- A team with no contracts left cannot sign; its button is disabled.
- Teams sign blind: the clue is not on screen yet.
- Dessert has no contracts.

Signing is a toggle, so a mis-click is undone by pressing the team again. If
points were already submitted for that question, changing who signed **undoes
that question's result first** — score it again and the amounts come out
right. Reopening a question that has already been played goes straight to the
clue; the signing is over.

### The Midnight Auction

Once **25 tiles** have been played the board enters the `midnight` phase and
the auction opens by itself — there is no button to press and no way to skip
it by accident. The clock strikes twelve first: a short transition the host
can skip with a click or any key. It plays **once per sitting** and is not
part of the save, so reloading in the middle of the auction lands straight on
the auction.

The auction opens on a **gallery** of all six lots, so the room can see what
is coming before anything goes under the hammer. **Start the auction** moves
to the first lot. These three views — gallery, lot, closing summary — are
where the host is standing, not game state: they are not saved.

Six curios go under the hammer, one at a time, in the order they appear in
`public/data/curios.json`. Bidding happens **out loud**: the guides raise hands
and each raise is worth 50. The app does not run the bidding — it records what
the room settled on:

1. Press the winning team.
2. Type the final price.
3. Press **Sold**.

**Sold is refused**, with the reason written out, when the price is below the
starting bid, the price is more than that team has, the team is on zero or
below, the team already holds a curio (**one each**), or the lot has already
gone. **Undo sale** refunds exactly what was paid — not what the team is worth
now — and puts the lot back.

**No sale** records nothing and moves on. **Next** and **Previous** walk the
lots. **Close auction** does not leave straight away: it shows *The hammer has
fallen* — every lot, who bought it and for how much, and each team's score
going into the main course — which is the last chance to **Reopen auction**
and undo a sale. **Close the auction · serve the main course** then draws the
velvet across and opens it on the board in the `main` phase. That curtain, too,
plays once and can be skipped.

The points a team spends simply **vanish**; they are paid to the house, not to
another team. Each team's curio shows in the team bar; pressing the picture
opens the **curio window** — one window for all six, with the picture, what
the curio does, who it is aimed at when it needs a target, and the one button
that spends it. Nothing moves until that button is pressed.

Three of the six then play out in full, big enough for a room to see: the
**mask worn**, the **cup poured**, and **two souls chained**, the last counting
both scores up to the figure they land on. Each carries **Undo** in its top
right.

#### Curio effects

Three of the six change what a question pays, and the app applies those
itself. Everything goes through one pipeline, in this order, per team:

| # | Step | |
| --- | --- | --- |
| 1 | the host's verdict | the base award |
| 2 | **contract** | a signed team scores double |
| 3 | **Life Orb** boost | a positive award ×1.5 — **not** on a signed cell |
| 4 | **Poisoned Chalice** | the target's positive award is halved, and the chalice is spent |
| 5 | **Life Orb** recoil | answering at all costs 200, right or wrong |
| 6 | **Saturn** | the holder also takes everything the other teams lost |

Order is not arbitrary: the contract doubles the host's verdict, so the Orb
and the Chalice both work on the doubled figure, and Saturn feeds on what the
others *finally* lost. Everything rounds to whole points, and the scoring
sheet previews the real amounts through the same function the reducer uses.

- **Life Orb** is passive — it works from the moment it is bought, so it has
  no Use button.
- **Poisoned Chalice** — the window asks who drinks it (not the holder). It
  stays aimed until that team's next *gain*; wrong answers do not set it off.
- **Saturn** — can only be fed while a question is open **at the signing
  stage**, before anyone has seen the clue. Its window says what it is waiting
  for until then, and it binds to that question.

**Undo use** calls back a Chalice or a Saturn that has not fired yet. Once one
has bitten, the way back is to re-score the question: re-scoring recomputes
that cell from scratch, so if the target no longer gains, the chalice goes
back to waiting.

**Soul Chain** — the window asks who to chain yourself to (not the holder),
  and shows both scores and the figure they will land on before anything
  moves. Both
scores become the average of the two at once, rounded to a whole point.
**There is no undo**: the chain is spent the instant it is used, and the
scores are already levelled. If it was aimed at the wrong team, correct it
with the manual score adjuster (click a team's score). The save file records
what the chain moved, so you can see exactly what to put back.

**The Last Dance** — **Use** is only offered when no question is open. Pick a
partner, and the pair dances through all **four** questions in
`public/data/last-dance.json`, played by those two teams alone:

- No signing stage, no contracts, and **no curio effects at all** — the dance
  is off the board, so the Life Orb, Chalice and Saturn do not reach it.
- Scored a step at a time, as a pair: **Right** pays both +500 and they dance
  on to the next question; **Wrong** costs both 500 and **the music stops**
  there, with the remaining questions never asked. There is no third outcome —
  a pair that says nothing is a wrong answer or a dance you back out of, and
  the host decides which.
- A step indicator across the top says where they are: danced steps show what
  they paid, the one on the floor says *Now*, and the rest wait their turn.
- **Nothing moves until you press Award the step**, as everywhere else. Awarding
  the same step again replaces its result rather than paying twice, and **Undo**
  (top right) takes the last step back whole.
- All four right is **2,000 each**. The dance then rests on *The final bow*; a
  misstep rests on *The music stops*. Both show each partner's score before and
  after, and what the dance paid in total.
- It does **not** count towards the 25-tile midnight threshold however far the
  pair gets, and Dessert is unaffected.
- **Undo use** cancels a dance before its first step is scored. Once a step has
  paid, the way back is Undo, not calling the music box back.

**Jester's Mask** has no engine rule — the host applies it; **Use** just
records that it has been spent.

#### Dessert ends it

Once Dessert opens, the phase is `dessert` and **every curio is
locked**: nothing can be used, and **Undo use** is off too. Anything still
unspent reads **Lost at Dessert**. The Life Orb simply stops applying, there
being no board questions left to boost.

### Scoring a question

There is nothing to type. The sheet lists the eight teams and the question's
own value does the arithmetic:

- **Most questions** — press **Right** on the team that got it (only one team
  can be right) and **Wrong** on any team that should lose the points. Right
  gains the full value, Wrong loses it, and a team you leave alone is
  untouched.
- **Match the Following** — the value is split equally across the matches, so
  the host just sets **how many** of the 7 each team got with the −/+ buttons.
  5 of 7 on a 1000 question pays 714, and all 7 pays exactly 1000. A **Wrong**
  button is there too, and costs the full value. The matches are one shared
  pool: a 7-match question hands out 7 in total however they are split, and
  the footer counts down what is left, so you cannot award more matches than
  the question has.
- **I Can't Read** — the answer is worth different amounts per part, so each
  part is a button. Tick the ones a team got and it gains their total.
- **A question that pays per answer** — "100 for each distinct correct
  effect", or a rebus worth 100 an anime. Set **how many** each team named
  with the −/+ buttons; the sheet's subtitle states the rate and the ceiling.
  Like the matches above they are **one shared pool** — twelve bullets are
  twelve bullets however many teams are playing — so the header counts down
  what is left and the **+** stops when they are gone. The ceiling may
  deliberately sit **above** the question's value (all twelve of Zafkiel's
  bullets pay 1,200 on the 1,000). **Wrong** still costs the full value.

Each row shows what that team will gain or lose before you commit, and nothing
changes until **Submit scores**. Scores may go negative. `Esc` closes the sheet
without applying anything.

**Got it wrong?** Open the question again and press **Award points**: the sheet
comes back showing what you decided last time. Change it and submit, and the
old result is undone first — the score corrects rather than doubling.

### Dessert

Dessert is the Gala's last course and the one round the app does the arithmetic
for. The clue is a list question — *name as many anime as you can that fit A, B
or C* — so there is no single right answer: teams write their lists, the guides
check them, and the host enters a **count** per team. The counts decide who
wins; the **bets** decide how much changes hands.

Dessert runs in **six steps**, named across the top of the screen:

> Bets · The Offer · The clue · Jester's hand · Counts · Reveal

The step bar says where you are. A step already walked can be clicked to go
**back** to it — to read the clue out again, say — and nothing is unsettled by
visiting it. Going **forward** is always the step's own button, so a step is
never skipped.

1. **Bets.** Press **Dessert**. The clue stays hidden and the bet sheet opens
   first — type each team's bet and press **Save bets**. (**Edit bets**
   reopens it.)
   - A team may bet anything from 0 up to its own score.
   - A team on 0 or less is not shut out: it may bet up to **1000** on credit.
     (`DESSERT_BROKE_MAX_BET` in `src/engine/constants.ts`; set it to 0 to shut
     broke teams out instead.)
   - The sheet refuses a bet in the engine's own words — *"Quizzly Bears has
     only 800 to bet"* — and nothing is saved until every bet is legal.
2. **The Offer.** The **bottom three teams by score** (plus anyone level with
   the third from bottom) are offered a way out. A team that folds gets its bet
   back, takes no part in the settlement, and **cannot win**. Folding is a
   toggle. Press **Close the Offer** when the floor has decided.
3. **The clue.** The jester deals three cards — prompts **A**, **B** and **C**
   from `final.json` — beside the pot, which is every standing team's bet added
   up. Each team picks one prompt and writes its list. Press **Time is up · the
   jester's hand** when the lists are in.
4. **The jester's hand.** His sealed list is opened: every title on it costs the
   team that wrote it **one** from its count. Read it out, then press **Count
   the anime**.
5. **Counts.** Type how many each standing team got. A count may be
   **negative**, because of the list above.
6. **Reveal.** Press **Settle the pot** and the cards turn: the standing
   teams come out **lowest count first**, one press of **Reveal next** each.
   Nothing has moved yet. When the last card is up, **The house pays out**
   settles the round: the pot goes to the standing teams with the **highest
   count**, ties included.

**How the settlement pays.** Each winner W takes from each other standing team
L the **smaller of the two bets** — `min(bet of L, bet of W)` — so nobody can
lose more to a winner than that winner was willing to risk, and a winner that
bet 0 takes nothing. If k teams tie for the win, each loser's payment is split
k ways and rounded, so a loser never pays more for a tie than it would have for
a single winner. Winners keep their own bets; folded teams are untouched. The
round creates and destroys nothing — the points only move.

> Three teams standing, all with 400 on the table. Teams 1 and 2 tie on 7
> titles, team 3 has 2. Team 3 pays 400 in all — 200 to each winner.

**Two prizes, and they are not the same prize.** The **pot** goes on the
count. The **Gala** goes to whoever holds the highest score once the pot has
been paid — which can be a team that never took a chip, or one that folded at
the Offer. The payout screen puts the Gala on the pedestal and the pot on a
chip beneath it (`selectGalaWinners()` in `src/engine/dessert.ts` is the one
place that decides it). Teams level at the top share the pedestal and the
place number.

Nothing is applied until you press **The house pays out**. Afterwards,
**re-entering the counts, changing a fold, or editing the bets undoes the
previous settlement exactly first** — the scores land where they would have if
you had got it right the first time, and the screen steps back to the counts so
you can settle again. Settling stays unavailable while any standing team has no
count, and while every team has folded.

Every step carries an **Undo** button, and closing Dessert by accident costs
nothing: reopening it returns to the furthest step the round has reached.

The clue itself lives in `public/data/final.json` — the three prompts in
`prompts` and the jester's list in `obviousList`, both placeholders to fill in
before the event.

---

## Project structure

```
public/
  data/
    board.json                  manifest: which categories, in what order
    categories/<id>.json        one file per category, 5 questions each
    final.json                  the Dessert question
  media/
    images/                     referenced by relative path from the JSON
    audio/
schema/
  category.schema.json          JSON Schema, for editor validation
  final.schema.json
  board.schema.json
src/
  engine/                       PURE logic. No React, no CSS, no DOM.
    constants.ts                QUESTIONS_PER_CATEGORY and friends
    Category.ts                 the Category model
    cellKey.ts                  how a cell is named
    schema.ts                   Zod schemas
    loader.ts                   fetch + validate, with readable errors
    state.ts                    the reducer and every named action
    scoring.ts                  parsing and applying awards
    match.ts                    matching questions
    progress.ts                 how many tiles have been played
    phase.ts                    appetizers / midnight / main / dessert
    contracts.ts                Deal with the Devil
    auction.ts                  the Midnight Auction and its holdings
    curios.ts                   the Soul Chain, the Last Dance, the lock
    effects.ts                  what a question pays, once the curios speak
    dessert.ts                  bets, the Offer, counts and the settlement
    history.ts                  what Undo records, and what it will say
    persistence.ts              localStorage
  components/                   React. Structure only, styled by class name.
  theme/
    tokens.css                  every design decision
    base.css                    structure
    skin.css                    skin
docs/
  SCHEMA.md                     the question format, in full
  THEMING.md                    every class name, data attribute and token
  reference/Jeopardy mockup.html   the original design, kept for reference
tests/                          engine unit tests
```

The two layers are kept strictly apart: `src/engine/` never imports React or
CSS and is testable on its own; components never contain a colour, a font or an
inline style. See [docs/THEMING.md](docs/THEMING.md).

---

## Adding or editing a category

Everything is file-based. There is no admin screen and no database.

### Step by step

1. **Create the file.** `public/data/categories/indian-rivers.json`.
   The file name is up to you; by convention it matches the category `id`.

2. **Write the category.** It needs an `id` (a lowercase slug), a `name`, and
   **exactly 5 questions**.

   ```json
   {
     "id": "indian-rivers",
     "name": "Indian Rivers",
     "questions": [
       {
         "id": "ir-1",
         "value": 100,
         "type": "text",
         "prompt": "This river rises at Gaumukh and meets the sea in the Sundarbans.",
         "answer": { "text": "What is the Ganga?" }
       },
       {
         "id": "ir-2",
         "value": 200,
         "type": "text",
         "prompt": "Mumbai's Mithi river drains into this creek.",
         "answer": { "text": "What is Mahim Creek?" }
       },
       {
         "id": "ir-3",
         "value": 300,
         "type": "text",
         "prompt": "This river flows through Hyderabad.",
         "answer": { "text": "What is the Musi?" }
       },
       {
         "id": "ir-4",
         "value": 400,
         "type": "text",
         "prompt": "India's longest west-flowing river.",
         "answer": { "text": "What is the Narmada?" }
       },
       {
         "id": "ir-5",
         "value": 500,
         "type": "text",
         "prompt": "This river is known as the Dakshina Ganga.",
         "answer": { "text": "What is the Godavari?" },
         "notes": "Host note: accept “Godavari”."
       }
     ]
   }
   ```

   **Each category sets its own point values.** This one runs 100–500; another
   can run 200–1000. Nothing assumes they match.

3. **List it in the manifest.** `public/data/board.json`, in the position you
   want it on the board (left to right):

   ```json
   {
     "categories": [
       "world-capitals.json",
       "indian-rivers.json",
       "…"
     ]
   }
   ```

4. **Reload the page.** That is the whole loop. In `npm run dev` the JSON is
   re-fetched on reload; no restart needed.

To **edit** a category, change its file and reload. To **remove** one, take it
out of `board.json` (you can leave the file on disk).

### A picture for the category title

A category can head its column with a picture instead of its name. Drop the
file into `public/media/images/`, then add `titleImage` beside `name`:

```json
{
  "id": "indian-rivers",
  "name": "Indian Rivers",
  "titleImage": "media/images/indian-rivers/title.jpeg",
  "questions": [ "…" ]
}
```

The picture is fitted whole inside the header bar, so a square one is fine.
`name` is still required: it is the picture's alt text, and it is what the
question screen and every screen reader say — nothing that is spoken depends
on a picture loading.

> Keep question `id`s stable. "Used" cells are remembered by
> `category-id:question-id`, so renaming an id makes the app forget that cell
> was played.

### Image questions

1. Drop the file into `public/media/images/`.
2. Set `"type": "image"` and point `media.images` at it, **relative to
   `public/`** — no leading slash:

   ```json
   {
     "id": "ir-3",
     "value": 300,
     "type": "image",
     "prompt": "Name the river in this photograph.",
     "media": {
       "images": [
         { "src": "media/images/musi-river.jpg", "alt": "A river running through a city" }
       ]
     },
     "answer": { "text": "What is the Musi?" }
   }
   ```

`alt` is required — it describes the picture and is what shows if the file is
missing.

**One image** fills a wide gold window and is cropped to fit it — which is
what a photograph wants, since it was shot wide. A page of manga was not: the
window would keep a band through the middle and throw the rest away. Say
`"imageFit": "whole"` on the question and the picture is shown entire, in its
own proportions, as large as the screen allows, inside the same gold edge. A
picture smaller than the room available is left at its own size rather than
blown up.

```json
"imageFit": "whole"
```

**Several images** (up to 16) switch on gallery mode automatically: they are
laid out in a grid and numbered 1, 2, 3… so teams can match them. From eight
pictures up they are laid out denser so two rows still fit one screen.

A gallery is drawn one of two ways, and the question picks with
`"imageLayout"`:

- **`"box"`** — the default. Every picture gets its own panel, all the same
  size and landscape, and the picture is shown **whole** inside it, never
  cropped and never stretched. Use it when the pictures are different shapes,
  or wide: a screenshot squeezed into a tall card loses its subtitles.
- **`"tall"`** — portrait cards standing in one row, the picture filling the
  card and cropped to fit. Use it when the pictures are already portrait and
  crop well.

```json
"imageLayout": "tall"
```

To show **two sets of pictures** to match against each other, give the second
set a `label` — `"A"`, `"B"`, `"C"`… — and its badges letter instead of
numbering, so the answer can read `1 D · 2 F · 3 B`. Under `"box"` the
numbered pictures take their own row or rows and the lettered ones sit
underneath, same size and same number of columns, so 1 lines up above A.

If the pictures only **set the scene** — a character's face beside a question
about him, rather than something the teams have to read — say so with
`"imageRole": "illustration"` on the question. They lose their number badges
and step aside when the answer is shown, so a long answer gets the room.

To break a gallery into **lines of your own** — a rebus whose first three
pictures spell one anime and whose next four spell another — give each
picture a `group`. Pictures sharing a key take a line to themselves, the
sets in the order they first appear, and the badges still number straight
through, so the answer can say "pictures 1–3" and mean it:

```json
"images": [
  { "group": "first",  "src": "media/images/rg/200/Redo.png", "alt": "A redo arrow" },
  { "group": "first",  "src": "media/images/rg/200/OF.png",   "alt": "The blue \"OF\" logo" },
  { "group": "second", "src": "media/images/rg/200/Nuke.png", "alt": "A cartoon bomb" },
  { "group": "second", "src": "media/images/rg/200/E.png",    "alt": "The letter E" }
]
```

For a **matching question**, use `match` instead of cramming the options into
the prompt. It is built from labelled groups, and one shape covers every case.

When both halves are text, give it two groups — they render as two aligned
columns:

```json
"match": {
  "groups": [
    { "labels": "numeric", "items": ["Enhancer", "Emitter", "Conjurer"] },
    { "labels": "alpha", "items": ["Whimsical liars", "Argumentative", "Simple and determined"] }
  ]
}
```

When the other half is the picture gallery, give it one lettered group — the
pictures already supply 1, 2, 3…, so the options render as a row of A, B, C…
underneath:

```json
"match": {
  "groups": [{ "labels": "alpha", "items": ["Phantom Blood", "Battle Tendency"] }]
}
```

```json
"media": {
  "images": [
    { "src": "media/images/river-1.jpg", "alt": "River 1" },
    { "src": "media/images/river-2.jpg", "alt": "River 2" },
    { "src": "media/images/river-3.jpg", "alt": "River 3" }
  ]
}
```

You can also attach a picture to the **answer** with `answer.image`.

### Audio questions

1. Drop the file into `public/media/audio/` (`.mp3`, `.wav`, `.ogg` — anything
   the browser plays).
2. Set `"type": "audio"` and point `media.audio` at it:

   ```json
   {
     "id": "ir-4",
     "value": 400,
     "type": "audio",
     "prompt": "Name the instrument in this clip.",
     "media": { "audio": { "src": "media/audio/sitar-clip.wav" } },
     "answer": { "text": "What is the sitar?" }
   }
   ```

Add `"autoplay": true` to start it as the question opens — browsers may still
hold it back until the host has clicked something on the page, so the controls
are always shown.

For **both** an image and audio, use `"type": "image_audio"` and supply both.

The full format, with a worked example of every type and a table for every
field, is in **[docs/SCHEMA.md](docs/SCHEMA.md)**.

### How to play: the practice round

A gold **How to play** button sits at the left of the board header while the
Appetizers are on. It opens a practice board: two columns of five, covering
every kind of question the night can show, with a band over each one
explaining what it asks and how it is scored.

**Nothing in it counts.** The practice is a second game, played with the same
engine in its own memory. Scores, contracts and played tiles belong to it
alone, and they are never written to localStorage or to your autosave file.
Leaving throws them away; **Restart practice** starts them over. The real
board, its scores, its Undo history and the Midnight counter are untouched
whatever happens in there — there is a test that proves it.

The button is gone from Midnight onwards: by then the room has played.

**The two practice clips are yours to add.** The practice uses two sound
files that the repo does not ship, because they are somebody's music:

| File | What it should be |
| --- | --- |
| `public/media/tutorial/practice-opening.mp3` | The *Demon Slayer* opening, "Gurenge" by LiSA. Starter Course 400. |
| `public/media/tutorial/practice-piano.mp3` | The piano from *Your Lie in April*. Picture Platter 1,000. |

Drop them in with exactly those names and they play. Until then the practice
says *Clip not added yet: public/media/tutorial/practice-opening.mp3* in place
of the player, and everything else on the board works as normal. A few seconds
is plenty; nobody is scoring it.

To change the practice questions themselves, edit `public/data/tutorial.json`
— the same question shape as a real category, plus the two `coach` lines. See
`docs/SCHEMA.md`.

### Placeholder media

The repo ships generated placeholders so every question type works out of the
box: simple SVG cards in `public/media/images/` and short synthesised tones in
`public/media/audio/`. Replace them with real files — the JSON is the only
thing that needs to change.

---

## Changing the design

All of it lives in `src/theme/`: `tokens.css` (every design decision),
`base.css` (structure) and `skin.css` (skin). Components carry class names and
`data-*` attributes and nothing else — no inline styles, no hard-coded colours.

Change `--color-cell` in `tokens.css` and every board cell changes at once.

**[docs/THEMING.md](docs/THEMING.md)** lists every class name, every data
attribute, the full token table, and a step-by-step guide to replacing the
theme outright. The original design mockup is kept, unmodified, at
`docs/reference/Jeopardy mockup.html`.

---

## Tests

```bash
npm test
```

They cover the engine only — the part with no UI in it:

- **scoring** — awarding, deducting, going negative, parsing what the host typed
- **used cells** — marking, un-marking, Back vs. Home, Dessert's own key
- **schema validation** — a valid file, the wrong number of questions, a missing
  field, media that does not match the declared type, plus every shipped data
  file
- **loading** — missing files, malformed JSON, several problems at once
- **persistence** — the localStorage round trip, and surviving junk in storage
- **phases, contracts, the auction and the curios** — what each one pays, and
  what it refuses
- **a whole game** — 25 appetizer tiles, the auction, every curio cashed in
  and Dessert, driven through the real reducer with the real shipped data,
  checking every team's score at each checkpoint
- **undo** — what is recorded and what is not, one step back after each kind
  of action, the 30-step limit, and that it never reaches a save file
- **Dessert** — bet validation (including a broke team on credit), who the
  Offer reaches when scores tie, capped takes, a winner that bet less than a
  loser, ties split and rounded, folded teams left alone, a winner that bet 0,
  and re-applying or editing the bets undoing the previous settlement exactly

---

## Troubleshooting

### "The question data could not be loaded"

The app refuses to start on bad data rather than showing a half-empty board.
The error screen names the **file**, the **field** and the **problem**. Common
causes:

| Message | What to do |
| --- | --- |
| `questions — a category must have exactly 5 questions` | Count them. It must be exactly 5, no more, no fewer. |
| `questions[2].answer — Invalid input` | Question 3 (counting from 0) has no `answer`. Every question needs `answer.text`. |
| `(file) — is not valid JSON` | A trailing comma or a missing bracket. Open it in an editor — the position is in the message. |
| `(file) — not found or unreadable (HTTP 404)` | The file named in `board.json` is not in `public/data/categories/`. Check the spelling, including `.json`. |
| `type "image" requires at least one image` | You set `"type": "image"` but gave no `media.images`. |
| `media.audio — type "text" must not carry audio` | The `type` and the media disagree. See the table in [docs/SCHEMA.md](docs/SCHEMA.md). |
| `Unrecognized key…` | A typo in a field name (`anwser`, `promt`). Unknown fields are rejected on purpose, so a typo is never silently ignored. |
| `must be a relative path, not an absolute URL` | Media paths are relative to `public/`: `media/images/x.jpg`, not `/media/…` or `https://…`. |

Fix the file and reload — no restart needed.

Point your editor at `schema/category.schema.json` to catch most of this as you
type. In VS Code, add to `.vscode/settings.json`:

```json
{
  "json.schemas": [
    { "fileMatch": ["public/data/categories/*.json"], "url": "./schema/category.schema.json" },
    { "fileMatch": ["public/data/final.json"], "url": "./schema/final.schema.json" },
    { "fileMatch": ["public/data/board.json"], "url": "./schema/board.schema.json" }
  ]
}
```

### An image or audio file does not show up

The path is relative to `public/`, with no leading slash:
`media/images/eagle.png`, not `/media/images/eagle.png`. Check the file is
really in `public/media/…` and that the case matches — it matters when served.

### Audio does not play by itself

Browsers block autoplay until the host has interacted with the page. Press the
play button once; after that, `"autoplay": true` generally works for the rest of
the session.

### The board does not fit the screen

It is sized for 1920 × 1080 and 1366 × 768. Press F11 for fullscreen. Below
1100px wide the team bar drops to two rows of four. Very long category names
wrap and shrink; if one still looks cramped, shorten it.

### A score went in wrong

Open the question again (or any question) and award the correction: typing
`-400` for a team that should not have had it puts it back. Nothing is locked.
If a cell was greyed out by mistake, click it to restore it.

### Showing it to someone who is not at this machine

`npm run dev` only answers to this computer. To put it in front of the
committee, tunnel it — `ngrok http 5173`, or Cloudflare's quick tunnel — and
send the link. Vite refuses a request whose hostname it does not know, so
the tunnel providers are already named in `vite.config.ts`
(`server.allowedHosts`); a new tunnel URL from the same provider works
without editing anything. Another provider needs its domain added to that
list.

Two things to know. The link is open to anyone who has it while the tunnel
is up — `ngrok http 5173 --basic-auth user:password` puts a password on it.
And a tunnelled dev server is the slowest way to see the site: for a review,
`npm run build && npm run preview` serves the real thing.

### Scores survived a reset I did not want

"Reset game" asks for confirmation first and cannot be undone. If you are
mid-game and only want to fix one thing, correct it with a scoring adjustment
instead.

The confirmation carries one choice: **Start again from the castle gate**.
Ticked, the reset goes all the way back to the opening — the gate shuts, the
names are asked for again, and the ceremony can be played to a new audience.
Unticked (the default), it clears onto a fresh Appetizers board with the gates
already open, which is what you want between two heats of the same event.
Either way every score, used cell, contract, curio and Dessert bet is gone.

A reset also drops a **paused** autosave — a file from a previous sitting
that the browser never let the page back into — so the new game opens with a
clean *Autosave to file…* rather than last night's offer to reconnect. A file
the game is actually writing to is kept: you picked it for tonight, and the
reset is written to it like any other change.
