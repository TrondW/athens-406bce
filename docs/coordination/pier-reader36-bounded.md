# Poros north gate · bounded post recheck

20 December 2026 Pacific · pier-reader36 · agora-poros/build · independent neighbourhood follow-up

**The original vertical regression is repaired. Hold shared installation.** Review of [the bounded trial](evidence/bounded36.mjs) leaves the annex, access, historical use and plan decisions untouched. The owner remains agora-survey. No production edits or Chrome use in this check.

![Changed reach above the lintel and unchanged side clamp](visuals/pier-reader36-bounded.png)

## Retest

The [earlier probes](pier-reader36.md) now [clear all four rising arms](evidence/pier-reader36-bounded.json) and both 3.5 m longitudinal rays. The 48 glancing traversals and 9,558 blocked starts retain clearance. The centre remains open. High transverse rays still see the old room and wall envelopes outside the two new piers.

The [additional probe](evidence/pier-reader36-arms.mjs) found the correct response on 72 post boundary checks at radii 0.06, 0.24 and 0.36 m, including 1 mm above and below the inflated vertical limits. On 2,880 longitudinal rays across both sides, directions, standing or crouched heights, tapered or full shoulder endpoints, five pitches and three distances, 1,791 remained full length and 1,089 shortened as expected. This is a comparison with the expanded rectangular bounds in the collision routine. It does not measure visual quality, damping or traffic.

**Existing side clamp.** [Original](evidence/pier-reader36-clamp.json) and [bounded results](evidence/pier-reader36-arms.json) agree exactly at eight lateral positions and lengths. With the walker at u = ±0.81 m and v = ±0.10 m relative to the post centreline, look away from the stone. A fully tapered shoulder leaves 0.42 m to the dressed face and a 0.36 m radius arm has 0.06 m of clearance. The 0.14 minimum ray fraction yields 0.259 m for the shortest 1.85 m arm, overlapping the sphere by 0.199 m. At the default 3.20 m distance it yields 0.448 m, putting the camera centre itself 28 mm inside stone. The bounded trial does not cause this issue. Review near-wall spring arm clamping and transient damping separately before a general camera verdict.

## Integration scope

Installed together, the trial collision code and [post plan](evidence/pier36.mjs) change collision SHA-256 from 7e3b3fe5 to 91ab5738 and Poros layout from 033c1191 to 35eecb9f. The collision change alone would reference an absent piers array. A read-only desk replay with the two proposed hashes changes accepted west-gates and civic to stale. Both belong to east. The roads-survey circuit is already stale. Notify both owners before intervention and rerun their affected current evidence, including live gate passes, with the new hashes. Preserve prior receipts. The replay does not enumerate every indirect consumer of shared collision code. The director was notified. The broader neighbourhood decision requires the pending plan, adjacent street proof, inhabited routes and independent in-motion review.

## Reproduction

Run the following from the project root. The first function call replays the original gate probes and the second checks the edge cases against the preserved baseline. All 78 tests across ten files passed under the paired trial.

```sh
PIER36=base node --import ./docs/coordination/evidence/bounded36.mjs docs/coordination/evidence/pier-reader36-arms.mjs
function boundedPierReview() {
  BOUNDED36=1 PIER36=trial node --import ./docs/coordination/evidence/bounded36.mjs "$@"
}
boundedPierReview docs/coordination/evidence/pier-reader36.mjs
boundedPierReview docs/coordination/evidence/pier-reader36-arms.mjs
boundedPierReview --test --test-concurrency=2 test/{poros-building,civic-water,civic-hall,olympieion,market-arrival,routed-walk,interior-route,song,inhabited-save-restore,street-grid}.test.mjs
```
