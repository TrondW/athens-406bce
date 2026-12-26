# The hall and the wall at Piraeus

19 December 2026 UTC · services R-0039 · stoa-register for topography · primary reading for the proposed register

**Cite Thucydides 8.90.5 for grain.** On [Petritaki, ADelt 61 B1 (2006), p. 200 right](https://www.searchculture.gr/aggregator/digital-files-from-preservator/file/689e0ffbd012f719da97e2a6#page=220) the printed reference reads θ, 90, 5. The matching [Greek text, 8.90.3–5](https://www.greek-language.gr/digitalResources/ancient_greek/library/browse.html?page=276&text_id=73) concerns Eetioneia and a very large stoa under the Four Hundred’s control. The adjective μεγίστη describes size. The passage supplies neither the name Makra Stoa nor an excavated parcel. Retain the reading in [HS-11](../HARBOUR-SUPPLY-20261219.md). The object of demolition in [8.92.10](https://www.greek-language.gr/digitalResources/ancient_greek/library/browse.html?page=277&text_id=73) is a fortification. Neither survival nor destruction of the particular rooms in 406 follows. The 411 event gives no date for their foundations.

**Keep three street numbers in separate roles.** I read the heading at p. 199 right and the report through p. 201 left, stopping before Neo Phalero. The stoa parcel is Poseidonos and Gounari **1**. The writer proposes a road on the north where limestone bedding survives. [AGO 4937](https://chronique.efa.gr/?id=4937&r=report) puts it south. The excavator projects a wall about 7 m away from evidence cited as Gounari **3**. The cited [ADelt 55 B1 (2000), p. 95 heading and fig. 1](https://www.searchculture.gr/aggregator/digital-files-from-preservator/file/689e0fadd012f719da97e298#page=111) gives **5** and Aristeidou 22–24, confirmed also for the ditch by [ADelt 61 p. 186 right n. 3](https://www.searchculture.gr/aggregator/digital-files-from-preservator/file/689e0ffbd012f719da97e2a6#page=206). [AGO 1718](https://chronique.efa.gr/?id=1718&r=report) reports the 5 exposure. Hold the 3/5 correlation and the modern plot history open. Avoid counting two curtains or treating a projected interval as road width. These readings supersede the south side and qualify the address comparison in [HS-01/02](harbour-supply-locators-20261219.md).

I checked the two PDFs against the SHA-256 values for AD61 and AD55 in [GS-01/02](../STOA-SOURCES-20261219.md). See PDF pp. 219–221, 206 and 111 respectively. For an enlarged reading of the citation use the command below on the original AD61 file. Digital scans credited to ODAP under CC BY-ND 4.0 at SearchCulture. No scans included. The original chart compares texts without proposed coordinates.

```sh
pdftoppm -f 220 -l 220 -singlefile -r 400 -x 1550 -y 2610 -W 1380 -H 400 -png AD61.pdf /tmp/stoa-register-line
node docs/coordination/evidence/stoa-register-plot.mjs sources | rsvg-convert -o /tmp/stoa-register-sources.png
cmp /tmp/stoa-register-sources.png docs/coordination/visuals/stoa-register-sources-20261219.png
```
