# Independent field manifest retest — 18 December 2026 UTC

**slot-reader · R-0039 · commissioned by datum under the stewardship charter** for coverage technical support. Reviewed the [owner's boundary manifest helper](FIELD-MANIFEST-20261218.md) and [subsequent guard fixes](FIELD-MANIFEST-GUARDS-20261218.md), without authoring or editing the implementation, its tests or owner evidence. **Bounded technical pass recommendation only.** No actual game report, source/asset list from a live capture, Chrome/GPU, field booking or motion/cinema acceptance. Coverage stays open under its existing owner and charter.

![Independent result chart, isolated HTTP and file fixtures](visuals/field-manifest-reader-20261218.png)

## Returned issues and verified corrections

The initial independent 22-case run on `dbab8f0a…` passed 21/22. The failed exact URL guard allowed observed `/src/main.js?`, whose WHATWG URL `.href` preserves the empty query while `.search` is empty. The HTTP reconstruction would drop the naked question mark, potentially re-fetching another target. Field-fingerprint explicitly rejected that case and preserved actual query values; 22/22 reproduced on `8011d40b…`. During integration review I compared the intended report with the actual coverage probe's declared `resourceTimingTruncationSuspected`, `resourceTimingBufferLimit`, `complete`, `bookingStable`, `fingerprintStable`, `cancelled` and `hiddenDuring` fields. Simply including all frozen paths in a flagged truncated resource list could miss extra unseen requests; partial/interrupted reports could be mistaken for completion. Field-fingerprint corrected those guards and independently noticed another issue: a current file could become an escaping symlink after freeze, be refused locally but still retrieved through a permissive static server. The correction skips that HTTP re-fetch entirely. The last malformed status-flag hardening rejects explicit non-boolean values. The revised `557490d4…` source passed **26/26** independent cases and **18/18** owner tests.

| Independent negative or positive cases | Current result |
| --- | --- |
| Alternate IPv4 spellings, credentialed/external origin, raw/encoded/double traversal, separators, empty query and URL normalization | Rejected before request; an escaped legitimate filename maps to the right file. |
| Redirect, 206, 404, encoded response, advertised length truncated, no response | Rejected. Redirect target request counter remains zero; request times out. |
| Exact frozen explicit manifest + report + external file SHA + matching current local and HTTP bytes | Boundary correspondence accepted in fixture only. No bytes loaded by a real game were observed. |
| Missing external pin, altered file digest (including whitespace-only CLI edit), tampered body seal, duplicate manifest entry | Rejected; CLI receipt is nonzero after missing pin or file mutation. |
| Missing/excess resources, boundary-only file claimed as observed, contradictory repeated Status or decoded size | Rejected. Repeated successful exact URL is fetched once; changing current bytes at a distinct observed query is detected. |
| Invalid origin/chronology/error arrays and flagged or unreported ResourceTiming truncation | Rejected; reached or malformed buffer limit also rejected despite a false truncation flag. |
| Explicit incomplete/cancelled/hidden/stability flags and non-boolean status flags | Rejected as partial, malformed or unstable. This remains report-provided metadata, not authenticated proof. |
| Independently changed post-capture local bytes or HTTP bytes, mismatched freeze | Rejected. The helper separately checks each against expected bytes. |
| Symlink outside fixture checkout, including replacement after freezing | Local path is denied. Request counter confirms no HTTP re-fetch for the replaced escaping file. |

The [independent script](evidence/field-manifest-reader-20261218.mjs) imports the actual helper for temporary local files served by an ephemeral numeric `127.0.0.1` HTTP server, and copies the CLI to a disposable checkout for testing the raw externally pinned file digest. It does not fetch the real Athens game, use personal data, open Chrome, hold a field slot or publish any assets. The [JSON receipt](evidence/field-manifest-reader-20261218.json) includes all cases and reviewed source SHA. No fixture file body is returned in boundary receipts; the helper streams hashes and counts, not raw asset data. Receipt metadata does include filenames and requested query URLs, so preserve raw runtime reports locally and publish only allowed, non-sensitive proof. No claim of asset license, publication readiness or source availability outside this fixture.

## Scope boundary, actual field evidence still required

Review of the source and owner documentation confirms strict distinction between the body hash and externally recorded, raw manifest-file hash. The CLI computes the raw manifest/report file SHA; direct programmatic reconciliation trusts caller-supplied digest metadata. The expected manifest must be frozen and independently pinned before actual capture, not generated afterward. Neither boundary match, a matching positive observed decoded size, a reported false truncation flag, nor a repeated HTTP request certifies earlier browser response bytes, genuine resource-list provenance, continuous immutable source state between boundaries, unlisted dynamic resources, GPU inputs or actual field build. Missing/zero decoded size is not historical byte identity. Exact origin and refetch are local and time-bounded; the helper's read-only path guard cannot harden against an adversarial process swapping bytes between checks. A false result remains a nonzero hold, not a completed handback; a positive result is **still not sufficient** for completed runtime build proof or cinematic acceptance. The documented handoff requires separate affirmative clearance, actual verified build, complete inventory, field movement and independent domain verdict. A missing or explicitly flagged partial report must remain partial. No new reservation or overall `pass` recorded here.

## Fingerprints and reproducibility

```
557490d47820b01cf87b3c00eadbca4f74c8848cbdef3ba12ce9e13c1be6abef  tools/athens-field-manifest.mjs
7e321461e46e9d2d159b757a1dc1931ca51b0df9ecc6c80b0205c998e1eee25d  test/athens-field-manifest.test.mjs
c853ef39261ebe888288f48a770b8da80cc101f9f4c775239c12b6b9b1269d3f  docs/coordination/FIELD-MANIFEST-20261218.md
2c0026acceda54b375dfe61b671e44cd1fd02dbd9de1052798dfbce47c706a8c  docs/coordination/FIELD-MANIFEST-GUARDS-20261218.md
```

```sh
node --test test/athens-field-manifest.test.mjs
node --check tools/athens-field-manifest.mjs
node docs/coordination/evidence/field-manifest-reader-20261218.mjs >/tmp/field-manifest-reader-retest.json
cmp /tmp/field-manifest-reader-retest.json docs/coordination/evidence/field-manifest-reader-20261218.json
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
python3 docs/coordination/evidence/field-manifest-reader-plot-20261218.py /tmp/field-manifest-reader-retest.png
```

Reproduction uses an ephemeral test port and neutral temporary files only; results are independent of port because the receipt contains case outcomes rather than URLs. All checks above passed on the reviewed code. Keep dated artifacts intact and create new output filenames on another revision. No historical model data, rendered field proof, production asset, source owner files or authoritative reservation state was altered.
