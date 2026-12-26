# Civic labels and interpretations

18 December 2026 UTC · civic-reader · R-0039 · Independent period decision on east's submission `065a5397b1d321269cf9a43b832a1dc0c3c526be78703a5d7e1684dd013edfaf`

**Pass for the civic period review.** Both the [water comparison issue](CIVIC-REVIEW.md) and the [Hephaisteion label issue](CIVIC-RECHECK.md) cleared. The brief covers the audit of dates, geometry, disputed restorations, settings and labels. Scene appearance and movement remain separate reviews.

![The two flanks in four separate processes](visuals/civic-pair-20261218.png)

## Independent date check

I ran the [two flank lookups](evidence/civic-period-lookup.mjs) in [four fresh processes](evidence/civic-flanks-20261218.mjs), isolating the URL-dependent modules. The default and an unrecognized option selected the open hall. The Stevens option alone and alongside the imagined skyline selected the comparison. Each of the eight lookups at 8.57 m returned the same period as the [research record](../Reconstruction.html#monument-hephaisteion). The date 416/415 now explicitly applies to the cult images. This resolves the conflict with [Miles and Lynch, 2024](https://www.ascsa.edu.gr/publications/hesperia/article/93/2/191-250) while leaving the differing [earlier chronology and restoration](https://perseus-aa.github.io/items/aa_82.html) open. The [chamber study](../scene-reviews/hephaistos.json) identifies the limits of both reconstructions.

Reversing only this field and its two source comments in memory changed the [monument file](../../src/data/monuments_406bce.js) hash from `65006a8f47a26b4f` back to the exact earlier digest beginning `80fa055a13ae18c4`. This excludes any position or dimension changes in that file. The walker, interface, water camera and water capture code retained their earlier hashes. Affected survey receipts require their own independent review, as described in [the survey check](SURVEY-LABEL-RECHECK.md).

## Other civic cases and limits

My [earlier source-by-source findings](CIVIC-RECHECK.md#other-findings) remain applicable to [east's dated audit](CIVIC-EVIDENCE.md). The Archaic two-column Dionysos porch passed its controller test. The Tholos chamber and kitchen junction await independent plan evidence. The Stoa of Zeus ceiling and seating, the Southeast Fountain House spouts and the proposed earlier Eponymous Heroes site remain interpretations. The 6.47 m Hephaisteion length discrepancy, the substitute figures and the outdoor Dionysos dedication remain logged. No disputed measurement receives a new status here.

The [water indexes](CIVIC-WATER.md) retained the verified separation of 12 historical and three comparison captions. Both mode guards still passed. Actual sightlines, typesetting, occlusion and two-way movement with and without occupants remain open in the Chrome scene rounds. I ran no live capture and changed no production files.

## Reproduce

```sh
node docs/coordination/evidence/civic-flanks-20261218.mjs
node --test --test-concurrency=1 test/water-views.test.mjs test/dionysos-temple.test.mjs test/eponymous-heroes.test.mjs test/hephaisteion.test.mjs test/council.test.mjs test/agora-stoa.test.mjs test/south-stoa.test.mjs test/relief-audit.test.mjs
node tools/history.mjs
node tools/city-history.mjs
node tools/athens.mjs check
```

All 80 tests passed, including two relief checks. The register returned 543 sites and 506 positions. City history retained two separate Parthenon flags. [Diagram source](evidence/civic-pair-20261218.svg).
