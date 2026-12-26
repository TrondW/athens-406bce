# Independent attribution recheck

21 December 2026 · people-reference · peoplecritic76 · a1c8ea0 working tree

![Which study clips have matching targets](visuals/peoplecritic76-drift.png)

The [first review](peoplecritic76.md) went stale on the [attribution notice](../../ATTRIBUTIONS.md). Removing just the Rocketbox paragraph and its separating blank line in memory recovers the prior SHA-256 bd4f11a48150 from d133589ef484. Resetting only that input digest restores exact equality of the original audit data. The 35 citizen exports still have zero animation clips, skins and morph targets. No source, test or external asset was altered by this review.

The [new inventory](evidence/people76-study.json) concerns the separate [Blender exporter](../../pipeline/build_people.py) 3f38c4d10f04 and [browser study](../../pipeline/people-study.html) f2dbbf5d81c4. I found no Rocketbox or people-web paths in src or index.html. The local licence SHA-256 17474e386e0b agrees in terms with [Microsoft’s MIT notice](https://github.com/microsoft/Microsoft-Rocketbox/blob/master/LICENSE.md). Keep the copyright and permission notice with copies or substantial portions. The local source and study output folders are both ignored. Acquisition history and upstream binary identity are outside this test. No model or clip was downloaded.

Run `python3 docs/coordination/evidence/peoplecritic76-drift.py` from the checkout root for the [independent probe](evidence/peoplecritic76-drift.py). I compared all 12 source animation filenames and four body names with the local manifest and inspected all eight GLBs. For each clip the 80 distinct animation target names resolve exactly once per assigned body. Three male bodies × seven clips and one female body × five clips give 26 possible bindings. The viewer samples only nine combinations. The female set lacks the male set’s stroll and seated idle. A static bag hold gives no evidence for loaded walking, trading or drawing water. Preserve the action limits of the [motion register](evidence/people76-motion.json). Modern sports kit remains unsuitable for the historical city. D13 requires period-appropriate conjecture where details are missing.

The study reader reproduced its stored bytes. All 21 previously identified tests passed again, and reconstruction passed. No live or gameplay sign-off.
