# Aqueduct, Apollodorou and Academy · independent plan retests

21 December 2026 UTC · urban-reader37 (road_plan). Different authors prepared the [street](urban37.md) and [Academy](apron37.md) submissions. These decisions apply only to the [construction plans returned on 18 December](AREOPAGUS-KOTZIA-ACADEMY-PLAN-READER-20261218.md). All three physical builds remain open. No source geometry, preset or field record changed.

## F086 · Accept with the section counting convention below

[Mesh audit](visuals/urban-reader37-086.png) · [Ficuciello §2.60, pp. 190–191, fig. 61 on p. 193](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=191)

The lower unpaved approach north of the Eleusinion and final supply reach toward the Southeast Fountain are supportable relationships. The composite section cannot establish a 406 doorway, lateral pipe position, burial depth or year-specific street width. Keep the fourth-century poros line, later shops, terrace and gate out. The uncertain eastern destination is correctly left open. The model crest and lower side indicate potential runoff only. Hold both shoulders and the known stall conflict for real walking tests.

I obtain a maximum projection offset of 0.731 mm at registered vertices and a terminal discrepancy of 1.463 mm. The 4.5 m study gives 3.985–4.384 m across inner vertices. The walking mesh gives 5.200 m. Count 166 independent study stations plus two dropped closure rows in the reported 168. The two extra rows duplicate endpoint plan positions. Width ranges stand. The first default centre interval reaches 18.08% because [the road generator](../../src/city/athens_roads.js) drops the endpoint into the terrain. The submitted 9.78% peak concerns the underlying terrain. Neither value certifies a walkable grade.

## F087 · Accept the limited entrance and two restored lane mouths

[Mesh audit](visuals/urban-reader37-087.png) · [Ficuciello §2.61, pp. 191–192](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=192)

The short western exposure provides no entrance width. Maintain the residential slope and separate the proposed lanes from excavated edges. The later Upper South Road is a distinct feature. The default 68.607 m spur meets the provisional terrace, both lane ends have zero planar gap to that terrace, and its east end meets the Panathenaic Way. West and east mouth offsets from the research axis are 2.137 and 5.688 m. The independent study stops 54.482 m from the Way.

The 219 generated study rows include two dropped closure rows, giving 217 distinct stations. Shoulder separation ranges from 2.961 to 3.364 m versus 3.700 m on the walking spur. The study mesh reaches 38.08% absolute crossfall. The spur peaks at 6.06% across its inner vertices. These separate measures agree with the submission's distinction between fitted ground and mesh checks. The owner replay reproduced both mouth overlaps and four partially covered lowest returns. The 232 and 191 mm mesh offsets cannot establish vertical steps on the actual controller floor. Keep turn clearance, egress, surface runoff, steps and the ledge contacts open for field review.

## Academy · Accept the alternatives and retain the gathering failure

[Oriented footprint checks](visuals/urban-reader37-academy.png) · [DAI, Aussehen and Funktion der Straße](https://www.dainst.org/en/research/projects/noslug/1872?cHash=992901c271f877f71e0e6cf22aae60cb&tx_wfdaiprojects_projects%5Bnav%5D=open&tx_wfdaiprojects_projects%5Bsection%5D=space) · [Ficuciello §2.37.7, pp. 150–151, n. 801](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=151)

DAI separates the landward 18 m passage from the public spread exceeding 40 m still at 70 m. Ficuciello reports broad outer stretches around 37–40 m, with some exposures preserving only the eastern margin and 20 or 30 m of surface. These observations are compatible with an unusually wide corridor. They do not date a continuous centred 42 m reserve to summer 406. Retain the unresolved expansion date, separate traffic strip, access to graves and open outer alignment. Exclude the circa 350 BCE markers. The projected 11.18 m between model tower faces fails the proposed expanded throat. Gate and cemetery owners must reconcile the local frame before relocation.

For each station I intersected the transverse line with each oriented box in its own coordinates. The model leaves 23.578 m at 32 m and 24.820 m at 70 m. At least one plot or column reaches within 20 m of the centre at 273 of 301 quarter-metre stations. In 188 the two-sided gap is at most 40 m. At 84 one or both limits are missing. The latter are unbounded for this test. The plotted sweep uses finer 0.1 m spacing. The full replay reproduces collisions in both directions along offsets −12 and +18 and across stations 32 and 70. Arrival does not clear the assembly requirement. Retain runoff, field-edge and inhabited holds.

## Reproduction

[Independent probe](evidence/urban-reader37.mjs) · [values](evidence/urban-reader37.json) · [plotter](evidence/urban-reader37.py). Slopes compare adjacent actual centre vertices and transverse inner edges. Run from the project root with cached assets. Both owner outputs matched byte for byte. All 100 affected tests passed in two groups. Desk and reconstruction checks passed. No Chrome was used.

```sh
node docs/coordination/evidence/urban-reader37.mjs | cmp - docs/coordination/evidence/urban-reader37.json
node docs/coordination/evidence/urban37.mjs | cmp - docs/coordination/evidence/urban37.json
node docs/coordination/evidence/apron37.mjs | cmp - docs/coordination/evidence/apron37.jsonl
node --test --test-concurrency=1 test/{agora-footfall,agora-quarters,areopagus-trees,kerameikos-courts,kerameikos-plots,kerameikos-yard,kerameikos-z,street-continuity,southern-roads,survey-fortifications,historical-register,reconstruction,lane-probe,lane-register,survey-corridors,peiraic-street}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```
