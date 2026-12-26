# Southern crown independent replay · 21 December 2026

The [northern cut](through60.md) affected three return trips at the opposite edge. The [southern revision](g61.md) restores all three under the same 200 mm rule. Peak support changes fell from 209.71 to 172.93 mm on trip 161, 209.71 to 190.49 on 163, and 209.32 to 190.35 on 166. The last baseline corrects a transcription error in the earlier table. The [raw baseline](evidence/through60.jsonl) is unchanged.

The [new queue](evidence/through61.jsonl) reproduces all 237 other records exactly. The same 3,698,980 ticks, six carts and 240 assignments produce 232 clear trips and eight existing failures. Reproduce from the root with `node docs/coordination/evidence/through61.mjs --limit=240` and compare stdout with the saved log. Run `python3 docs/coordination/evidence/through61.py` for the [assertions](evidence/through61.py). The [harness](evidence/through61.mjs) replaces only the trial curb.

Keep the revision isolated. Test the remaining sites, the steep uphill discontinuity and the visible edge under load in motion before adoption. This checks controller support, with no historical or visual verdict.
