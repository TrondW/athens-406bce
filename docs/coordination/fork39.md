# The workshop fork · 21 December 2026

Roads for roads-survey. [Revised search limits](evidence/fork39.json) · [probe](evidence/fork39.mjs) · [original plot](visuals/fork39.png). These local hypotheses supersede the full lines in this submission. Leave the current atlas and meshes as older alternatives pending coordinated adoption with agora-survey. No absolute excavation position, vertical registration, width, threshold or field acceptance.

## How to reproduce the readings

I read [Young 1951 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=2) and [pp. 161–164](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=27). PDF SHA-256 f0c7627a8deca7a6f47d4b36f3b81fd90c77450fa9bcd9ca7c9a4b30588e48f9. Poppler page 2 at 210 dpi, crop origin (660,310), width 650 height 820. North points down. The 30 m bar spans 442 px. Subtract rightward and downward offsets from the uncut junction pixel (508,1544), then scale to east and south metres. The new edge readings are on a mixed-phase sheet. Use their order and broad location only. The fourth-century branch of the drain, later bridge, Roman street drain and parapet supply no fifth-century road limits.

The [valley registration](NIGHT-VALLEY-20261219.md) supplies the remaining Young readings and two alternative translations from restorations near 400 BCE. WGS84 reference 37.9715 N, 23.7267 E. Shear and Gadbery fits are 0.4444 and 0.4102 m/px, clockwise 0.708° and 0.732°, 7.78 and 8.03 m withheld RMS. These restorations share a source. Their agreement to 0.74 m at the trial junction is correlated. Use both sets under **searches**, with the first as the example below. The [independent audit](NIGHT-AUDIT-VALLEY-20261219.md) found 56.82–63.58 m displacement from the registered crossing, outside the old radius.

## F049 · Two localities and a separate eastern mouth

Retain only **western** between the two earlier [Th108 and Aristoboule ties](NORTH-ROAD-LOCATION-READER.md), 42 m uncertainty. The 0.624256 m/px and +0.657° solution uses two points with no independent residual. For the separate workshop end use **q.piraeus** only up to its second point, **centre** (−489.91,−277.68) or (−490.57,−277.37). The latter two vertices are context east of the mouth. The western ties and the first eastern sample are 220.16 or 219.71 m apart. Do not interpolate. This crossing lies 47.49 m off the old F049 line in trial one. The earlier route across a channel remains disputed. Keep both gate candidates separate and omit the 8.60 m bridge in 406.

## F047 · Through street

Use **q.street** only, 22 m search around each trial. The northern mouth is the same point as the F049 end. Young places the street west of F and E, with the drainage zone between them and Poros. Nominal frontage distances drop from 26.27 and 21.74 m to 1.63–2.60 and 2.26–2.60 m respectively. Preserve both limits of the square, its 8.48 m street span versus the 7.60 m text and the 41.37 m earlier bridge-to-square proxy versus about 50 m. Neither forces a translation. D and C come within 1.20 and 1.24 m. The early sand pocket beside E and the cut near A are disconnected controls. Do not infer a continuous open channel.

The through road turns west. The bend is 56.28 m from F045 and 96.34 m from F048. Stop the western stub 71.19 m from F048. Do not connect to either assembly gate or extend the southern passage. The endpoint lies 65.26 m from the walking Marble Workers line. Its mesh remains a competing layout.

## F045 · Common search and dead end

[Ficuciello §2.30.2](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=112) and Young distinguish the restricted passage from the surviving through route. The first two old F045 vertices lie 1.70 and 1.65 m from walking Marble Workers. Withdraw the old first 68.56 m as a separate street. Use **q.square** as the shared search, within the 42 m uncertainty. No exact fork pin. Use **limits** as five search stations only, near the later drain line toward A, distinct from the through road. Distances to that road increase from 17.22 to 36.95 m. Beyond the sampled limits is a 3.79 m gap to **q.stop**, the A closure. No through access.

The **edges** probes across the K/D, L/C and M/B areas give oblique chords of 5.89, 6.42 and 2.95 m. The last is already narrower than the reported 4–5 m early space. They mix different building phases and axes. Neither parallel earthen shoulders nor a lane width follows. The pre-drain ditch left partial access along the houses. House A blocked through movement by mid-century. Leave the F045 identification provisional, the uphill connection unresolved and the later assembly ramps out.

Run `node docs/coordination/evidence/fork39.mjs | cmp - docs/coordination/evidence/fork39.json`. All 16 tests passed in peiraic-street, survey-fortifications, reconstruction and industrial22-fit.
