# Caper form in summer

19 December 2026 UTC · summer-shrubs · olea-caper under olea · model evidence for the botany critic

## What changed at the plant

The former crossed strips converged on one pole and the open undersides of all eight pointed buds missed their stalks. The leaves pinched sharply at both ends. Four upright flowers repeated the same paper-thin fan.

In [field-flowers.js](../../src/world/field-flowers.js), six outward shoots and one younger central shoot now taper from brown to green. The stem sections turn with the local tangent. Each of 49 alternate blades rolls around its own axis and cups toward the rim. Four closed green buds meet their stalks at the leaf axils. Four flowers each carry two higher and two lower cream petals, twelve curved groups of violet filaments with darker tips, and a long green central stalk. Its tip persists after the petals disappear.

The lower blade includes the short leaf stalk in its outline. The plant has a reduced number of shoots and filaments. Stem cross sections are triangular, the closed buds use two rings of four vertices and some fine tips still project below a pixel from a distance. All instances share one shape. The variation in height, orientation and location remains in the existing placement layer.

## Evidence and limits

The [urban flora register](../URBAN_FLORA.md) supports capers on exposed disturbed ground as a regional inference. The archaeological examples in that register come from Samos and Corinth. They cannot place a plant at an Athenian address in 406 BCE. This pass leaves all 460 sites, ground moisture, proximity to other plants and terrain unchanged.

Modern references help with form. [Flora of China](https://efloras.org/florataxon.aspx?flora_id=2&taxon_id=200009171) describes solitary axillary flowers. [PROSEA](https://plantuse.plantnet.org/en/Capparis_spinosa_%28PROSEA%29) gives leaf and flower stalk proportions, and [Flora Helvetica](https://www.infoflora.ch/en/flora/capparis-spinosa.html) describes the white petals and long stamens. The summer observations in Athens by [Rhizopoulou and colleagues](https://doi.org/10.1016/j.jaridenv.2005.12.009) inform the existing evening opening and morning petal loss. The duration and four discrete stages remain artistic approximations.

[Earlier form](visuals/olea-caper406-before-20261219.png) · [Revised form](visuals/olea-caper406-after-20261219.png)

These are original matched Blender studies of the indexed meshes, both shown with all four flowers open in identical neutral light. The display orients faces towards their authored normals to keep the old reversed winding from turning the earlier plant black in Blender. The floor and shadows aid shape comparison. They do not reproduce game lighting, wind, soil or the walk. For the live comparison, check the open slope first. A foreground shrub obscures much of the dry edge at the other camera.

## Checks

| Local mesh measure | Earlier | Revised |
| --- | ---: | ---: |
| Vertices | 1,612 | 1,040 |
| Triangles from midday to full bloom | 824 / 859 / 894 / 929 / 964 | 755 / 815 / 875 / 935 / 995 |
| Maximum radius from centre | 388 mm | 361 mm |
| Height above origin | 420 mm | 411 mm |
| Triangles opposing the mean shading normal | 792 | 0 |

The shader handles both sides of a face. The winding count is a mesh diagnostic. The change keeps the same material, draw and camera callback. It adds 31 triangles per visible plant at full bloom and removes 69 per visible plant by day.

Run these commands from the checkout root.

```sh
node --test test/caper-form.test.mjs test/tree-coverage.test.mjs
node tools/athens.mjs check
```

The [caper test](../../test/caper-form.test.mjs) follows each triangle through exactly coincident points to a buried stem at every visible stage. It repeats the test at four phases of the local WebGL sway equation and checks every corner normal against its face. The smallest triangle measures 4.21 × 10⁻⁶ m². The [terrain tests](../../test/tree-coverage.test.mjs) check actual support, wear and solar callbacks. Both caper tests and all 15 tree tests passed. These checks leave live motion, visual quality and the independent decision to the owner and critic.

SHA-256 prefixes for the source are `cb081da129a0b73c` → `b8786e1ac813fb3f`. The ordered position, normal, colour and index buffers changed from `4d18ca646cd0ba97` to `20a66fb8e6b4b5e8`.
