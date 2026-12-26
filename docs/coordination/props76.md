# Street of the Tripods to the Agora · exterior fixtures · 21 December 2026

**Read-only period review proposal by props76**, using walk76's A captures. Summer 406 BCE, historical switch. No model, collision, planting, activity, lighting, scene finding or reserved file changed. The first live image and preliminary subset from the timeline remain intact. Use the [expanded register](evidence/props76-all.csv) for decisions.

## First removals to test

[Native crops in reading order](visuals/props76-samples-20261221.png) show the twelve proposed removals below. Each is a visual judgement about a modelled placement. The two rounds of dark and bright stone repetition are especially clear in opposite directions. Try the first three together, then reassess from both directions before cutting further. No clearance or performance gain measured.

| Rank | ID | Why this position |
|---:|---|---|
| 1 | C08 | A very tall shaft cuts the hill view above the foreground stall line. The [whole frame](visuals/props76-agora-20261221.jpg) shows another just beyond it. |
| 2 | C09 | The return view puts the tripod high against the sky. Its bright foot divides two market roofs. |
| 3 | C10 | A shaft partly hidden by foliage still leaves an isolated pale block against the house at the turn. Preserve the tree. |
| 4 | C07 | Its crown cuts through the suspended garland on departure. Remove the column with its mounted tripod. |
| 5 | T02 | This wreath slab fills the first left edge. Keep T01 as a single prize near the entrance. |
| 6 | T30 | Two bowls almost touch beyond the stall on return. T29 stands only 4.46 m away. |
| 7 | T19 | A gilded tripod masks the house corner at the bend. |
| 8 | T23 | The broad pedestal overlaps the tiled frontage, with another bowl already visible downhill. |
| 9 | T33 | Break the alternating procession of pale bases beside the green shop shade. |
| 10 | T36 | The nearest right wreath repeats the one beyond it on the same side. |
| 11 | T39 | The right foreground prize and the next bowl repeat in silhouette against the slope. |
| 12 | X01 | A bronze bowl on legs sits in front of steps with another prize immediately behind. Keep the doorway clear. |

**Separate placement conflict.** B02 and Z01 share the centre (−384, −484) in two live source lists. W01 lies just 2.12 m away. Remove the redundant bench before judging the statue. Check occupants and collision separately, since projection cannot establish which face is visible. B10/R04 crowd C08. H02/G04/H03 duplicate nearby markers from independent lists. The failed southern start beside stock does not prove a plinth caused a movement block.

## How to read the evidence

Each row is one assembly with its attached foot, crown or bowl. Independently placed objects have separate IDs. Offsets refer to world x,z in metres. The last column gives paths below `src/` with line anchors. IDs follow source order before distance filtering, except the porch IDs which include the streaming entry index. **Keep** preserves the role provisionally. **Thin** means simplify or retain only a sparse example of that set. **Remove** tests omission of the entire assembly in the historical default. No action outside the view is authorized by this list.

The route and source hashes are in [walk76 A inputs](evidence/walk76-a-inputs.json). Quiet outward and return legs at 09:00 and 17:45 yielded 1,377 camera samples. The southern start and obstructed stretches are covered only where poses exist. [Camera extract](evidence/props76-cameras.json) preserves the actual poses and SHA-256 of the original records and shots in `out/walk76-a/`. No second browser. No claim about inhabited occlusion. The register traces public exterior seating, street fronts, civic and votive furniture, including mounted prizes, altar bases, doorway furniture and adjacent hillside or theatre candidates. It excludes architectural column feet, work counters, wells, private interiors, handheld objects, inactive fantasy variants and independent skyline precincts. The two alternate Agora lanterns are gated and the single road lamp at (154.5, −224) is a pole, despite a tripod comment.

Of **218 assemblies**, 162 have an estimated sightline in motion, 136 in at least one saved view. The other 56 stay listed for scrutiny. Totals across that deliberately broad list are 22 keep, 140 thin and 56 remove. Only the twelve ranked crops above have individual visual checks here. The register cannot certify exhaustive pixel visibility. For instance a leaf, awning or adjacent statue can hide a projected centre. Nearest distance is horizontal to any sample. The script projects three approximate heights within 200 m, screens terrain and collision up to 2.3 m short of the centre and records the nearest successful frame and saved shot separately. Pixel coordinates use the saved shot, origin upper left. Empty cells indicate no match. Fine geometry, streaming, raised terraces, offsets, silhouettes beyond the radius and unrecorded turns can produce misses. Treat unverified rows as source-based conjectures. Review those before removals.

