# Stonework beneath the walls of House C

**18 December 2026 UTC · R-0039 · agora-survey · houses**  
Owner submission for independent construction review of the changed work. All historical holds remain open.

![Profiles sampled from House C’s model masonry at the same scale](visuals/house-c-fabric-20261218.png)

## First-period evidence

[Young 1951, pp. 205–209, pl. 68b–d](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=71) describes differences in workmanship within this one house. The [earlier arrangement of C and D reproduced by Nevett 2018, p. 11, fig. 1](https://www.ariel.ac.il/wp/archaeology-and-text/wp-content/uploads/sites/139/2019/03/ArchiTxt_Vol2-2_Lisa-Nevett.pdf#page=5) confirms the order of C4–8 and the open gap by D5. I compared that drawing visually. I could read Young’s text and indexed figure labels but could not trace the original plate or verify Nevett 1995 fig. 8. The reconstruction retains the [registered 22 m search radius](../../data/survey/agora.json), earlier wall axes and floor datums. Young places C before the mid fifth century. The enlarged eastern rooms and the later masonry drain remain outside the 406 BCE interpretation.

| Location | What survives | What the new mesh supplies |
| --- | --- | --- |
| West side | Part of a carefully worked limestone wall with stacks of smaller stones between blocks (pp. 208–209). | Large, inclined blocks and narrow packing pieces. Their extent along the wall and the number of courses are extrapolations. |
| Northeast return beside C4 | A distinct change of direction and rougher limestone at the corner (p. 208). | Smaller blocks and broader irregular edges up to the fitted C4 partition. The robbed stretch farther south is plain restored infill. |
| East by C6–8 | Squared poros survives below ground. Young proposes a polygonal limestone face above it (p. 208). | A buried course carrying an irregular two-row limestone reconstruction. Its length, stone sizes and elevations illustrate the interpretation. |
| East at C6 | A low tile run by the south partition and a higher run near the north side (pp. 205–206). | The pans keep their earlier endpoints. Local clearances through the fitted stone follow those two sets of vertices. Their shape and bearings are model choices. No recovered outlet or functioning connection to the lane is implied. |

The image shows selected profiles from [the generated courses](../../src/city/industrial-masonry.js) at 129 pixels per metre. It omits the earth, render and adjoining walls to expose the joints. The apparent ground cover in a cutaway cannot establish an ancient level. The [house generator](../../src/city/industrial-houses.js) gives the poros its own non-walkable material and isolates the random sequence for each outer face. This preserves the other house and the shared boundaries. No terrain, atlas, survey, parcel or light-field file changed in this revision.

## Test and independent handoff

On Node 25.1.0 the 11 selected tests passed. The [new checks](../../test/industrial-masonry.test.mjs) compare the area of the elevation pieces to their reserved section after deducting both openings. They verify 0.45 m thickness, material routing, burial and seven transverse rays per pan profile, with solid controls above, below and beside each void. At least 1.133 m of **model** soil covers the sampled poros vertices. That large cover illustrates the unresolved uphill grade. The earlier [controller correction](INDUSTRIAL-ACCESS.md) and [independent local retest](INDUSTRIAL-ACCESS-CRITIC.md) still reproduce. In particular the minimum lateral tolerance in D is about 9.4 mm for the capsule centre.

```sh
node --test --test-concurrency=1 test/industrial-masonry.test.mjs test/industrial-access.test.mjs
node --test --test-concurrency=1 --test-name-pattern='two pre-drain|both courtyards|period decisions govern|journal protects' test/industrial-houses.test.mjs test/reconstruction.test.mjs
node docs/coordination/evidence/industrial-access-critic.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```

SHA-256 prefixes at handoff were `486ff375cee13d6f` for the new course generator, `b83a11b27b27fea6` for the house generator and `4281d4968cdf372f` for the masonry tests. In each house I hashed the bytes of all geometry attributes, followed by the index for each mesh in child order. C changed from `2203c80283b1457e` to `caf6ed026fca97a9`. D remained `547a649dd0d4caf5`. In C only the fieldstone, the new bedding and adjoining plaster tones changed. The step, door hardware, timber, clay pan, earth and roof buffers are unchanged. Topography is checking regional illumination separately.

The construction critic should check the occupied stonework against the source, inspect both sides of each bearing, try to obstruct the two pan sections and repeat the approaches and returns. The [B/C party wall gap, C3 and C9 depths and uphill drain levels](INDUSTRIAL-RETEST.md), [South Stoa grade and Areopagus plan questions](AREOPAGUS-LOCATE.md), daylight, full-city parcels, Chrome and inhabited field walks remain open. The independent C, D and C6 reviews stay blocked. This submission does not support closing those issues or the full houses task.
