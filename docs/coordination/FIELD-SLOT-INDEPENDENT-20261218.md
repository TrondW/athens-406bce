# Independent field-slot technical retest — 18 December 2026

20:28 UTC · **slot-reader** · R-0039 · commissioned by datum under the stewardship charter, scoped to the optional [field-slot CLI](FIELD-SLOT-CLI-20261218.md) and [public handback audit](FIELD-SLOT-AUDIT-20261218.md). I did not author or modify the owner's implementation, tests, journal, reports or capture tools. Read the shared instructions, historical bible and current coverage brief before review. **Bounded technical pass recommendation for the revised opt-in CLI and dated audit; no overall task pass, no reservation and no field/cinema approval.** Coverage is still blocked under datum and the other owners remain on their tasks.

![Independent fixture checks, original diagnostic diagram](visuals/field-slot-reader-20261218.png)

## Findings and independent retest

The first source inspection at `a00041db…` found three gaps and notified the actual owner before the retest: matching a completed capture to the expected build, refusing a new booking after a damaged clearance/handback receipt, and treating an absent authoritative journal as an error rather than initialization. The owner corrected these. The first full CLI fixture run on `1e2d194f…` then passed 17/18 but found a directly reproducible failure: a symlink to the launcher returned success with no JSON and no action because the URL guard compared the real module path with a lexical argument path. Returned this to the owner, who canonicalized the launch argument and added the regression. The final independent run on `4f18859c…` passes all 18 cases; the owner's 14 tests also pass.

| Independent case | Revised result |
| --- | --- |
| Exact holder and booking ID, plus unique channel | Wrong holder/ID and reused channels rejected; exact handback accepted. |
| Completed capture with mismatched source/asset manifest SHA | Rejected; explicit `aborted` handback permitted with differing actual SHA. |
| Previously hashed handback edited | `check` returns nonzero; subsequent `book` rejected. |
| Active booking proof deleted | Exact holder can hand back as aborted; later booking still denied pending reconciliation. |
| Missing live-style initialized ledger | Both `status` and `book` denied in fixture; no silent recreation. |
| Symlinked CLI launch | Valid initialized `status` emitted, not silent exit. |
| Malformed JSON, external receipt symlink, self-referencing journal | Rejected; malformed input preserved. |
| Separate board owner, task, and profile | No overlap: only one active booking across channels and profiles. Mock board non-owner and accepted owner denied. |
| Existing writer lock; two independent real fixture CLI processes | Lock not stolen; exactly one successful booking, one event in the journal. |

The [independent probe](evidence/field-slot-reader-20261218.mjs) copies the exact implementation into disposable temporary roots, creates an explicit empty journal, and invokes actual CLI child processes. Each fixture stubs only the board `show` command with controlled tasks, owner, reviewer and state; it does not alter the real board or use the real booking/release commands. It verifies persisted events as well as exit status. The final [JSON result](evidence/field-slot-reader-20261218.json) records every case. The actual ledger was inspected only via `status`/`check` and SHA: zero events, `uninitialized`, no discrepancies. This is distinctly **not** a verified host release or exclusive booking. No active session was restarted.

The owner's usage and recovery documentation correctly states that the board and field journals are not one transaction, a same-origin browser lock cannot coordinate different profiles or guarantee idle host, a channel name does not isolate CPU/GPU, and a `completed` capture only means matched declared manifest identity—not acceptable content. I inspected the actual board transition code: `note` permits the current owner or assigned critic, as the documentation describes. `show` ownership is checked immediately before booking, not continuously authenticated during capture; a handoff must reconfirm owner and host availability. The tool hashes supplied receipts, not the browser's rendered revision or the clearance conversation's authenticity. The temporary board fixture validates CLI enforcement, not authentication of people. Real participants must explicitly adopt this local declaration. Missing proof/history or an abandoned writer requires documented manual recovery; no forced release or age expiry. No critical residual static defect in this bounded scope.

## Public handback audit independently reproduced

The separate slot-auditor report identifies the actual old marker release in topography's 16:21:45.450 UTC note and repeats at 16:23 and 16:27. I reran its anchoring script and matched the exact 13-note SHA-256 `1f6d63609de8a8b8ec71d549f8c30f44315e6e39a543f8d6880e1b4d2723ccfc` through 20:21:50.963 UTC. Verified all 12 task records, including five P0 field projects and the unclaimed first cinema scene, in its dated snapshot. Later limited desk work and old blocker language do not prove renewed Chrome ownership, actual browser availability, idle host or private receipt. The proposed A–G field packet order is advisory only; retain prior current-owner/critic requirements, separately validate each gate and prioritize confirmed cold timing only on a quiet host. Each real capture needs affirmative clearance and matching source/asset/receiver manifest, distinct mode and own independent approval. In particular, today's empty declaration cannot be treated as available or as a verified release.

## Evidence fingerprints and reproduction

```
4f18859c0ebe04098bd137e41e834d73f3fd39ffd47584fa5ecbd9cf23ec6a3a  tools/athens-field-slot.mjs
02bcc2823117b09f3b3968da3b7dbb0c12274bae0b89ecf231f53ea9f927248d  test/athens-field-slot.test.mjs
6949634eed451b203fa79feeff4135084ea3c25613752545a257dd630938e327  docs/coordination/field-slots.json
ae4d564d153ed4f557284c36c04e3edebd12850e6ce83837927bdfccd88c48a1  docs/coordination/FIELD-SLOT-CLI-20261218.md
```

From repository root, preserve the dated outputs; create new temporary filenames on reproduction:

```sh
node --test test/athens-field-slot.test.mjs
node docs/coordination/evidence/field-slot-reader-20261218.mjs >/tmp/field-slot-independent-new.json
cmp /tmp/field-slot-independent-new.json docs/coordination/evidence/field-slot-reader-20261218.json
node docs/coordination/evidence/field-slot-audit-20261218.mjs >/tmp/field-slot-audit-independent-new.json
# Compare receiptHash (dated anchored notes), not later live task state.
node tools/athens-field-slot.mjs check
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
python3 docs/coordination/evidence/field-slot-reader-plot-20261218.py /tmp/field-slot-independent-new.png
```

Actual site history, rendered geometry, browser movement, camera, weather, audio, performance, assets and cinematic quality were not inspected. Those blockers remain as stated in the task journals. This desk review creates no new board task or overall `pass`; it supplies the independent scoped technical review for the owner to include in the blocked coverage handoff. No production release or automatic reservation is authorized by this report.