## Period basis keyed to the CSV

Every exact placement, count, finish and usage below is **conjectural** unless identified as measured. A credible object type alone supplies no street address.

- **Prize / Upper / Column.** [Tripods findings](../scene-reviews/tripods.json) cite [Schmalz, pp. 30–31 of the PDF](https://www.ascsa.edu.gr/uploads/media/hesperia/25067975.pdf#page=30) for modest fifth-century monuments. The round Lysikrates monument dates to 335/334 BCE and is gated here. Retain a modest rectangular example. The 44 street sites follow road length and side alternation. Reduce the repeating reliefs, thin the uphill and festival examples, drop the three speculative canopies. No local evidence in the placement list supports a line of 8.6–9.6 m columns in the square. Remove those before altering attested civic subjects.
- **Crossing / Door.** [Thucydides 6.27.1](https://beta.perseus.tufts.edu/urn%3Acts%3AgreekLit%3Atlg0003.tlg001.1st1K-eng1/chapter%3A6.27/) describes square herms at private and sacred entrances in the 415 mutilation episode. Their condition in 406 is unknown. Favour the domestic markers and associated porch seats, thin identical freestanding heads, remove duplicates at the same turn. A boundary marker need not be a herm.
- **Seats / Shop / Trough.** Inferred amenities. Preserve a resting point near the Royal Stoa and animal water on distinct approaches. Thin decorative marble seats and repeat troughs. S01 competes with the porch cluster. Verify seated actors, loads and animals before changing anything.
- **Royal / Bowl / Draw / Water.** [Stoas v025](../scene-reviews/stoas.json) and Shear 1971 pp. 244, 248, 251 n. 18 distinguish three poros strips from later seat repairs and a recut tablet base. IG I³ 104 dates display of the law to 409/8. Keep KB01 and the bench runs as reconstructions. Tablet count and seat profile are inferred. Entrance basins support a single purification point in principle. W06 at the sanctuary is an inferred choice, W02 optional. Remove extra bowls including Q01. [Procession findings](../scene-reviews/procession.json) place the Southeast Fountain House on the circa 400 plan. Keep its water function, with fitted basin dimensions. F01 and F02 are generic draw houses whose sites lack that support.
- **Altar / Duplicate / Ritual.** [Gadbery, excavation and phasing](https://www.ascsa.edu.gr/uploads/media/hesperia/148235.pdf#page=13) and [stoas v031](../scene-reviews/stoas.json) support a late fifth-century enclosure on the lower sill. Keep the reconstructed altar Y01 with cold ash. Its elevation remains uncertain. The nearby paired altars and separate incense stands are scenic additions. Remove them and thin the conjectural hillside and festival groups.
- **Bronze / Heroes / Zeus.** Keep the [477/476 Tyrannicides](https://www.getty.edu/publications/artistryinbronze/the-artist/) as a subject. Their pedestal is fitted. Shear, Hesperia 39 (1970) pp. 204–207 fig. 16 offers a tentative identification for the earlier foundation. Retain E01 provisionally, simplify the ten individual J supports without reducing the tribes, exclude later railings. Z01's pose and plinth are speculative. Reduce the base and investigate the statue's date separately.
- **Heat / Hill.** [Audit](../QUALITY_AUDIT_20261221.md) leaves the Hephaisteion flight uncertain. Remove its four decorative tripod fires, pare back L01/O01 pending evidence, and leave stair geometry to its owner. Daylight default is cold, including incense and embers. Keep heat only for a represented working process or a witnessed ritual. X02 and X04 are possible pottery and bakery contexts, subject to an active task. The street bowls use emissive coals and smoke, distinct from the sanctuary flames. This is a staging recommendation, never a claim that Athenians avoided daytime fires.

## Recheck

From repository root, `node docs/coordination/evidence/props76.mjs | cmp - docs/coordination/evidence/props76-all.csv` matched byte for byte. Source anchors are checked against walk76's manifest. The script copies a few explicit arrays and estimated heights, so recheck source lists after drift. `node tools/reconstruct.mjs check` passed. The following 70 tests passed.

```sh
node --test --test-concurrency=1 test/{agora-stoa,choregic-sites,choregic-sprays,civic-water,doorway-herm,gl-brazier,peripatos-herm,tripods-ground}.test.mjs
```

The shared desk check reported changed tasks coordination, civic, timeline and fire-smoke. Keep open for independent period review, especially unverified projections and the uncertain sites. Any later model edit needs new matched motion, occupied and empty, and scene findings by its authorized owner.
