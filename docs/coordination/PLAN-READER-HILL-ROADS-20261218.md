# Weiler, Erechtheiou and three western slope road plans

18 December 2026 UTC · independent construction critic `plan-reader` · five road-survey plan stages. No authorship in source tasks. Checked the cited historical text, existing horizontal source reviews, actual generated meshes, current modeled terrain and material attributes. No model changes or Chrome reservation; no field, occupancy or build acceptance.

![Independently measured widths, actual peak crossfall, and plan review decisions](visuals/plan-reader-hill-roads-20261218.png)

| Plan | Verdict | Reason |
|---|---|---|
| roads-f015/plan | Return | Local Weiler section extrapolated uniformly; missing poros footing reservation and phase-separated water relation. |
| roads-f024/plan | Pass conceptual approach only | Relative cult areas and uphill pedestrian connection independently supported; no fitted grade, stair count, footprint or build approval. |
| roads-f037/plan | Return | Submitted >4.8 m section cannot fit present 4.6 m model; no dated exposure vs inferred gate course. |
| roads-f041/plan | Return | Actual uniform 3.8 m strip, no cart-wear attribute, no marked site-specific wear or ancient water corridor. |
| roads-f042/plan | Return | Uniform 4 m default road; absent documented relationship to ancient southward Great Drain extension and narrower/wider observed sections. |

## F015 · East sanctuary descent

[Ficuciello §2.12 pp.87–88, figs.8 and 10](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=89) distinguishes two segments east and then southeast of the sanctuary, joining other routes. Classical width at Weiler specifically reached 5.5 m; Roman occupation constricted it to about 3.5 m. At the junction of [9], [11], [15] and [33], the excavated rectangular poros foundation may be a shrine or fountain. The chapter also describes a clay-pipe run in rock-cut channel parallel to 15, possibly connected to theatre runoff and the Ilissos. The phase of that connection is not established to 406 by the chapter's description. The [location review](MAKRYGIANNI-LOCATE.md) accepts the broad corridor and expressly limits its measured width to Weiler.

Current [comparison geometry](../../src/city/survey-fortifications.js) extends the nominal 5.5 m strip through the whole 138.06 m conjectural continuation, not a segmented archaeological exposure. 177 mesh sections, full outside verge range 5.250–5.747 m, raised interior row width 4.914–5.314 m. Terrain slope peaks 8.05% and nominal-cross-section crossfall 4.61%; these are current model grades, not archaeological observations. No channel cut or specific poros-footing reservation is encoded; only the route's last coordinate coincides with F011's start. A medium-confidence continuous ribbon and single joined endpoint do not express the other junction branches or conflicting feature identity. The plan criterion explicitly calls for marking known and restored edges and the drainage relationship.

**Retest:** retain the local Classical 5.5 m measurement, mark the excavated section separately from inferred geometry and any Roman narrowing, trace surviving foundation footprint if source provides it (or mark unresolved location/size), keep feature identity open and leave an explicit reservation. Map F009, F011, F033 as observed/inferred phase relations, and record clay conduit as unknown exact date/route unless separately demonstrated; no invented fountain or theatre hydraulic connection. Do not overwrite work on those other roads. No build approval.

## F024 · Southwest summit approach

[Ficuciello §2.14.5 p.92 n.539](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=93) describes an ancient ascent between the Ge Kourotrophos/Demeter Chloe cult areas east and Aphrodite Pandemos/Peitho west, toward the bastion. The adjoining road 25 runs through the site of a later auditorium and 26 follows its western margin: these must not be merged into the earlier ascent. The [location review](SOUTH-SLOPE-LOCATE.md) gives a 35 m search radius. I reproduced the 126.86 m plan length, 22.61 m from its endpoint to modeled Athena Nike and model ground rises from 97.296 to 124.798 m. Raw terrain peaks 92.30% grade, but no built staircase for this ID exists in either street declaration. The profile is a directional demonstration, not walking grade.

Pass only the submitted relative ascending, pedestrian-only plan intent that avoids fixed widths, tread heights, later Roman paving and stairs. Keep east/west cult boundaries and later alternatives distinct; do not transfer a modern model profile wholesale to a specific ancient ascent. Native build blocked, no archaeological section, no field traversal, no dedicated historical street. Future fitting requires dated rock-cut trace/observation or clearly noted absence and explicit grade/footing evidence.

## F037 · Erechtheiou gate approach

[Ficuciello §2.24 p.98–99](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=99) describes an approach wider than 4.80 m, with nine or more renewal layers starting early fifth century, habitation established during the fifth century over earlier burial activity, and a fourth-century conduit at western edge. The [location critic](SOUTH-SLOPE-LOCATE.md) already identified the 4.6 m versus >4.8 m discrepancy, without granting plan approval. [Theocharaki Th89–90 p.108](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=41) distinguishes an uncertain gate/court outline.

The actual 443.20 m comparison street contains 566 rows with outside verge range 4.349–4.852 m and raised interior rows 4.076–4.481 m. The generated section can exceed 4.8 only counting buried outer skirts; this is not the attested carriageway. Source corridor 180.76 m cannot establish the entire exterior path. Current terrain grades 11.65% peak longitudinal and 11.24% crossfall along this larger comparison path. There is a full medium-confidence continuous route through the interpreted gate. Neither width nor gate structure should be represented as measured for 406.

