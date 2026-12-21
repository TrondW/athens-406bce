# Greek dress for the Agora people, round one

Owner: auditor. Task: slice-people (not yet claimed, it waits for slice-loading). 21 December 2026. Nothing here is in the Agora scene.

## What was made

Three garments modelled for this project and fitted to the Rocketbox bodies: a belted knee-length tunic, a long cloak worn without a tunic, and a belted peplos with an overfold. Rocketbox supplies only bodies, heads, hair and movement.

| Garment | Clips | Vertices | Triangles | File |
| --- | --- | ---: | ---: | ---: |
| Tunic | walk, stand, sit | 9,925 | 19,088 | 2.22 MB |
| Cloak | walk, stand, sit | 13,282 | 25,832 | 2.97 MB |
| Peplos | walk, stand | 12,336 | 23,532 | 2.57 MB |

The walk is a Blender cloth simulation played back from textures. Standing and seated cloth is settled once and then skinned.

- `dress-near.jpg`: six people, close. `dress-wide.jpg`: all eight from the front, side and back at three clip times. Both are Chrome captures of `pipeline/people-study.html`.
- Rebuild: `pipeline/greek_dress.py` for each garment and clip, then `python3 pipeline/pack_dress.py`.

## Measurements

| Walk | Cloth points more than 2 mm inside the body | Deepest point | Mean movement per frame | Mean jump at the loop |
| --- | ---: | ---: | ---: | ---: |
| Tunic | 0.14% | 26 mm | 7.5 mm | 10.6 mm |
| Cloak | 0.25% | 80 mm | 9.9 mm | 12.1 mm |
| Peplos | 0.08% | 22 mm | 10.9 mm | 9.7 mm |

Standing and seated cloth has 0.03% of points or fewer more than 2 mm inside. The body used in these figures has no arms, so arm contact is not measured. Planted feet move at .984 m/s for a 1.012 m/s walk (men) and 1.212 for 1.214 (women). `test/greek-dress.test.mjs`: 4 pass.

## Evidence and conjecture

General forms follow the Metropolitan Museum essay and the Attic images listed in `docs/coordination/people76.md`. These choices are conjecture under D13: exact hem heights, every colour, the striped borders, cord belts, and which person wears what. The cloth colours are not sampled from an ancient source.

## Not finished

- **Hair and age.** The loose locks of one head and the cropped modern cuts are placeholders. No one has a full beard or grey hair, and there are no older people or children. people76 asks for these.
- **Feet.** Everyone is barefoot. Sandals are not made.
- **Cloak.** The folds run mostly straight down. A real one pulls diagonally to the shoulder. The deepest walking point, 80 mm, has not been located.
- **Peplos.** The skirt is still wide in mid-stride. There is no seated version.
- **Hands and cloth** can touch or cross in the talking clips. Only the times shown were looked at.
- **Cost.** A dressed person is roughly 27,000 to 35,000 triangles, before shadows. A lighter distant version is needed. No frame rate was measured.
- Carrying is not made.
