# Question data format

Every question lives in JSON under `public/`. Nothing about a question is ever
hard-coded in the app. Three kinds of file:

| File | What it is |
| --- | --- |
| `public/data/board.json` | The manifest: which category files to load, in left-to-right order. |
| `public/data/categories/<category-id>.json` | One category: a name and exactly **5** questions. |
| `public/data/final.json` | The single Dessert (final round) question. |
| `public/data/tutorial.json` | The practice round behind **How to play**. Loaded on its own. |

All of it is validated with Zod when the page loads (`src/engine/schema.ts`). If
anything is wrong you get a readable error screen naming the file, the field and
the problem — never a blank page.

Machine-readable copies of this document live in `schema/`:
`category.schema.json`, `final.schema.json`, `board.schema.json`,
`curios.schema.json`, `last-dance.schema.json`, `tutorial.schema.json`.

---

## `board.json`

```json
{
  "categories": [
    "world-capitals.json",
    "science-and-nature.json"
  ]
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `categories` | string[] | yes | File names inside `public/data/categories/`. Order is board order, left to right. The board is designed for 10. |

---

## A category file

```json
{
  "id": "world-capitals",
  "name": "World Capitals",
  "titleImage": "media/images/world-capitals/title.jpeg",
  "questions": [ /* exactly 5 */ ]
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | slug | yes | Lowercase letters, digits, single dashes. Unique across all categories. Conventionally matches the file name. |
| `name` | string | yes | Shown in the board header. The theme upper-cases it; write it normally. |
| `titleImage` | path | no | A picture to head the column **instead of** the name. Relative to `public/`, like every other `src`. |
| `questions` | Question[] | yes | **Exactly 5** (`QUESTIONS_PER_CATEGORY`). Board order, top to bottom. |

`name` stays required even with a `titleImage`: it is the picture's alt text,
and it is what the question screen's eyebrow, the scoring sheet and every
aria-label say. Nothing that is read aloud or read out by a screen reader
depends on a picture loading. The board fits the picture whole inside the
header bar, so a square one is fine; it is not cropped.

**Point values are per category.** One category can run 100–500 and the next
200–1000. Nothing in the app assumes they match. Values do not even have to
ascend — whatever you write is what the cell shows.

---

## A question

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | slug | yes | Unique **within its category**. Used to remember which cells are used, so changing an id forgets that cell's state. |
| `value` | integer | yes | Points on the board cell. May be any whole number. |
| `type` | `"text"` \| `"image"` \| `"audio"` \| `"image_audio"` | yes | Decides what the overlay shows. Must agree with `media` — see below. |
| `prompt` | string | no* | The clue. Required for `text`; optional when there is media. `\n` starts a new line, so a match-the-following clue can list its options separately. Over 120 characters the theme sets the clue and the answer smaller so they still fit one screen. |
| `media` | object | no* | `{ images?, audio? }`. Required by every type except `text`. |
| `media.images` | MediaImage[] | no | 1–16 images. **One** renders full size; **two or more** switch on numbered gallery mode; **eight or more** are laid out denser so two rows still fit. |
| `match` | object | no | The options teams must pair up — see below. |
| `imageLayout` | `"box"` \| `"tall"` | no | How a gallery is arranged. Defaults to `"box"`. See below. |
| `media.audio` | MediaAudio | no | `{ src, autoplay? }`. |
| `answer` | object | yes | `{ text?, image?, pairs? }` — needs `text`, `pairs`, or both. |
| `answer.text` | string | no* | Revealed by "Show answer". Required unless `answer.pairs` is given. A middle dot (` · `) splits it: **one** dot gives a name and the note hanging off it (`Galarian Stunfisk · Mimicry: it changes its type…`), **two or more** make a list of equals, set at one size down a column grid (`1 Aleph: … · 2 Bet: … · 3 Gimmel: …`). A trailing parenthetical rides beside the name, smaller. Nothing is rewritten — only split. |
| `answer.pairs` | [string, string][] | no* | The answer to a matching question — see below. |
| `answer.parts` | object[] | no | The question's points split across named parts — see below. |
| `answer.count` | object | no | A fixed figure for each distinct right thing named — see below. |
| `answer.image` | MediaImage | no | Optional picture shown beside the revealed answer. |
| `notes` | string | no | Host-only. Never rendered anywhere. |
| `imageRole` | `"clue"` \| `"illustration"` | no | What the pictures are **for**. Default `clue`. See below. |
| `imageFit` | `"frame"` \| `"whole"` | no | How **one** picture meets its frame. Default `frame`. See below. |
| `dailyDouble` | boolean | no | Accepted and preserved, but the game does not act on it yet. |

### MediaImage

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `src` | string | yes | Relative path under `public/`, e.g. `media/images/eagle.png`. No leading `/`, no `http://`. |
| `alt` | string | yes | What the picture shows. Required — it is also the fallback if the file is missing. |
| `label` | string | no | What the badge reads. Defaults to the picture's position (1, 2, 3…). Set `"A"`, `"B"`, `"C"`… to letter a second group, so one question can show two sets of pictures to match against each other. |
| `group` | string | no | Which set this picture belongs to. Pictures sharing a key are drawn on their own line, the sets in the order they first appear. The key is never shown — it only groups. Badges do not move: a picture still wears its `label`, or its position in the **whole** list. |

### MediaAudio

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `src` | string | yes | Relative path under `public/`, e.g. `media/audio/sitar.mp3`. |
| `autoplay` | boolean | no | Default `false`. Browsers may still block autoplay until the host interacts with the page. |

### How `type` and `media` must line up

| `type` | `media.images` | `media.audio` | `prompt` |
| --- | --- | --- | --- |
| `text` | must be absent | must be absent | **required**, unless the question carries a `match` table instead |
| `image` | **required** (1–7) | must be absent | optional |
| `audio` | must be absent | **required** | optional |
| `image_audio` | **required** (1–7) | **required** | optional |

A question with neither a prompt nor media is rejected.
Unknown fields are rejected too, so `"anwser"` is caught as a typo instead of
silently dropping your answer.

---

## Examples, one per type

### `text`

```json
{
  "id": "wc-2",
  "value": 200,
  "type": "text",
  "prompt": "At about 3,600 metres above sea level, this city is the highest seat of national government in the world.",
  "answer": { "text": "What is La Paz?" },
  "notes": "Sucre is Bolivia's constitutional capital — accept either with a nudge."
}
```

### `image` (one picture)

```json
{
  "id": "fs-3",
  "value": 600,
  "type": "image",
  "prompt": "This lunar module, pictured here, carried the first two people to the surface of the Moon in 1969.",
  "media": {
    "images": [
      { "src": "media/images/lunar-module.svg", "alt": "A four-legged lunar landing craft" }
    ]
  },
  "answer": { "text": "What is Eagle?" }
}
```

### `image` (a gallery — two or more pictures, auto-numbered)

```json
{
  "id": "st-5",
  "value": 1000,
  "type": "image",
  "prompt": "Match each stadium to the city it is in.",
  "media": {
    "images": [
      { "src": "media/images/stadium-1.svg", "alt": "Stadium 1" },
      { "src": "media/images/stadium-2.svg", "alt": "Stadium 2" },
      { "src": "media/images/stadium-3.svg", "alt": "Stadium 3" }
    ]
  },
  "answer": { "text": "1 London · 2 Kolkata · 3 Barcelona" },
  "notes": "One point per correct match."
}
```

### How a gallery is arranged (`imageLayout`)

Two or more pictures switch on gallery mode, and there are two ways to stand
them up. Pictures come in two shapes and neither layout flatters both, so the
question says which one it wants.

| Value | What it draws | Use it when |
| --- | --- | --- |
| `"box"` (default) | Every picture in its own cream panel, all the same size, landscape 4:3, the picture shown **whole** (`contain`) on a plain mat. Balanced rows. | The pictures are different shapes, or wide — screenshots, posters, panels. |
| `"tall"` | Portrait cards in one row, the picture **filling** the card (`cover`), cropped to fit. | The pictures are already portrait and crop well — character art, covers. |

Omit it and you get `"box"`. It is read only when there are two or more
images; one picture is drawn full size either way.

```json
{
  "id": "mtf-3",
  "value": 600,
  "type": "image",
  "imageLayout": "tall",
  "prompt": "Match each Stand to its user.",
  "media": { "images": [] },
  "answer": { "pairs": [] }
}
```

If the lettered half is pictures too, `"box"` puts the numbered pictures in
their own row or rows and the lettered ones underneath, same size and same
number of columns, so 1 sits above A. Numbers and letters never share a grid.

### `audio`

```json
{
  "id": "pt-2",
  "value": 400,
  "type": "audio",
  "prompt": "Name the stringed instrument you hear in this clip.",
  "media": {
    "audio": { "src": "media/audio/sitar-clip.wav" }
  },
  "answer": { "text": "What is the sitar?" }
}
```

### `image_audio`

```json
{
  "id": "kj-3",
  "value": 600,
  "type": "image_audio",
  "prompt": "Look at the drawer and listen: name the object being rattled.",
  "media": {
    "images": [
      { "src": "media/images/kitchen-drawer.svg", "alt": "A drawer full of odds and ends" }
    ],
    "audio": { "src": "media/audio/kitchen-clatter.wav", "autoplay": false }
  },
  "answer": { "text": "What is a jar of loose change?" }
}
```

### Matching options (`match`)

Every matching question is built from the same piece: a **labelled group of
options**. A group has a `labels` style — `numeric` (1, 2, 3…) or `alpha`
(A, B, C…) — and its `items`. The labels are generated, so the data holds only
the option text.

A question carries one or two groups:

| Groups | Use it when | How it renders |
| --- | --- | --- |
| **two** | both halves of the question are text | two columns side by side, rows aligned |
| **one** | the other half is the numbered picture gallery | a single wrapping row under the pictures |

Two groups must use **different** label styles, or their labels would collide.

**Two text groups** — Hunter x Hunter:

```json
{
  "id": "mtf-1",
  "value": 400,
  "type": "text",
  "prompt": "Hunter x Hunter: match each Nen type to the personality Hisoka says goes with it.",
  "match": {
    "groups": [
      { "labels": "numeric", "items": ["Enhancer", "Emitter", "Conjurer"] },
      { "labels": "alpha", "items": ["Whimsical liars", "Argumentative", "Simple and determined"] }
    ]
  },
  "answer": { "text": "1 C · 2 A · 3 B" }
}
```

**One lettered group against the pictures** — the gallery supplies 1, 2, 3…,
so the options only need A, B, C…:

```json
{
  "id": "mtf-3",
  "value": 600,
  "type": "image",
  "prompt": "JoJo's Bizarre Adventure: match each numbered picture to its lettered part.",
  "media": { "images": [ /* seven pictures, badged 1-7 */ ] },
  "match": {
    "groups": [
      { "labels": "alpha", "items": ["Phantom Blood", "Battle Tendency", "Stardust Crusaders"] }
    ]
  },
  "answer": { "text": "1 C · 2 A · 3 B" }
}
```

### Two sets of pictures to match (`label`)

When **both** halves are pictures, there is no `match` block at all: give the
second set of pictures explicit `label`s and the same pairing falls out.

```json
"media": {
  "images": [
    { "src": "media/images/mtf/200/instrument-1.jpeg", "alt": "A pair of scissors" },
    { "src": "media/images/mtf/200/instrument-2.jpeg", "alt": "A staff" },
    { "src": "media/images/mtf/200/character-a.jpeg", "alt": "Character A", "label": "A" },
    { "src": "media/images/mtf/200/character-b.jpeg", "alt": "Character B", "label": "B" }
  ]
}
```

### Pictures that only illustrate (`imageRole`)

Most pictures **are** the question: the rebus pieces, the faces to match, the
map with the blanks. They are badged 1, 2, 3… and they stay on screen while
the answer is read, because the answer talks about them. That is `"clue"`,
and it is the default.

Some only set the scene — Joel at his workbench, Zafkiel's clock face beside
a question about Zafkiel's bullets. Nothing refers to them by number, so they
are not badged; and because the media row takes only what the words leave, a
twelve-line answer would otherwise squeeze them into stamps smaller than
their own badges. Say so and they stand down while the answer is up:

```json
{
  "type": "image",
  "imageRole": "illustration",
  "prompt": "THE CLOCKMAKER'S NIGHTMARE…",
  "media": { "images": [ … ] }
}
```

### A picture shown whole (`imageFit`)

A clue with one picture is drawn in a wide gold window and cropped to fill
it, which is what a photograph wants: a Geoguessr street view, a still from
an episode. Both were shot wide, and the crop is what the design kit draws.
That is `"frame"`, and it is the default.

A page of manga is not wide. The Greatest Estate Developer panel is 1080 by
1858, and the window keeps a band through its middle and throws the rest
away — on screen, a mouth. The panel *is* the question, so say so and it is
shown entire, in its own proportions, as large as the clue screen allows:

```json
{
  "type": "image",
  "imageFit": "whole",
  "prompt": "Guess the Manhwa.",
  "media": { "images": [ { "src": "…/200_pts.png", "alt": "A manhwa panel" } ] }
}
```

The gold edge, the radius and the shadow are the same; they are cut to the
picture instead of the picture being cut to them. A picture smaller than the
room available is left at its own size rather than blown up. Only a clue with
a single picture asks this — a gallery already shows its pictures whole, and
`imageLayout` says what shape its boxes take.

### Pictures that belong together (`group`)

A rebus spells one word with its first pictures and the next with the rest,
and both runs are numbered — nothing about the badges could tell them apart.
Name the sets and each takes a line of its own:

```json
"media": {
  "images": [
    { "group": "first", "src": "media/images/rg/200/Redo.png", "alt": "A redo arrow" },
    { "group": "first", "src": "media/images/rg/200/OF.png", "alt": "The blue \"OF\" logo" },
    { "group": "second", "src": "media/images/rg/200/Nuke.png", "alt": "A cartoon bomb" },
    { "group": "second", "src": "media/images/rg/200/E.png", "alt": "The letter E" }
  ]
}
```

The badges still run 1, 2, 3, 4 straight through, so the answer can say
"pictures 1–2" and mean it. Leave `group` off every picture and the old
split stands: numbers on one line, letters on the next.

### The answer to a matching question (`answer.pairs`)

Rather than reciting "1 D · 2 F · 3 B", a matching question states its answer
as **pairs of labels**, and revealing it lines the two sides up — picture
beside picture, or picture beside the phrase it goes with, an arrow between.

```json
"answer": {
  "pairs": [["1", "E"], ["2", "A"], ["3", "G"], ["4", "C"], ["5", "F"], ["6", "B"], ["7", "D"]]
}
```

Each label names something in the same question — a picture badge (`"1"`, or
the picture's own `label`) or an option in a `match` group. Both are checked at
load time: a label that names nothing, or one paired twice, is an error.

`answer.text` may be left out entirely when `pairs` is present; the pairs are
the answer. Revealing them hides the clue gallery and the option list, since
they hold the same pictures.

### Splitting a question's points (`answer.parts`)

By default a question is all-or-nothing: the host marks one team right and it
gains the whole `value`. A question whose answer has several separately
scored pieces carries `parts` instead, and the host ticks the ones each team
got:

```json
"answer": {
  "text": "X = Fate/stay night: Unlimited Blade Works · Y = Ufotable · Z = \"Unlimited Budget Works\" (300 + 200 + 300)",
  "parts": [
    { "label": "X", "points": 300 },
    { "label": "Y", "points": 200 },
    { "label": "Z", "points": 300 }
  ]
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `label` | string | yes | What the host sees on the button. Keep it short — a word or two. |
| `points` | integer > 0 | yes | What that part is worth. |

The parts **must add up to the question's `value`**, and their labels must be
unique; both are checked at load. A question cannot carry both `pairs` and
`parts` — a matching question already splits its value equally across its
pairs, so the host enters a count instead.

### Counting answers (`answer.count`)

Some questions ask for *as many as you can*: "state the effects of any 10 of
Zafkiel's 12 bullets — 100 points for each distinct correct effect". The host
does not tick anything; they enter **how many** the team got, and the question
says what one is worth:

```json
"answer": {
  "text": "1 Aleph: speeds up the target's time · 2 Bet: slows the target's time · …",
  "count": { "points": 100, "max": 12 }
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `points` | integer > 0 | yes | What each distinct right one is worth. |
| `max` | integer ≥ 1 | yes | The highest number the host can enter. |

It may also be the plain way to say *this question has two answers*: the
rebus above is a 200 whose `count` is `{ "points": 100, "max": 2 }`, so each
anime a team names is worth 100 and both are the full 200. When a question
carries `count` its answer text is set as a **list** from two items up, not
as a name with a note after it — the host reads it as a checklist to score.

It **does not have to add up to `value`**, and that is the point of it: above,
twelve at 100 pays **1,200 on a 1,000 question**, because two of the bullets
are manga-only and naming them is a bonus. A **wrong** answer still costs the
whole `value`, not `points`.

A question is scored **one way**: `count` cannot be combined with `pairs` or
`parts`, and that is checked at load.

> **`count` is not a matching question's count.** They both take a number from
> the host and they are opposites in every other way. The engine calls this
> plan **`tally`** so the two cannot be confused in code:
>
> | | matching (`pairs`) | `count` → the `tally` plan |
> | --- | --- | --- |
> | one is worth | `value × correct / pairs` | `points`, flat |
> | the most a team can take | the question's `value` | `points × max`, which may be more |
> | the pool | shared: the matches run out | shared: the answers run out too |
>
> Both pool their ceiling across the table, because the things being counted
> exist once: twelve bullets are twelve bullets however many teams are
> playing. Give one team all twelve and the sheet will not let anybody else
> be raised.

### An answer with a picture

```json
{
  "id": "pt-3",
  "value": 600,
  "type": "image",
  "prompt": "This flag belongs to the country in the answer.",
  "media": { "images": [{ "src": "media/images/answer-flag.svg", "alt": "A simple two-colour flag" }] },
  "answer": {
    "text": "What is Austria?",
    "image": { "src": "media/images/answer-flag.svg", "alt": "The flag of the answer country" }
  }
}
```

---

## `final.json`

The question shape above, **plus** a `category` title, the three prompts the
jester deals, and the sealed list he opens afterwards.

```json
{
  "id": "dessert-fit-the-brief",
  "category": "Fit the Brief",
  "value": 0,
  "type": "text",
  "prompt": "Name as many anime as you can that fit the prompt your team picks. 90 seconds.",
  "prompts": [
    "A character who hides behind a mask",
    "A feast, a banquet or a cursed meal",
    "Someone who signs away their soul"
  ],
  "obviousList": ["Naruto", "One Piece", "Death Note"],
  "answer": { "text": "Every title on the jester's list costs that team 1 from its count." },
  "notes": "Enter the counts on the Counts step; the website does the settlement."
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `category` | string | yes | Shown beside the "Dessert" label. |
| `prompt` | string | yes | The instruction read out before the cards are dealt. |
| `prompts` | string[] | yes | **Exactly three**: the cards A, B and C the jester deals. Each team answers whichever it picks. Shown at the *clue* step. |
| `obviousList` | string[] | yes | **1 to 20** titles, no two the same (case ignored). The jester's sealed list, opened at the *Jester's hand* step: every title on it costs the team that wrote it **1** from its count, so a count can go below zero. |
| `value` | integer | yes | Part of the shared shape, but **not displayed** — Dessert is settled from each team's bet and the host's count of its list, not from the question's value. `0` is the convention. |

The engine never reads the lists themselves: the host enters one **count** per
team and the engine settles from the counts and the bets. `obviousList` is
there to be read out, and to be seen on screen, not to be matched against
anything automatically.

Dessert also supports `media`, exactly like any other question.

---

## `curios.json`

The lots sold at the Midnight Auction, **in the order they go under the
hammer**. Curios are data, exactly like questions: the rules text lives here,
not in code.

```json
{
  "curios": [
    {
      "id": "the-last-dance",
      "name": "The Last Dance",
      "startingBid": 300,
      "effect": "You and a partner team dance through four 500-point questions off the board. Each right answer: both +500 and on. A wrong answer: both −500 and the dance ends.",
      "flavour": "The music slows. One by one, the dancers leave the floor…"
    }
  ]
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | slug | yes | Lowercase, dashes. Unique across the file; it keys the holdings in a save. |
| `name` | string | yes | What the auctioneer calls it. |
| `effect` | string | yes | The rule in one line. This is what the host reads out. |
| `flavour` | string | no | Longer text, for atmosphere. |
| `startingBid` | integer ≥ 0 | yes | Bidding opens here. A sale recorded below it is refused. |
| `image` | relative path | no | A picture of the lot, relative to `/public`. The `name` is its alt text. |

Bidding itself happens out loud — the app records the outcome, not the
bidding. `BID_STEP` (50) in `constants.ts` is display only: it tells the room
what one raise is worth.

---

## `last-dance.json`

The questions played off the board by two teams at once, when the **Last
Dance** curio is cashed in. The same shape as a board question, with two extra
rules: **every one is worth exactly 500**, because that is what the curio
promises, and there are **exactly four of them**, because the curio dances
through all four in the order they are listed. A question worth anything else,
or a file with three or five, is rejected at load.

```json
{
  "questions": [
    {
      "id": "dance-1",
      "value": 500,
      "type": "text",
      "prompt": "Name the two anime that share a director.",
      "answer": { "text": "…" },
      "notes": "Step 1 of 4. Both gain 500 and dance on, or both lose 500 and it ends."
    }
  ]
}
```

Exactly four questions, in the order they are danced: the pair answers the
first, and a right answer sends them on to the second. A wrong answer at any
step costs both teams 500 and the dance ends there, so the later questions may
never be seen — they are still required, because the host cannot know in
advance how far the pair will get.

Ids must be unique within the file. These questions never appear on the board,
never count towards the 25-tile midnight threshold, and are not affected by
contracts or curios.

> The two shipped questions are **placeholders**. Replace them before the
> event.

---

## `tutorial.json`

The practice round behind **How to play**, which the host can open from the
Appetizers board so the room learns the game before it starts. Two columns of
five — ten tiles, covering every kind of question the night can show.

A practice question is an **ordinary question**: the same shape, rendered by
the same components, because the whole point is that players see exactly what
the night will look like. One thing is added. `coach` is the pair of lines the
practice band shows over the tile:

```json
{
  "categories": [
    {
      "id": "starter-course",
      "name": "Starter Course",
      "questions": [
        {
          "id": "sc-1",
          "value": 200,
          "type": "text",
          "prompt": "Ash Ketchum's very first Pokémon refuses to ride in its Poké Ball…",
          "answer": { "text": "Pikachu" },
          "coach": {
            "question": "A plain question. The host reads it out, teams buzz in…",
            "answer": "One team can be right: +200. Every team that answers wrong: −200…"
          }
        }
      ]
    }
  ]
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `categories` | array | yes | Exactly **2** columns. |
| `categories[].id` | slug | yes | Unique across the two. |
| `categories[].name` | string | yes | The column header on the practice board. |
| `categories[].questions` | array | yes | Exactly **5**, the ordinary question shape. |
| `…questions[].coach.question` | string | no | Shown while the clue is up: what this kind of question asks. |
| `…questions[].coach.answer` | string | no | Shown once the answer is up: how this kind of question is scored. |

`coach` is optional — a question with nothing to explain simply has none, and
the band falls back to the type name alone.

**It is loaded on its own.** `loadTutorial()` is a separate call from
`loadContent()`, made the first time the host opens How to play. A
`tutorial.json` that will not parse shows its problem inside the practice
screen and nowhere else: the Gala still opens, the board still plays. That is
deliberate, and there is a test for it.

**Its pictures and clips** live in `public/media/tutorial/`. The ten pictures
ship with the repo. The two clips — `practice-opening.mp3` and
`practice-piano.mp3` — are the club's to add; until they are there the player
says so in place of the clip, and nothing else breaks.

**Nothing it does is remembered.** The practice is played in a second game
state that is never written to localStorage or the autosave file. See the
README's host guide.

---

## Changing the shape

The question shape is defined in four places. Change them in the same commit or
they drift apart:

1. `src/engine/schema.ts` — the Zod schema (what actually runs)
2. `schema/category.schema.json`, `schema/curios.schema.json`, `schema/last-dance.schema.json` and `schema/tutorial.schema.json` — editor validation
3. `docs/SCHEMA.md` — this file
4. `public/data/**` — the data itself

`npm test` checks the shipped data against the Zod schema (`tests/data.test.ts`
reads every file `board.json` names, plus `final.json`, `curios.json` and
`last-dance.json`; `tests/tutorial.test.ts` reads `tutorial.json`), so a
mismatch between 1 and 4 fails the suite.
