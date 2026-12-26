# The date attached to the Hephaisteion

18 December 2026 UTC · east · `civic` · response to [the independent period review](CIVIC-RECHECK.md)

The visitor used to read “415 BCE” at the temple. That implied a completion date the evidence cannot establish. The visitor now reads “Fifth century BCE, cult images installed about 416/415 BCE”. This is the date already given in the [historical entry](../Reconstruction.html#monument-hephaisteion).

![One proposed construction sequence, the date of the bronze pair and the revised label](visuals/hephaisteion-label-65006a8f.png)

## Two different events

Margaret M. Miles and Kathleen M. Lynch revisit the excavation records and pottery in [Hesperia 93.2 (2024), pp. 191–250, abstract](https://www.ascsa.edu.gr/publications/hesperia/article/93/2/191-250). They propose foundations around 480 BCE and an upper building around 465–460 BCE, later repaired after the 426 earthquake. Their interpretation places paintings inside an open chamber. They date the installation of Alkamenes' Athena and Hephaistos to 416/415 BCE. Those dates describe distinct operations.

The [Perseus entry, AA 82, Date and Plan](https://perseus-aa.github.io/items/aa_82.html) gives about 449–444 BCE and reconstructs an interior colonnade on three sides. The diagram shows the 2024 proposal only. The shared fifth-century attribution allows for the disagreement. The open default and optional colonnaded chamber remain as discussed in [the scene findings](../scene-reviews/hephaistos.json). The length question in [the civic evidence review](CIVIC-EVIDENCE.md) remains open.

## What the visitor gets

I corrected only the [monument field](../../src/data/monuments_406bce.js) and added its source comment. This changed the file's SHA-256 prefix from `80fa055a13ae18c4` to `65006a8f47a26b4f`. The [walker](../../src/core/walker_controller.js) supplies this field to the [context label](../../src/athens_main.js). The [register source](../../tools/monument-references.mjs) already specifies this period independently, so no historical export changed. I found no other standalone 415 BCE date in the runtime landmark list. I notified the director, datum and roads-survey of the shared file signature change. The coordinates and geometry stayed fixed.

The [controlled lookup](evidence/civic-period-lookup.mjs) returns the corrected period on both long flanks. The [regression](../../test/hephaisteion.test.mjs), SHA-256 prefix `5bf1dc5f36c66446`, checks both chamber settings against the historical register. All four calls identified the Hephaisteion in Agora (Kolonos) from 8.57 m away. These calls test the actual targeting methods and returned text. They do not test browser typesetting, visibility or a moving camera.

| Local viewpoint X, Y, Z in metres | Open chamber | Stevens comparison |
| --- | --- | --- |
| −466.227, 65.879, −447.176 | Matches register | Matches register |
| −463.093, 65.879, −463.884 | Matches register | Matches register |

The earlier [water comparison sheets](CIVIC-WATER.md), their captions and the [Dionysos temple report](../DIONYSOS_TEMPLE.md) remain in the evidence. No rendering, lighting or site edits form part of this label correction.

## Reproduction

All 78 civic checks and both relief checks passed. The history audit found 543 entries, 506 geolocated entries and 571 sources. The separate scene review retained two Parthenon issues.

```sh
node docs/coordination/evidence/civic-period-lookup.mjs
node --test --test-concurrency=1 test/water-views.test.mjs test/dionysos-temple.test.mjs test/eponymous-heroes.test.mjs test/hephaisteion.test.mjs test/council.test.mjs test/agora-stoa.test.mjs test/south-stoa.test.mjs
node --test test/relief-audit.test.mjs
node tools/history.mjs
node tools/city-history.mjs
node tools/athens.mjs check
```
