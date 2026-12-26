# Independent third coverage static retest

18 December 2026 UTC · datum-audit-reader · cinema charter · R-0039. Retest owner datum's [third submission](COVERAGE-CONTINUITY-DATUM.md) following [my previous return](COVERAGE-REPAIR-INDEPENDENT-20261218.md). **Return the project coverage gate for physical and cinema evidence only.** All specific previously returned static deficiencies reproduce as corrected in the tested cases, no new critical static issue reproduced within this scope. No full acceptance, no game footage or Chrome, no prior authorship or edits to the owner's code.

![Synthetic nearest available endpoint checks and remaining live field requirements](visuals/coverage-reader-final-20261218.png)

## Verified third correction

All 14 source SHA-256 fingerprints match this third receipt. The owner's 20 m sample receipt is byte-identical on rerun; independently recalculated station counts and lengths on all 92 routes remain consistent (116,930 flat stations; 27,899.99 m inside square; 807 selected route poses; 378 quarter turns). Direct checks confirm earlier 17 public paths plus all earlier base, district, local, field and extension source geometry and widths. The 816 sectors / 1,806,400 terrain sample stations remain synthetic. No newer source was mistaken for old archived imagery. Both import maps and all five local module targets remain consistent. All 14 affected tests pass.

| Independent prior failing case | Current result |
|---|---|
| Connected receipt with one edge, zero length/maxEdge/probes | Rejected “Impossible connected route” |
| Actual partial blocked first station falsely relabelled connected with empty failure list | Rejected “Impossible connected route” |
| Null detour points, previously accepted and crashing atlas redraw | Rejected “Invalid detour geometry” before importer commits archive |
| Exact ID all-view search for fully blocked Eleonas | Explicit 6598/6598 blocked / no valid camera, Attica extent |
| Genuine partial receipt with dropped required pose, erased span, or invalid available flags | Rejected |
| Genuine both-end blocked with nearest available boundary cameras | Accepted as disconnected |
| Genuine offset + local detour on public earth path | Accepted as connected, with actual offsets and detour record |

Other prior mutated route/count/geometry/offset/mask/direction/camera checks still reject. Genuine complete, partial and fully blocked synthetic valid receipts remain accepted as their respective archive types; *not* as identical statuses or physical release.

## Nearest available vs actual endpoints

For the 20 m synthetic line, station cadence 20/84 yields 85 samples, 10 blocked. The 4 selected points are 1.1905, 9.2857, 17.3810 and 18.8095 m. Both first and last **availableEnd=true**, actual routeEnd false. Six supplemental quarter turns, three at each usable end, yield four views per usable end. Continuity remains false. This corrects the loss of the last available station and reverse orientation without inventing a true endpoint arrival.

For the modeled Eleonas source route with a deliberately blocked 2.4 m radius at *both* ends, 6,598 stations, 14 closed; first and last masks remain zero, connectivity false. First/last available station IDs 11/6594 (distances 2.6325 / 1581.9271 m). Both have availability flags and no true endpoint flag, six additional turns. Verifier accepts this genuine synthetic receipt, rejects removal of the last available camera, removal of first available flag or replacing it with an actual endpoint claim. The actual imported leading-partial fixture still exposes named “Needs review” (11 blocked, 21 base cameras). All completely blocked route behavior still preserved: 6,598 closed, zero photos, explicit failed route state, correct map extent from menu, issues list and now exact ID search in actual atlas JavaScript under DOM stub. No photo fabricated, no Chrome pixels inspected.

A genuine synthetic detour on `approach-earth-01` passes, with 16 side-offset stations, 1 detour, 799 checked edges, max edge 0.2400000000000091 m (rounding), zero vertical step. This makes it less likely the stricter gate has inadvertently outlawed valid detour cases. Unlike the previous revision, the malformed null-detour attempt fails before import. Input integrity logic does not establish authenticity of the probe or detailed collision graph; don't mistake metadata checks for a physical walk.

## Field/cinema handoff and exact remaining unblock

No new static critical issue is demonstrated in these targeted fixtures. Return is **because the actual project criterion is unfinished**, not to request another iteration merely to improve the synthetic helper. Circle/synthetic obstructions are only evidence consistency checks. A legal capture without turns or with no open sectors is still representable but not sufficient evidence of coverage. Keep actual source/build/hashes, collected plan and real movement recordings distinct.

- Retain the seven omitted Peripatos route/subroute checks (4 shelf walks, 3 stair flights, some overlapped) with actual upper and lower walkable surface heights, not XZ projection alone.
- Trace live door-filtered residential routes from the 5,295 candidates; current bridge-bank variant, both bank widths, route starts, detours and adjacent neighbours need documented movement. Inspect both clipped boundary roads and other mode-specific extensions without claiming knowledge outside surveyed square.
- Coordinate the actual Chrome/capture slot with render/chronicle and existing field agents. Freeze route/scene/terrain fingerprints and record actual full architecture patrol and two consecutive same-hour complete moving rounds. Require specific 9/10 or higher each lighting, material, composition, movement, rendering with verified motion and console, plus separate contrasting-hour archive. Walk boundary and blocked sectors, reverse turns, canopy/contact/steps, interiors and bridges; dry/wet weather and populated mode independently; field notes and matched 1:1 actual captures; comparative proof and historical/technical flags remain governed by [cinema charter](CRITICS.md#cinema), [city acceptance](../CITY_PLAN.md) and [field workflow](../visual-review/WORKFLOW.md). Owner must resubmit actual field work; independent cinema approval required. No current slot, no final parity claim.

## Reproduction

[Third independent probe](evidence/coverage-reader-final-20261218.mjs), [JSON receipt](evidence/coverage-reader-final-20261218.json), [plot script](evidence/coverage-reader-final-plot-20261218.py). The probe creates synthetic image-envelope fixtures and imported atlases in a unique temporary directory, then removes them. It evaluates the actual embedded atlas logic in a DOM stub, not a browser or actual visual experience. All prior owner and reader reports remain unchanged.

```sh
node --test --test-concurrency=1 test/street-grid.test.mjs test/street-continuity.test.mjs
node docs/coordination/evidence/coverage-continuity-datum.mjs >/tmp/coverage-continuity-datum-repro.json
cmp /tmp/coverage-continuity-datum-repro.json docs/coordination/evidence/coverage-continuity-datum.json
node docs/coordination/evidence/coverage-reader-final-20261218.mjs >/tmp/coverage-reader-final-repro.json
cmp /tmp/coverage-reader-final-repro.json docs/coordination/evidence/coverage-reader-final-20261218.json
node tools/athens.mjs check
node tools/reconstruct.mjs check
```

14/14 affected tests pass. New independent and owner receipts byte-identical. Board/native checks, scoped diff whitespace check, original visual and dated timeline entry verified. No static overall pass, source edits, or new field claim.
