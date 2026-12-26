# Field resource manifest reconciliation

18 December 2026 UTC · field-fingerprint · coverage support, R-0039. **Read-only technical advisory, not a field scene result.** No Chrome invocation, reservation, capture, existing source-owner edits, renderer or terrain change. `tools/athens-field-manifest.mjs` is an opt-in tool to compare an explicit planned set of source/asset files with an archived browser ResourceTiming inventory and current bytes at the same local HTTP origin. The helper streams hashes and byte counts; it never copies or publishes source/asset bytes. The historical bible and existing scene/route requirements remain binding.

![Boundary reconciliation diagram](visuals/field-manifest-20261218.png)

## Custody workflow

1. Coordinate the exclusive host/Chrome slot with the actual task owner and current reviewer, and confirm the build remains unchanged; this tool cannot determine ownership, other sessions or timing load. Prepare an **explicit** expected local file inventory, one repository-relative file per line (no globs or automatic exclusions); select all expected observed requests for the intended route, weather and architecture or inhabited mode, including libraries and asset receivers. Record separately files that cannot appear in ResourceTiming, such as the root navigation `index.html` and the wrapper tool, with `--boundary FILE`. Boundary-only files are still compared to current local/served bytes, but never counted as observed or used to certify actual navigation. The list is not complete merely because all supplied items match. In particular, ResourceTiming buffers can be truncated; independently establish and preserve actual full resource inventory and console, and explicitly investigate any data/blob/dynamically generated resource. Unknown/excess resource remains a hold, not an auto-excluded type.
2. Before running the browser, freeze the declared manifest at the exact canonical loopback origin (new isolated port if required by the capture owner's tool). Example with only two observed paths **for illustration**, not sufficient to establish a full field build:

```sh
# Use a unique path; never overwrite a prior manifest or receipt.
set -C  # shell noclobber
node tools/athens-field-manifest.mjs freeze --origin http://127.0.0.1:8818 \
  --boundary index.html --list /tmp/expected-observed-paths.txt \
  > /tmp/athens-cov-run-UNIQUE-before.json
shasum -a 256 /tmp/athens-cov-run-UNIQUE-before.json
```

The `freeze` command requires matching local and current HTTP complete, identity-encoded 200 responses for every listed file and writes only a JSON manifest to stdout. It records UTC time, loopback origin, sorted explicit roles, file byte counts, SHA-256 and a body digest. The operator must preserve the dated file unchanged and record its **raw file SHA-256** independently at booking/handoff (e.g. dated report or field reservation ledger). Do not recompute that expected digest from a potentially changed file after the capture. A manifest body digest is an integrity check, not cryptographic authentication; an independent original file hash pins the expected bytes. If freeze fails, it emits no valid manifest; preserve the failed evidence separately and do not proceed. `--list` can be replaced by positional observed paths. Repeated `--boundary FILE` marks files checked at boundaries but not required in the resource list.

3. Save the browser report from the actual capture (e.g. the coverage field probe). The schema for this helper requires `origin`, `startedAt`/`finishedAt` UTC ISO timestamps, `errors` and `failedResources` arrays, and nonempty `.resources` objects with `url` (or `name`), numeric `status` (or `responseStatus`), and optional `decodedBodySize`. A city-review archive with only `.failedResources` and no complete `.resources` is insufficient. The resource list must have been collected from the actual page, not generated from the expected manifest or a repeat request. Retain original report SHA, console and motion evidence separately. This helper can check syntax and consistency, not authenticate report provenance or know whether the browser buffer omitted events. Do not fill missing statuses/dates with guessed values. An HTTP 206, redirect, cached 304, null/zero status, or failure is held open. A missing/zero decoded byte size is not previous-byte evidence; positive contradictory size is rejected.
4. After capture, with unchanged source/asset revision and same running static origin, reconcile against the externally pinned expected digest:

```sh
# PRECAPTURE_SHA is the previously recorded immutable digest, not rehashed now.
node tools/athens-field-manifest.mjs verify \
  /tmp/athens-cov-run-UNIQUE-before.json /tmp/actual-browser-report.json \
  --expected-sha256 PRECAPTURE_SHA \
  > /tmp/athens-cov-run-UNIQUE-after-receipt.json
```

The verifier hashes the archived manifest and report files, checks manifest schema/body hash and external pin, exact capture origin and chronological timestamps, report errors/statuses, required/excess resource roles and paths, and local/served bytes against the frozen manifest. Multiple successful resource records for the same exact URL are fetched only once; distinct query variants are fetched individually. Queries are not build identities; they are retained for exact **current** re-fetch. Any invalid duplicate status or positive size mismatch still blocks the receipt. The programmatic `reconcileManifest` API accepts caller-supplied file-digest metadata; only the CLI itself computes raw file digests from the input files. No capture report means no reconciliation pass. A missing independently held expected SHA produces a nonzero diagnostic receipt, rather than blessing a manifest generated after capture.

`boundaryReconciliationPass: true` means this pinned explicit list, saved timing metadata and **current** local and HTTP bytes agree, with the supplied chronological markers. It does not prove that the report was genuine, that these exact bytes were loaded/rendered earlier, that files did not change and revert mid-capture, that all receiver resources were enumerated, or that the GPU consumed them. It does not establish actual runtime build identity, stable footing, scene quality, console coverage, population, wetness or timings. Unknown earlier responses or unverified build still require the owner to mark the field booking as aborted/partial rather than claim fully completed build proof; a separate independent critic applies the actual charter. Keep raw archives local and only link allowed evidence/hashes in the board.

## Fail-closed mechanics

- Exact canonical `http` loopback origin only: `127.0.0.1`, `localhost`, or `[::1]`. The request socket is pinned to a numeric loopback address (localhost to IPv4). No DNS for other hosts, no redirects, no TLS downgrade, no credentials/cookies. Requests are time bounded (120 s per file) and no-cache; they require complete HTTP 200 and identity body encoding. This does not bypass or rewrite the server. Do not run during benchmark capture: hashing can itself cause resource load.
- Raw path validation precedes URL parsing, rejecting traversal before canonicalization, encoded separators/dots that traverse, double encoding, absolute paths, ambiguous separators, queries embedded in file paths, and NUL/control. Real local paths must resolve inside the checkout including symlinks; external targets and directories rejected. No request is made for unknown or invalid observed paths. The helper assumes the shared static checkout/server is not maliciously changing filesystem paths mid-open; it does not harden the host against an adversarial local process.
- `freeze` is read-only stdout; caller provides new output path. `verify` prints a structured receipt with all observed checks/issues and returns nonzero on any issue. Malformed manifest input fails immediately; no mutation of source, report or prior manifest. Current local/served fingerprints are compared individually to the expected manifest even if they agree with each other. A matched canonical preflight URL does not waive a modified observed query variant.
- A status-only archive, URL label, source list, changed/missing manifest, invalid timing, missing/unexpected resource or incomplete current HTTP body cannot pass. Positive handshake does not certify history, full capture quality, scene or runtime identity. This artifact supplies technical boundary evidence only and is awaiting separate independent review.

## Reproduction (synthetic fixture, not game)

```sh
node --test test/athens-field-manifest.test.mjs
node --check tools/athens-field-manifest.mjs
node tools/athens.mjs check
git diff --check
```

15 implementation test cases authored with this helper (temporary test server and files): exact match, canonical loopback, path-traversal and encoded path rejection, changed same-local/HTTP bytes, alternate query content, failed freeze, missing list, excess/unknown URLs, observed/boundary role mismatch, statuses, chronology/error arrays, decoded size/multiple variants, symlink escape/missing file, redirects/compressed body/bounded timeout, manifest pins/deduplication. These are implementation fixture tests, not independent critic approval or live field results. The separate slot-reader critic is commissioned by datum for a fresh adversarial retest; preserve any returns and retest before adoption. No current Athens runtime resource report was created or used by this worker.
