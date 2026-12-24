# Sound: report

**Nobody has heard any of this.** Every sound was judged by numbers and by pictures of its pitches. Listen before you trust it.

Branch `sound`, copy `athens-work/sound`, base merged in.

## How to hear it
- Every voice by name, in ten kinds of room, at any distance, and twelve whole places: `/tools/sounds.html` (also linked in the menu, page "About").
- In the city: sound starts with the first key or touch. Settings has a new Music slider beside surroundings, voices and footsteps.
- As files: `node tools/sound-render.mjs OUT [names]` writes a WAV of every take.

## What exists
- `src/sound/voices.js`, `music-voices.js`: 123 voices, 433 takes, 890 s of sound, all made by arithmetic.
- `src/sound/bank.js`, `bank-worker.js`: made in a worker when needed, freed when not. Starts only after a gesture and a running frame loop, so never before the first picture.
- `src/sound/recordings.js`: one line such as `'cicada':['/media/sound/cicada-1.ogg']` replaces a voice. If the file fails, the made voice plays. This path has not been run with a real file, because there is none.
- `src/sound/rooms.js`: open ground, hill, square, lane, court, room, stoa, temple, cistern. Chosen by ten rays round the listener plus a few known places, and crossfaded.
- `src/sound/places.js`: what sounds where and when: workshops, markets, wells, stables, gardens, harbours and about one house door in four. Which door has which household is invented.
- `src/core/soundscape.js`: distance, air, walls, wind by tree kind, cicadas that hush when someone walks under them, dogs and cocks that answer each other, people's steps and talk, carts, rain, thunder.
- `src/game/music.js`: silence by default. Themes at act openings and the end of quests, one phrase in 14 to 26 minutes of walking. Stops when someone talks.

## Measured
In the real city, rendered offline for 24 s at each place, volume at its usual setting.

| Place, hour | LUFS | loudest 0.4 s | peak dBFS | channels at most |
|---|---|---|---|---|
| Dipylon 17.6 | -30.1 | -21.2 | -11.3 | 20 |
| Twelve Gods 10 | -34 | -27.9 | -20.4 | 27 |
| Twelve Gods 15, rain | -22.5 | -19.2 | -6.9 | 23 |
| Royal Stoa 9 | -28.3 | -26.9 | -11.4 | 23 |
| Painted Stoa 11 | -31 | -25 | -16.4 | 29 |
| Hephaisteion 7 | -37.1 | -25.7 | -18.6 | 20 |
| Theatre 11 | -35.4 | -27.5 | -17.9 | 12 |
| Tripods 16 | -28.3 | -22.5 | -11 | 27 |
| Propylaia 12 | -33.8 | -31.3 | -20.3 | 13 |
| Parthenon 12 | -32.8 | -28.9 | -19.4 | 20 |
| Erechtheion 23 | -33.7 | -32.5 | -22.8 | 10 |
| Street of Tombs 21 | -32.6 | -28.6 | -6.9 | 16 |
| Ilissos 21 | -32.1 | -31 | -19 | 18 |
| Mounichia 6 | -38.4 | -35.8 | -24.8 | 14 |
| Kantharos 9 | -30.4 | -23.7 | -13.8 | 15 |
| Zea 10 | -28.7 | -24.7 | -7.6 | 17 |
| Running, then the Acropolis | -27.9 | -23.1 | -4.7 | 26 |

After this table footsteps were lowered, his own by 3 dB and other people's by 4 dB, because a passer-by at the Street of Tombs peaked at -6.9. That last change was not measured again.

- Channels: never more than 30 here, limit 32. One channel can carry overlapping takes (three masons are one channel).
- Main thread: sound works ten times a second, not every frame. One tick took 0.3 to 0.4 ms (middle value), 0.7 to 2.6 ms at the 95th percentile, 5.6 ms at worst, with the machine at a load of 160 to 450. So the mean per frame is far below 0.5 ms, but single ticks go over it.
- Worker: 81 takes in 2.7 s in the page on the loaded machine, 78 in 1.1 s on a quieter run. A core set of 32 takes costs 1.3 s of processor time in Node; everything together 6.4 s, which never happens at once.
- Memory: 22 to 28 MB of sound held, limit 30 MB. The listening page played all 123 voices with no error and freed 218 buffers.
- Voices: all finite, none above 0.89, loudness -23 to -29.3 LUFS (short knocks are limited by their peaks), loops without a jump at the seam.
- Likeness between neighbouring takes (1 is the same): paving 0.74, earth 0.36, gravel 0.15, grass 0.24, sand 0.11, water 0.10. Planks 0.88 to 0.91, unshod hoof on earth 0.88 and mallet 0.89 are the most alike. In play every step also varies in speed, level and tone, and no take follows itself.
- Before a gesture there is no audio context. Muting takes the level to 0 and puts the audio to sleep; it woke within a second.

## Tests
`test/sound.test.mjs` (5) is new; `architecture-mode` and `visit` were changed to the new engine; all pass. Of nine others run, `athens-bible`, `field-notes` and `historical-register` fail, and all three are in the baseline list. The whole suite was not run.

## Changes outside my files
- `src/athens_main.js`: gives the sound the walls, trees, carts, people and the temple flag (3 lines).
- `src/ui/settings.js`, `src/ui/experience.js`: music volume, link to the listening page.
- `src/game/bus.js`: the same file as in the hero copy.
- `src/preload.js`: regenerated.

## For the others
- Hero: emit `hoof {surface,gait}` once per hoof; no copy had it when I looked. `step` may carry `bare:true`. Steps sent both by the bus and by `_onFootstep` are heard once.
- Story: `act`, `talk` and `quest` drive the music. `__AUDIO._scape.hold('assembly',-25)` starts the Assembly crowd and `null` ends it; act 5 near the Pnyx does it by itself.
- Anyone: `audio.play('pots',{at:[x,y,z]})`; `audio._scape.add({id,at:[x,z,h],say:['bronze'],text})`.

## Weak or unverified
1. Nobody has listened. Voices, laughter, the baby, donkey and chorus are the likeliest to sound artificial. Replace those with recordings first.
2. Planks, unshod hooves on earth and the potter's wheel sit mostly below 340 Hz and will be faint on laptop speakers.
3. Horse sounds were tried only with invented bus events, not with the real horse.
4. At Zea and Mounichia a crew rows to a piper from time to time, but I did not check that any ship moves there.
5. The tuning ratios (Archytas, in Ptolemy, Harmonics 1.13) and the grinding song (Plutarch) are from memory and unchecked. All melodies are new and conjectural.
