# Sound

Every sound of the game is our own work, computed from noise, struck modes, strings, reeds and throats. Nothing is recorded. A worker (`src/sound/bank-worker.js`) renders each sound into a short buffer before it is needed; the page only plays buffers.

## For whoever needs a sound

```js
import {cue} from '../life/hud/cues.js';
cue(audio,'jar-break-large',{at:[x,y,z]});   // at a place: softer, duller and to its side when far off, dull behind a wall
cue(audio,'jostle',{side:-.4,hard:.7});      // at hand, a little to the left, softer
cue(audio,'coin',{at:.2});                   // after .2 seconds
```

`cue` returns `true` if something will be heard. An unknown name, a muted page or a page without a first click is silence, never an error. Each call takes another take, so it may be called often; more than 24 at once are dropped.

| Name | Heard |
| --- | --- |
| `splash` `wade` `stroke` | falling into water, a leg pushed through it, one swimming stroke |
| `jostle` | cloth and breath of somebody who is pushed aside |
| `jar-rock` `jar-fall` `jar-roll` | a jar tips on its foot, lands without breaking, rolls |
| `jar-break-small` `jar-break-large` | a cup or jug, a storage jar |
| `coin-found` | a coin picked out of sherds |
| `touch` `next` `choose` `note` `act` `papyrus` `close` `pen` `coin` | the interface: tablet, silver, papyrus |
| `cloth` `wood` `clay` `metal` `bell` `water` `leaves` `pebble` `creak` `door` `fire` | things in the hand |

Any voice of `src/sound/voices.js` can be played with `audio.thing(id,{db,at,side,delay,hz,long,group})`, a sound that goes on with `audio.sustain(id,{group,db})` (`set(db)`, `stop(seconds)`), and the same kind of sound again and again with `audio.again(id,{gap:[1,4]})`. No module makes oscillators or noise of its own: `test/sound.test.mjs` fails if one does.

## How it is put together

- `src/sound/desk.js`: the mixing desk. Groups: ambience, voices, steps, things, music, interface. Each has a second way into the echo of the place, so a slider moves a sound together with its echo. "People and work" moves voices and things. The interface follows only "Everything" and has no echo. Under talk the crowd falls by 8 dB, the air by 5. A limiter and a soft ceiling stand at the end.
- `src/sound/weave.js`: what goes on for minutes. Pieces of 4 to 9 seconds, begun anywhere in one of several takes and at slightly different speeds, are laid over each other. Nothing is played round and round.
- `src/core/soundscape.js`: what is heard from where, by hour, heat, wind, rain, sea and trees; which kind of place he stands in (lane, court, square, hill, temple, room) and its echo; what stands behind a wall.
- `src/core/athens_audio.js`: his own body (steps on the footfall, cloth, satchel, breath in step when he runs), the small things, the way to the speakers.
- `src/sound/`: `people.js` and `speech.js` (syllables with stops, s and vowels, no words), `things.js` (struck, rubbed and wet things), `voices.js` (steps, animals, air, water, work), `music-voices.js` (lyre, double pipe, frame drum, trumpet).
- `src/game/music.js`: when there is music. Mostly there is none: acts, an errand kept, a house that stands, sorrow, nightfall, and a phrase every eight to fifteen minutes.

## Loudness

`db` is the loudness (LUFS) of the loudest 400 ms at his ear, or at three metres. Steps lie about -28, a busy square -24, a lane by day -30, night -33. Phones get plain left and right instead of the head model, and fewer sounds at once.

## Tools

- `taskpolicy -a node tools/sound-minutes.mjs OUT [names]` renders typical minutes of the game through the real engine, without the city.
- `python3.11 tools/sound-judge.py OUT --pics PICS` measures them: loudness, peaks, clicks, holes, octave balance, repetition; and draws spectrograms.
- `tools/sounds.html` plays every voice by itself.
