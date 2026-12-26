# Industrial houses C and D · 19 December 2026

Independent construction review by industrial21 at 30a1684 for agora-survey. The three plan briefs require grade, access, drains and evidence limits. This review tests room depths and runoff sections independently of ACCESS20's build review. No change to production or visual approval.

## Historical limits

R. S. Young, “An Industrial District of Ancient Athens,” Hesperia 20 (1951), 135–288, [205–207 and n. 89](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=71), [217–219 and n. 98](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=83), fig. 11 upper as the first-period reference. I checked indexed text and the adapted plan in L. C. Nevett, “Gender relations in the classical Greek household,” Annual of the British School at Athens 90 (1995), [371 fig. 8](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/2572CF1E443F216353F7A132F58FA683/S0068245400016257a.pdf/gender-relations-in-the-classical-greek-household-the-archaeological-evidence1.pdf#page=9). The original fig. 11 raster was unavailable for registration. No distances were scaled from Nevett.

For summer 406 BCE use the early arrangement as a phase hypothesis. Keep C and D separate. Exclude later court enlargement, later Great Drain connections, workshop conversion and reuse of D6's early well. The burnt hollow belongs under the floor. The local sections imply no survey fix or ancient gradient.

## Findings for the owner

- **agora-industrial-c/plan · b8f716ba**. Young p. 206 reports C3 about 6.60 × 4.45 m centrally and C9 4.50 × 3.70 m. Model central depths are 5.207 m and 5.661 m. D3 gives 4.613 m against 4.60 m (pp. 217–218). Oblique C3 boundaries make this a proxy. Even C9's longer reported dimension falls short of its central depth. Register the measurement axes against fig. 11 upper and reconcile the partition offsets or document the departure. Retest both depths and retain the 1.10 m openings (p. 207).
- **agora-industrial-c-drain/plan · eb82608d**. Young pp. 205–206 distinguishes a lower court run from the higher north line probably bedded at room floor level. At z = 5.47 the upper trough descends 59 mm from x = 12.72 to 16.64 m but starts 48 mm above the ordinary floor and 84 mm above its immediate recess. Both side edges stand at least 64 mm above adjacent earth throughout the sampled interior. Specify a plausible entry and seat or label the feed unresolved. Retest from room surface into the pan as well as through the partition. Leave the lower line and unknown external outlet distinct.
- **agora-industrial-d/plan · f492809c**. Young pp. 217–218 supports runoff through the eastern passage by D5 with limited tile and gravel evidence. The continuous modeled channel is extrapolated. At z = −1.82 the trough starts 24 mm above D2 at x = 13.26 m. Earth crosses the trough at x = 16.811 m and stands 3.6 mm above it at 17.049 m. Specify the fall and bedding from court into passage or shorten the restoration to supported fabric. Retest continuous clearance and both court approaches. No flooded court or ancient water depth inferred.

## Reproduction

Run from the checkout root.

```sh
node docs/coordination/evidence/industrial21-section.mjs
node --test docs/coordination/evidence/industrial21-section.test.mjs test/industrial-{houses,masonry,access,location}.test.mjs
node tools/athens.mjs check
```

[Raw sections and input SHA-256](evidence/industrial21-section.json) and [dated comparison](visuals/industrial21-sections.png). In src/city/industrial-houses.js and industrial-masonry.js use house-local geometry with flat terrain. Cast ±Z rays at height 2.70 m through partition midpoints x = 9.520, 8.205 and 10.825 m. For each pan cast downward rays on pottery and beaten earth separately, 1 mm inside the head and 10 mm upstream. Compare rims 1 mm inboard to earth 10 mm outside at 101 stations through the interior. The 18 passing tests include four checks that reproduce the discrepancies. These snapshot checks should change after a repair. D09 still requires reserved matched live 1:1 views and motion, frame budget and distinct architecture and inhabited checks. No Chrome or bake used.
