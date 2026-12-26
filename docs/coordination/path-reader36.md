# Independent neighbourhood review · 20 December 2026 Pacific

Pass the exterior unladen route repair in [submission 0973d535](path36.md), revision 87fd175. [The reopening](PATHFRESH19.md) required the earlier and installed layouts against both peel positions. I reran the four evaluations through the plan command, checked that the submitted file set includes the crowds module and street supplies, and compared the output byte for byte. Only the peel centres change after excluding the six known stair bases. The comparison uses the same current controller and graph throughout. The trial gate bearings remain absent and the [independent portal hold](gate-reader36.md) stands.

The access audit reports 5,304 routed traces on 1dc42c9e, report b901c871. Front and rear access total 3,836 + 655, leaving 400 of 4,891 plots unserved. The two [original camp conflicts](PATHS.md) remain covered by the static sweep. The reported minimum 0.38024558 m leaves only 0.246 mm of headroom, with maximum grade 0.39580722 below 0.461.

All 36 checks passed, including comparisons of the 54 short returns, 36 directed journeys and 18 long returns with archived records. [Worst long finish](visuals/path-reader36.png) was 49.18 mm at pottery door 1538. The six cart runs preserve 78 off-centre contacts in earlier segments, zero on the changed approaches. Recorded customer, supplier, oven and tool trips preserve the street start and both travel directions at both radii across all 48 trips per placement. Keep the 59.4 mm margin at the tested stop, direct peel displacement of 190/290 mm and Nikias wall displacement of 277.9/377.9 mm. These exceptions preclude a blanket frontage or unrestricted access claim. Traffic verification uses the submitted recordings and checked dependencies. A workstation interruption prevented confirmation of my extra dynamic replay. No historical, interior, loaded, inhabited, frame, console or scene approval.

```sh
node docs/coordination/evidence/path36-plan.mjs | cmp - docs/coordination/evidence/path36-plan.json
node tools/access-route-audit.mjs
node --test --test-concurrency=1 test/{residential-paths,path-landing-identity,street-supplies,hearth-masonry}.test.mjs docs/coordination/evidence/{path36-check,apron20-check,pathlocal19,pathround19-check}.test.mjs
python3 docs/coordination/evidence/path-reader36.py
```
