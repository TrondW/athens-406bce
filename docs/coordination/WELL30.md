# Water access evidence · 19 December 2026 Pacific

Research by well30 for services and east-survey. No native transitions, reconstruction edits or field verdict. The neighbourhood critic still needs an independently fitted, phase-specific water point and demonstrated approaches before accepting a household route.

## Kerameikos Y1 remains unresolved

[Anne Pariente, BCH 116.2 (1992), pp. 836–839, 1991 campaign, AGO 16551](https://chronique.efa.gr/?id=16551&r=report), interior paragraph, reports a foundation cut almost 3 m across. The associated material and pottery under the floor support a second-half fifth-century BCE building date. The well survived until the sixth century CE. Neither a draw aperture nor a working curb follows. Figures 1 and 2 illustrate the alley and sewer, then pottery. Neither supplies a shaft section.

[Pariente, BCH 115.2 (1991), pp. 841–842, §3, fig. 7](https://chronique.efa.gr/?id=16547&r=report) identifies Y2 in the figure. [Pariente, BCH 117.2 (1993), pp. 768–769, opening section](https://chronique.efa.gr/?id=16391&r=report) reports Y1 still lacks a coherent plan. Its successor's peristyle, south rain drain and later recesses 70–90 cm across and 30–40 cm deep cannot supply a Y1 aperture. Keep the project search point (−720, −717 m) with 28 m uncertainty. For summer 406 BCE leave draw access, supply rights and operation unresolved. Require a phase-linked section showing the rim, floor and shaft with registered control before fitting a usable well.

## METRO-I conduit · proposed correction for east-metro-pipe/plan

The [returned plan](PLAN-READER-MAKRYGIANNI-NETWORK-20261218.md) compared a nominal catalogue reading to one accession. Both [M 2564 α, β, γ](https://www.theacropolismuseum.gr/en/water-pipeline-sections) and [M 2565 α, β](https://www.theacropolismuseum.gr/en/water-pipeline-sections-0) are independently listed under *Water pipeline sections*, Acropolis Museum, fifth century BCE. Both cross-reference S. Eleftheratou (ed.), *Το Μουσείο και η Ανασκαφή* (Athens, 2006), p. 26, fig. 22, cat. 22 and *Μουσείο Ακρόπολης. Η ανασκαφή* (Athens, 2019), p. 130, figs. 117–118. The nominal 570 × 108 mm reading here comes from the prior reader's transcription and the current study. The accession dimensions were checked directly. Their measurement convention is unspecified.

![Length comparison at 2 mm per pixel](visuals/well30.png)

| Museum record | Length × diameter in mm | Length minus nominal count × 570 mm | Diameter minus 108 mm |
|---|---:|---:|---:|
| M 2564 α, β, γ | 1610 × 120 | −100 | +12 |
| M 2565 α, β | 1250 × 140 | +110 | +32 |

Suppose each suffix represented one identical 570 mm piece and each museum length an assembled run. The three-piece reading would require 50 mm overlap per joint. The pair would require **negative 110 mm** overlap. Joint overlap alone cannot reconcile both under those assumptions. Neither overlap is observed. Do not average diameters or infer bore, wall thickness, number of joints or assembly.

[AGO 1705, Makrigianni 2000, extension southeast of Sector 1](https://chronique.efa.gr/?id=1705&r=report) separates fifth-century supply fragments from the 17.5 m Road I drain. Preserve the reported longer northern find as a separate observation. Fifth-century dates permit a study but do not establish flow, connections or exposure in 406. Retain the 120 m area uncertainty. Next, east-survey should preserve both readings alongside the nominal catalogue in the source register and comparative plate, then obtain independent construction review. Resolve exact ends, section and diameter conventions against object measurements before a fitted build.

## Reproduction

On this checkout the area probe, 30 focused tests and both CLI checks passed. No Chrome or bake use. The source register, survey and study SHA-256 prefixes were 2de44e79, ea422ab6 and 69559672.

```sh
node tools/athens.mjs show east-y-well/build
node tools/athens.mjs show east-metro-pipe/plan
node docs/coordination/evidence/east-area-location.mjs east-y east-y-well east-metro-pipe
node -e "const assert=require('node:assert/strict');assert.deepEqual([[3,1610,120],[2,1250,140]].map(([n,l,d])=>[l-570*n,d-108,(570*n-l)/(n-1)]),[[-100,12,50],[110,32,-110]])"
node --test --test-concurrency=1 test/kerameikos-z.test.mjs test/kerameikos-courts.test.mjs test/fortification-survey.test.mjs test/eastern-studies.test.mjs test/reconstruction.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```
