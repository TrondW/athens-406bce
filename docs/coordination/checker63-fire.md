# Independent fire review · 21 December 2026 UTC

## Scope and evidence

I verified the [four-site receipts](evidence/flame63-20261221.json) against the actual files in `out/flame61b-1797886047211`. My [separate audit](evidence/checker63-fire.mjs) computes the timing and contact counts from individual controller samples. Run it with Node at repository root. The [record](evidence/checker63-fire.json) compares the frozen terrain from b8b1299, d6192e19, with e46aa2e3 in the checkout during review. Across 2,888 measured positions, including the off/on controls, terrain heights matched exactly. This cannot certify nearby geometry or receivers after grading.

Every mode gave WebGL 2 at 1440 × 810 with equal solar hours, starting poses and eye coordinates across modes. The supplement recorded no hidden interval, airborne samples, reported GPU errors or failed loads. Both current modes bound all 42 volumes to the same 896,000-byte temperature field 32f635f1b919. The baseline is the older d6efe1ce and addf9f8d pair. These comparisons do not isolate the change since 6f9a4850. The current ab16206e and a134cf30 pair and 9325564a shared finish shader were unchanged at review.

## Visual examination

I inspected original-size crops of the before and current captures, both population modes and decoded moving frames. At blue hour 19.25 the rim masks the bottom of the flame. Gaps open and close between the tongues, the distant wall flames move differently and the top sheds a few thin horizontal specks. I did not see a persistent hard cutoff in the main flame or a repeated simultaneous motion across bowls. In sunlight at hour 15 the nearer flame stays seated below the rim. At the Long Walls pot at 18.9 the previous bright hole through the vessel is gone. The stand cuts across the fire and coals remain visible when the volume is masked. The vessel underside stays warm while the flame tips move. See [unscaled crops](visuals/checker63-fire.png) and [plot source](evidence/checker63-fire.py).

The supplement contains videos for blue and pot only. I also checked the [first run](flame61.md) populated clips for torch, oven, incense and altar at native size. The torch base stays in the cup. The oven plume starts at the lip and thins above the eaves. The taller pale column drifts against the sky. The altar has separate changing flame shapes over three localized patches. Retain the earlier quiet visibility exclusion. The earlier [independent review](FIRE406-CRITIC.md) still supplies the wick, smoke and temperature provenance. Fire phase comes from the source position in the [shader](../../src/materials/gl-brazier.js). The material treatment adds no historical placement or fuel claims. Neither the offline illumination nor receiver alignment was revalidated.

## Failed timing and route checks

The earlier pair clears 2 of 12 timing legs. Current quiet clears 5 and inhabited clears 3. Internal resolution sometimes drops to two thirds. With 42 volumes masked and then restored, blue off/on gives 16.81 and 21.41 fps, peaks 300 and 100 ms. Pot gives 28.46 and 24.91 fps, peaks 133.5 and 583.3 ms. Scale and distance differ and these were motion trials without isolated host load. No causal speed inference. Repeat the hitch at fixed scale on an isolated host.

Great Altar approach contact was recorded in 56 of 66 quiet samples and 30 of 39 inhabited samples, against 0 of 57 before. Repeated hit labels are samples, not independent impacts. Exclude this leg from clear-route evidence. Retest the ledge, both shoulder directions and the altar collider with matched step clocks. Existing camera, route, pacing, scene and lighting holds remain.

## Rendering verdict

Accept the [resubmitted WebGL 2 fire and smoke appearance](flame63.md) only, retaining the independent failed timing and route checks above. I reproduced the 43 tests across gl-brazier, gl-finish, gl-plume, gl-wick-fire, gl-hearth-smoke and athens-field-slot, and both project checks passed. Reopen on a repeatable flame cutoff or phase defect, material drift, or isolated evidence of performance degradation due to the effect. No new Chrome window was needed for this review.
