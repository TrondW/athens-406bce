# The first 150 errands on the current street network

19 December 2026 UTC · R-0039 · services · topography and walk-monitor · neighbourhood review requested from provision-reader

**106 clear returns, eight contacts, 31 floor changes and five stops.** All five stops involve the cart indexed as ox-cart-4, at different points on its circuit. The [live monitor](HouseholdWalks-20261219.html) reads the latest progress when served from the local checkout. This [fixed sample](evidence/provision-census-150-20261219.json) remains the same as the run advances. It covers 73 origins, 68 destinations, 138 distinct ordered pairs, 2,952,331 simulation ticks and 144.65 km of measured movement, including incomplete trips.

![Mapped collisions, floor changes and stops over the assigned walking network](visuals/provision-census-150-20261219.png)

## What the counts mean

The [atlas](../Reconstruction.html#bible) contains 5,045 parcels. Of those, 4,491 have assignments, 329 are isolated, 71 blocked and 154 outside the audited network. Seven queries per connected plot make 31,437 assignments. Keep 881 on-site assignments separate. The remaining 30,556 searches cover 26,128 ordered parcel pairs because a food search can select the same seller as bread or produce. A shared endpoint on different parcels needs no walk. No dwelling or place of employment is inferred from that coincidence.

The [census](../../tools/household-census.mjs) cycles through 406 groups by district, errand and plot use, starting with the longest, then shortest remaining route per group. All 150 here are from the long first round. The 12 repeated assignments agree in outcome here. Timing can differ on later passes. **These results do not estimate a citywide success rate.**

| Query | Checked | Clear | Contact | Floor change | Stopped |
| --- | ---: | ---: | ---: | ---: | ---: |
| Water | 24 | 17 | 3 | 4 | 0 |
| Worship | 24 | 20 | 0 | 4 | 0 |
| Grain | 20 | 13 | 2 | 4 | 1 |
| Food | 23 | 16 | 0 | 7 | 0 |
| Craft | 12 | 8 | 2 | 2 | 0 |
| Bread | 24 | 15 | 0 | 5 | 4 |
| Produce | 23 | 17 | 1 | 5 | 0 |

One 0.42 m radius walker follows the assigned path out and back at 60 Hz. Six carts retain their phase between tests. Ambient pedestrians are off. A missed target, no turn or return error over 17 cm takes priority, then contacts, spawn displacement or air time, then a support change over 20 cm. The raw flags overlap. Thirteen rows report an actual contact and 33 record a large floor change, with two in both. The map plots first contact per object key, maximum change and final obstruction when recorded. Coincident marks may obscure one another. North is up, in the current fitted scene. A clean simulation establishes neither occupation nor access to the final door, display, private well or court.

## First repairs to test

* [Tripods](HERM-ROUTE-20261219.md) · A short bend clears a pedestal on 12 matched trials. The workshop door remains unproved.
* [Kerameikos](POTTERY-TURN-20261219.md) · A narrow housing corner and two rejected road bevel faces have different causes. The combined test clears six grain circuits. A wider load has little room.
* [Cart crossing](CROSSING-PACE-20261219.md) · Continuing to the real endpoint changes all 52 matched restart results. These are separate controls on carts 0 and 1. They cannot clear cart 4.
* [Workshops](WORK-CHOICE-20261219.md) · Nineteen revised destinations describe proximity. Each household's occupation and permission to enter still need evidence.
* [Storage](PROVISION-SPINE-20261219.md) · Fitting published beddings into the current shell collides with two walls. Keep fitted houses separate from generated routes.

The monitor was checked in the in-app browser with 153 recorded errands and 141 pairs. Both tables agree at 107 clear, nine contacts, 32 floor changes and five stops. The disclosure and source links render. This is interface review only. Separate field review of the simulation remains open.

## Reproduce

Use the originating local archive for the first command. The second needs only the saved receipt and original atlas. A new run writes its own directory. Avoid competing with the current run or a timing capture. The original started 06:45:53 UTC with a 16:00 UTC cutoff and 35% duty. It yields between walks, observes local PAUSE and STOP files, and checks the recorded inputs periodically. The receipt records full input SHA-256 values and the prefix digest. The extraction checks those inputs again and refuses changed files.

```sh
e=docs/coordination/evidence
archive=out/reconstruction/provision-1dc42c9e-20261219T064553958Z
r="$e/provision-census-150-20261219.json"
node "$e/provision-census.mjs" "$archive" 150 | cmp - "$r"
node "$e/provision-census-plot.mjs" "$r" | rsvg-convert > /tmp/provision-census-review.png
node --test test/household-census.test.mjs "$e/walk-monitor-20261219.test.mjs"
node tools/household-census.mjs --carts --limit=150 --duty=.35
```

Keep subsequent evidence separate. No shared terrain, path, building, atlas, bake or controller has been edited for these trials. The work is open pending the known failures, loading, ordinary household activity, both live field modes and an independent decision.
