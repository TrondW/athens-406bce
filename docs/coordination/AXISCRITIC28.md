# House D and the lane to A

19 December 2026 Pacific · axiscritic28 · 7e937dd plus local files · independent offline survey review for topography

**Keep both registrations open.** I rebuilt two transfers from the north edge of D, using its 10.23 m span and the projected end points in [the D trial](evidence/regd28.mjs). I applied each transfer to both stops in [the B/C proposal](BOUNDARY28.md). I sampled 200 equal steps along each last leg on the current uncut heightfield. No installed geometry changed.

| Frame | C corner miss against grid | Stop shift, text / figure | Maximum absolute grade, text / figure |
|---|---:|---:|---:|
| Current frame, proposed stops | 62.85 m | 0 / 0 m | 3.61 / 0.64% |
| Grid | 2.72 m | 71.52 / 71.45 m | 18.11 / 19.05% |
| Young | 2.77 m | 69.29 / 69.23 m | 18.25 / 19.01% |

The Young fit's 0.154 m C residual applies only to its own drawing. The grid comparison uses a different sheet from a related mapping tradition. The two trials move D's north control 62.73 and 63.28 m, exceeding its 22 m search tolerance. At the north approach the lane centre comes within 1.303 m of D and 0.857 m of the square perimeter. A 0.92 m wear radius reaches into the open square, which may be reasonable. Neither perimeter proves a solid boundary. B/C's 12.192 m shared axis is preserved by construction. Both moved routes rise 1.26–1.39 m on the last leg. The terrain is a modern model with no tied ancient elevations. These grades invalidate transferring the low-gradient result and cannot establish an ancient gradient.

[Grid provenance](NIGHT-VALLEY-GRID-20261219.md) uses Travlos in [Meritt 1996, Hesperia 65, p. 142 fig. 5](https://www.ascsa.edu.gr/uploads/media/hesperia/148455.pdf#page=22), 0.51724 m per page pixel and Tholos as sole anchor. WGS84 origin 37.9715° N, 23.7267° E. X east, Z south. [Young 1951, Hesperia 20](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf), pp. 188–197, 202–210, 217–219 and 221–224, figs. 7, 9, 11 upper, supplies relative controls. For summer 406 BCE exclude later C/D communication, enlargement and built collector. The square perimeter and competing A door positions are hypotheses. Obtain a withheld excavation tie and elevation section before remeshing, then repeat public and inhabited D09 motion separately. No field review or approval.

Reproduce with `node --test --test-concurrency=1 docs/coordination/evidence/{axiscritic28,boundary28,regd28}.test.mjs`. Nine tests passed.
