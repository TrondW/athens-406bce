# House D and the industrial square

19 December 2026 Pacific · regd28 for topography · advisory on agora-industrial-d/locate

**Keep the registration return.** Two excavation-based readings move the northern street corner of D by at least 62.73 m before any fine adjustment. A rigid shift limited to the stated 22 m search allowance would still miss either reading by at least 40.73 m at this corner. That conditional bound applies to these two readings, with the junction fixed. Search radii are planning assumptions, not geodetic confidence limits.

![Paired model fits](visuals/regd28.png)

## Evidence and method

R. S. Young, “An Industrial District of Ancient Athens,” Hesperia 20 (1951), [p. 217](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=83), figs. 1, 7 and 11 upper, pp. 218–219, 221–224, n. 98, reports maximum dimensions of 13.50 by 10.40 m, C to the south, a north-facing entrance by the bend, an eastern approach and a square on the north side. The northwest corner had been destroyed. For summer 406 BCE retain the first-period relationships as hypotheses. Omit later communication through C, workshop reuse, late built drain and Geometric well reuse.

I reused [Young line readings](evidence/night-valley-20261219.mjs) and [the separate Meritt grid reading](NIGHT-VALLEY-GRID-20261219.md) of [Hesperia 65 (1996), p. 142 fig. 5](https://www.ascsa.edu.gr/uploads/media/hesperia/148455.pdf#page=22), without redigitizing either sheet. Both trials use its Tholos-based junction (−490.2813, −279.3592). Origin 37.9715° N, 23.7267° E, X east, Z south, metres. Grid scale 300/580 m per pixel at 167 dpi with 0.358° correction. Young fig. 1 scale 30/442 m per pixel at 210 dpi with north down. The two readings share the junction and are neither independent surveys nor secure phase controls.

In each trial anchor the model corner (8, −11.11) to the D north station. Aim the unscaled vector from there toward C’s local origin using the corresponding C station. Keep the complete D wall outline and the 10.23 × 8 m fitted square attached. Use Young’s transferred street and Poros envelope in both. The installed D outline and register differ by under 5 mm. Installed Poros gap is 15.448 m.

| Reading | Clockwise rotation from east | D corner shift | C origin residual | Square northwest to E south | Poros relation |
|---|---:|---:|---:|---:|---|
| Meritt | 38.73° | 62.73 m | 2.72 m | 1.64 m | 0.903 m overlap |
| Young | 35.36° | 63.28 m | 0.15 m | 2.37 m | 0.012 m clearance |

The Poros value is a separating-axis test on convex proxies. The apparent clearance lies far below the precision of the plan readings. In the two trials a 6 m straight ray outward from D1 at 1 cm intervals misses the traced street centre by at least 2.02 and 1.31 m respectively. These centreline misses do not establish blocked access. The installed 30/60 Hz D1 probe reaches the closed door and returns. No elevation tie, moved walk test, chrome capture, bake or D09 approval.

Run `node --test docs/coordination/evidence/regd28.test.mjs` for [the measurement](evidence/regd28.mjs) and access check. Run `python3 docs/coordination/evidence/regd28.py` for the original chart. Next register the early square edge and E wall directly at common trench stations, distinguish face and axis of D’s missing corner, then test the bend and both door approaches together before any relocation.
