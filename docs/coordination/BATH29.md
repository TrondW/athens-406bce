# Dipylon Round Bath • first underground system

19 December 2026 Pacific · bath29 · east-bath-cisterns/build · independent local mesh

[Three.js geometry](../../src/city/round-bath-study.js) now implements the [accepted sectional hypothesis](EAST-KERAMEIKOS-CONSTRUCTION-REVIEW.md). The model is an inner mortar lining, with open mouths and a truncated feed. The portals cut the chamber walls. A centre groove rises through each pointed passage. The turn uses a 0.96 m radius to clear the 0.375 m shoulder. This removes a reversed triangle in the first trial. All 3,168 floor triangles now face up.

![Local fit and publication elevations](visuals/bath29.png)

## What the 406 BCE study can show

J. Stroszeck, [Athen, Griechenland. Kerameikos, e-Forschungsberichte des DAI 2014/2, pp. 48–49, figs. 3–7](https://publications.dainst.org/journals/efb/article/download/1749/4657#page=5), locates this first system in the second half of the fifth century. The reported destruction near the century’s end leaves operation in the target summer uncertain. [AGO 2976, figs. 2–7](https://chronique.efa.gr/?id=2976&r=report) and the detailed DAI account differ on drawing at Z21 versus Z19. Retain both interpretations. [AGO 4288](https://chronique.efa.gr/?id=4288&r=report) separates the later well mouth and workshop. No Z20, Z22, second system, recreated street or surface bath enters the mesh.

| Chamber | Published prose floor (m) | Fitted X east, Z south (m) | Mesh floor Y (m) |
|---|---:|---:|---:|
| Z18 | 41.52 | 0, 0 | 0 |
| Z21 | 41.67 | 3.70, 1.30 | 0.15 |
| Z19 | 41.89 | 2.40, 2.65 | 0.37 |

The diagram’s Z18 and Z21 labels appear to read 41.58 and 41.68. The model follows p. 49 prose and the earlier accepted floor sequence. Its sum is 370 mm, versus the rounded 350 mm discussion. The floor edges rise 18 mm from the centre in this trial. No common mouth plane is assumed. The 70 m gateway search area supplies no city elevations.

Figure 5 rendered at 3,500 px page width gives approximately 256 px per printed 5 m, but roughly 90 px for a circular opening. That implies 1.76 m, inconsistent with the stated 0.75–0.87 m. Fit the centres provisionally to the described 2.50 m eastern turn and relative plan shape. Do not treat the plotted axes as excavated coordinates. Trial dimensions use the reported range midpoints of 0.81 m mouth, depth 2.535 m, foot width 0.75 m and height 1.05 m, plus the approximately 1.45 m base. The profile interpolation, groove, supply stub and all route splines are hypotheses. The reported 11.3 m³ capacity is not a computed volume or a tested hydraulic claim.

## Reproduction

```sh
node --test test/{round-bath-study,eastern-studies}.test.mjs
python3 docs/coordination/evidence/bath29-plot.py
node tools/athens.mjs check
```

Nine tests passed including chamber floor rays, five clear openings, all interior seam pairs, phase exclusions and both rising passages. Source SHA-256 7389d1981cbb57da080d9750c22dcc3d5053a740d75a605553546e9eedfe9565. No city installation, terrain cut, collision, lighting, Chrome, bake, or field acceptance. A separate survey must establish registration before any occupation or D09 review.
