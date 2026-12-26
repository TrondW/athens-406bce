# H07 register and review server handoff

19 December 2026 Pacific · topography with independent reader h07reader · 30a1684 plus working files

[Parthenon record](../scene-reviews/parthenon.json) 42baa025 → 7b61456a. Only the first observation and findings 6 and 7 changed relative to the shared working file. [Locality’s period review](ATHENA-PERIOD.md) and [the source checklist](HELIUM-ATHENA-H07-DOSSIER-20261219.md) now reach the register. The critic caught the attribution of the Olynthos date and a stale atlas. Both were corrected.

[IG I³ 458](https://www.atticinscriptions.com/inscription/IGI3/458) and [460](https://www.atticinscriptions.com/inscription/IGI3/460) predate summer 406 BCE. They cannot settle the arm support. [Camp 1996, pp. 241–242, n. 17, pl. 70](https://www.ascsa.edu.gr/uploads/media/hesperia/148377.pdf#page=11) reports the excavator’s date for the comparison plaque. [Williams 1977, n. 3](https://www.cambridge.org/core/journals/anatolian-studies/article/abs/an-athena-parthenos-from-cilicia/18373B03B5111113B7F0688125767ACC) groups it differently. The modern plaster identifier conflict and reconstructed join remain explicit. Both H07 findings stay open.

The standard history build changed register f1c1e891 → d8deb869, GIS 59a13d89 → cbddef23 and atlas 594c54ad → 6062d71c. Compare citations by URL within each snapshot. The independent reader verified unchanged content for 542 other sites and 510 other features, plus identical geometry for all 511 features. The source index grew from 571 to 578 entries. Eight added links include a shared source.

After port 8080 refused connections, topography ran npm run serve on loopback. HTTP 200 and byte identity were verified for index.html, src/athens_main.js, the review JSON, register, GIS, atlas, tools/west-gates.html and tools/studio.html. Recheck availability at handoff. Topography holds no Chrome or bake reservation. Locality and render still need exclusive access confirmation before the dry 09:30 east turn, fifth bay, aisles, contrast, inhabited motion and performance retests. No scene verdict or publication.

Run npm run history:check (16 passed), then the following [snapshot checks](evidence/h07sync19.test.mjs) and related tests (106 passed combined). Independent subset 38 passed. The snapshot records the two open findings at this revision. Revisit it with the dated evidence if the period critic changes their status.

```sh
node --test docs/coordination/evidence/h07sync19.test.mjs test/{athena-*,*parthenon*,city-history,city-gate,athens-board,athens-timeline}.test.mjs
```
