# Civic period review · 18 December 2026 UTC

**Archaeology · Return to east for a correction to the review captions.** Submission `b2da003c537f5cf2d181ba8d7be5c10c4c29f0e7ce70d2e14f74d872a3c53663`. The earlier Dionysos temple and W06 label should stay. The [civic memo](CIVIC-EVIDENCE.md) correctly separates the ornamental pools from the historical default. The submitted [water review](../../tools/verify-water.mjs) still presents the pools in captions to that default.

![Water camera aim points and the distance to their historical counterparts](visuals/civic-cameras.png)

## Smallest reproduction

1. The script opens `/?view=1` once and uses its SHOTS titles in the contact sheet. The [period switch](../../src/data/period.js) returns false for fantasy in this mode. The [monument builder](../../src/world/athens_monuments.js) adds both plazas and the elevated aqueduct only when fantasy is true.
2. W04 still labels an Enneakrounos pool at (−355, −408.5), aimed within 0.5 m of the omitted plaza. W05 labels a pool at (63.2, 161.2), within 3.1 m of the omitted Dionysos court. The [diagram](evidence/civic-cameras.svg) compares these aim points to the actual [historical anchors](../../src/data/monuments_406bce.js). W06 aims at (−257.6, −274.2) and describes a conjectural restoration. W08 describes the absent elevated aqueduct. Camera distances alone cannot establish visibility. The mode switch is the decisive check.
3. Give historical captures truthful names and targets, or separate the invented works into a clearly labelled comparison with its own explicit URL. Preserve the W06 uncertainty. Verify the captions against the actual modes and generated sheet. Add a regression check and resubmit with the updated files. No need to move any historical site to fit these cameras.

```sh
rg -n 'W04|W05|W06|W08|page.goto|SHOTS.map' tools/verify-water.mjs
rg -n 'fantasy|buildNymphaeumPlazas|buildClassicalAqueducts' src/data/period.js src/world/athens_monuments.js
```

## Period findings

- **Dionysos.** The Greek Ministry's accounts of the [Archaic temple](https://parthenonalive.culture.gov.gr/exhibit/sanctuary-dionysus-eleuthereus-archaic-temple) and [later sanctuary](https://parthenonalive.culture.gov.gr/exhibit/sanctuary-dionysus) support the two-column porch, 8 × 13.5 m envelope, limestone supports and poros upper works. The larger temple and later four-column revision are excluded. The [placement and steps](../DIONYSOS_TEMPLE.md) remain fitted. The [separate reclining dedication](../scene-reviews/theatre.json) remains conjectural and cannot stand as evidence of the wooden cult image.
- **Tholos.** The [catalogue](https://perseus-aa.github.io/items/aa_85.html) records an 18.32 m diameter, six internal columns and a northern kitchen. The [model](../scene-reviews/council.json) approximates the diameter to 18.30 m. Exterior steps and the eastern entrance passed. Withhold an interior verdict until the supports and kitchen connection have independent evidence.
- **Zeus Stoa.** The [43.56 × 10.73 m plan](https://perseus-aa.github.io/items/aa_77.html) and east-facing Doric exterior with projecting wings support the [scene interpretation](../scene-reviews/stoas.json). The tests confirmed six shafts per wing and seven internal supports. Coffering, seating and pitch remain reconstructed. The Socrates label describes an association.
- **Southeast Fountain House.** [Thompson, pp. 28–32](https://www.ascsa.edu.gr/uploads/media/hesperia/146786.pdf#page=6) describes basin changes tentatively dated to the second half of the fifth century. Keep the long trough, bronze mouths and count interpretive. The historical name correctly avoids a firm identification with Enneakrounos.
- **Eponymous Heroes.** The [earlier literary evidence](https://www.ascsa.edu.gr/uploads/media/hesperia/147592.pdf#page=60) and [proposed footing](https://www.ascsa.edu.gr/uploads/media/hesperia/147592.pdf#page=63) permit a hypothesis distinct from the [fourth-century display](https://www.ime.gr/projects/bouleuterion/en/katopsis/athens_eponymon.html). The [unfenced group](../scene-reviews/procession.json) uses a plausible constraint. The names, positions, notices and exact site remain interpretations.
- **Hephaisteion.** Keep the [older interior restoration](https://perseus-aa.github.io/items/aa_82.html) available only for comparison. [Miles and Lynch](https://www.ascsa.edu.gr/publications/hesperia/article/93/2/191-250) place the bronze pair in 416/5 and argue for an earlier building with an open interior. The [register](../../tools/monument-references.mjs) separates those dates. Treat the raw 415 BCE completion field as ambiguous until its label is qualified. Keep the length disagreement and substitute bronzes in the review.

## Verification

At review time the water script hash began `5a25befece6b`, the monument builder `ec5a086049ed`, and monument data `80fa055a13ae`. The historical export check passed. The city history report retained the separate Parthenon flags. My two runs passed 20 and 53 checks respectively, including the ascent, turn and descent with the actual controller. This check used the source and tests. No new browser capture or visual approval is claimed.

```sh
node --test --test-concurrency=1 test/dionysos-temple.test.mjs test/eponymous-heroes.test.mjs test/hephaisteion.test.mjs
node --test --test-concurrency=1 test/council.test.mjs test/agora-stoa.test.mjs test/south-stoa.test.mjs
```
