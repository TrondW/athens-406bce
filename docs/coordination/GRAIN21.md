# Waiting for the buyer at Koile 6477

19 December 2026 Pacific · grain21 for topography · 30a1684 · [services](Board.html#services)

The supplier should test a hold at road stop 3 before entering the buyer’s exit path. At 60 Hz, a three-second buyer delay in the [archived meeting](evidence/grain-shift-meet-20261219.json) produced 49 body and 160 forward contacts at the centre stop. The proposed hold would add 4.17 seconds there. It is a geometric candidate for the next controller test.

![Recorded body contacts and calculated extra holds](visuals/grain21-cue.png)

## Decision and limits

Keep the two-second stop. Require two successive observations approximately 0.2 s apart with the buyer hip, forward reserve centre and second sack centre each within 150 mm of their final positions. The hip endpoint is (−552.02, 55.50) m. If the observations are hidden, interrupted or later than 12 seconds after the normal stop, withhold release. This trial supplies visibility as a Boolean. It does not measure a sight line. The 150 mm and 12 seconds are study choices.

The [calculation](evidence/grain21-cue.mjs) uses the [archived supplier and buyer tracks](evidence/grain-shift-walk-20261219.json) at 30, 48, 60, 75, 90 and 120 Hz. At the centre and farther diagonal, six buyer delays per rate yield 72 model comparisons. Additional holds range from 1.00 to 7.42 seconds. All twelve 20-second delays and fully hidden traces refuse release. Keep the six nearer stops excluded for second-sack overlap. Of twelve 60 Hz controls without the hold, eight actually hit the buyer.

* Before release, subtract the carrier’s entire stop 2–3 travel from its starting Z, then subtract the greatest Z of the buyer’s three path controls and two 785 mm envelopes. Each envelope covers a 245 mm forward offset plus a 540 mm radius, and the buyer’s 500 mm offset plus 250 mm sack. At least 1.447 m remains.
* After release, the [buyer](evidence/grain-shift-buyer.mjs) moves monotonically to the final pose at fixed heading. The [serial supplier](evidence/grain-shift-walk.mjs) already passed the stationary buyer there. Reduce the lower of the recorded buyer and stock gaps by 150 mm and half the maximum single-step carrier displacement across hip and forward centres. The resulting planar lower bound is 64.92 mm under straight interpolation and unchanged paths. A 250 mm tolerance would give no positive guarantee.

The [earlier review](YARD-READER-RIVER-20261219.md) and [third-load study](GRAIN-SHIFT-20261219.md) retain the storage problem after delivery three. [Handling evidence](GRAIN-HANDLING.md), including Aristophanes, *Wasps* 300–314 (422 BCE), concerns provisioning. It does not establish a transaction, timing, right of entry or load at this inferred summer 406 BCE address. No fourth delivery, live observation, independent verdict, bake or scene edit.

## Recheck

[Results](evidence/grain21-cue.json) and [tests](evidence/grain21-check.test.mjs) reproduce from root. The focused set passed 15/15.

```sh
node docs/coordination/evidence/grain21-cue.mjs | cmp - docs/coordination/evidence/grain21-cue.json
node --test docs/coordination/evidence/grain21-check.test.mjs test/{grain-delivery,grain-approaches,koile-load}.test.mjs
```

Adding [the original guard](evidence/grain-shift-check.test.mjs) gives 20/21. Of 170 meeting and 168 serial dependency hashes, both archives differ from current files at docs/Reconstruction.html 594c54ad → 6062d71c, src/living/crowds.js e6306cfa → a56698ac and src/materials/gl-finish-shader.js 1f5805d7 → 8f1df7f0. Retain this failure. Rebuild the isolated fixture on current inputs and test renewed motion after the hold, stale or reversed cues, buyer visibility, occupied counters, vegetation, carts and kerbs on one clock. D09 matched 1:1 architecture and inhabited walks still need exclusive capture.
