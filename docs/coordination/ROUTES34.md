# F042 · Surface runoff and the valley collector

20 December 2026 Pacific · routes33 supporting roads-survey · roads-f042/plan · revision 87fd175 with local changes · [construction return](PLAN-READER-HILL-ROADS-20261218.md#f042--areopagus-street)

![Bound on a northbound path across two full model sections](visuals/routes34.png)

## Summer 406 BCE construction limits

The [proposed four replacements](evidence/routes34.json) revise the [18 December proposal](F042-SECTION-20261218.md) after directly checking Young. Only roads-survey should integrate them, in register then survey order, after matching IDs and old values. Retain the 34 m horizontal uncertainty and current controls pending better ties. The shared records still refer to natural drainage alone.

| Place | Evidence and phase | Construction instruction |
|---|---|---|
| Northern crossing and park | [Young 1951, Hesperia 20, pp. 147–149](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=13) records isolated west retaining work and surviving road patches. House foundations constrain irregular margins. A west-edge sounding by the cemetery yielded eight hard surfaces from the sixth to early fourth century BCE. It did not span the street. | Preserve F085 and F087 approaches by the triangle. Keep the late Middle Stoa restriction and undated stair out of 406. Neither supports a blanket cart prohibition. |
| Across the roadway | [Ficuciello §2.28, p. 107, figs. 15–16](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=108) gives about 4 m mean, substantial narrowing and local widening exceeding 1 m. Young reports smaller variation, with widening up to about 1 m. Neither provides a secure 406 section at our model stations. | From west to east retain the valley drainage relationship, west margin, compacted earth with gravel and pebbles, then east margin toward the hill. No sidewalks. Align each pinch to dated opposing footings before setting width or crown. The 2.80 m section on [Young p. 164](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=30) belongs to Marble Workers Street. |
| West of F042 | Ficuciello dates a valley-floor rock cut to the late sixth century BCE and describes conveyance toward the Great Drain and Eridanos. Young p. 148 finds no longitudinal drain under the sampled road. His suggested surface discharge toward the northern crossing is local. He records a separate westward relief drain beneath the alley between House N and the cemetery. | Reserve a possible lateral exit. Its 406 use, invert, inlet and connection are unresolved. Keep the southern collector continuation schematic only. Exclude the Poros Building crossing and tile drain in Young notes 30–31. No permanent summer water inferred. |
| Industrial lots | [Young pp. 187–188](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=53) describes access between B–D and J–L before the built channel. [Pp. 256–258](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=122) place construction around 400 BCE or later. | Leave earlier access possible. The earlier valley cut cannot justify importing these masonry walls, a bridge or consequent rerouting into 406. |
| Southern approach | Young p. 149 describes a gentler cart approach. The fork below modern Apostolou Pavlou is inferred. | Allow single-cart movement as a working hypothesis, with passing unproven. Distinguish uphill foot access toward F044 from potential F041 and F043 continuations. Leave the fork unpinned. |

Young PDF SHA-256 `f0c7627a8deca7a6f47d4b36f3b81fd90c77450fa9bcd9ca7c9a4b30588e48f9`. No source images redistributed.

## Conditional drainage test

The [archived sections](evidence/f042-section-20261218.json) sample the [road mesh](../../src/city/athens_roads.js) at all 203 rows. The uniform 4 m strip excludes buried skirts. Station increases south. For every ordered pair of rows the [test](evidence/routes34.test.mjs) subtracts the southern row maximum from the northern row minimum. Linear interpolation between edge and centre vertices bounds the entire transverse profile. Any path following the strip from B to A must cross both profiles.

| Row | Station (m) | West Y | Centre Y | East Y | West / east lift above sampled ground (mm) |
|---|---:|---:|---:|---:|---:|
| A · 111 | 157.225 | 84.043 | 84.449 | 84.880 | +75 / +80 |
| B · 172 | 244.384 | 78.909 | 78.939 | 79.006 | +55 / +72 |

The strongest lower bound is 84.042900 − 79.005569 = **5.037331 m**. Even moving both profiles vertically in opposite directions would require at least 2.519 m each if split equally, merely to eliminate this single obstruction. This is a rejection test for continuous downhill surface flow inside the present strip. It neither prescribes terrain cuts nor rules out local northward flow, side spill or infiltration. Ponding remains untested.

At Z = −260 the [drawn water](../../src/world/agora-drain.js) begins 3.677 m west of and 165 mm above the west trace. No direct descent to that point. Crossfall reaches 25.95% at station 113.952 and reverses eastward at 28 rows. Centre grade reaches 27.88% at 64.488. These are model values only. The earlier six offline walks covered axis and ±1.5 m each way without reported hits or air. They establish neither historical clearances nor actual visual contact.

## Independent retest

Run `node --test docs/coordination/evidence/routes34.test.mjs` for eight archived source hashes, unique field guards and the section bound. Use `python3 docs/coordination/evidence/routes34-plot.py` for the [plot](evidence/routes34-plot.py). The hashes cover a subset of inputs. Repeat the [full probe](evidence/f042-section.mjs) after terrain or road changes.

The task remains returned. Roads-survey should reconcile the proposed source wording with the relief and civic owners. Register dated foundations and any real side exit, then remeasure both shoulder contacts, wheel clearance and water grade locally. Retest on foot both ways in separate architecture and inhabited Chrome rounds after coordinated changes. Request an independent construction critic to challenge the phase distinctions, the A–B bound and unresolved outlet before releasing build or the dependent Agora approach. No source edits, new walk, capture or approval here.
