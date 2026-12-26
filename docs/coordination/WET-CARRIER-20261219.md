# What keeps the grain upright?

19 December 2026 UTC · summer 406 BCE · [services](Board.html#services) · R-0039 · wet-carrier for topography · isolated experiment submitted for independent neighbourhood, period and survey examination

**Keep this unloading sequence out of the live city.** A 65.2 s experiment takes the same modeled sack from a merchant, through a quarter turn in a smaller craft, to a stone at Kantharos. The moving hands can reach the cloth in the light case. Two point contacts on one side cannot keep it upright by themselves. At a plausible modern fill the stance test also fails. The strongest historical claim remains the arrival of grain by sea.

![Projected merchant transfer, quarter turn and shore handoff. The straight mooring line cuts through the coping.](visuals/wet-carrier-lift-20261219.png)

## Evidential limits

WC-01–06 are observations for the register editor, consulted 19 December 2026. Original diagrams and summaries only. The texts, modern scholarship and model geometry have different dates and purposes. Retain [H01–05 and H08](HISTORY.md), [LIFE-01, 04 and 07](LIFE.md), [R-02, 06 and 07](RENDERING.md), [D09](DECISIONS.md), [ports](../../data/history/principles.json) and the [coastal limits](../ATTIC_COAST.md). No changes to historical records or controls.

| Record and locator | What the evidence supports | Limit on the design |
| --- | --- | --- |
| WC-01 · Xenophon, [Hellenica 1.1.35–36 and 2.1.17](https://topostext.org/work/96#1.1.35) | The retrospective narrative reports grain ships coming to Piraeus earlier in the war and a move to obstruct grain traffic in the Hellespont in 405. | Neither passage identifies this vessel, cargo origin, delivery day or basin in summer 406. Preserve the distinction from the subsequent siege. |
| WC-02 · Aeschylus, [Suppliants 764–71](https://beta.perseus.tufts.edu/urn%3Acts%3AgreekLit%3Atlg0085.tlg001.perseus-grc2%3A760-775/) and [Johnston translation, p. 32](https://www.viurrspace.ca/bitstreams/fde9eb85-94b6-4103-8f1d-49257774ae2f/download#page=32) | Fifth-century drama places bringing lines ashore and securing ships before disembarkation. | A dramatic, military landing. No evidence for these posts, lashings, rope sizes or a merchant service. |
| WC-03 · D. N. Carlson, [AJA 107.4 (2003), pp. 581–600, abstract](https://doi.org/10.3764/aja.107.4.581) | The Tektaş Burnu wreck, dated about 440–425 BCE, supplies physical evidence for anchor stocks with lead filling and a cargo dominated by wine amphoras. | Aegean comparison off Turkey. Neither a Piraeus grain carrier nor evidence for a particular anchor position or a lighter. The fitted merchant stays fixed as a boundary condition. |
| WC-04 · Lycurgus, [Against Leocrates 16–18](https://scriptura.si/works/lycurgus-against-leocrates/1/) | The prosecutor alleges that belongings went into a ship's boat before a departure to a vessel offshore after Chaeronea in 338. The grain unloading later in this passage occurs at Rhodes. | Useful analogy for carrying goods between shore and ship. Later, outward, an allegation, with no local grain discharge specified. |
| WC-05 · [RO 26, lines 10–25](https://atticinscriptions.com/inscription/RO/26) and B. Rutishauser, [Athens and the Cyclades (2012), p. 105 n. 164](https://www.ancientportsantiques.com/wp-content/uploads/Documents/AUTHORS/Rutishauser2012-Cyclades.pdf#page=122) | The 374/3 law distinguishes arrival at Piraeus, carriage uphill, dry grain and storage. Rutishauser leaves the shipboard container open. | No backdating the tax terms, Aiakeion destination or packaging. A portion could be bagged at transfer or conveyed another way. Direct discharge elsewhere remains possible. |
| WC-06 · [FAO, Appendix XI A, Whole Wheat](https://www.fao.org/4/s4314e/s4314e0q.htm) | A modern bulk density example of 0.72–0.83 metric tonnes per cubic metre. | A sensitivity range for **whole wheat only**. No ancient grain variety, moisture, packing fraction, container tare, ration or historical mass is known here. |

The [earlier source controls](evidence/quay-transfer-sources-20261219.md) still apply. No Roman unloading arrangements, later fleet capacities or modern breakwaters. The [North Shore problem](STOA-SOURCES-20261219.md) remains separate. In the register, coast-kantharos is a district locator and harbour-kantharos a fitted water point. Keep Zea, Mounichia and Phaleron distinct. No inferred quay in this test acquires a surveyed coordinate.

## WC-07 · Why an empty visual boat is a poor load model

[QUAY-TRANSFER](QUAY-TRANSFER-20261219.md) left about 14.66 m from the nearest merchant deck to the quay, a static sack route and two free volumes for oars. [QUAY-HANDS](QUAY-HANDS-20261219.md) began with a level boat and a sack already aloft. [GRAIN-RECEIPT](GRAIN-RECEIPT-20261219.md) tested travel from the road and a shop exchange with the same cloth. The operator, cargo identity, intervening store, processing and delivery to a particular buyer remain unconnected. This test changes only the offshore handling experiment.

![Hydrostatic section and deployed steering blade clearances against the model bed.](visuals/wet-carrier-hull-20261219.png)

[Hull integration](evidence/wet-carrier-hull.mjs) · [24 equilibrium cases](evidence/wet-carrier-hull-20261219.json) · [section drawing](evidence/wet-carrier-section.mjs)

Rebuild the 8.036 × 2.312 m stock boat with the earlier seed. Clip the 144 indexed hull triangles at the model water plane, close the narrow ends vertically and integrate signed vertical columns and first moments. End faces have zero plan area. The waterplane area of 10.196 m² agrees with the displacement derivative to 0.000001 m². The visual waterline implies 2.591 m³, or **2,656 kg of reference displacement** at trial density 1,025 kg/m³. This includes unknown load. Treating it as the measured mass of an empty boat would be unjustified.

Solve vertical support and transverse moment simultaneously for roll and sinkage. Hold pitch fixed. In the first comparison put a 70 kg point at 0.70 m toward the working rail and 1.35 m above the reference plane. Add the trial load at 1.18 m and 1.63 m respectively. Try the reference centre of mass at 0, 100 and 200 mm above zero. At 100 mm, with the worker alone, the boat heels 2.12° toward the rail and the deployed steering oar enters the bed by 27.7 mm. Even redistributing an existing 52 kg·m the other way leaves 4.8 mm penetration with 20 kg aboard. These blade tests use actual vertices against the basin. A positive vertex result alone cannot clear a triangle. This redistribution is a separate experiment from adding two weights below.

## WC-08 · Connect the hands under motion

Use [assembled geometry](evidence/wet-carrier-fit.mjs), [articulation](evidence/wet-carrier-rig.mjs) and [sampling and controls](evidence/wet-carrier-run.mjs). World axes are east, up and south in metres. The central wharf frame uses (u along the bays, v seaward, y up) with origin X,Z = (−7295, 3035), yaw −1.892547 rad and modeled sea at zero. No datum correction. Hull axes are (x toward the work, s toward the bow, h up). The body solver uses (s, −x, h). Coordinates below identify experimental placements only.

1. At merchant centre (−3, 29) and lighter centre (−7.50, 27.50), support both donor soles on the actual merchant deck, using 45 points each. Start with the sack already held above the merchant rail. The merchant and its three modeled crew stay fixed. The donor is an extra actor. Meet at (−6.17, 27.50, 1.80) from 1.6 to 2.4 s, shifting the load smoothly. The temporary boat worker keeps both feet fixed to the earlier deck strips.
2. Draw the load to x = 1.18 and h = 1.42 m, high enough to clear the rail. Keep the sack upright and the same cloth quadrants in hand. Move sideways, back down to (−12.26, 14), turn through 90° in 9 s, and close sideways to (−12.26, 7.20). The boat centre travels 25.06 m. The path is prescribed. Neither propulsion nor the release, retrieval and rigging of lines is simulated.
3. At 60 s the sack centre and yaw agree with the earlier present pose at (−12.26, 6.02, 1.63). No body reset. At the baseline phase the ankles differ from that level study by up to 38.1 mm and sampled joint endpoints by 94.5 mm. Re-solve the arms through contact at 62.4–62.8 s and through release. The shore worker follows the original sequence through bearing at (−12.26, 5.04) with sack base y = 1.67782 at 65.2 s. This is where the new run ends.
4. Use the visual reference displacement with its centre 100 mm above zero, a worker proxy at the hip and shoulder midpoint and two extra 34 kg trial stones at opposite ends of the offside rack. Add the changing cargo share. Superpose 1° roll and 15 mm heave with 4.5 and 3.7 s periods. The hydrostatic calculation uses nominal load positions before posture correction. It excludes accelerations, damping, wind, pitch, line loads and merchant response. The heel and toe check projects the midpoint and current sack share onto the sole hull at midline. It cannot validate balance, friction or an anatomically feasible lift.
5. The worker brings the hips 40 mm toward the working rail in transit. At shore exchange the trial trunk projection is 250 mm, adjusted by −1.65 times roll in radians in metres, limited to −55 to +60 mm correction. The two links of each arm remain 325 and 375 mm. The nominal run checks working limbs and cargo against local solid triangles, rail, gear reserves, sampled self-clearances and cloth support planes. The receiver's fixed shore poses reuse the earlier fixture test. The seven additional phase offsets and six adverse cases check reach and stance only. All tests are discrete.

| Run | Poses | Four hands together | Peak boat reach | Minimum hull clearance bound |
| --- | ---: | ---: | ---: | ---: |
| [30 Hz](evidence/wet-carrier-30-20261219.json) | 1,957 | 38 | 690.53 mm | 86.23 mm |
| [60 Hz](evidence/wet-carrier-60-20261219.json) | 3,913 | 74 | 690.53 mm | 86.23 mm |
| [120 Hz](evidence/wet-carrier-120-20261219.json) | 7,825 | 146 | 690.53 mm | 86.23 mm |

At least two palms touched the sack at every sample. In the baseline, no reported solid overlap. The closest checked forearm plane clears by 2.00 mm, the closest opposing bodies by 220.00 mm, selected self-clearances by 11.52 mm and the head by 28.97 mm from the load box. For the bed, verify that the rolled hull stays inside the previously clipped plan bounds and take the minimum signed linear separation to those bed planes at every sampled time. The yaw turn has over 272 mm margin. The last approach controls the table. The smallest boat toe and heel margins across eight phase offsets are 19.70 and 23.08 mm, with a 690.72 mm upper reach bound rounded outward. These numbers apply to the **10 kg proxy**.

## WC-09 · Where the gear bears

- Rotate all 16 steering-oar faces rigidly into the original offside reserves at x = −0.74 and −0.47 m. The square shafts rest corner down at h = 0.50 m on two profiled supports each, s = ±0.78 m, with their feet fitted to the sloping deck. Reserve a tie over each upper corner and slots below the shaft. Use separate chocked stone reserves at x = −0.77 m and s = ±1.49 m with bearing corners fitted individually. Each stone is 240 × 320 × 200 mm, centred 590 mm above reference zero with a top strap allowance. The fit tests volumes and contact paths. The sleepers, knots, frame attachments, pre-stowage and actual fastenings remain hypothetical.
- For two splayed 24 mm lines use hypothetical tied timber leads 90 mm above the small craft rail at s = ±1.90 m. At the merchant they run toward fittings 100 mm above its measured rail. At the quay they turn on proposed removable pads over the lip before reaching the two model post waists at u = −15 and −9, v = 4.27. Check four bearing points per pad on coping faces. Omit the final 40 mm of line at the intentional post contact. Subdivide leads at 25 mm or less and test expanded segment boxes against the fixed port. Both straight alternatives intersect the coping in all 1,105 quay samples at 120 Hz. Both turned leads clear that screen. Aft lead length varies 2.316–2.335 m, forward 2.541–2.558 m. Allow 25 mm of tendable length change, distinct from stretch.
- Lines can pull but cannot prevent the craft closing. At h = 0.60 m and s = ±0.90 m, intersect the visible faces for padded timber stand-offs. The required clear spans aft and forward are 550–572 and 443–465 mm against the merchant and 751–777 and 752–777 mm against shore. Both pairs need less than 30 mm of relative take-up at these samples. The model reserves the centre lines, no proven bearing or strength. A perfectly rigid spacer or a single slack line will not enforce these poses. An actual arrangement needs crew, retaining lashings, force, yaw and sway checks. The existing stern rope alone does not justify a stationary merchant.

## WC-10 · The load that breaks the sequence

![Contact lines of the generated cloth and computed whole-wheat load using modern comparison data.](visuals/wet-carrier-load-20261219.png)

[Volume and grip test](evidence/wet-carrier-load.mjs) · [results](evidence/wet-carrier-load-20261219.json) · [both drawings](evidence/wet-carrier-plot.mjs)

Artificially close the foot and tie rings of the larger 106-face cloth model. Integrate the 60 side triangles below the tie. Check with three decagonal frusta. Both give 36.192 L. The WC-06 modern density proxy gives **26.06–30.04 kg** if that outer volume is filled. At those weights the boat worker's projected load falls 96–120 mm past the toes during transfer. Even 20 kg puts the ship, boat and quay projections past the toes by 42, 55 and 55 mm. A loosely filled bag would change shape and grip positions. Do not put a 10 kg label on the plump prop.

Independently, the two contact points on either side define an axis. Forces acting at those two points cannot supply torque around that axis. A vertical 10 kg load through the centreline, 128.28 mm off the axis, needs **12.58 N·m** from another contact or a couple even at rest. Moving the boat palms to the opposing flank positions removes this moment but needs 812 mm of reach at 62.8 s. A hand touching a triangle proves neither force nor a stable grip.

The original 0.88 m transverse, 0.91 m high carry needs 1,008 mm of reach with these feet. Shifting the ship hand target 380 mm farther out needs 789 mm. At 4° and 40 mm added oscillation with phase 7π/4, the boat worker needs 718 mm of reach and heel margin drops to −13 mm. The prior fixed target under −2° and 30 mm sinkage still requires 701 mm. Retain all failures.

**Disposition for topography.** Leave the visible merchant fixed and all experimental equipment outside the scene. For yard-reader, challenge the off-centre moment, repeat the heavy load and edge-lead controls, then try a smaller flexible bundle supported underneath or a separate sling balanced about the load. Prove the rigging and retrieval with actual foot and hand paths before joining to the dry route. For period and survey critics, check WC-01–06 against the cited passages, fitted harbour and unknown waterfront. No historical identification, cargo capacity, cadence or operating rate. No register, census, terrain, live scene, lighting or route edits. No browser slot, bakes, visual acceptance or performance measurements. Matched architecture and occupied WebGL 2 walks remain open.

## Reproduction

Checkout 63e5d22 with local terrain, Node 25.1.0. The runs contain the full input SHA-256 manifest. Prefixes for hull, fit, rig, run and load are b1d73a74, 207076db, 7fd075f4, 555140ef and 23e5e2ef. The 30, 60 and 120 Hz reports are 21d87946, fa4057a3 and bdc0fc5c. Main geometry inputs are port layout dc5fbc88, port model db24f5b3, ships c90286dc, basin 6622230a, original rig 9f9571d0 and cloth 850b2eae. The three PNG prefixes are e751e24b, 544a9dab and 7929c083. All five JSON replays and three PNGs matched byte for byte. The four named suites ran 29 tests with no failures.

~~~sh
set -eo pipefail
export UV_THREADPOOL_SIZE=1
e=docs/coordination/evidence
v=docs/coordination/visuals
node --single-threaded "$e/wet-carrier-hull.mjs" | cmp - "$e/wet-carrier-hull-20261219.json"
for hz in 30 60 120
do
  node --single-threaded "$e/wet-carrier-run.mjs" "$hz" | cmp - "$e/wet-carrier-$hz-20261219.json"
done
node --single-threaded "$e/wet-carrier-load.mjs" | cmp - "$e/wet-carrier-load-20261219.json"
node "$e/wet-carrier-section.mjs" | rsvg-convert | cmp - "$v/wet-carrier-hull-20261219.png"
node "$e/wet-carrier-plot.mjs" | rsvg-convert | cmp - "$v/wet-carrier-lift-20261219.png"
node "$e/wet-carrier-plot.mjs" --load | rsvg-convert | cmp - "$v/wet-carrier-load-20261219.png"
node --single-threaded --test --test-concurrency=1 test/{attic-coast,port-approach,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
git diff --check
~~~
