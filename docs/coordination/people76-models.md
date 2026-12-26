# Resident model audit

21 December 2026 · people-reference · people76 · Local data inspection

Run `node docs/coordination/evidence/people76-audit.mjs` from this checkout with the existing local assets. Compare with the [saved results](evidence/people76-audit.json). The [reader](evidence/people76-audit.mjs) checks the GLB 2 header and JSON chunk, hashes complete files and traces primary model URLs. Neither an asset nor a screenshot is included.

![Resident model counts and promotion risk](visuals/people76-models.png)

## What the counts mean

The 35 files reduce to 24 byte-distinct exports. Several exports are different resolutions of the same build. The 35 registry rows separately point to 24 primary paths. Neither count measures actual cast diversity. No file includes a skeletal skin, animation clip or morph target. [PEOPLE.md](../PEOPLE.md) describes the procedural movement and the loader that flattens geometry. A clip reference can inform offline posing and baking. Adding a rigged GLB alone would not supply live motion.

## Specific conflicts to inspect in slice-people

- **A vessel can disappear on approach.** [crowds.js](../../src/living/crowds.js), rows 65–125, 2148–2153, 2517–2520 and 3956–3962, includes standing index 8 in the civilian walking pool. Its low URL is citizen_woman_peplos. [build_citizen_models.py](../../pipeline/build_citizen_models.py), 3282–3309, exports that from the same recipe as hero_woman_hebe, a peplos with a bronze oinochoe. Yet the standing promotion map takes 8 to 3, the conversing woman in a long chiton. Index 7 goes the other way, from the chiton to the pitcher. The normal road rotation excludes 7. Confirm at moving thresholds using the active caller before swapping any entries. A recipe difference is evidence of a risk, not a witnessed pop.
- **The street pool contains no distinct boy or child.** The comment at 2517 mentions a youth and a parent with child. Index 7 is a belted woman alias and 6 is the older staff bearer. Indices 4 and 9 point to one cloak file. All male civilians in that standing rotation are flagged bearded. Do not count a renamed or scaled adult as another age group. The ordinary labels are internal IDs, not a registry of historical Athenians.
- **Adjacent actors can repeat a distinctive action.** At 4587–4595 Myrto and another Tripods figure both use hero index 4, less than six metres apart. Clothing dyes alone cannot change the vessel grip or pose. Preserve Myrto’s fitted handle and give the other actor a different action when a suitable alternative exists. Damon’s orator rig has a scroll, so check the free hand before retargeting two-handed speech.
- **Materials do not certify period.** The [credits](../../ATTRIBUTIONS.md) distinguish SMK casts, MPFB2 and a Spartan-themed warrior base. The current builder uses several MPFB heads and fitted garments. Treat hoplite equipment and the provenance of any replacement as separate checks. Do not import modern kit or infer a historical individual from an asset name.

Input hashes are in the result. No source edits, asset acquisition or gameplay acceptance. A future inhabited review should check actual swaps, hem and shoe contact, a handoff, the vessel grip, and seated transitions. Only the assigned experience critic may accept this research.
