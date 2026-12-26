"""Generate src/theme/parts/riffle.css from the design's own jr-k0..jr-k9.

The design writes the shuffle as ten hand-rolled keyframe tracks in device
pixels. We keep the timings exactly, turn the horizontal reach into a share
of the card's width (the clue's deck is smaller and the design scales the
same way) and the vertical nudges into --step units, so the deck scales with
the room.
"""
import io, re, sys

SRC = '/home/tanish/Elan-Jeopardy-26-27/design/source/Dessert-Jester.dc.html'
OUT = '/home/tanish/Elan-Jeopardy-26-27/src/theme/parts/riffle.css'

html = io.open(SRC, encoding='utf-8').read()

CARD_W = 250.0  # the jester deck's card, which jr-k* was written against

tracks = {}
for m in re.finditer(r'@keyframes jr-k(\d)\{(.*?)\}\n', html, re.S):
    k = int(m.group(1))
    stops = re.findall(
        r'([\d.]+)%\{transform:translate\((-?[\d.]+)px,(-?[\d.]+)px\) rotate\((-?[\d.]+)deg\)\}',
        m.group(2))
    tracks[k] = [(float(a), float(b), float(c), float(d)) for a, b, c, d in stops]
assert len(tracks) == 10, len(tracks)
assert all(len(v) == 13 for v in tracks.values()), {k: len(v) for k, v in tracks.items()}


def px(v):
    """A vertical nudge, in design pixels."""
    if v == 0:
        return '0px'
    return f'calc({v:g} * var(--step))'


def xs(v):
    """A horizontal reach, as a share of the card's width."""
    if v == 0:
        return '0px'
    return f'calc({v / CARD_W:.4f} * var(--riffle-card-w))'


def stop(pct, x, y, rot):
    return (f'  {pct:g}% {{\n    transform: translate({xs(x)}, {px(y)})'
            f' rotate({rot:g}deg);\n  }}\n')


parts = ["""/* ==========================================================================
   The riffle — one deck, two screens

   `<RiffleDeck>` is ten face-down cards squared into a stack. They cut into
   two halves, bend, drop back one at a time from the bottom up, do it again
   the other way round, and tap square: two passes of 1.2s, 2.75s in all,
   starting 0.3s after the screen opens.

   GENERATED from design/source/Dessert-Jester.dc.html's jr-k0…jr-k9 (see
   scratch/genriffle.py in the build log): the stop times are the design's to
   the hundredth of a percent. What changed is units — the horizontal reach is
   a share of --riffle-card-w, because the clue's deck is 215px wide where the
   jester's is 250, and the design scales it exactly that way; the vertical
   nudges are --step pixels.

   The deck's RESTING state is spent: every card sits at opacity 0, and the
   keyframes hold it on the table until the deal takes it. So a reload, or a
   browser told to leave motion alone, lands on a table with the cards dealt
   and no deck left on it — the truth of the screen.
   ========================================================================== */

.riffle {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  /* Decoration between the host and the cards: it must never eat a click. */
  pointer-events: none;
}
.riffle__card {
  position: absolute;
  left: 0;
  top: 0;
  width: var(--riffle-card-w);
  height: var(--riffle-card-h);
  margin: calc(var(--riffle-card-h) / -2) 0 0 calc(var(--riffle-card-w) / -2);
}

/* The card itself. It rests gone — see the note above. */
.riffle__take {
  position: absolute;
  inset: 0;
  box-sizing: border-box;
  padding: calc(10 * var(--step));
  border-radius: var(--dessert-card-radius);
  background: var(--card-back-mount);
  box-shadow: var(--card-shadow);
  opacity: 0;
  animation: riffle-take var(--duration-riffle-take) linear var(--take-wait, 0s) both;
}
.riffle__take::before {
  content: '';
  position: absolute;
  inset: calc(10 * var(--step));
  border-radius: calc(8 * var(--step));
  border: calc(2 * var(--step)) solid var(--felt-frame-gold);
  background: var(--card-back);
}
@keyframes riffle-take {
  0% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}
"""]

for k in range(10):
    base_x, base_y = 0.5 * k, -1.4 * k
    parts.append(f"""
.riffle__card[data-card='{k}'] {{
  z-index: {k + 1};
  transform: translate({xs(base_x)}, {px(base_y)});
  animation: riffle-k{k} var(--duration-riffle) var(--easing-riffle) var(--delay-riffle) both;
}}
@keyframes riffle-k{k} {{
""")
    parts.append(''.join(stop(*s) for s in tracks[k]))
    parts.append('}\n')

parts.append("""
/* The top card leaves first, so the deck empties under the deal. The wait is
   set per screen: it is the moment the card dealt in its place takes off. */
""")
for k in range(10):
    parts.append(
        f".riffle__card[data-card='{k}'] .riffle__take "
        f"{{ --take-wait: var(--take-{k}, 0s); }}\n")

io.open(OUT, 'w', encoding='utf-8').write(''.join(parts))
print('wrote', OUT)
