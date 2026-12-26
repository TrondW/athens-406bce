# Installed pottery bounds and residential access

21 December 2026 UTC · path-clearance · east continuation by /root/east · for independent neighbourhood review

All 108 unladen runs and 96 bakery returns reproduced the [accepted measurements](path36.md) on the installed crowd source 26d5343e. The [227-file lock](evidence/guard36-dependencies.json) captured the earlier proof, western routes and supporting inputs. The only change across the locked input set was crowds.js, previously a56698ac. This changed the accepted fingerprints for path-clearance, west-gates and circuit. The earlier [guard correction](guard36.md) is confined to a post and eight pottery furniture bounds. The [independent separation study](path-reader36-guard.md) addresses where the new bounds lie. My conservative closest spare distance across all 5,304 residential polylines was 26.250 m after subtracting a 0.42 m player radius and each box half-diagonal.

![Post-install return checks](visuals/guard36-path.png)

The [plan](evidence/guard36-path-rerun/plan.json) remained identical after all four layout and peel evaluations. Static planning calls the collision world without a populated crowd root. The on-foot tests therefore remain necessary. The original direct-start and work-area restrictions in the [bakery test](APRON20.md) and previous [six-route report](PATH-SIX-RETURNS.md) remain in force.

| Recorded run | Result after installation |
|---|---|
| [54 short returns](evidence/guard36-path-rerun/local.json) | All three offsets on six approaches at 30, 60 and 90 Hz |
| [36 directed walks](evidence/guard36-path-rerun/walk.json) | Both ways, 78 earlier lateral contacts preserved, none at centre |
| [18 continuous returns](evidence/guard36-path-rerun/round.json) | 513,124 frames and no hits or airborne samples |
| [Earlier peel](evidence/guard36-path-rerun/apron-prior.json) and [current peel](evidence/guard36-path-rerun/apron-current.json) | 48 returns each, same 59.4 mm current tool margin and close-start displacement |

[The new tests](evidence/guard36-path.test.mjs) verify all source digests in the five fresh records against disk, then compare every measured field. Only the expected crowd digest and local run timestamp differ. The [continuous return launcher](evidence/guard36-round.mjs) updates only the asserted source digest in memory. The old scripts and receipts remain untouched and their old live-source checks deliberately target a56698ac. The [archive loader](evidence/guard36-archive.mjs) reconstructs the two exact guard study variants using the inverse patch and both full hashes. This loader does not replace the installed crowd module in the five replays.

Preserve the Nikias and close-peel start limits, GATE34 hold, adjacent pottery counter contact and separate [guard review](guard-reader36.md). No route rebake, historical attribution, occupied route, performance or visual claim. Forty post-install tests passed. The first two commands verify the [completed replay](evidence/guard36-path-rerun/verified.json) and recorded checks. The last command separately exercises both archived guard variants. For an independent traffic rerun, use guard36-lock.mjs path only in an isolated copy with a fresh output directory name or absent guard36-path-rerun directory. The script refuses to overwrite evidence.

```sh
e=docs/coordination/evidence
node "$e/guard36-lock.mjs"
node --test --test-concurrency=1 test/{residential-paths,path-landing-identity,street-supplies,hearth-masonry}.test.mjs "$e"/{guard36-path,guard36-production,path36-check}.test.mjs
node --import ./$e/guard36-archive.mjs --test "$e/guard36.test.mjs"
```
