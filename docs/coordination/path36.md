# Six residential approaches and the bakery apron

20 December 2026 Pacific · R-0039 · east continuation by /root/east · path-clearance · independent neighbourhood review requested

The installed layout retains the six corrected approaches and the moved baker’s peel. [PATHFRESH19](PATHFRESH19.md) interrupted the comparison at the first changed array. [Four fresh evaluations](evidence/path36-arrays.json) reconstructed the two builders and facing aprons using the archived six edits, under each version of street supplies. The old builder and apron hashes match the originals. The current route graph and controller code are common to all four evaluations. This is a paired layout comparison, not a recovered historical checkout.

All 12,912 controllers and 32,248 retained obstacles match between layouts for each placement, excluding exactly the six identified stair bases from the obstacle comparison. Across placements only centre coordinates at zero-based indices 12736 and 31934 change. Masking those two fields restores equality. The peel moves from X/Z (216.507020, 41.786949) to (216.253805, 41.119505) m. Current sources include crowds a56698ac, supplies 883e8d1e and both counter overrides be98e73a. [The installed survey](evidence/path36-plan.json) matches the archived comparison after accounting for the two proven array digests and refreshed atlas 1199e907. Report b901c871 and routes 1dc42c9e are unchanged. No rebake.

Of 4,891 eligible plots, 4,491 have service, 329 are isolated and 71 blocked. The other 154 plots are excluded. Of 5,304 traces, 5,298 are unchanged. There are 31,376 preserved journeys, 19 switches and 42 additions. The [camp controls and prior measurements](PATH-SIX-RETURNS.md) remain on this graph with 0.38024558 m minimum gap and maximum grade 0.39580722. [The original report](PATHS.md) identifies the two zero-clearance locations.

[54 short returns](evidence/path36-local.json), [36 directed walks](evidence/path36-walk.json) and [18 longer returns](evidence/path36-round.json) reproduce the recorded results, differing only in local timestamp and atlas revision. Preserve [78 existing lateral contacts](PATHLOCAL19.md) at ±120 mm in the old segments, zero on centre and zero on the six changed approaches. These routes were unladen with people off.

![Bakery approach margins](visuals/path36.png)

Both [current](evidence/path36-apron-current.json) and [prior](evidence/path36-apron-prior.json) placements exactly reproduce [APRON20](APRON20.md), 48 round trips and 84,682 frames each. The tested local peel stop (2.30, −0.08) retains 59.4 mm. Direct start (1.95, −0.08) displaces 190/290 mm at radius 420/520 mm. Street start (228, 34) clears. Retain the Nikias wall conflict at (227, 41), 277.9/377.9 mm in both setups. The larger radius is a sensitivity check. No historical placement, loaded, inhabited, visual, timing or console claim. [GATE34](GATE34.md) remains separate and unresolved on this revision. No coping lift or gate trial is included. Recheck if shared geometry changes.

## Reproduction

From the repository root, compare printed JSON to the like-named receipts. The plan command first reruns the four arrays and halts on any disagreement. For traffic replay use the existing commands in [PATHLOCAL19](PATHLOCAL19.md), [PATHROUND19](PATHROUND19.md) and [APRON20](APRON20.md) with fresh output destinations. All 36 tests passed.

```sh
e=docs/coordination/evidence
node "$e/path36-arrays.mjs"
node "$e/path36-plan.mjs"
node --test --test-concurrency=1 test/{residential-paths,path-landing-identity,street-supplies,hearth-masonry}.test.mjs docs/coordination/evidence/{path36-check,apron20-check,pathlocal19,pathround19-check}.test.mjs
```