**Retest:** show the exposed >4.8 m section separate from uncertain gate and exterior continuation, choose historically qualified local width rather than treating buried ornament/skirt as street edge, mark section phases, plot access/material/grade/drain as sourced or unknown, retain omission of fourth-century western conduit. Coordinate the gate with circuit and retain default vs comparison distinction. No build approved.

## F041 · Kollytos valley

[Ficuciello §2.27 p.104 fig.14](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=105) reports variable compact-earth width around 4 m, wheel wear especially near Pnyx intersection, a segment of Peisistratid aqueduct, and a Hellenistic/Roman tile runoff branch. Earlier [location review](KOILE-LOCATE.md) scopes fork and ancient name uncertainty and measures default terminal mismatch 52.33 m. Keep late tile drain absent; early supply is a separate buried relation, not a later drain.

I reproduced actual default [district street](../../src/city/district-streets.js) `stenopos`: length 220.676 m; 155 mesh rows with usable UV-side surface width 3.79998–3.80002 m, both outer skirt edges 5.016 m apart. Peak measured surface crossfall **26.47%**, terrain longitudinal gradient up to 21.85%, shallow generic dish 0.0116–0.0180 m lower than average shoulders, and `cartOffset` is 12 everywhere. [Cart attributes](../../src/city/cart-routes.js) for non-cart roads use 12 as a sentinel, so no localized paired cart wear is represented in this geometry/material attribute. The study is another continuous 4 m nominal surface shared with 42; no paired wear encoded there either. Neither a generic uniform dish nor a 3.8 m constant-width default route adequately traces the observed variable local roadway. These diagnostics do not imply the ancient road must be level, and no specific cart wheel spacing follows.

**Retest:** map dated observed width/edges and documented wheel-marked section near Pnyx vs inferred portions; mark 3.8/4 m route width as model average if kept. Recheck actual gradient, crossfall, uphill pedestrian branches and walk/collision through the bends; preserve the two alternate southern forks and unknown dated grade. Record separate buried aqueduct relationship without constructing its exact route or backdating the tiled drain. No build approval.

## F042 · Areopagus Street

[Ficuciello §2.28 p.107 figs.15–16](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=108) describes naturally poor drainage remedied by a late-sixth-century rock-cut southern Great Drain extension conveying runoff toward the Eridanos. The earthen, gravel and pebble road runs **east** of this artificial channel; its average approx. 4 m width masks substantial narrowing and some widening by over 1 m. Foundations along its margins support that observation. The southern Pnyx intersection is inferred, not excavated. Prior location critic reports [Young pp.147–149](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=13), first segment to east of present modeled open drain and no reliable geometry of the buried extension. Do not use later Middle Stoa restrictions.

Actual default 287.440 m road has 203 rows, 3.99995–4.00002 m raised edges (5.280 m outside skirt), **25.95%** max surface crossfall and current terrain max longitudinal 28.50%, neither ancient grade. Generic shallow dish and no paired cart wear as above. The study joins 41 into one surface, nominal 4 m, visible interior 3.518–3.922 m; it does not differentiate the narrow/wide portions. The existing [open channel](../../src/world/agora-drain.js) terminates south at (−395,−260); minimum distance between road axis and channel 5.514 m. Actual remaining road route does not have a corresponding modeled water-channel line. Natural drainage in the current survey note is insufficient to convey the documented late-sixth artificial channel. This does not require designing an exact missing buried conduit; it requires acknowledging the real relationship and its unlocated continuation.

**Retest:** distinguish observed vs inferred roadway segment/widths/footing evidence and the unknown Pnyx fork. Retain stony earth, no continuous sidewalks. Provide a dated section and drainage plan, including observed late-sixth rock-cut extension east/west relationship and separately marked conjectural or unresolved continuation connecting conceptually to the Great Drain; do not fabricate its precise location or a later tile drain. Carry both shoulder margins into real terrain, measure actual movement and water grade at local pinch points and keep hillside footways distinct. No build approval; coordinate with civic and relief owners to avoid simultaneous alterations.

## Reproduction and limits

[Read-only probe](evidence/plan-reader-hill-roads.mjs) loads current DEM and computes actual comparison drape meshes, default geometry with offline monument stub materials, horizontal width between section vertices, crossfalls between default UV edges, cartOffset attribute, road axes and open drain relation. [Dated JSON](evidence/plan-reader-hill-roads-20261218.json) includes fingerprints. Study interior width means first-to-last raised interior rows, not the full navigable extent; exterior width includes buried verge, not actual traversable road. Raw terrain samples at ≤0.25 m are current model grade only; actual collision/in-motion and historical grade both separate. The original drawing is measured current mesh information, not game capture.

```sh
node docs/coordination/evidence/plan-reader-hill-roads.mjs
node --test --test-concurrency=1 --test-reporter=dot test/survey-fortifications.test.mjs test/survey-corridors.test.mjs test/koile-load.test.mjs test/agora-drain.test.mjs test/historical-register.test.mjs test/reconstruction.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```

30 affected tests passed with exit 0. They cannot prove phase distinctions or archaeological fidelity. All review decisions are independent; existing owner remains in charge and R-0039 followed.
