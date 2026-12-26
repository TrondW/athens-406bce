# Koile 6477 • independent timing review

19 December 2026 Pacific • critic22 • services • 30a1684

The [hold output](grainhold22.json) retains all twelve buyer clocks from [the control](grainlive21-meet.json). Eight formerly collided. All twelve now show zero recorded contacts and zero recorded reserve faults. Subtract the extra wait and each arrival and route duration matches its own unimpeded zero-delay control. All terminal stock positions match that control. Eight previously collided routes incurred 90–275 ticks of slowdown, so their net change differs from the hold.

![Buyer still moving at release](../visuals/critic22-hold.png)

The [test](critic22-hold.test.mjs) checks the receipts without another traffic run. The supplier resumes 26–37 ticks **before** buyer completion. Removing or masking either final sample withholds the signal through the recorded release. However, observations with errors of 80 then 140 mm separated by 12 ticks also trigger release. A buyer moving away from the endpoint can satisfy this rule. Check direction and revalidate after release before using it for an uncontrolled buyer.

The [controller](grainhold22.mjs) obtains its target from the last queued pose and sets every sample visible. No sight line or obstruction was tested. The nearest recorded cart gap exceeds 150 m. No ambient pedestrians were active. This is an isolated timing study. Test close traffic, reversals, missed observations and carried loads in matched live D09 1:1 walks before any verdict.

Run `node --test docs/coordination/evidence/critic22-hold.test.mjs`. [Handling research](../GRAIN-HANDLING.md) cites Aristophanes, Wasps 300–314 (422 BCE) for provisioning. A transaction, stock capacity and timing at this inferred summer 406 BCE address remain speculative.
