# Survey controls for three Makrygianni builds · 19 December 2026 Pacific

[AGO 8637 fig. 20](https://chronique.efa.gr/?id=8637&r=report) provides a graphic scale of 10 m over 80 pixels. Using the [previously recorded readings](evidence/east-locator-museum.mjs) of the four Weiler wing corners, the north baseline is approximately 68.69 m on paper. Compare [AGO 1705 fig. 1](https://chronique.efa.gr/?id=1705&r=report) and [AGO 2116 fig. 1](https://chronique.efa.gr/?id=2116&r=report) by fitting all six pairs separately per drawing, withholding both other points each time.

Across-wing fits have maximum withheld errors of 0.70–0.90 m. Single-wing fits give 2.37–3.32 m. Use the northern corners of opposite wings as the first survey pair and check both southern corners independently. Verify the same physical corners on a surveyed footprint. Do not substitute the repeated museum point [160,337].

Set the NW wing corner to (0,0), with positive u toward NE and positive v clockwise perpendicular. Four across-wing fits of AGO 2116 put the I × II crossing at u −56.94 to −55.99 m, v 51.52 to 53.26 m. This sensitivity range excludes absolute geolocation and phase uncertainty. It is insufficient for setting kerbs or connecting parcels. Keep the later streets III and IV out of summer 406 BCE and keep the southwest junction distinct from the dated section described in the [plan review](PLAN-READER-MAKRYGIANNI-NETWORK-20261218.md). No absolute placement or new use date.

Reproduce with node --test docs/coordination/evidence/weiler30.test.mjs. The output reports every pair and withheld maximum, rejecting coincident controls. The diagram compares registration errors only.
