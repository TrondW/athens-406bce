# Western gates · guard installation recheck

20 December 2026 Pacific · independent survey critic west-reader36. **Reopened for new evidence.** The installation changes one of the 45 [earlier inputs](evidence/west36.sha256). A fresh owner submission must show installed hashes and movement evidence. Preserve the original files as historical evidence.

## Preinstallation challenge

I compared the [exact candidate](evidence/guard36.patch) with the original crowd module using the standard and full neighbourhood floor, with and without moving carts. [All 28 returns](evidence/west-reader36-guard.jsonl) agree with the archived logs at their printed precision. Every paired SHA-256 over full-precision X, Z, feet, collision response and camera position matches across all 66,816 simulated ticks. Each layout has a further 24,150 static probes along the earlier quiet and populated WebGL paths. Their floor and collision records match exactly, with zero hits. These checks cover the controller and static clearance. They cannot test rendered crowds or frame pacing.

The closest pass is the Sacred Way. Player radius 0.42 m leaves 5.045 m to the nearest inset pottery obstacle and 4.680 m to the nearest projected guy rope. Distance to the new guard post is 5.599 m, leaving 4.629 m after a conservative 0.55 m post allowance and player radius. The centre remains outside the 3.6 m reaction radius on that route. This geometric allowance does not bound every animated shield or pose. In the static WebGL path samples the smallest corresponding margins are 13.240, 12.687 and 14.518 m. The buyer’s turn and supplier approach require [their own evaluation](guard36.md), including the recorded counter contact at 15 Hz.

[The reader](evidence/west-reader36-guard.mjs) pins the old and new crowds hashes and reconstructs the opposite source exactly in memory. The 44 remaining files match the original manifest. [Four additional hashes](evidence/west-reader36-guard.sha256) pin the guard diff, Sacred Way, market obstacles and guy ropes. 46 trial tests passed. The independent route comparison finished before installation. The subsequent on-disk digest changed to 26d5343e. A reverse reconstruction from that installed file also passed the old static trace check before the traffic slot transferred to east. No production changes or Chrome runs by this reader.

## Reproduction

Use an available offline traffic slot. The [comparison](evidence/west-reader36-guard.py) checks both sets of archived full-precision digests and draws the chart. On an installed tree, the installed field changes in fresh output. Compare desired hashes and results.

```sh
shasum -a 256 -c docs/coordination/evidence/west-reader36-guard.sha256
for revision in --trial --base
do
  for mode in full standard
  do
    node docs/coordination/evidence/west-reader36-guard.mjs "$mode" "$revision"
    node docs/coordination/evidence/west-reader36-guard.mjs "$mode" "$revision" --carts
  done
  node docs/coordination/evidence/west-reader36-guard.mjs live "$revision"
done
python3 docs/coordination/evidence/west-reader36-guard.py
```

Retain the [previous limits](west-reader36.md) on 406 BCE dating, stream stage, submerged inspection, Z2 position, registration uncertainty and performance. This is a preflight and reopening record. Acceptance awaits an independent review of fresh owner evidence.
