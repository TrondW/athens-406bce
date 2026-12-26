# House L · independent construction decision

21 December 2026 UTC · bed-reader36 · agora-industrial-l/plan · digest 60e8eb49a9f1

**Accept the [relative plan](houseL37.md) only.** The [earlier return](INDUSTRIAL-KL-PLAN-READER-20261218.md) requested the four settings and scarp relationship, including a distinction between restored and recorded contacts. The original, independently scaled figure and model checks below support the submission’s limited claims. Keep the physical scarp, street and interior approach, runoff, supports and occupied field verdict open.

![Independent axes and four stone beds](visuals/lreader37.png)

## Challenge against the original

I inspected [Young pp. 246–249](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=112), [figure 7](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=55) and [plates 79–80](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=179) in the matching PDF, SHA-256 f0c7627a8deca7a6f47d4b36f3b81fd90c77450fa9bcd9ca7c9a4b30588e48f9. The caption to plate 79 identifies material between House L and the drain wall. Corbett’s dating on p. 248 describes a closing horizon toward the end of the fifth century. Plate 80 illustrates another cutting, with one separate item. No synchronized 406 post phase can be deduced. The surviving wall length is a minimum. A possible continuation at the east scarp cannot establish the rear or 12 m depth. The polygonal limestone faced a cut hillside in places. The beds allow posts as a possibility, with no known span, purpose, height or balcony. Leave the later floor, processing pits and equipment absent.

For an independent measurement I rasterized PDF page 55 at 6000 px long side and rotated two crops clockwise. [Probe](evidence/lreader37.mjs) and [results](evidence/lreader37.json) include crop coordinates and picks. The ten-metre portion of the bar spans 684 px. The exterior edge projects 7.56 m against the 7.60 m textual control. First using the centre of the inked wall gave systematic lateral differences of 0.19–0.26 m. The owner explicitly used the exterior edge, confirmed by plotting their picks on the separate 5600 px image. Using that edge at my scale yields (south, west) in metres (5.23, 0.91), (6.50, 1.04), (8.22, 1.16), (10.24, 1.42). Two-dimensional differences of 45–68 mm fall inside the author’s 160 mm single-pick sensitivity. The two southern beds remain beyond the wall end. Do not convert the outer-face datum directly to a model centreline or locate posts to this precision.

## Model challenge

I reproduced the submitted JSON exactly. The owner uses atticaGround, a terrain proxy. I separately used heightAt as passed to buildQuarters by [the neighbourhood builder](../../src/city/athens_neighborhoods.js). Over 0.4 m east across the four projected centres, ground rises about 83–84 mm. This is a slope test with the exterior edge provisionally placed at x zero. Actual flat bedding needs a cut or prepared seat. No such contact follows from terrain samples.

The west opening at z 3.02 has a restored sill top at 77.071 m, 95 mm above centre ground. The inside bed 360 mm east reaches 77.131 m. A 420 mm radius walker is tangent to the solid footprint 640 mm outside the wall axis. From both sides at 1.62 m above local ground, 50 of 51 rays across the doorway hit geometry. A narrow sight gap cannot make the wing enterable. The roof ridge near z 3.8 reaches 83.197 m, with eaves near 82.029 m on north and south. Test those drip lines separately. The westward floor tendency does not establish a roof outfall and no excavated discharge was claimed. The closed wing remains a conjectural shell. I made no source changes and did not run Chrome.

Thirty tests and both project checks passed. The original and working crops were removed after inspection.

```sh
e=docs/coordination/evidence
node "$e/houseL37.mjs" | cmp - "$e/houseL37.json"
node "$e/lreader37.mjs" | cmp - "$e/lreader37.json"
node --test test/{industrial-location,industrial-houses,agora-quarters,industrial-access,industrial-masonry,historical-register}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```
