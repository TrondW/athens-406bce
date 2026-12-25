# The look: silver and olive

Everything on the screen that is not the city follows one object: the Athenian silver coin. A picture is struck into a
sunken square. In its corner is an olive twig. Beside it stand three letters. The owner chose this direction on
24 December 2026 because the earlier interface (cream cards, terracotta, a book serif) looked like any generated page.

One source for the values: `src/ui/look.css`, and `src/ui/look.js` for what is drawn on a canvas. No other file writes a
colour or a typeface by hand. `test/look.test.mjs` checks this.

## Colours and what they mean

| Name | Where | Meaning |
| --- | --- | --- |
| `--olive`, `--night`, `--olive-up`, `--olive-mid` | strips over the city, head of a sheet, chosen button | the ground everything stands on |
| `--silver`, `--silver-2`, `--silver-3`, `--metal` | sheets to read, plain buttons; `--metal` for the one main action and for keys | what is at hand |
| `--leaf` (dark ground), `--leaf-ink` (silver) | the way, the next thing, a voice's name, focus | what grows |
| `--copper`, `--copper-ink` | loss, danger, refusal | something is wrong: in 406/5 Athens struck coins that were silver only on the outside |
| `--gold`, `--gold-ink` | rare honours, the sun, grain and oil | from the golden Victories the city melted down in 407/6 |

Not used: cream or beige grounds, terracotta as an accent, gradients of two hues, blurred glass, glows (one exception, under Shapes).
Small text keeps 4.5:1. On `--olive-mid` only white; on `--silver-3` only ink and olive.

## Letters

- **Attic 406** (`--name`): our own capitals, after stonecutters' letters in Athens around 440–405 BCE. For names, headings,
  buttons and keys. No accents, as on the stones. Written by `tools/typeface.mjs`.
- **Stoichedon 406** (`--grid`): the same letters, each in an equal cell, line under line, as public inscriptions were set.
  Only for the title.
- **The text face** (`--read`): GFS Neohellenic of the Greek Font Society, for everything one reads. Sentences are never set in
  capitals. Bold has no accented Greek; Greek names stand in the regular.
- Sizes 16, 18, 21, 26, 34, titles 44 to 92, all times `var(--words)`. A second line under a name is smaller and comes below it, never above.

## Shapes

- Corners are square. Only coins are round: the goal, the moon, touch buttons.
- The owl of the title and of the icons is struck by `tools/coin.mjs` from the dies of the game's own coins; the olive
  branch is drawn by `tools/branch.py`. Do not redraw either by hand.
- One thing in the city has a light of its own: the sign over whoever he has to see now (the struck owl) and over what he has
  to put his hand to (a silver leaf, hanging). The same two signs, and only for the first errand, stand on the maps.
- What can be done here lies in a sunken square (a thin line inside the edge).
- The olive branch divides a head from its sheet and shows how far something has come. One branch to a surface.
- Words over the city stand on an olive strip that starts at an edge of the screen. Nothing floats as a rounded card.
- Nothing lies over a face in a conversation: the words stand on the ground below the picture.
- What is overheard in the street has its own strip, the speaker's name in leaf green above the words, and lies over the city
  above the place of a key hint. The two never cover each other: `src/life/hud/priority.js` says who may speak.
- On a telephone the words stand clear of the thumbs. One that lies on its side shows the title on one line, the olive field
  over the whole picture and the coin at its right.

## Pictures of the crafts

What is carried in the satchel and what lies on a stall is struck in silver from one drawing (`#struck` and `#struck-large` in
`index.html`). The pictures of the crafts are drawn like the engraved silver cups of the time: figures in silver on olive-black, a few parts gilded. A thing made of clay
stays clay. Cup painting stays red-figure, because there the picture is the object.

## Settings that change the look

`.strong` (more contrast), `.safe` (copper becomes blue), `.plain-font` (the system's letters everywhere), `.still` (no movement),
`--words` (letter size).
