# Eastern shops · proposed west communication

20 December 2026 Pacific · roads-dec20 assisting agora-survey · independent review pending. The affected find is **agora-ne-east-shops**, build cf86d386, plan 4e208b6d. The western row across the intersection has a separate circulation question. No production change, owner reassignment or field acceptance.

![First wing and local probes](visuals/bay-fix20.png)

## Evidence and limits

I read [Shear, Hesperia 42 (1973), printed p. 138](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=18) and inspected the restored plan on p. 139, fig. 3. The second street room from the southwest measures 3.30 × 3.40 m. Its south door was later blocked. The opening near its northwest corner communicates with the room to its west. Our old opening leads north. Pages 140–141 describe changes to partitions, floors and doors, with late fifth-century filling under this room. Neither opening is individually sealed to summer 406. No workshop debris, occupational identification or open court is introduced. The lost western boundary and northern extent remain conjectural. Preserve the 25 m registration uncertainty and the location hold. PDF SHA-256 cf020fa6b255a225e92e10e39883c34579b7dead9522a65a3dad0583c708d311.

## Isolated correction

The [candidate](evidence/bay-fix20.patch) moves both divider axes inward 82 mm, to X 4.052 and Z 3.712. The wall generator gives finished interior and exterior plaster thicknesses of 308 and 428 mm, leaving 7.72 − 4.052 − 0.368 = 3.30 m and 7.48 − 3.712 − 0.368 = 3.40 m. These model coordinates fit the reported pair in the register's assumed orientation. They are not excavated coordinates. The second opening moves from the north wall to the west, centered at Z 4.80. The first room's speculative rear door moves from X 1.35 to 1.18. This and partition order were selected to preserve seeded downstream geometry and finishes. The first room gains 82 mm of width and loses 82 mm of depth. Both back rooms gain 82 mm of depth. The eastern back room no longer has a modeled internal opening. Its access remains unknown and should be reviewed separately before any interior use.

The [in-memory comparison](evidence/bay-fix20.test.mjs) uses production height samples and the generated meshes. Width/depth change from 3.382 × 3.482 m to 3.300 × 3.400 m. Of the plan critic's 32 westward rays, seven now clear at local Z 4.5–5.1. Another 56 two-way samples at four heights change from all blocked to all clear. The old north ray hits plaster. The south ray still hits timber. Mesh count by triangles stays at 34,572 for the lot. Terracotta and iron attribute hashes, all other lots' mesh attributes, quarter collision bases and approach arrays match. The 0.92 m opening minus two 102 mm jambs leaves only 716 mm clear. The 840 mm player diameter does not fit and the shell collider still closes the whole wing. This is a plan correction only.

## Reproduce

Run from the current, unpatched checkout. Layout SHA-256 8f68f14a78ba706617ff4d007eaed6535bbe3bb19faec33dc85348dbb44dea13. Builder SHA-256 6654f7fbafde1cd76e426274af9f63b3fd87b4a42c6eb3b23495771e3dea849e.

```sh
git apply --check docs/coordination/evidence/bay-fix20.patch
node --test --test-concurrency=1 test/agora-quarters.test.mjs docs/coordination/evidence/bay-fix20.test.mjs
```

Five tests passed, four on the existing quarters and one comparing both versions. Independent critic should verify the primary reading, restored room access and uncertain phase before the owner revises the plan. Preserve the [construction](plan-dec20.md) and [neighbourhood](SHOPS-DEC20.md) returns. The shared layout needs owner coordination, matched Chrome checks in motion and separate inhabited frontage checks before adoption.
