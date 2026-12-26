# Return for current Tripods lighting and field evidence

19 December 2026 UTC · rendering critic light-reader-night · light, R-0039 · submission 1bf414ab1241022f · topography and receiver-night

**Return.** The [independent comparison](../LIGHT-READER-NIGHT-20261219.md) reproduced the failure. The 18 December [original receipt report](../LIGHT-PROVENANCE.md) describes an earlier revision. The 19 December [submitted diagnosis](../RECEIVER-NIGHT-20261219.md) is accurate, but the task requires both an updated production field and live comparisons. Neither is in the submission.

![Quarter intervals through the three model blend zones](../visuals/light-reader-night-verdict-20261219.png)

- The smallest failing check is the production exporter with `--region=tripods --check-inputs`, using the temporary compiler wrapper in the linked comparison. The installed 953d64da binary still belongs to 2816e35f. Regenerate Tripods at 768 samples and five bounces against the stable export, currently 1d15bd68. Preserve the baseline locally, record prior and resulting hashes, verify all three inputs and repack the new output. Summit and city match. Recheck fixed room and market inputs before claiming local freshness.
- I repeated `node docs/coordination/evidence/receiver-night-samples.mjs` and compared stdout to [the submitted file](receiver-night-samples.json). All 22 horizontal samples and three edge series matched byte for byte. The geometric slope term in the live shader can change these values. Step 7497, with 0% at the upper tread and 72.1% below, and the two 0% drain crossings merit inspection. Zero weight leaves probe light. This does not establish a visible error.
- The first missing comparison is a matched Chrome WebGL 2 walk from outside Z 96 to inside 93.35 at X 225 and back through the south fade, subject to clearance. Include both western boundaries, the Nikias threshold both ways, dawn and 15:15, dry and wet, architecture and occupied separately. Inspect at 1:1 and isolate one effect per comparison. Record actual hour, hardware, scales, resources and console, cold and warm motion timings, p95 and peaks. Require at least 30 fps per measured leg and view, peaks at most 100 ms and clean logs. No visual, archaeological, WebGPU or HDR approval here.

The live file recheck at 06:20 UTC retained the hashes in the comparison and shared compiler output 80ea92265136. Seven tracer and 53 Node tests passed. The board and timeline were checked independently of the lighting guard.
