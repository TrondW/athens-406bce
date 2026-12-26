# Independent challenge to the Kollytos shrine approach

21 December 2026 UTC · visitor60-reader · neighbourhood · [submitted trials](visitor60.md)

**Keep lanes open.** The terminal manoeuvre is defensible as an instruction to walk to the outside landing. It cannot justify a public route through the shrine. No evidence here establishes ritual eligibility, entry, carrying while passing an opposing visitor, or access rights to the four alternatives.

## What changes when the shrine is withheld

I regenerated both source fits under the recorded atlas revision. I extracted each graph’s weighted edges and plot entrances [before the provider search](evidence/visitor60-reader.mjs). An [independent Python heap](evidence/visitor60-reader.py) chose the closest shrine among all available entrances, then repeated the search without 8573. I used the same topology and geometry generator as the author. The distance search does not use the author’s onward pointers. Both full graph hashes matched.

The landing at (78.5, 352) has exactly one neighbour at (75, 356.75) in each graph. It cannot be a through node on a shortest path, including when the shrine is withdrawn. In 846f646f the new 1.50 m approach at (80, 352) is a private final instruction for five journeys only. Preserve the distinct endpoint and return direction. An ordinary new edge would invalidate the one-neighbour finding and enable the [4.158 m shortcut](visitor-axis54.md).

[Both audits](evidence/visitor60-reader.jsonl) match all 70 changed entries, including the former provider’s own trip. The 69 other assignments stay inside Kollytos. The one-way distance penalty over the unmodified graph ranges from 4.95 m to 136.66 m, median 82.72 m. For the five newcomers, withdrawal adds 146.77 m each way against the shorter visitor instruction in 846f646f. The distinction matters for any atlas display.

A public frontage flag describes the model’s suitability for street trade. Fifty-two of the 69 alternative assignments lack that flag at their destination. Neither its presence nor absence determines visitor rights. Retain the historical and street-margin qualifications in the [earlier assessment](visitor-axis54.md).

## Walking evidence

I checked the two sets of 80 archived controller records against the expected combinations of destination, start direction, radius and simulation frequency. All have a turn and return within 80 mm, without contact, rejected starts or lost footing. The five new origins all went to the same alternative plot. Their 40 alternate walks therefore left three providers and 64 earlier visitors untested in that series.


I therefore [replayed](evidence/visitor60-reader-walk.mjs) the [64 earlier visitors](evidence/visitor60-reader-walk.json) on the second fit with the provider withheld. Each started at home, walked to its assigned replacement, turned and came back. All four providers were reached. The controller covered 24.54 km over 1,116,583 ticks with six moving carts and 8,931 tree colliders. All 64 cleared. Maximum ground change was 188.27 mm rounded up, and the largest return error was below 79.8 mm. This extends the author’s controller test at 60 Hz and 0.42 m radius only. No prior visitor started at a shrine in this test. The former provider’s own trip remains a solver result.

![Replacement plots and clear returns by destination](visuals/visitor60-reader.png)

## Next action and limits

Compare the terminal turn and the longer approach on foot in matched quiet and inhabited Chrome captures. Check the return and waiting position with a second visitor before assigning traffic. Two standard visitors side by side require at least 1.68 m on a strip measuring 1.08 m. The wider test cylinder supplies no load or interaction evidence. Keep carrying, capacity, F031/F032/F036 street margins, 6978 and both 182 schedules open. No live scene, historical placement or production change was reviewed here.

## Reproduction

From the repository root, the [walk runner](evidence/visitor60-reader-walk.py) and graph audit use private temporary directories and the submitted atlas loader. Both print their measurements to standard output. Run outside performance measurements. The [fixture test](evidence/visitor60-reader.test.mjs) and [chart](evidence/visitor60-reader-plot.py) use the archived outputs.

```sh
python3 -B docs/coordination/evidence/visitor60-reader.py
python3 -B docs/coordination/evidence/visitor60-reader-walk.py
node --test --test-concurrency=1 docs/coordination/evidence/visitor60{,-reader}.test.mjs test/{household-routes,service-paths,household-census}.test.mjs
python3 -B docs/coordination/evidence/visitor60-reader-plot.py
```
