# Retest the pottery turn beside the Sacred Gate

20 December 2026 Pacific · east-survey continuation by /root/east · director operates the browser · [independent return](bed-reader36.md)

**Keep the original turn.** The [recorder](evidence/buyer36.html) follows the original station 14 to offset 5.48 m and then tests station 15.15 to offset 5.23 m. Both begin at the street centre, turn at the same conjectural stall and return without respawning. No pace or player radius change. The original receipts remain in [roadbed36](evidence/roadbed36/). The guard and pottery placement remain inferred model choices.

![Guard reference at each planned turn](visuals/buyer36.png)

At ≤20 mm intervals on the two ideal paths the 0.42 m disc clears modeled pottery obstacles by 0.175 and 0.425 m. Neither path touches a modeled grave plot. The original target comes within 0.381 m of the fixed guard post. The second is 1.283 m away. The 0.45 m threshold acts on the actual eye after guard reaction. These planned distances cannot establish separation in motion.

The [local server](evidence/buyer36-serve.mjs) intercepts only the served crowd module to record post-reaction coordinates, yaw, submitted transform or near-eye suppression, promotion, camera and player pose, and nearby walkers on their actual updates. It never forces crowd refresh. The trace also includes per-frame player, camera and cart positions, timing, errors and source hashes including gl-water. Hide state records the near-eye branch. It cannot establish final pixel visibility. Server and client syntax and loopback GET passed. Ten Sacred Way and plot tests passed.

## Field procedure

From repository root run the first command. Keep the printed local URL open in the foreground through “Inhabited · Walk saved”. Watch the turn, guard, light and nearby traffic and record the console. Keep the four JSON and eight JPEG files from the printed directory, then stop the server and remove that temporary directory. Run the second command on the retained directory. Omit its argument for the two planned path checks. If the guard snaps back or hides, retain the failure and return to the crowd owner. The offset alone does not settle the original approach.

```sh
node docs/coordination/evidence/buyer36-serve.mjs
node docs/coordination/evidence/buyer36-verify.mjs docs/coordination/evidence/buyer36
```
