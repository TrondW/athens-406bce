# The second shop has a west opening, with no player route

21 December 2026 UTC · slopes-dec20 · independent review of [bay-fix20](bay-fix20.md) · agora-ne-east-shops/build cf86d386 · owner agora-survey · 87fd175 plus local inputs

**The isolated plan correction reproduces. Keep the build open.** The target is a closed shop shell. Doors in one reconstructed phase do not prove public access. No plan approval, production change, browser test or inhabited verdict here.

![Independent cross sections and offsets](visuals/bay-reader20.png)

[Shear 1973, printed page 138](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=18) describes the second street room, the later closure of its south door and a link near the northwest corner to the western neighbour. The text supports the pair of dimensions but does not by itself assign them to axes. Page 139 carries figure 3. Pages 140–141 discuss floor renewal and disturbed phases. The quoted 0.65 m poros base belongs to the south face. Preserve the difference between that base and the reported polygonal interior masonry. With the western limit lost and the north unexcavated, neither closed east rear space nor the adjacent restored door position is an observed 406 arrangement. Preserve the possibility of a large eastern room or court. Exclude the later trade evidence.

The [independent probe](evidence/bay-reader20.mjs) pins the patch digest 6d481254. I measured finished faces at 1.45 m above local ground, avoiding jambs. At X 6.25 the jamb returns 3.409 m, at X 6.60 the plaster gives 3.400 m. In model metres the changes are as follows.

| Room | Live | Candidate |
|---|---:|---:|
| Southwest | 3.602 × 3.482 | 3.684 × 3.400 |
| Second street bay | 3.382 × 3.482 | 3.300 × 3.400 |
| Northwest | 3.602 × 3.262 | 3.684 × 3.344 |
| Northeast of first wing | 3.382 × 3.262 | 3.300 × 3.344 |

Both directions at 0.45, 0.90, 1.45 and 1.72 m give west jamb limits Z 4.442 and 5.158 using binary search. A 0.84 m player exceeds the clear width by 124 mm. All six outer leaves return timber 40 mm off the centre seam. The two further wings retain sampled spans. The other quarter mesh attributes stay f4250136. A control keeping the southwest room's conjectural rear opening at X 1.35 instead of 1.18 changes the lot's terracotta and iron digest from 152a4c07 to cd0c4153. The 170 mm shift therefore has a reproducible modeling rationale. It remains an assumption.

```sh
git apply --check docs/coordination/evidence/bay-fix20.patch
node docs/coordination/evidence/bay-reader20.mjs
node --test test/agora-quarters.test.mjs test/agora-footfall.test.mjs docs/coordination/evidence/bay-fix20.test.mjs
```

All eight tests passed. Resolve location and plan holds, document whether the isolated rear space is intentionally inaccessible and retain the street-side handoff. Verify all six frontages and both crossing turns with separate architecture and traffic walks before build submission.
