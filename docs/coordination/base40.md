# Southwest entrance foundation · 21 December 2026

Base40 for agora-survey, working tree at 872c9b7. [Measured comparison](evidence/base40.json) and [trial diagram](visuals/base40.png). This replaces the [old search](SOUTHWEST-AGORA-LOCALITY-CRITIC.md) for review only. The atlas still needs coordinated revision. No second monument, moved actor or new geometry.

## A corner tie in the installed model

[Shear 1969 p. 416](https://www.ascsa.edu.gr/uploads/media/hesperia/147673.pdf#page=35) gives preliminary 9.80 × 2.25 m dimensions. [Shear 1970 pp. 205–207, figs. 16–17](https://www.ascsa.edu.gr/uploads/media/hesperia/147592.pdf#page=63) supersedes them with approximately 9.70 × 2.35 m preserved, nearly north–south, 8 m from the northwest corner of the enclosure then called Heliaia. The western boundary stones are about 4.50 m west of the monument. This reading comes from the text. No digitized trench corners. The Eponymoi identification remains a proposal.

The Aiakeion scene proxy uses WGS84 origin 37.9715° N, 23.7267° E, metres east, up and south. Rotating the 31 by 26.5 m enclosure at 356.4° gives NW (−394.7514, −317.0806). The restoration marker lies 39.137 m away. [Existing model](../../src/arch/eponymous-heroes.js) places the foundation SW corner 1.4 m east and 7.8765 m north of NW, satisfying 8 m by construction. The offset and corner choice are assumptions. Use (−392.1764, −329.8071) only to test the existing obstruction. This moves the comparison 31.103 m outside the old centre, beyond its 22 m radius. No new absolute accuracy claimed.

Taking 4.50 m from west edge or axis gives X −397.8514 or −396.6764. Neither determines Z. Keep both as tests for the western road edge, without installing new stones. The registered entry line misses the trial centre by 33.793 m against 6.570 m previously. Retain its separate return. Do not drag that road or the Simon plot to fit.

## Section limits

The cut interrupts the earlier metalled road and reaches rock, locally cut down by up to 0.80 m toward south and east. A border of roughly 0.20 m limestone slabs encloses broken limestone and poros in clay. This lowest course belongs underground. Preserve west surface renewal and eastern grading fill separately. The reconstructed 1.86 × 9.46 m podium, height and bays are conjectural. The trial terrain drops 0.484 and 0.487 m north along the two edges, similar to the reported roughly half metre foundation change. Modern terrain cannot verify ancient bedding, runoff or accessibility. Require a tied boundary survey and two-sided occupied checks before adopting any change.

Run `node docs/coordination/evidence/base40.mjs | cmp - docs/coordination/evidence/base40.json` and `node --test --test-concurrency=1 test/eponymous-heroes.test.mjs test/reconstruction.test.mjs`. Ten tests and the desk check passed.
