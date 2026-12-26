# Southeast pit dating and lighting inputs

19 December 2026 Pacific · topography · light · Node 25.1.0

After [M 17:7](LANE27.md), the earlier publication test failed on the history register. The [original receipt](evidence/light22.json) remains intact. The [new receipt](evidence/light27.json) differs only in hashes of the history register, GIS and reconstruction atlas. All three are denied to the isolated exporter. The source scene review, field assets, signed receipts and guard output match byte for byte. [The test](evidence/light22.test.mjs) pins both complete snapshots and verifies every current file. A fourth change or another publication revision requires investigation.

Reproduce with the read-only driver at the checkout root.

```sh
node docs/coordination/evidence/light22.mjs | cmp - docs/coordination/evidence/light27.json
node --test docs/coordination/evidence/{light22,h07sync19}.test.mjs test/{irradiance,probe-gaps}.test.mjs
```

Only the southeast lane pit is excluded as an open feature for 406 BCE. See Thompson 1959 pp. 101–102, pl. 21a and [the independent dating review](PITJUDGE27.md). No opening, finish, occupation or rendered appearance inferred. [Previous limits](LIGHT22.md) remain. Tripods installed geometry counts 48 fewer triangles than the required input. Agora still has 699 differing active samples. A matching hash for this replay gives no clearance for a bake, visual acceptance or occupied use. Preserve the rendering reservation and require D09 motion checks after agreement on actual geometry.
