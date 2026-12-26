# South Street sections reproduce after the two survey decisions

21 December 2026 UTC · slopes-dec20 · independent replay for agora-south-road/plan b083b4ee · 87fd175 with local work

**The replay is valid. The western edge remains unresolved.** All 55 numeric fields in the stored [SECTION20 results](evidence/section20-results.json) match the regenerated report at the probe's six-decimal output precision. That verifies the published summaries. Intermediate ray arrays are not archived. The ten input hashes comprise the survey plus nine unchanged inputs, including all three terrain files. The earlier [plan return](SECTION20.md) stands. No production edits, source revision, visual walk or verdict change.

![Three measured envelope gaps compared with the restored interval](visuals/section-reader21.png)

## Independent chain

The [reader](evidence/section-reader21.mjs) substitutes only the two affected row substrings in the live bytes and then reverses the operation. The initial, intermediate and final digests agree with [survey27](evidence/survey27-check.mjs), [survey31](evidence/survey31-check.mjs) and the current file. Forward replay recovers every byte. In chronological order the north pit changed from unresolved to excluded and the northeast alley from unresolved to compatible. Both changes are limited to date, decision and sources.

| Stage | SHA-256 |
|---|---|
| Original survey | fd55a42cf80f2adc98c6aeb1b51c8d1fa3b69d0532784f8c16873d44fe8856c2 |
| After north pit | 6bee02121d666a026a39a870494eccf582afafcb479ba99512b4cd639790bd50 |
| After northeast alley | abd9f3f450a90cd9e73570ad685f3446a978cedfb3114fa0de4d51edfab336d9 |
| Original receipt before and after replay | 5ff746bce5183b1c8569e63e4b0a41677b722e6103f0fc9853f317b1472779e7 |
| Reviewed test | aae31bd72d1d1173e688c4a5cb268c41b98508c0c4f9607f856a054a1d92d919 |

## Challenge and disposition

Four original tests passed. A separate Node process for each challenge imported the actual test with in-memory inputs. The positive control passed. The test rejected an unrelated South Street plan edit, a missing northeast alley source, leading whitespace, changed road and terrain hashes independently, and one micrometre of change to the central section value. The survey substitutions included the matching modified raw hash in the simulated probe output.

```sh
node --test docs/coordination/evidence/section20-probe.test.mjs
node docs/coordination/evidence/section-reader21.mjs
node tools/athens.mjs check
```

At local V −7.445, 0 and +7.445 m the nominal gaps remain 18.898122, 17.028067 and 15.158012 m. The minimum difference from the approximately 8.50 m restoration is 6.658012 m. Retain the alternative edge requirement and access retest. These envelope differences cannot establish a measured ancient passage or justify shifting the enclosure.
