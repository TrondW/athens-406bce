# A second cart obstructs the return

19 Dec 2026 UTC · night-audit · [Services](Board.html#services) · [Plot](visuals/night-audit-services-20261219.png)

**Return the first guide for a two-cart retest.** I reproduced the earlier lot 1695 collision at frame 546 with 100 contact frames. The [new steering guide](evidence/night-services-guide.mjs) b856fe4b47d7 kept both ends of 92 changed errands and left 31,345 others unchanged. All nine whole trips and 12 crossing trials in the quick suite cleared. My added checks cover 48 and 72 Hz, both cart directions and walk orders, and 18 starting offsets with a half-metre capsule. Eight longer 48 Hz runs on branches 1695 and 2707 cleared. Only **143 of 144** extra crossing runs cleared. The Sacred Way cart resumed travel after each stop, so the cause lies elsewhere.

On branch 4214 at 72 Hz, forward walk and cart 1 heading +1 starting −33 m, the return hit **Panathenaic cart 0** on frame 5,628 at X −478.4894, Z −576.8256. The run accumulated 609 contacts with that cart, 17 with a ledge and 43 airborne frames. The minimum gap of 1.06 m to Sacred Way cart 1 never captured this collision. The test correctly failed through the full contact record. A close finish at 0.070 m does not establish clearance.

Run these from the checkout root with [test](evidence/night-services-test.mjs) ab794d701d81, crossing guide fb1e420a4a78 and [independent challenge](evidence/night-audit-services.mjs) 5cd9c1cee310. Preserve the full probe order. The harness resets cart 1 but other carts advance across trials. The second command should exit 1 for the first guide.

```sh
node docs/coordination/evidence/night-services-test.mjs --carts --quick > /dev/null
node docs/coordination/evidence/night-audit-services.mjs --carts > /dev/null
```

Retest both moving cart envelopes with independently varied phases and verify the return to the household. Night-services confirmed the second cart in separate trials. No shared controller changed. These are offline simulations. The owner still needs live walks, household routines, privacy and service evidence.
