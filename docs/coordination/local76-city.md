# City lighting input and ground handoff

21 December 2026 · local76 · land-local-work · [D14](DECISIONS.md#d14--proceed-with-ground-while-lighting-is-corrected)

The owner permits ground and tree crown improvements in parallel with the two remaining lighting corrections. The auditor retains both tasks. Neither was approved here. The [independent lighting review](lightcritic76-recheck.md) still requires a current city field and matched native morning and afternoon pairs. Recheck both input receipts when the geometry settles. Preserve the [route findings](walk76.md) for the repeat walk.

## Why the city field needs rebuilding

The archived city field exactly matches the older code with today's local assets. Three inputs independently matter. The grade and stair geometry changed between the archived code and Round 19. The current Hephaisteion capital change alone reproduces the remaining difference from Round 19. Reverting the street-herb modules leaves the current city fingerprint unchanged. Do not roll back the botanical improvements or the plain capitals to match an old binary.

Reproduce with `node docs/coordination/evidence/local76-city.mjs VARIANT`. The [probe](evidence/local76-city.mjs) calls the [critic's read-only checker](evidence/lightcritic76.mjs) in a separate process for each row. It substitutes the specified tracked JavaScript modules in memory. No files in the renderer or lighting pipeline are written. Assets, the exporter and sampling settings are fixed. The output for each run lists all substituted modules. Here “steps” groups the council, access doors, hill sites, Areopagus block and industrial houses. The experiment identifies a group effect, without assigning it to one particular step. Live variants describe the snapshot only.

| Variant | Geometry input SHA-256 prefix | Comparison |
| --- | --- | --- |
| [archive](evidence/local76-city-archive.txt) | `496010f269a4` | 30a1684 reproduces the archived city receipt |
| [archive-new-grade](evidence/local76-city-archive-new-grade.txt) | `c4024b8165ff` | Change just the grade to Round 19 |
| [head-old-steps](evidence/local76-city-head-old-steps.txt) | `c4024b8165ff` | Round 19 with archived step modules |
| [head-old-grade](evidence/local76-city-head-old-grade.txt) | `8eb9716eea1b` | Round 19 with archived heightfield |
| [head](evidence/local76-city-head.txt) | `af4e1c29d636` | Round 19 afc50f0 |
| [head-plus-poikile](evidence/local76-city-head-plus-poikile.txt) | `af4e1c29d636` | Round 19 with current rear passage |
| [head-plus-capital](evidence/local76-city-head-plus-capital.txt) | `b7edb97c787d` | Round 19 with current Hephaisteion |
| [head-plus-both](evidence/local76-city-head-plus-both.txt) | `b7edb97c787d` | Round 19 with both current modules |
| [live-no-botany](evidence/local76-city-live-no-botany.txt) | `b7edb97c787d` | Current city with previous verge worker modules |
| [live](evidence/local76-city-live.txt) | `b7edb97c787d` | Current city |

## Ownership and readiness

The [D11 inventory refresh](evidence/local76-d14.json) supersedes the prior ownership uncertainty for the people study. The auditor now explicitly reserves the two study files and two sky modules. Their actual use remains subject to the [resident research caveats](people76-study.md). The [landing record](local76.md) includes the isolated five-file patch and remaining grade failures.

The task register changed from f9881bdfb73d to e138fb235fef. Removing only the D14 insertion from the decisions file reproduces bb622ae7d9d6, including all concurrent D11 reservations. The updated file is 7db5ac0a6bf0. The previous lighting dependency was removed only from slice-ground. The city verdict still requires both lighting and ground. Vegetation still requires ground. No change was made to the responsibilities for the merged or paused work.
