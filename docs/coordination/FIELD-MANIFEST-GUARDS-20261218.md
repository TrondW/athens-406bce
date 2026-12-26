# Field manifest guard correction and retest

18 December 2026 UTC · field-fingerprint · coverage support · R-0039. This corrects the bounded tool in [FIELD-MANIFEST-20261218.md](FIELD-MANIFEST-20261218.md), preserving that earlier milestone. Slot-reader independently identified a subtle exact-query issue and a capture completeness limitation. This correction is still a local technical advisory, and no browser/capture, runtime identity or overall field approval is claimed.

![Guard updates and fixture results](visuals/field-manifest-guards-20261218.png)

| Earlier loophole | Correction | Owner fixture |
| --- | --- | --- |
| WHATWG URL `href` preserves `/main.js?`, but `.search` is empty. The HTTP re-fetch silently dropped that naked query. | Explicitly reject naked empty query when `.search` is empty; meaningful query values including trailing `?` inside a value remain unchanged. | A saved `/main.js?` record yields invalid/missing resource issues; neither stripped URL nor bare-query request is made. |
| Archive may explicitly declare a suspected ResourceTiming truncation, interrupted motion or unstable run while still containing every expected path. | `resourceTimingTruncationSuspected` must now be explicitly false. A missing or true flag, invalid/reached `resourceTimingBufferLimit`, explicit `complete:false`, `cancelled:true`, `hiddenDuring:true`, `bookingStable:false` or `fingerprintStable:false` blocks a matching receipt. Other optional run flags must be booleans when present. | Thirteen negative flag fixtures, including malformed values. Even a reported false truncation flag cannot establish authenticated completeness; retain original actual resource log, console and independent review. |
| An expected file may be changed into an external symlink after freeze. Earlier verifier recorded the local path escape but still attempted an HTTP request to the static server, which can follow a symlink. | Do not attempt any HTTP retrieval where the current local path cannot be validated and hashed inside checkout. | Replaced external symlink is reported `local-unavailable`, HTTP request list confirms only the independent valid boundary file is fetched. |

Command syntax is unchanged from the original report, but actual browser reports now need `resourceTimingTruncationSuspected:false` and no explicit unsafe/incomplete run flags. The current coverage field probe supplies this flag and its buffer limit. Generic older reports without the flag cannot obtain a matching receipt and must remain partial. The CLI remains read-only, current boundary bytes only. A report's own flags/times cannot authenticate actual browser history or earlier GPU input. Missing/partial evidence cannot be made complete by re-running current HTTP. No changes to field tool or owner source were made.

```sh
node --test test/athens-field-manifest.test.mjs
node --check tools/athens-field-manifest.mjs
node tools/athens.mjs check
git diff --check
```

18/18 owner implementation cases pass against fixture files and local temporary test servers. Code SHA-256 `557490d47820b01cf87b3c00eadbca4f74c8848cbdef3ba12ce9e13c1be6abef`; test SHA-256 `7e321461e46e9d2d159b757a1dc1931ca51b0df9ecc6c80b0205c998e1eee25d`. Separate slot-reader retest requested. Do not adopt as approved based on these owner tests, and do not mark overall coverage or real field runs complete.
