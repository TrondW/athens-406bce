# Painted Stoa rear passage · 21 December UTC

Director for agora-survey. See [phase and grade section](rear38.md), [before and after](visuals/rear38-section.png), [installed probe](evidence/rear38-installed.json) and [source delta](evidence/rear38-installed.patch).

For 406 keep a foot passage between the rough rear foundation and the mid-fifth-century rubble alignment. No rear room access is demonstrated. The later shop strip bounds the earlier gap from above at 1.35 m. Model wear of 1.16 m and physical gap of 1.455 m are different quantities. Retain the 105 mm overwidth and the assumed rubble junction as build issues. No historical grade, artificial gutter, roof outlet or safe western crossing is inferred from the modeled 0.791 m eastward fall or from the separate buried supply.

## Reservation correction

The previous guard excluded northern coordinates before checking the actual wall and footpath envelopes. Enlarging it globally removed two homes, changing thousands of terminal references. Instead, a secondary index protects both fitted rubble wall bounds and all 22.5 m of pedestrian route. The 0.84 m half-span follows the centre to rear plane, and 0.42 m caps protect a walker at the ends. The envelope is a planning exclusion only. It adds no visible surface or physical barrier, changes no historic measurement and does not resolve the separate west street exclusion.

Source 6654f7fb became 4a35d31a. At all 46 half-metre stations both walker and parcel queries now reserve space. Previously both failed at every station. Three lateral traces in each direction still have no contact across 5,406 static samples. This is distinct from the prior populated offset exceptions. Both home envelopes remain outside the exclusion. All 11 serialized placement, collision, planting and landing hashes match, including 10,416 landings. The [previous return](POIKILE-READER20.md) remains valid for the broader discarded proposal. No terrain, render, asset or visual change was made. This algorithmic check gives no new Chrome or scene verdict.

## Verification

- Compare node docs/coordination/evidence/rear38-identity.mjs to [pre-install data](evidence/rear38-live.json). The alternative and final installation both matched.
- Run node --test test/poikile-reservation.test.mjs. Use --import ./docs/coordination/evidence/rear38-archive.mjs before --test only to reconstruct the old file in memory and reproduce the first two failures.
- Run node docs/coordination/evidence/plan-reader-poikile.mjs on the installed code. All outputs except the source digest agree with the isolated trial. The prior trial preload is only for the former source.
