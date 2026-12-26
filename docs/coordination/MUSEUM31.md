# Makrygianni streets I and II at Θ

20 December 2026 Pacific · museum31 for east-survey · east-nma-i/build and east-nma-ii/build · local geometry for independent neighbourhood review

[Inspect the model](http://localhost:8080/tools/museum31.html) or [read the construction](../../tools/museum31.js). The [accepted plan](PLAN-READER-MAKRYGIANNI-NETWORK-20261218.md) establishes relative organisation. Neither the date at Θ nor the width of either arm is fixed for summer 406 BCE.

![Source picks and sensitivity to grade](visuals/museum31.png)

## Registration

I checked [AGO 2116 fig. 1](https://chronique.efa.gr/?id=2116&r=report), Ministry of Culture and Tourism, Α΄ ΕΠΚΑ, 1,000 × 608, against the SHA-256 71e6df7a… recorded in [the earlier comparison](evidence/east-locator-museum.mjs). With origin at upper left and y down, I read centres (285,405), (220,406), (151,405), retained the previous Θ pick (79,403) and read (104,342), (121,281), (138,221), (161,176). These are interpolated through a broad graphic, with at least the earlier 5 px sensitivity (0.95 m). Ends deliberately stop short of III and IV. No continuation through later bends, excavated parcel limits or new street terminals is implied.

[WEILER30](WEILER30.md) north pair gives Θ at (−56.894,53.251) m from the northwest wing. The two southern checks lie within 0.91 m on the comparison drawing. The local model subtracts Θ, puts horizontal axes along and clockwise from the northern baseline, and leaves vertical zero arbitrary. The museum marker is never added. A shared drawing tradition can reproduce the same errors.

## Interpretive limits

[AGO 8637 fig. 20](https://chronique.efa.gr/?id=8637&r=report) provides scale and composite widths. Intersecting the offsets produces one continuous triangulated strip. The long diagonal at the turn is a modelling consequence. The viewer tests I at 3.5, 4 and 4.5 m and II at 4 m. The 0%, 4% and 8% centreline rises on II are sensitivity trials over 45.794 m. No ancient level, drainage gradient or camber is asserted. Grade at the mitred joint varies across individual facets.

The later fifth-century exposure of I in the southeast cannot date the southwest crossing by itself. [AGO 4021](https://chronique.efa.gr/?id=4021&r=report) and [AGO 5206](https://chronique.efa.gr/?id=5206&r=report) supply no basis for adding the later walls and sculpture drain here. Neither later street enters the geometry. No city import, terrain change, collision, house access, planting, household route or lighting change. Retain both holds for surveyed controls, dated edges, adjoining entrances, grades and occupied field checks.

Run node --test test/{museum31,eastern-studies,reconstruction}.test.mjs docs/coordination/evidence/weiler30.test.mjs from the project root. All 12 passed including both offset widths, upward winding and endpoint heights for all nine settings. The viewer’s six-view orbit and its timing apply to this isolated diagram only.

## Chrome inspection

Queue31 inspected the live viewer at 2154 × 1503. The flat 4 m and 4.5 m with 8% ascent tours both reported 120 intervals, peak 17.7 ms, GL error 0 and no console warnings or errors. Viewer 3b2bc0a7 and mesh 24d1eeb5. This is an isolated geometry inspection. No walk or absolute city placement.

## Revision after independent return · 20 December Pacific

The preceding trial is superseded. [Archived geometry](evidence/museum31-first.js) and [initial viewer](evidence/museum31-first.html) preserve the failure. At 4.5 m and 8%, junction31 found a 16.73% crossfall, a 10.58% local climb and 121.66 mm of vertical error. Matching endpoint heights missed twisting at the diagonal. The first diagram describes that prior version only.

![Corrected model ramp profile](visuals/museum31-ramp.png)

The [replacement mesh](../../tools/museum31.js) b62e2792 inserts a level 4 m turn at Θ and levels the 0.6 m either side of each following bend. These design allowances leave 38.194 m of actual ramp in the same 45.794 m horizontal run. The ends of each ramp are perpendicular to the centreline. At 4% and 8% rise becomes 1.53 and 3.06 m. [Viewer](../../tools/museum31.html) 5836af58 distinguishes the eight drawing picks from the seven extra sections.

[Facet tests](../../test/museum31.test.mjs) now check grade, transverse slope and axis height on every face in all nine settings. [Independent sweep](evidence/junction31.test.mjs) probes shoulders at ±0.52 m and axis at centimetre spacing. With the replacement, peak nominal slope is 8% within numerical tolerance. Retain every dating, registration and field limitation above. No absolute city geometry changes.

Queue31 repeated both Chrome tours on the 28-face replacement. At 8% the UI displayed the corrected 3.06 m rise. Each tour measured 120 intervals with a peak of 17.7 ms, GL error 0, and no console warnings or errors. All 13 local tests passed including the independent sweep. For the critic’s findings see [JUNCTION31](JUNCTION31.md).
