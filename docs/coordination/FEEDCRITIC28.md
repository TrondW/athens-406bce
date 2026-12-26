# House C upper inlet, off-axis check

19 December 2026 Pacific · feedcritic28 · 7e937dd with local trials · independent construction return

The original high start in [INDUSTRIAL21](INDUSTRIAL21.md) is resolved along the centreline in [FEED28](FEED28.md). Keep the broader feed and discharge open. This tests the **revised** feed loader fb1dd0d37948 after [FANCRITIC28](FANCRITIC28.md) 1bfa33290e6f.

- The combined centre section descends 59 mm on the pan. At 4,000 stations every millimetre from X 12.6405 to 16.6395, the upper envelope shows no increase above 1 µm between samples. Bed meets the tile underside along the centre. Soil penetrations and voids were checked separately. All 1,925 terminal bearing samples meet soil after revision, versus 1,768 unsupported before. The smallest centreline terrain clearance on the pan is just 4.009 mm.
- Across the 65 mm clay approach at Z 5.47 ±15 mm, the original triangles create a 1.377 mm hump at the negative edge and an uphill return on the positive side. Only the middle of 31 paths reaches below floor level without a sampled rise above 1 µm. This tests 65 samples per path, spaced at 1 mm. Cross-flow could still carry water to the centre.
- [The alternative](evidence/feedcritic28-loader.mjs) splits both central facets 15 mm from the axis and linearly interpolates the original tile edge. All 31 approach paths now meet that test. The tile seam measured separately at offsets of ±0.001 mm from the joint at local X 12.72 m retains a 3.94–4.13 µm rise. Both profiles have the same endpoints. The added divisions are a trial, unapproved.

R. S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), [p. 204 fig. 11 upper, pp. 205–206](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70). The period evidence distinguishes the northern near-floor run from the lower southern branch. This geometry cannot establish a bath, actual room feed, discharge or street level for summer 406 BCE. Exclude the later built inlet. [Downstream return](DRAINCRITIC28.md) persists. Require wider contact, outlet, and matched D09 motion validation before installation. No live scene change, Chrome, bake or approval.

Reproduce with Node 25 using `node --test docs/coordination/evidence/feedcritic28.test.mjs`. The [ray sampler](evidence/feedcritic28.mjs) uses the rendered layers and terrain separately. [Diagram](visuals/feedcritic28.png).
