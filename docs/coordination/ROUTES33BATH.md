# Round Bath · independent period advice

20 December 2026 Pacific · routes33 · east-bath-cisterns/review · review revision 2d03dd04 · [bath33 account](BATH33.md) cf88e9dbeb1b · [lining](../../src/city/round-bath-study.js) 7389d1981cbb · working files over 87fd175

**Keep the review blocked.** The first installation is compatible with a late fifth-century study. The evidence leaves use in summer 406 uncertain. Neither the isolated viewer nor a chamber capacity supplies a surveyed street entrance. No approval, new scene placement or city walk here.

![Independent cuts through the model mortar lining](visuals/routes33bath.png)

## Period checks

I compared [AGO 2976, Round Bath](https://chronique.efa.gr/?id=2976&r=report), [AGO 4288, Z20 and Z22](https://chronique.efa.gr/?id=4288&r=report) and [J. Stroszeck, e-Forschungsberichte 2014/2, pp. 48–50, figs. 3–9](https://publications.dainst.org/journals/efb/article/download/1749/4657#page=4).

- Stroszeck places the first courtyard well and three-chamber reservoir in the second half of the fifth century and destruction near its end. Keep the measured floor increments from the prose (41.52, 41.67 and 41.89 m), alongside the [plan discrepancy](BATH29.md). The proposed sediment separation remains an interpretation. AGO 2976 gives Z21 for drawing water and the detailed account gives Z19. Both remain explicit in the [atlas source](../../tools/eastern-studies.mjs) and model metadata.
- The later installation also had three chambers. Count alone would admit the wrong system. The detailed account describes a second layout rotated by 90° with the circular room retained, a new road and a roughly 29 m store with rainwater entering Z15 and Z16 and drawing at Z17. Do not import its road, entrance orientation, 53 m³ capacity or rainwater operation into the earlier study. AGO 4288 dates the Z20 mouth to the fourth century BCE and suggests a Hellenistic workshop function for Z22. Neither belongs in this trial.
- The model contains Z18, Z21, Z19, their two passages and an illustrative feed. The [standalone viewer](../../tools/water-road-study.js) describes provisional spacing. The current city sources give no other direct import. The 70 m [survey](../../data/survey/east.json) circle identifies the gateway area. A conditional 63.66 m offset leaving 6.34 m clearance cannot guarantee inclusion under the estimated 7.21 m reference difference. The Kerameikos scene findings lack the required on-site review.

## Capacity countercheck

I cut the uncapped walls horizontally below the inlet. At each plane I matched identical intersected edges to form closed contours and used unsigned ring areas. The shaft sections have no nested holes. Between adjacent vertex heights the cut vertices move linearly, so area is quadratic and two Gauss samples integrate it. This approach does not use the other reviewer’s surface orientation, feed cap or projected flux. One outline at +0.77 m separates into three above the passage roofs. At +1.49446 m the volume is 11.300009 m³. The feed invert at +1.770 m gives 12.062653 m³. The independent probe refuses higher levels because the inlet is open. It does not verify the sealed-rim interpretation.

The volume match is conditional on the trial shape. For a field verdict require surveyed points on the first phase, common vertical control, a defensible entrance and adjacent street, then D09 live two-way walks with separate architecture and inhabited observations and a Kerameikos scene record. Do not use underground water passages for people.

[Independent test](evidence/routes33bath.test.mjs) and [section plot](evidence/routes33bath-plot.py). All 21 tests passed from the root.

```sh
node --test test/{round-bath-study,eastern-studies,reconstruction}.test.mjs docs/coordination/evidence/{bath33,bathfit29,bathjudge29,routes33bath}.test.mjs
node tools/athens.mjs check
```
