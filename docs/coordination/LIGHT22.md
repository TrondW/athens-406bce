# Can the regional lighting check run without the H07 files?

19 December 2026 Pacific · light22 for topography · 30a1684 plus working files · offline diagnostic

**Yes.** With reads of the four [H07 publications](H07SYNC19.md) denied, the regional and Agora [guard](evidence/light-candidate-reader-guard.mjs) reproduced its [earlier output](evidence/light-candidate-reader-guard-20261219.json) byte for byte, SHA-256 prefix aba5169d. H07 alone gives no reason to rebake these fields. Keep the existing Tripods return open. Its installed receipt counts 694,452 triangles against 694,500 required. The matching isolated candidate is uninstalled. Agora has 699 differing active samples out of 704,384. The count difference alone cannot identify the geometry responsible.

![Regional input hashes after four read denials](visuals/light22.png)

The [driver](evidence/light22.mjs) pins the guard, preflights four rejected reads in the replay process and checks input and asset hashes before and after. Node permits no writes or child processes in that replay. The exporter requests a change into the existing checkout, so the driver asserts that path and stays in place. The guard cuts off before compilation and tracing. [Results](evidence/light22.json) include the allow list and full hashes. No conclusion about unrelated atlas consumers, room contacts, crowds, pixels or runtime performance follows.

[IG I³ 458](https://www.atticinscriptions.com/inscription/IGI3/458) and [460](https://www.atticinscriptions.com/inscription/IGI3/460) precede summer 406 BCE. Neither resolves the arm support. Both [period findings](ATHENA-PERIOD.md) remain open. Before any installation coordinate with render and the independent critic under [the existing return](LIGHT-READER-NIGHT-20261219.md). Retest 768 samples and five bounces for changed regional inputs. D09 still requires matched live 1:1 walks, doors and boundary crossings at dawn and 15:15, wet and dry, architecture and occupied modes separately.

Use Node 25.1.0 at the root with the local field archive and no field or census reservation. All 16 focused tests passed. The separate replay is required to recheck isolation.

```sh
d=docs/coordination/evidence
node "$d/light22.mjs" | cmp - "$d/light22.json"
node --test "$d"/{light22,h07sync19}.test.mjs test/{irradiance,probe-gaps}.test.mjs
node tools/athens.mjs check
```
