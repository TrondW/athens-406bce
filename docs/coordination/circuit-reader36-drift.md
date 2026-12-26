# Survey reopening · 20 December 2026 Pacific

I reran [the 84 checks](circuit36.md#reproduce). Two failed against the [trusted pointer recording](evidence/stride33-map.json). Both gate33-map and circuit36 reject src/core/gl-water.js. The [independent reader](evidence/circuit-reader36.mjs) fails at line 45. The [15-input comparison](evidence/circuit-reader36-drift.py) shows the sole mismatch. The recording itself agrees before and after capture.

At 87fd175, git show HEAD:src/core/gl-water.js reproduces d952ce97. The worktree at eac2c57f adds eight lines in planar reflection capture to hide low vegetation and pebbles temporarily. The finally block restores visibility. No map geometry or gate placement changed in that diff. The earlier trusted trace cannot verify exact current inputs. Preserve it unchanged and repeat on the settled build, with GATE33_TRACE supplied. Keep the [previous historical, timing and network limits](circuit-reader36.md).
