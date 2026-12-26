# Dessert: built against drawn

Every Dessert screen as the app renders it at **1920×1080**, beside the
picture it was built from. The built shots were taken with Playwright through
`npm run dev`, with the design's own example table seeded (Team 1–8 on
3,400 / 2,200 / 5,100 / 900 / −600 / 4,200 / 2,800 / 1,500, bets
1,500 / 1,000 / 800 / 500 / 1,000 / 2,000 / 2,800 / 1,000, Teams 4 and 8
folded, counts 9 / 6 / 11 / — / 13 / 4 / 10 / —).

| Screen | Drawn | Built |
|---|---|---|
| Ready | [Dessert-Ready.jpg](../../../../design/screens/Dessert-Ready.jpg) | [built](./Dessert-Ready--built.jpg) |
| Bets | [Dessert-Bets.jpg](../../../../design/screens/Dessert-Bets.jpg) | [built](./Dessert-Bets--built.jpg) |
| The Offer | [Dessert-Offer.jpg](../../../../design/screens/Dessert-Offer.jpg) | [built](./Dessert-Offer--built.jpg) |
| The clue | [Dessert-Clue.jpg](../../../../design/screens/Dessert-Clue.jpg) | [built](./Dessert-Clue--built.jpg) |
| Jester's hand | [Dessert-Jester.jpg](../../../../design/screens/Dessert-Jester.jpg) | [built](./Dessert-Jester--built.jpg) |
| Counts | [Dessert-Counts.jpg](../../../../design/screens/Dessert-Counts.jpg) | [built](./Dessert-Counts--built.jpg) |
| Reveal | [Dessert-Reveal.jpg](../../../../design/screens/Dessert-Reveal.jpg) | [built](./Dessert-Reveal--built.jpg) |
| Winner | [Dessert-Winner.jpg](../../../../design/screens/Dessert-Winner.jpg) | [built](./Dessert-Winner--built.jpg) |
| Winner, tied | [Dessert-Winner-Tie.jpg](../../../../design/screens/Dessert-Winner-Tie.jpg) | [built](./Dessert-Winner-Tie--built.jpg) |

## The riffle

`Dessert-Riffle--steps.jpg` draws the shuffle in twelve steps. Ours is pinned
with `document.getAnimations()` at the six moments below — a virtual clock
does not move a CSS animation on, so the only way to photograph a keyframe
mid-flight is to seek it.

| At | Built | What should be happening |
|---|---|---|
| 0.30 s | [frame](./Dessert-Riffle-00300ms.jpg) | the squared deck, the moment the shuffle starts |
| 0.75 s | [frame](./Dessert-Riffle-00750ms.jpg) | first cut: two halves apart at ±7° |
| 1.10 s | [frame](./Dessert-Riffle-01100ms.jpg) | first riffle: the halves dropping back interleaved |
| 1.40 s | [frame](./Dessert-Riffle-01400ms.jpg) | squared again between the passes |
| 2.00 s | [frame](./Dessert-Riffle-02000ms.jpg) | second cut, mirrored |
| 3.00 s | [frame](./Dessert-Riffle-03000ms.jpg) | the tap has landed; the deal is about to start |

## Where ours differs from the picture, and why

- **The figures.** The design's example pays the pot winner +4,000 and every
  loser −800. Our engine's rule is per pair — each winner takes the smaller of
  the two bets from each loser, capped for a team in the red — so the same
  fixture pays +4,850 and −1,000. The pictures were drawn to a rounder sum.
  **The Gala still goes to Team 3**, which is the fact the fixture exists for.
- **The content.** The prompts and the ten jester names are placeholders and
  longer than the real ones will be, so the text overruns its card on the clue
  and the jester's table. That is the parked content, not the layout.
- **The clue's rule chips.** The picture draws three; we draw a fourth,
  **Scoring rule**, because it is the only place `final.answer.text` is shown.
- **A face-down reveal card** says NEXT or LAST where the picture prints the
  team name. The order is lowest count first, so the names would hand the room
  the ranking before the first card turned.
- **The pot's coin** on the payout chip is a plain gold disc; the picture
  engraves a pentacle on it.
