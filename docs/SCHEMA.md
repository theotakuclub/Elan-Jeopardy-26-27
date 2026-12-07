# Question data format

Every question lives in JSON under `public/`. Nothing about a question is ever
hard-coded in the app. Three kinds of file:

| File | What it is |
| --- | --- |
| `public/data/board.json` | The manifest: which category files to load, in left-to-right order. |
| `public/data/categories/<category-id>.json` | One category: a name and exactly **5** questions. |
| `public/data/final.json` | The single Final Jeopardy question. |

All of it is validated with Zod when the page loads (`src/engine/schema.ts`). If
anything is wrong you get a readable error screen naming the file, the field and
the problem — never a blank page.

Machine-readable copies of this document live in `schema/`:
`category.schema.json`, `final.schema.json`, `board.schema.json`.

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
  "questions": [ /* exactly 5 */ ]
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | slug | yes | Lowercase letters, digits, single dashes. Unique across all categories. Conventionally matches the file name. |
| `name` | string | yes | Shown in the board header. The theme upper-cases it; write it normally. |
| `questions` | Question[] | yes | **Exactly 5** (`QUESTIONS_PER_CATEGORY`). Board order, top to bottom. |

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
| `media.images` | MediaImage[] | no | 1–7 images. **One** renders full size; **two or more** switch on numbered gallery mode. |
| `media.audio` | MediaAudio | no | `{ src, autoplay? }`. |
| `answer` | object | yes | `{ text, image? }`. |
| `answer.text` | string | yes | Revealed by "Show answer". |
| `answer.image` | MediaImage | no | Optional picture shown beside the revealed answer. |
| `notes` | string | no | Host-only. Never rendered anywhere. |
| `dailyDouble` | boolean | no | Accepted and preserved, but the game does not act on it yet. |

### MediaImage

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `src` | string | yes | Relative path under `public/`, e.g. `media/images/eagle.png`. No leading `/`, no `http://`. |
| `alt` | string | yes | What the picture shows. Required — it is also the fallback if the file is missing. |

### MediaAudio

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `src` | string | yes | Relative path under `public/`, e.g. `media/audio/sitar.mp3`. |
| `autoplay` | boolean | no | Default `false`. Browsers may still block autoplay until the host interacts with the page. |

### How `type` and `media` must line up

| `type` | `media.images` | `media.audio` | `prompt` |
| --- | --- | --- | --- |
| `text` | must be absent | must be absent | **required** |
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

The question shape above, **plus** a `category` title.

```json
{
  "id": "final-authors",
  "category": "Famous Authors",
  "value": 0,
  "type": "text",
  "prompt": "His novel, published in two parts in 1605 and 1615, follows a self-made knight who mistakes windmills for giants.",
  "answer": { "text": "Who is Miguel de Cervantes?" },
  "notes": "Accept “Cervantes”. The novel is Don Quixote."
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `category` | string | yes | Shown beside the "Final Jeopardy" label. |
| `value` | integer | yes | Part of the shared shape, but **not displayed** — Final Jeopardy is scored from per-team wagers. `0` is the convention. |

Final Jeopardy also supports `media`, exactly like any other question.

---

## Changing the shape

The question shape is defined in four places. Change them in the same commit or
they drift apart:

1. `src/engine/schema.ts` — the Zod schema (what actually runs)
2. `schema/category.schema.json` — editor validation
3. `docs/SCHEMA.md` — this file
4. `public/data/**` — the data itself

`npm test` checks the shipped data against the Zod schema, so a mismatch
between 1 and 4 fails the suite.
