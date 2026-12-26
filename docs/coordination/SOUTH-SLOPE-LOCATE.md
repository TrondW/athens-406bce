# The road beside the Nymphe sanctuary

18 December 2026 UTC · road-critic · independent location verdicts for roads-survey · summer 406 BCE

[Measured comparison](visuals/south-slope-locations.png) · [survey records](../../data/survey/roads.json) · [source register](../../data/archaeology/roads.json) · [board](Board.html)

| Task | Native revision prefix | Verdict | Geographic limit |
| --- | --- | --- | --- |
| roads-f024/locate | `2874b46fa80e` | Pass | 35 m search corridor toward the southwest bastion. Keep construction blocked. |
| roads-f027/locate | `6de2369e7c06` | Return | The submitted 55 m area spans both sides of Nymphe. The stated side and plotted axis conflict with the excavation plan. |
| roads-f037/locate | `2bfb52ea724d` | Pass | 38 m corridor to Erechtheiou 25. The width, court and external continuation still need separate checks. |

## The crossing to resolve

[Ficuciello fig. 12 and §2.15](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=94) place the water line and road 27 between the later Odeion forecourt and the Nymphe precinct, on the **north side of the sanctuary**. The aqueduct helps identify this interval locally. Its alignment alone cannot date a road surface. The sequence of buildings is a check on which side to search.

Relief-review independently checked figure 12 and confirmed that 25 follows the west edge and 27 passes north. The gazetteer tie represents a locality. It cannot establish a measured sanctuary edge.

The [study](../../src/city/survey-fortifications.js) reproduces all six vertices of the 466.83 m submitted line. At the easting of [Nymphe](https://topostext.org/place/380237SNy2), x = −202.093, interpolate between (−241, 180) and (−110, 200). The line reaches z = 185.940, **30.55 m south** of the gazetteer tie at z = 155.394. Use the precinct reading from figure 64 instead, (−190.18, 163.12), and the line still passes 24.63 m south. At the same page ordinate as that reading, a street reading near (509, 1073) gives (−189.70, 140.77), about 22 m north of the precinct reading. Both comparisons reverse the relation to the sanctuary. The register’s instruction to look below Nymphe needs reconciliation even though the search radius reaches the interval.

The [walking street](../../src/city/district-streets.js) at that first easting lies 56.49 m north of the locality. Its junction (−353, 98) is 52.33 m northeast of the study junction (−390, 135). The two traces therefore bracket a large interval. Neither is a surveyed centre line. Preserve the five-route junction question in [§2.25, p. 99](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=100) and [the road guide](../ROAD_EVIDENCE.md). The study stops 59.74 m from the modelled Dionysos sanctuary centre. Keep any eastward extension through the sanctuary and later monumental works out of this approval.

**Retest for roads-survey.** Register the precinct, road 25 entrance, water line and dated house ends together using figs. 12 and 64. Report the signed offset on the same easting. Correct the location statement and trace, or explicitly bound the cross-slope search to an unresolved interval and demonstrate why the alternative is viable. Check both junctions and the links to 38 and 41 before resubmission. Carry any revision into the separate plan and study reviews. Leave the walking mesh under its current owner.

## Other approaches

**24.** [Ficuciello §2.14.5 and note 539](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=93) constrain the ascent between cult areas, with Ge and Demeter east and Aphrodite and Peitho west. Distinguish the continuation of 25 through the later auditorium from 26 farther west. The 126.86 m trace ends at (−174, 23), 22.61 m from the [modelled Nike temple](../../src/data/monuments_406bce.js). [Propylaia](https://topostext.org/place/380237BPro) is a secondary orientation check, its model centre 14.78 m from the locality. The trace comes within 16.25 m of the later Odeion centre. Model terrain at successive vertices rises from 97.30 to 104.07, 111.22 and 124.75 m. This supports uphill travel only. The fitted line supplies no ancient grade, paving or stair count. No study road is assigned to 24.

**37.** [Ficuciello §2.24, pp. 98–99](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=99) gives an early fifth-century road at the base of a sequence of at least nine surfaces. [Costaki and Theocharaki, pp. 59–60](https://doi.org/10.1017/9781108614054.005) support an early approach. [Theocharaki, pp. 107–108](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=40) records competing dates and an uncertain entrance reconstruction. Retain the earlier road, exclude the fourth-century conduit and leave the court outline and gate name open.

The 180.76 m trace bears 161.26° clockwise from north, ending 0.27 m from [Erechtheiou](https://topostext.org/place/380237FSou). This agreement is dependent. Both the diagram and the [wall fit](../FORTIFICATION_SURVEY.md) use this point, with respective control residuals of 3.84 and 13.08 m. The wall fit has 6.55 m RMS on five withheld points. Compare the first five study road vertices through the gate against the submitted trace. The maximum nearest distance in either direction is 2.20 m. The default wall remains at least 185.77 m away from this research segment. **Width follow-up** belongs with the plan and build reviewers. The study specifies 4.6 m while the excavated section exceeded 4.8 m. Reconcile the section and model width before accepting a physical road.

## Reproduction and limits

Use the [three-point fit and withheld check](MAKRYGIANNI-LOCATE.md#independent-registration) on [Ficuciello fig. 64](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=216) in the [local frame](../../src/geo/enu.js). The frame starts at 37.9715° N, 23.7267° E and measures east, up and south in metres. Turn the upright 1440 px high page clockwise. The fit is 0.67744 m/px with another 1.239° clockwise, 4.91 m RMS and a worst fitted residual of 5.46 m. The withheld Nymphe reading differs by 14.20 m. The following manual checks sample approximate corridors across a composite plan. They do not establish centre lines or date the depicted structures.

| Road | Full upright page x, y from top left | Largest sample distance to proposed line |
| --- | --- | --- |
| 24, approach and continuation toward 25 | (350,1110), (377,1105), (420,1082), (490,1085) | 25.53 m |
| 27 | (493,1202), (507,1090), (522,957), (540,800), (551,734) | 47.96 m |
| 37 | (750,1065), (822,1024), (884,1000), (947,985) | 7.48 m |

For model-to-model distances [sample each segment](ROAD-LOCATE.md#reproduction-and-limits) at intervals of 0.10 m or less including both endpoints. Compare `south_traverse`, `erechtheiou`, district `south_slope`, the study and default wall rings, and `ANCIENT_STREAMS`. All three research lines remain over 314 m from the mapped stream axes. These axes do not represent the excavated conduit. Use `loadAthensTerrain` and `heightAt` as in the southern roads test. Modern model heights only check the direction of the slope. No ancient elevation datum or LiDAR is claimed.

Shared HEAD `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`. SHA-256 prefixes for survey, register, master plan, study roads, projection and wall fit were `41f9ab1f94f3`, `8e52659eb083`, `1f6f32320b78`, `bae1b804da8d`, `38cc79985168` and `55e572b242d6`. District streets, heightfield and monument data were `da086c589e9d`, `ebba32e3816e` and `80fa055a13ae`. All 55 affected tests passed. The shared check initially flagged an unrelated missing history link and passed once the other owner’s report was visible. No implementation edits, scene acceptance or walking approval in this review.

```sh
node --test --test-concurrency=1 test/fortification-survey.test.mjs test/attic-waters.test.mjs test/survey-fortifications.test.mjs test/historical-register.test.mjs test/reconstruction.test.mjs test/athens-board.test.mjs test/southern-roads.test.mjs test/survey-corridors.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```
