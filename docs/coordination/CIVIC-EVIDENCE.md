# Civic architecture in summer 406 BCE

18 December 2026 UTC · east · working record for the period critic · task `civic`

The [earlier architecture audit](../ARCHITECTURE_AUDIT.md#remaining-flags) lists six questions covered below. The authority of a publication applies to the specified feature. Heights, scenery and fittings require their own evidence. Review the [scene observations](../scene-reviews/) and the [current monument models](../../src/world/athens_monuments.js) together. The research register locates models and carries dating qualifications. Only the monument geometry and its collision geometry establish what a visitor encounters.

## Dionysos Eleuthereus

The [phase study](../DIONYSOS_TEMPLE.md) records the correction to `dionysus_sanctuary`, its measured envelope and materials, fitted location and the later features excluded. The new title names the Archaic temple. A visitor now climbs from the east, passes between two shafts and approaches closed timber doors. The [temple test](../../test/dionysos-temple.test.mjs) exercises that trip in motion and in reverse with the current collision world. The [theatre findings](../scene-reviews/theatre.json) keep the scenic reclining statue separate. Retain an open question about that unrelated duplicate. The fantasy reflecting court and monumental gateway remain outside the historical build.

## Tholos

The [Perseus plan](https://perseus-aa.github.io/items/aa_85.html) gives a diameter of 18.32 m, a wall thickness of 0.71 m, six inner supports and a kitchen to the north for the dining hall of about 465 BCE. The [council findings](../scene-reviews/council.json) and [architectural sequence](https://www.athens-agora.gr/project/index.php?lang_id=en&pid=14&view=ktirio) separate its east entrance from the Augustan propylon.

The Tholos or Skias metadata gives a diameter of 18.30 m. The built shell has an eastern door, round steps, a northern annex and a tiled conical roof. The [council tests](../../test/council.test.mjs) check the landings, sightlines and roof. The interior remains inaccessible. The exterior gives no evidence for individual support positions, the kitchen passage, couch arrangement or eaves details. Survey interior beddings and the annex junction before opening the chamber. No comparison switch supplies a verified interior.

## Stoa of Zeus Eleutherios

The [published plan dimensions](https://perseus-aa.github.io/items/aa_77.html) and [Thompson's restoration, pp. 24–36](https://www.ascsa.edu.gr/uploads/media/hesperia/146486.pdf#page=31) fit a late fifth-century, east-facing stoa. The register's approximate date of 420 BCE lies in the proposed 425–410 range. The 43.56 × 10.73 m body has 5.86 m projecting wings. The [scene findings](../scene-reviews/stoas.json) and [geometry tests](../../test/agora-stoa.test.mjs) agree on six Doric shafts across each wing, open returns, nine positions on the recessed front and seven inner Ionic supports. The model gives the latter a 6.036 m pitch.

The stepped platform, inclined ceiling, central spacing, relief treatment and detailed coffers reflect a restoration. Keep the rear wall and seat evidence open to review against the individual fragments. The model limits the narrative pictures to the Painted Stoa. It does not backdate Euphranor's fourth-century work. The conversational label associating Socrates with the portico cannot establish a particular encounter, bench or painted scene.

## Southeast Fountain House

Use the site name in the monument data and the [camera index](../../tools/city-views.mjs). The [water study caption](../../tools/verify-water.mjs) now calls the nine mouths conjectural. These edits align the visible labels with the identification caveat in the historical register. The [procession study](../scene-reviews/procession.json) establishes the relationship to the neighbouring workshop and the street. It cannot establish the façade.

[Thompson, 1952 excavation report, pp. 28–32 and fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/146786.pdf#page=6) documents the early end basins, polygonal grey poros foundations, drains and irregular white marble linings sealed with clay. He proposed substantial later alteration in the second half of the fifth century. The western floor was removed, with poros packing over the basin. The corresponding eastern alteration and exact date require caution. Even a faithful restoration of the earliest paired basins would need a separate argument for 406.

The active 18.2 × 6.8 m site uses a poros portico and one long trough with nine working jets. The number, bronze heads and arrangement remain hypotheses. Neither this count nor the label can prove identification with Enneakrounos. Review the inlet and overflow levels and original excavation profiles before treating those details as a dated installation. The separate ornamental plaza is fantasy-only.

## Eponymous Heroes

The table in the earlier audit predates the switch to a single unfenced monument. [Shear, Hesperia 39, 1970, pp. 203–207 and figs. 16–17](https://www.ascsa.edu.gr/uploads/media/hesperia/147592.pdf#page=61) distinguishes late fifth-century literary evidence from the excavated fourth-century enclosure. The earlier foundation under the west end of the Middle Stoa remains a proposed identification.

The [current plan](../../src/arch/eponymous-heroes.js) uses the 2.35 × 9.70 m foundation as a constraint. It fits the nearest corner 8 m from the Aiakeion with an assumed 1.4 m lateral offset. The built base is 1.86 × 9.46 m at its broadest course, approximately 1.68 m high above the local high point. The [statue and support checks](../../test/eponymous-heroes.test.mjs) cover ten positions, contact with the cap and the open edges. Ten interpreted notices face the square. The sculpture, cap, carriers and writing are reconstructions. The two older display groups remain in the fantasy comparison. Preserve the uncertainty about this site and its elevation.

## Hephaisteion

The [scene findings](../scene-reviews/hephaistos.json) distinguish the date of the temple from the bronze pair in place by 416/5. The model's 415 BCE label is a completion convention. The [current plan](../../src/arch/hephaisteion.js) has a 13.75 × 31.77 m external platform, six by thirteen columns, two shafts in each porch and a 12.145 × 6.230 m chamber. The [older catalogue](https://perseus-aa.github.io/items/aa_82.html) reports 13.71 × 38.24 m. Its longer figure differs by 6.47 m from the model and requires a check of the precise limits measured. Do not stretch the colonnade to match this figure.

The default open chamber follows the reading argued by [Miles and Lynch, 2024](https://www.ascsa.edu.gr/publications/hesperia/article/93/2/191-250). The optional `?hephaisteion=stevens` supplies the older two-tier interior. No painted narrative is supplied. The [geometry checks](../../test/hephaisteion.test.mjs) cannot validate the substituted bronze figures, drapery or pedestal trim. Resolve those against the pedestal and statue evidence independently. Third-century BCE formal planting pits give no basis for a 406 garden.

## Verification and ownership

East changed the Dionysos temple, its court approach, collisions and metadata and the fountain's three labels. Topography owns the history export, marker presentation and lighting. The other civic sites above were inspected against the current checkout with no new geometry. This memo requests independent period review. The unresolved details above remain open even if the reproduction checks pass.

```sh
node tools/history.mjs
node tools/city-history.mjs
node tools/athens.mjs check
node --test --test-concurrency=2 test/dionysos-temple.test.mjs test/dionysos-court.test.mjs test/tripods-ground.test.mjs test/grape-trellis.test.mjs test/council.test.mjs test/agora-stoa.test.mjs test/south-stoa.test.mjs test/hephaisteion.test.mjs test/eponymous-heroes.test.mjs test/civic-hall.test.mjs test/civic-roofs.test.mjs
```

On 18 December 2026 UTC all 144 tests above passed, including the two-way player ascent and descent. The SHA-256 prefixes were `b6f7b061e62b5d6f` for the shrine, `494f7b596e7d40ee` for the plan, `010fc51cccfb9b59` for the court stonework and `603bedef163fbca1` for the shrine tests. A separate [scene entry](../scene-reviews/theatre.json) records the corrected phase and the limits of the location. For the late Archaic fountain date and the gap to its neighbouring workshop see the [Mint report, p. 3 of the PDF](https://www.ascsa.edu.gr/uploads/media/hesperia/2668480.pdf#page=3).
