# Field capture handback — local reservation journal

18 December 2026 UTC · datum · `coverage` technical support, R-0039. **Advisory, opt-in, one-checkout coordination only.** This is not a new scene verdict, not a new claim on another owner's task, and not a browser or host mutex. Existing reservations, capture locks, author assignments, field charters and board instructions prevail. The actual `field-slots.json` is intentionally initialized with zero events: the last documented marker release is not proof of today's exclusive slot. Do not invent a booking from it.

![Reservation state machine and evidence checks](visuals/field-slot-cli-20261218.png)

## Why

Several unrelated field tasks need the same foreground Chrome and GPU. `navigator.locks` in city review serializes participating pages within one origin/profile; it cannot stop another profile, WebGL tab, capture tool, background bake, or private agent session. Manual notes are authoritative evidence of their stated time only. This journal supplies a single explicit book/hand-back history, a named one-use channel and a matched expected/actual capture-manifest fingerprint; it does **not** assert that the machine is idle or detect private agents. It must be adopted by the other owners and director, who continue to coordinate exclusive access explicitly. The compiler, route tests and previous field reports are not evidence of a current exclusive slot.

## How to use

1. `node tools/athens.mjs show TASK`; be the current open-task owner or assigned independent critic. If working for another owner, coordinate with that owner and the director before recording anything. A booking cannot reserve a board assignment. Do not book while any known reviewer has Chrome reserved; record their affirmative handback plus current participant confirmations in a new dated report. For timing, explicitly verify no concurrent render, bakes, other gameplay, capture or heavy jobs and record the viewport/backend/power state. This is not automatically enforced by the journal. Use a unique capture channel/round, and a neutral profile alias such as `chrome-main` (not a personal email). `diagnostic`, `motion`, and `timing` are declared purposes, not critic approvals.
2. Freeze the source/asset/receiver manifest as a dated file with SHA-256 fingerprints. Hash the manifest bytes to get the expected 64-lowercase-hex digest. Keep the manifest independent from the mutable reservation journal and board. A hash of a label or unverified runtime query is not build identification. If the actual live build cannot be proven, label it unknown, and do not call a run completed under the booking. Confirm tooling reads the exact served resources; rehash before and after and keep actual artifacts.
3. Inspect `node tools/athens-field-slot.mjs status` and `check`. An uninitialized journal or a `released` record is not affirmative availability. Confirm the host is still clear and post the task note; then record the booking with this exact CLI syntax. Uppercase tokens are placeholders, not literal commands:

```sh
node tools/athens-field-slot.mjs book TASK HOLDER PROFILE CHANNEL PURPOSE EXPECTED_SHA256 DATED_CLEARANCE_REPORT "Explicit owner handback and clearance; scope and limits"
node tools/athens.mjs note TASK HOLDER "Field booking ID, channel, manifest and next check"
```

4. Open the designated tool only after true release/clearance; use its own actual browser lock when supported. One host/checkout reservation at a time, even across profiles. Do not disturb an existing player's saves or switch the user's board tab. Capture in the agreed profile/channel, save to uniquely named artifacts. Preserve partial/failed observations too. The claimant must stop the page/recorder before handback. Only that holder can release the exact active booking; archive and clearance proof require a fresh immutable report. `completed` means the capture ended with matched expected and actual manifest identity; it does **not** mean it passed motion, timing, history or cinema. `aborted` and `not-run` can record an unknown or mismatched build.

```sh
node tools/athens-field-slot.mjs release BOOKING_UUID HOLDER completed ACTUAL_SHA256 DATED_HANDOFF_REPORT "Capture stopped; archive and handback"
# If the run cannot be verified or did not occur:
node tools/athens-field-slot.mjs release BOOKING_UUID HOLDER aborted unknown DATED_HANDOFF_REPORT "Capture stopped; record the reason and partial archive"
node tools/athens.mjs note TASK HOLDER "Release UUID, actual build, result, next action and blockers"
```

5. Log a dated visual on the existing task with the supporting report; use the normal board `submit` and commission a different critic against its actual charter. The next owner needs a fresh affirmative clearance, not just a last-release event. Never share private saved-game data or publish excluded assets.

## Integrity and recovery

- `status` replays the journal, reports declared `uninitialized`, `booked` or `released` state and receipt discrepancies. `check` fails nonzero if the evidence is changed/missing, or if the journal does not validate. A changed previous receipt prevents subsequent bookings until reconciled, but the matching active holder can release with fresh proof to avoid stranding access. Paths must resolve inside this checkout, including symlinks; the journal cannot be its own evidence.
- Book/release replay rejects duplicate event IDs, reused capture channel, simultaneous booking, invalid build/time/schema, wrong holder/task/channel/booking on release, and `completed` with mismatched build. `append` serializes local writers with a directory mutex, checks receipts inside it and replaces the document atomically. No automatic release, expiry, lock removal, renewal, browser control, authentication or cross-checkout synchronization. Board ownership is checked when booking, but the two journals are **not** a single transactional lock. Reconfirm active ownership and resource clearance immediately before actual work.
- If the process dies while writing, preserve the journal and temporary file. Verify the writer is gone using an accessible mechanism before removing only the abandoned empty `field-slots.json.lock` directory; inspect and validate the history. If the journal itself is missing, stop; recover the recorded history, do not initialize a replacement over a missing reservation. If a holder is unreachable, do not impersonate them or assume an old slot is released. Escalate through the director and verify no capture is active; preserve the history and coordinate explicit recovery before the next run. This initial version intentionally has no forced-release command.
- Independent fixtures operate in temporary directories; the live ledger contains zero events and has no real clearance/booking. The generated visual is a conceptual state diagram based on the implementation and tests, not evidence of live capture. Do not count this support change toward a field or cinematic pass.

```sh
node --test test/athens-field-slot.test.mjs
node tools/athens-field-slot.mjs check
node tools/athens.mjs check
git diff --check
```

The owner fixture suite covers concurrent writer rejection, release mismatch, changed evidence, missing journal, symlink escapes, own-ledger evidence, state replay and no auto-expiry. Independent stewardship retest is required before this advisory CLI is adopted. The existing coverage blocker remains open, and no scene is accepted by this work.
