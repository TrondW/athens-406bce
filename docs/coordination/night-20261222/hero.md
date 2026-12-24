# hero, slice 6 (finishing slice)

Branch `hero`, merged with `next` at 0c1d6b6. Pictures in `athens-work/hero/shots/s6/`:
`ramps-before-after.jpg`, `rose-before-after.jpg`, `vines-before-after.jpg` (left before, right after), `after-city.jpg`.

## Done
1. **Ramps.** They use the street's own material, with its cart lane and wheel tracks. Loose gravel fades the foot and the wings into the ground. Copings are poros, not white marble. The Peiraic Gate road has a soft shoulder in place of the hard pale edge.
2. **Plants and cloth before the camera** part round him and near the lens, eased in over about a quarter second. Leaves go tuft by tuft, not as a screen of dots. The rose at (-615.5,-783) and the beds needed a material of their own, because they shared the one used for tools. Goods at house fronts part too. Off in pictures: switched off by photo mode, and it only acts for the walking camera.
3. **Tight corners.** The camera swings sooner, takes the widest view if none is free, and looks over his head when close. Someone in the line of sight now vanishes with a narrow edge instead of half showing as dots.
4. **Graves and crowd.** Roads, streets, gate posts and cart lanes are clear of graves (carts by 1.15 m). Nine mourners and five short cuts were not: mourners moved or dropped (209 to 200), short cuts rerouted.
5. **Hips on stairs**, walking: 5.5 to 3.1 cm up, 7.9 to 3.6 cm down. Jogging down is still 8.3 cm.

## Hooks in others' files
`gl-finish.js` (import, one line), `photo.js` (`lookAway()` on open), `public-places.js` (planted material), `live-fronts.js` (goods), `preload.js` (generated).

## Numbers
- Camera at the ten reported places, 12 directions each, standing 7 s: 0 of 120 end under 1 m (4 before; shortest now 1.6 m).
- Tests: 278 of 283 pass, among them quests, visit, survey-corridors, crossings, kerameikos, hero and horse. The same five fail on `next` (0c1d6b6): three in `service-paths` (seven Tripods starts, two recovered fronts, eastern bank walk), the Parthenon shaft filter in `gl-finish`, and `merchant-frontage`, which misses `docs/coordination/evidence/service-alternatives.json`.

## Weak or not checked
- On arrival in a corner the lens can still be 0.1 to 0.6 m behind his head until it has swung round.
- Vines beside him (not before him) still fill part of the picture. Close to, a few leaves are cut or seem to float.
- Film mode was not run in the page. The people-as-dots change and the corner camera are tested in Node only, not looked at in pictures.
- The page runs were made before the last merge of `next`.
- No frame times measured.
- Not done, from the playtest: two Koraxes at (-767,-529); "Let Korax stand" beside a wall shuts Lykos in; Korax stopping at a grave corner (-776,-890).
