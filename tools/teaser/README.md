# The 60-second teaser, 26 December 2026

The film is made by the game itself: no footage, music or pictures from outside. The owner has seen and accepted it.

The finished films are `out/teaser/athens-406bce-teaser-4k.mp4` and `-1080p.mp4`. They are too large for git and stay on the owner's disk, as do the shots.

## Making it again

Everything runs in a work folder, here called `W`, with `T` for this folder. Shots, lettering and sound land in `W`. It needs Google Chrome, ffmpeg and python3.11 with numpy, scipy and OpenCV.

```bash
T=$PWD/tools/teaser; W=$PWD/out/teaser/work; mkdir -p $W/shots $W/audio/v $W/prev; C=$PWD; cd $W
```

| Step | Command in `W` | Result |
| --- | --- | --- |
| Lists of shots | `python3.11 $T/teaser.py; python3.11 $T/games.py` | `teaser.json` (a set camera), `games.json` (the running game) |
| The film page | `node $T/stage.mjs $C $W film &` | the city, open and waiting for orders |
| The plan as light on the ground, for the `a-*` shots | `node $T/ask.mjs $W film =$T/lines.js 90` | the outlines from `data/survey`, the mask by which the city rises, and the bare ground |
| The game page | `node $T/stage.mjs $C $W game &`, then `node $T/ask.mjs $W game =$T/opening.js 60` and `=$T/scenes.js` | the story, open and waiting |
| The yard, for `l-home` | `node $T/ask.mjs $W game '{"js":"window.__HOME=await import(\'/src/world/home-site.js\');return 1"}'` | |
| Look for a camera | `python3.11 $T/scout.py film OUT.jpg 'name\|x,y,z\|tx,ty,tz\|fov\|hour\|rel'` | one picture |
| Shoot | `python3.11 $T/shoot.py film teaser.json ID… --size 3840x2160 --blur 4 --out shots` (`game games.json` for the others) | `shots/ID.mp4`; the ride wants `--blur 12` |
| The opening | `python3.11 $T/rise.py shots shots/rise.mp4` | the dig plan growing into the city, out of the four `a-*` shots |
| Lettering | `node $T/type.mjs all` (`span 0 10`: only the opening card; `tail 55`: only the end) | `type/*.png`, `type/map.json` |
| Voices of the city | `node $C/tools/sound-render.mjs $W/audio/v NAME…`, the names that `mix.py` calls | `audio/v/NAME-1.wav` |
| Music | `node $T/score.mjs audio/stems` | the game's own instruments, 24 bars at 96 beats a minute |
| Mix | `python3.11 $T/mix.py audio/mix.wav` | the sound, 60 s |
| Look before the cut | `python3.11 $T/look.py OUT.jpg SHOT START t…` | pictures with their lettering |
| Cut and check | `zsh $T/finish.sh $C/out/teaser` | both films, then length, dark or frozen frames, cuts and loudness |
| Close the pages | `node $T/ask.mjs $W film '{"quit":1}'` and `… game …` | no Chrome left running |

## What it says, and where that comes from

- **"296 excavated finds"** are the entries of our register, 150 of them stretches of street: `data/archaeology/agora.json` (72), `east.json` (68), `hills.json` (56) and `roads.json` (100). Each has been weighed against summer 406: 116 fit, 137 cannot be dated closely enough, 43 are out. Never write "every known dig": the project does not hold every one.
- **"777 notes"** are the marked statements in the ten place files of `src/data/learn`: 418 attested, 130 likely, 229 ours.
- **"A bowl in the right hand"** is marked likely in the film. Our note at the Erechtheion speaks of a bowl and names no hand. Open the source, or leave out "right" in the next cut.
- **"201 men"** is the size of the court in book two.
- The opening card: "An open-world game and a living museum. Athens, 406 BCE, rebuilt in 3D from the archaeology."

If one of these numbers changes in the data, change `type.html` as well.

## Tried again

On 26 December the lists of shots, the opening card, the sound mix and the whole opening (at 960 × 540) were made again from this folder. They match the film. The other shots were not taken again.

## Still open

Nobody has judged the sound by ear; it was measured (4K: -14.2 LUFS, peak -1.3 dBFS; 1080p: -14.3 and -1.6). The end card carries no web address.
