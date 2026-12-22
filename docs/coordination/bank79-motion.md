# Rush free walk · 21 December 2026

[Harness](evidence/bank79-motion.mjs) · [Inputs](evidence/bank79-motion.json) · [Architecture](evidence/bank79-motion-p0-report.json) · [Inhabited](evidence/bank79-motion-p1-report.json) · [Visual comparison](bank79-steps.md)

Released 08f2c323-7870-4f3b-a2af-1b6322057acb. Old, new, new, old on the same 25 batches. Each pass starts on foot, settles for 24 frames and backs up for 36 frames while turning. No canvas copies. Actual hours held at 16:12 on the Ilissos and 17:45 on the Eridanos in all sixteen passes. Different frame times produce different walking distances. Nearest ranks over 72 moving intervals per cell, in milliseconds.

| Reach | Earlier median / p95 / peak | Revised median / p95 / peak |
|---|---|---|
| Bridge, architecture | 66.3 / 83.9 / 116.8 | 50.9 / 83.3 / 100.5 |
| Bend, architecture | 83.3 / 132.8 / 216.7 | 67.6 / 115.8 / 132.9 |
| Bridge, inhabited | 66.7 / 83.5 / 133.4 | 66.7 / 100.9 / 133.3 |
| Bend, inhabited | 100.1 / 183.4 / 233.4 | 115.8 / 150.0 / 250.1 |

The 466.7 ms copied-frame peak did not repeat. Results remain mixed on this shared host. Inhabited bridge p95 rose and bend p95 fell. No failed requests or errors. Both runs retained the non-indexed conversion warnings. The inhabited tab was hidden from 39.94 to 124.29 seconds. The longest recorded moving interval was 250.1 ms. Treat the result as diagnostic, not isolated performance certification. Pacing and optics owners should retain the timing issue. Global check remains open on the replaced slice-people milestone image.
