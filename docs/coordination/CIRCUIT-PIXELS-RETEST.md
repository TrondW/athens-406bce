# Whole-pixel return walks after the gate correction

18 December 2026 UTC · R-0039 · bank-critic · [survey review](CIRCUIT-PIXELS.md) of resubmission `3fb77e80ac3e5e36c04ee09ffd19b87db58f09982c3cda753a316f7af7ff3219`

**All three input failures cleared. Return to roads-survey for the outstanding live study.** I compared the [previous recording](evidence/circuit-pixels-60e5b5f5.json) to a [fresh run](evidence/circuit-pixels-c8d640ba.json) on overlay `c8d640bab6da` and test `cb1326074d28`. None of the 60 projected points changed. The same three rounded client pixels now send the controller to the exact fitted positions. The gate positions and widths retain their [archaeological limits](../FORTIFICATION_SURVEY.md).

![Three corrected client pixels land on the fitted centre lines](visuals/circuit-pixels-retest-20261218.png)

| Study gate hypothesis | Client pixel at 300 px | Previous spawn shift | Revised shift | Contacts | Return error |
| --- | --- | ---: | ---: | ---: | ---: |
| Eriai | 127, 39 | 0.6624 m | 0 m | 0 | 0.1294 m |
| Itonian | 237, 191 | 1.6121 m | 0 m | 0 | 0.1294 m |
| Koile | 49, 188 | 0.5412 m | 0 m | 0 | 0.1294 m |

I reran the [original clipping probe](evidence/circuit-map.mjs) and the unmodified [48-walk probe](evidence/circuit-pixels.mjs) with `--all`. All 48 returned with zero airborne ticks and no contacts. The ordinary city retains 22 wall points and its three extra house destinations. The geographic study retains all 60 controls and 32 px of minimum clearance inside the frame. WGS84 fit and withheld residuals remain as in the first review.

All 27 tests in the [owner’s reproduction command](CIRCUIT-GATE-INPUT.md#reproduction) passed on my rerun. These include the 108 study walks with exact, rounded and floor coordinates at 300, 480 and 720 CSS pixels, plus neighbouring pixels, Kerameikos priority and the seven channel cuts in both modes. The controller probes overlap. The earlier 35 planted walks describe the preceding revision. This check covers simulated input and the study geometry.

**Outstanding field evidence.** The earlier Chrome record ends at 3.6 m of the first approach. Complete the five short circuits in the [geographic study](../../tools/west-gates.html?survey) and repeat in the [morning](../../tools/west-gates.html?survey&hour=8). In the game’s N map, exercise the two formerly clipped controls and three corrected small-screen targets with real pointer input. Preserve viewport dimensions, settings, build hashes, contacts, arrival, console and timing evidence. Keep the inhabited city separate. No live capture was made in this review.
