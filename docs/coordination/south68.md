# Six plan studies on the pinned summit experiment

**Hold all six plans.** At 21:04:29 UTC the source still matched eb02d401. The first pre-submission check detected b5a491da moments later and stopped before any submission. The records below apply only to the archived local experiment. They cannot support a verdict on the replacement source.

South68 assisting hills-survey and roads-survey, 21 December 2026 UTC. Independent construction judge commissioned.

The [previous preflight](south67-hold.md) protected the submission from an unrecorded edit. For these six studies the coordinator requested a reproducible local snapshot instead. The [full-index diff](evidence/south68.patch) from b8b1299 captures the working file eb02d401d89b71fa35460d5acf60033d97ac7bd189270d877224c587f6370322. The [replay](evidence/south68.mjs) checks the exact bytes and diff, including a final drift check. This snapshot differs from the preceding e46aa2e3 experiment.

[Terrain comparison](visuals/south68.png) · [Changed nodes and probe digests](evidence/south68.json)

Against the original loader ebba32e3 the revised 106 × 45.5 m cut at 150.80 m lowers 1,090 grid points by up to 4.200 m. Relative to the west court version d6192e19, 1,218 nodes differ, including restoration of the western grades. These are digital design choices. The comparison supplies no new measurements of ancient elevation. Keep the summit, terrace treatment, runoff, lighting, bearing surfaces, traffic and access open.

Five probes ran separately on the pinned source, b8b1299 and the parent of 8291681. All values at the studies' reporting precision match, including the historical probes after separate source hash checks. The [earlier qualifications](south64.md) still apply.

- Koile and western Pnyx retain tread, disconnected path, grade, roof bearing, drainage and random sequence holds. Multiphase rooms provide no census.
- The Kollytos triangle and small shrine retain passage and fixture shortfalls, disputed dates and provisional access. Omit later infill and buildings.
- F094 and F095 at Kotzia retain the 42 and 40 m uncertainties, alternate widths, 53 mm junction disagreement, uncertain outlets and no new bridge, postern or gate attribution.

Run `node docs/coordination/evidence/south68.mjs` from the root with the pinned working source and compare stdout with the linked receipt. The 55 affected tests listed in south64 passed. No runtime edit, field walk or installation is part of this replay.
