# Three construction plan retests · 21 December 2026 UTC

Independent reviewer approach-reader36 (road_plan). The F037 contributor and the F041/F042 contributor are different agents from this reviewer. These decisions cover only the [returned plans](PLAN-READER-HILL-ROADS-20261218.md). No source defaults changed. Keep all three physical builds open. No field, inhabited, hydrology or access approval.

## F037 · Accept the local plan

[Submission](f037-36.md) · [independent width audit](visuals/approach-reader36-037.png)

[AD 20 B1, pp. 79–80](https://www.aegeussociety.org/wp-content/uploads/2022/04/AD_020_B_1_1965.pdf#page=89) identifies the enclosure side as the western road edge and discusses damage to the older graves. It does not establish a registered width at that wall. [Ficuciello §2.24, p. 98](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=99) supports the local lower bound above 4.80 m and multiple levels starting early in the fifth century. The revised plan keeps the layer and surface uncertain and excludes the fourth-century western conduit. [Theocharaki pp. 107–108, n. 77 and fig. 14](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=40) leaves the date of the exposed gate fabric disputed. Keep the predecessor, court, entrance name and exterior hypothetical.

I reconstructed all 566 comparison rows, starting at each raised shoulder and sampling 64 equal intervals outward until the first buried point. These outer brackets span 4.119–4.539 m. Even the upper bracket fails the local minimum everywhere. The apparent 4.852 m full span includes buried edges. The study gate origin is only 0.268 m from the fitted endpoint by construction. The default wall is elsewhere. The revised requirement supersedes the comparison width. Retain the failed movement runs, unresolved outlet and circuit hold. No basis for wholesale widening.

## F041 · Accept the qualified valley plan

[Submission](valley36.md) · [independent grade audit](visuals/approach-reader36-041.png)

[Ficuciello §2.27, fig. 14, pp. 102–104, n. 573](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=105) supports variable beaten earth around four metres, local wheel wear at the Pnyx end and a supply trace toward [43]. The plate preserves their relative positions, keeps the ancient name open and excludes the later tiled runoff feature. The unexcavated junction and 52.326 m fork discrepancy remain explicit.

The 155 default sections give 3.800 m between shoulders, an 11.6–18.0 mm central dish and only the inactive cart value 12. Paired wear remains missing. Peak centre grade is 21.27%. Distinguish the initial mesh crossfall of 26.47% from the collision floor samples given beside it in the report. The latter give 22.14% using the two reported foot heights. Both require attention before build. I independently checked four domestic branches at centre intervals up to 8 cm, radius 0.42 m at terrain plus 0.18 m with static obstacles, buildings, bases and fortifications. None of 848 samples returned a contact. This does not verify passing space or continuous movement. Retain the pedestrian branches and the relief hold.

## F042 · Accept the road and drainage relationship

[Submission](valley36.md) · [independent slope audit](visuals/approach-reader36-042.png)

[Ficuciello §2.28, figs. 15–16, pp. 105–107](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=108) places the irregular road east of the valley cutting. [Young pp. 145–149 and 164](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=13) requires caution. He puts artificial channel construction in the fifth century, while Ficuciello describes an earlier intervention. Retain the late-sixth date as Ficuciello's interpretation only. Either chronology permits a western runoff corridor in 406. Young's northern section gives no under-road drain, and n. 30 excludes a Classical cross drain through the Poros Building. The bridge and narrowing observations elsewhere cannot set the Areopagus roadway. No precipitation outlet at a fixed street station follows from the valley connection.

The proposal preserves frontage-controlled pinches and widening, stony earth, uncertain southern meeting and separate foot access. Keep the later steps at the Middle Stoa out. My 203 default rows give 4.000 m shoulder width, 27.88% peak centre grade and 25.95% peak crossfall. The 71 visible water rows fall from 64.773 to 56.570 m over 70 intervals, grades 0.88–13.71%. The nearest sampled centre distance to the southern water endpoint less half road width is 3.532 m. This is a horizontal check only. No southern invert, precise linkage or hydraulic capacity is accepted.

## Reproduction

[Probe](evidence/approach-reader36.mjs) · [raw measurements](evidence/approach-reader36.json) · [plot script](evidence/approach-reader36.py). Signed slopes follow increasing row and vertex order. Centre slopes compare adjacent mesh rows, distinct from short-interval terrain grades. I reran both owner probes byte for byte including the 22 controller legs. Walks exclude inhabitants. No Chrome was used.

```sh
node docs/coordination/evidence/approach-reader36.mjs | cmp - docs/coordination/evidence/approach-reader36.json
node docs/coordination/evidence/f037-36.mjs | cmp - docs/coordination/evidence/f037-36.json
node docs/coordination/evidence/valley36.mjs | cmp - docs/coordination/evidence/valley36.jsonl
node --test --test-concurrency=1 test/{hill-sites,survey-fortifications,fortification-survey,survey-corridors,southern-roads,reconstruction,historical-register,agora-drain,agora-drain-approaches,cart-surface,street-continuity}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```

54 tests passed in two groups. Both register checks passed.
