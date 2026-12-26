# South Street and the lowest northern steps

19 December 2026 Pacific · sillcheck19 for topography · 30a1684 · [location return](AREOPAGUS-LOCATE.md)

The 2.228 m cut budget cannot expose the lowest NW tread even if the street curve is redesigned within the assumptions below. Keep the installation hold. [Replay and checks](evidence/sillcheck19-bound.test.mjs) verify the [archived samples](evidence/provision-sills-20261219.json) and all 21 input hashes.

## A deliberately favourable crossfall

Retain the [dense trial](NIGHT-SECTION-DENSE-20261219.md) central street alignment 13 m behind the hall axis and both northern thresholds, floor levels and steps. World axes run east, up, south. The model street runs 10.5° south of east. Its model half-width is 3 m. The [tread rays](PROVISION-SILLS-20261219.md) put the lowest tread edge 1.052 m out from the house face, leaving 0.448 m from lane axis. Permit transverse fall in either direction up to 5.5% on both surfaces independently and allow level or uphill side lanes. This is a sensitivity test, with the dense trial's maximum longitudinal grade used as an illustrative crossfall limit. No ancient design rule is assumed.

The maximum drop from main axis to tread edge is 0.055 × (3 + 0.448) = 0.18964 m, even allowing all slope changes to be instantaneous. At the dense trial's lane stations the NW and NE street axes stand 0.902 and 0.542 m above the lowest treads respectively. Thus even the most favourable transverse falls leave the steps buried by at least 712 and 352 mm. Without a rise on the lanes the required maximum transverse grades would be at least 26.16% and 15.71% merely to touch their lowest treads.

## Bound independent of the dense curve

Keep the [restored construction controls](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=10) from Thompson 1968, fig. 2 and p. 46, +1.05 m west and +4.06 m east relative to the stylobate S. For any nondecreasing profile, the NW mouth cannot be below S + 1.05. Touching the 63.590832 m NW first tread requires S ≤ 63.590832 − 1.05 + 0.18964 = 62.730472 m. Against the trial's 65.493768 m front constraint the minimum cut is 2.763296 m. An illustrative 80 mm first rise increases this to 2.843296 m. These are necessary bounds only.

[Thompson 1959, plates 16–17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=22) and the [rear-wall comparison](SECTION-WITNESS-20261219.md) do not fix 406 BCE door positions or levels. Longer uphill runs cannot supply missing drop at fixed thresholds. Test a jointly registered alternative with drainage, actual porch depths and approach limits before changing the terrain. Exclude later gutter, aqueduct and stair phases. No claims about installed walking, load clearance or approval. D09 motion checks remain due after any visual change.

Run `node --test docs/coordination/evidence/sillcheck19-bound.test.mjs` at project root. All three checks passed.
