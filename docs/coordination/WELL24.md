# U 13:1 and the street frontage

19 December 2026 Pacific · well24 for topography · 7e937dd working tree · agora-east-well/build

**Retain the omission in summer 406 BCE.** The present search point lies 3.35 m behind the modeled shop frontage. The labeled shaft lies about 6.75 m behind the frontage axis on Shear’s composite plan. The 3.39 m discrepancy uses unrounded inputs. It rules out treating the marker as a direct fit to that drawing. It cannot supply a translation to a fifth-century position.

![Frontage distances](visuals/well24.png)

## Reconstruct the comparison

T. Leslie Shear Jr., “The Athenian Agora, Excavations of 1973–1974,” Hesperia 44 (1975), [fig. 5, p. 347 and pp. 348–350](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf#page=17). Download the PDF (SHA-256 812bb0b3178287a5ca3f4b3bae897bfd825d9c7c4980aa3d2a2dd4fade10247b). Render PDF page 17 with Poppler pdftoppm -f 17 -l 17 -scale-to 1450 -singlefile -png and rotate clockwise 90° to 1450 × 1122. North points down and slightly right. Read pixels from the top left.

- Scale ticks 0 and 30 m at x 271 and 960. U 13:1 at (417,446) sits against the later south wall, whose inside edge runs approximately (372,445) to (563,427). The second well at (485,452) lies about 3 m away. Only the first carries the deposit label.
- Take the perpendicular from U 13:1 to the approximate frontage centreline (384,601) to (755,600) along Rooms 7–11. Compare with the corresponding perpendicular from the survey point to the modeled north boundary. Even moving each vertical pick 4 pixels inward and lengthening the bar 8 pixels leaves over 2.9 m difference. This sensitivity check excludes architectural, phase and registration uncertainties.
- The restored plan combines mid-fourth-century walls with changes. The early east building extended 5 m farther west and 3.20 m farther east than its successor. Its construction around 430–420 and western rebuilding by the end of the fifth century leave the 406 arrangement uncertain. The later wall cut preserves access to an older shaft. Shared courtyard use remains conjectural.

[Shear pp. 355–356, n. 45, fig. 4 layers G–I and pl. 80h–j](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf#page=25) support late fifth-century drawing from the 17.42 m unlined well. The 1.42 m use accumulation, collapse, 13.50 m upper dump and sealing around 380 do not date its operation to a particular summer. Exclude the later mouth, dump props, public draw rights and water destinations pending stronger evidence.

## Verification and next work

[Regression](evidence/well24-fit.test.mjs) and [previous omission checks](WELLS23.md) passed 6/6 with `node --test --test-concurrency=1 docs/coordination/evidence/well24-fit.test.mjs docs/coordination/evidence/wells23-check.test.mjs`. Project check passed for 639 tasks. Retire the discrepancy assertion upon a supported refit. Resolve the [location return](EAST-SHOP-LOCATE-DATUM.md) with independent controls and a withheld corner. Identify first-phase frontage, packing and shaft separately before any production change. Plan review, neighbourhood critique and D09 matched moving Chrome checks remain open.
