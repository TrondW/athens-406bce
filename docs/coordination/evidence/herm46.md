# Melite roadside herm · 21 Dec 2026

Roads for topography, services companion to herm41. The in-memory helper melite46(files) in herm46.mjs extends the four proposed files from herm41.py --json. A single placement at (−514.2, −128.4), yaw 0.85 radians and scale 0.96 supplies both the mesh and collider. The 1.65 m citizen buffer is unchanged. The former 0.693 m radius walking cylinder becomes a rotated square of half width 0.2888 m using the stone base plus 20 mm. Its lower limit drops by 0.50 m to protect the buried foot. Camera pass-through and upper limit are unchanged.

The 672 plinth and shaft vertices, 882 wreath vertices and 3,202 streamed head vertices are unchanged in the paired trials. Maximum absolute local extents were 0.268813 and 0.268805 m. Vertical bounds of 76.687–79.276 m sit inside the effective support interval of 76.420–79.900 m after both vertical allowances. The four faces and corners pass inward and outward checks at both 0.42 m and 0.50 m radii.

Of 30,556 assigned pedestrian plans in the current atlas, 69 entered the two-metre neighbourhood. All 69 centre lines encroach on the legacy circle plus walking radius. Every line clears the replacement box even when bounded by a larger circle of radius 0.408425 m and allowing 0.50 m for a carrier. Minimum conservative margin is 199.22 mm at queue row 282. This is a segment projection check rather than a walkthrough.

The service42 continuous trial recorded five marker contacts each on rows 44 and 127. The isolated paired experiment used six carts starting afresh at row 44 and advancing only during the two walks. It recorded two and five marker contacts in the control and zero and zero after the change. The minimum measured walking clearance was 325.32 mm. Row 127 cleared. Both restarted runs stopped on row 44 at ox-cart 4 near (−596.28, −93.51), away from the herm. This difference from service42 requires continuous traffic replay. No live visual or scene acceptance is claimed.

```
node --max-old-space-size=8192 docs/coordination/evidence/herm46-run.mjs --control
node --max-old-space-size=8192 docs/coordination/evidence/herm46-run.mjs
node docs/coordination/evidence/herm46-lines.mjs
node --test docs/coordination/evidence/herm46.test.mjs
```

The archived JSON files retain both source hashes and original measurements. Forty combined tests passed for herm41, herm46, koile43, doorway-herm, peripatos-herm, household-census, koile-6978, koile-load and southern-roads. The services owner coordinates integration, matched live walks, and independent neighbourhood review.
