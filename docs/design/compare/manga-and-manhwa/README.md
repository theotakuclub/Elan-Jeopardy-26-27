# Manga and Manhwa Panels — 30 Dec

Five picture clues in slot 7, where `wordplay.json` was standing in. No
design-kit screen draws this column: it is an ordinary one-picture clue, so
the comparison here is between the panels as they first landed and the panels
as the host should see them.

## The crop, and why `imageFit` exists

A clue with one picture is drawn in a fixed 1187×680 gold window with
`object-fit: cover`. Every panel here is taller or squarer than that window:

| Question | Panel | Shape | Cropped to the window |
| --- | --- | --- | --- |
| mmp-1 · 200 | 1080×1858 | 0.58 | 63% of the page gone — a mouth |
| mmp-2 · 400 | 973×1621 | 0.60 | 58% gone |
| mmp-3 · 600 | 720×1141 | 0.63 | 60% gone |
| mmp-4 · 800 | 900×620 | 1.45 | 17% off the top and bottom |
| mmp-5 · 1000 | 882×857 | 1.03 | 41% gone |

All five now carry `"imageFit": "whole"`, so each is shown entire in its own
proportions inside the same gold edge.

## The shots

`mmp-<value>-clue--1920.jpg` and `-answer--1920.jpg` for all five, plus every
clue at `--1366.jpg`, and the board at both sizes with the new column between
Rias Gremory Pics and Shonen Slop.

Measured on screen at 1920×1080 — picture box, against the panel's own size:

| | box | natural |
| --- | --- | --- |
| 200 | 419×716 | 1080×1858 |
| 400 | 432×716 | 973×1621 |
| 600 | 454×716 | 720×1141 |
| 800 | 906×626 | 900×620 |
| 1000 | 737×716 | 882×857 |

The 800 sits at its own size rather than being stretched to the 716 ceiling:
blowing a 900-pixel panel up to 1039 adds no detail. Everything else is
bounded by the ceiling. Nothing scrolls at 1920×1080 or at 1366×768, where
the same figures scale by 0.711.
