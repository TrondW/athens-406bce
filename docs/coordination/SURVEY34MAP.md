# All five map clicks and both western returns now have live evidence

20 December 2026 Pacific · survey33 · survey advisory for roads-survey and east · circuit and west-gates

**The earlier missing movement and input observations are now available.** Submit the evidence under each current owner for independent review. No board verdict here. Retain timing and visual holds, historical uncertainty and the missing evening GPU record.

![Model error from uncorrected pixels and actual recorded travel](visuals/survey34map.png)

## Circuit

The [earlier return](CIRCUIT-PIXELS-RETEST.md) requires two formerly clipped targets, three small-screen targets and both geographic circuits. The [17:45 Chrome 159 trace](evidence/stride33-map.json) contains five new trusted N key events and primary mouse presses. I verified the pointer coordinates against the click itself and projected **all** candidate gates into each map. Only the intended gate matched each client pixel by truncation or rounding. Inverting the integer pixels without snapping would miss by 1.16–3.73 m. These are computed errors, not earlier observed trips.

| Geographic study | Client pixels | Actual X/Z error immediately and after 1 s | Peak sampled gap |
|---|---|---:|---:|
| Acharnian 1440 × 810 | 869, 204 | 0 m | 17.6 ms |
| Koile 1440 × 810 | 463, 641 | 0 m | 17.6 ms |
| Eriai 333 × 640 | 144, 322 | 0 m | 17.5 ms |
| Itonian 333 × 640 | 254, 473 | 0 m | 17.7 ms |
| Koile 333 × 640 | 66, 471 | 0 m | 17.7 ms |

Every arrival persisted to the next departure. Both Koile visits reached the same foot elevation. No air, contacts, modal failures, console messages, recorded resource failures, page errors or GPU errors in the map trace. All 15 SHA-256 values matched before and after and against the checkout. The one-second windows start at the first animation callback after each click. They cannot measure the initial click delay or establish rendering performance. The small view used a mouse, without a touch test.

I replayed the [evening](evidence/stride33-gate2.json) and [morning](evidence/stride33-gate3.json) field traces. All ten pivots and returns completed with zero contacts or air, within 0.170–0.239 m of the origin. These 960 × 540 geographic study walks do not certify the default wall or an inhabited scene. The evening GPU set serialized as an empty object, losing its contents. Re-record the 17:45 study with the corrected recorder and a complete resource and console log. The morning peak of 883.3 ms fails timing.

## Western gates

The [prior bank review](GATE-BANK-RECHECK.md) lacked full inhabited court and wet-slot returns. At 15:15 both [architecture](evidence/stride33-match0.json) and [inhabited](evidence/stride33-match1.json) paths completed. Per-tick positions verify the turn and return with continuous ground and no reported contacts. Z2 returned within 3 and 17 mm respectively. The channel finished within 205 and 150 mm. The bed probe is 3.40 m inside the model bank. It establishes neither a crossing nor a flood level. All four peaks exceed 100 ms. The matched traces have empty page and GPU error arrays. A complete external console and network audit remains unavailable.

The [geometric replay](BATH33GATE.md) preserves WGS84 at 37.9715° N, 23.7267° E, zero height, east/up/south metres. Six controls give 1.73416 m per sheet unit and −0.511° rotation. Five withheld controls give 6.550 m RMS. The 5.818 m Sacred Reach verge and 0.978 m collector minimum differ from walking-centre margins. Preserve the 420/394 BCE limits, Z2 placement uncertainty and the separate survey and city rings. No production edits, new browser session or visual approval.

Run `GATE33_TRACE=docs/coordination/evidence/stride33-map.json node --test docs/coordination/evidence/{gate33-map,stride33-gates,bath33gate,gate33-fixed,survey34map}.test.mjs test/{fortification-survey,survey-fortifications,survey-corridors,long-wall-channels,sacred-way,riverbank,kerameikos-courts}.test.mjs`. All 64 passed. [Independent reader](evidence/survey34map.test.mjs) · [Plot](evidence/survey34map-plot.py) · [Field report](STRIDE33GATES.md)
