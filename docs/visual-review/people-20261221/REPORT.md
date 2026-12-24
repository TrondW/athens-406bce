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

# Round two: hair, beards and sandals

21 December 2026, auditor. This replaces the "Hair and age" and "Feet" notes above. Still nothing in the Agora.

`kit-near.jpg` shows twelve head views, drawn at twice the screen resolution and reduced. `kit-wide.jpg` shows the full cast at normal resolution. Rebuild with `pipeline/build_people.py` and `pipeline/greek_kit.py`.

The owner rejected the first version. Its locks were single broad strips with one tone and one normal each, so they looked like leaves. `pipeline/greek_hair.py` now grows them differently:

- **Locks are bundles.** A guide curve runs along the skin, and each root near it grows its own narrow card of fine strands that closes in on the guide towards the tip. Hair gets short and thin at the hairline and beard line.
- **Light follows the strands.** Each point stores its strand direction, which gives a pale highlight, a wider one in the hair's own colour and some light from behind. Edges use the antialiasing samples in place of a hard cut.
- **Styles:** youths combed forward from the crown, men brushed back with curls at the nape, elders grey with a longer beard, women's hair waved and drawn back into a fuller cloth bag.
- **One source head had a modern hairstyle modelled into it.** Only its face is used now, on the other body's skull and ears.
- **Sandals:** a flat sole with straps (3,264 triangles a pair), weighted to the foot and toe bones.

## Evidence and conjecture

- Youths, seen in photographs of the Parthenon riders: [south frieze](https://commons.wikimedia.org/wiki/File:Cavalcade_south_frieze_Parthenon_BM_n2.jpg), [west frieze](https://commons.wikimedia.org/wiki/File:Cavalcade_west_frieze_Parthenon_BM.jpg).
- Men brushed back, clear upper cheeks and a long moustache joining the beard: [Getty head, about 440 BCE](https://www.getty.edu/art/collection/object/103TQF). Curls at the nape: [Met herm, 450 to 425 BCE](https://www.metmuseum.org/art/collection/search/255420), which may show a god type.
- Women's waved, bound hair: [stele of Hegeso](https://en.wikipedia.org/wiki/Grave_Stele_of_Hegeso). The sakkos is in people76 (F).
- Sandals and barefoot use are in people76 (P, S, D).
- Conjecture under D13: every length and lock width, the crown whorl, the share of grey, hair colours, the women's centre parting, the bag's cloth and band, and the strap pattern. No Attic source was found for elders' beard length.

## Not finished

- **Cost.** Hair is 21,600 to 25,500 triangles a head and a beard 15,500 to 19,500, about twice the first version or more. This is the close-up version. Round three adds the lighter ones.
- **Files.** Hair and beards take about 15 MB uncompressed.
- Hair does not move with walking or wind.
- The elders have young faces. There are no children and one female face.
- The cloak has a small tear at the shoulder, and a thin cord from the source model shows at the women's necks.

## Independent review

Critic haircritic77 (a separate Sonnet agent) looked at the hair and beards only. It asked for changes twice, then accepted them for a visitor 1 to 2 m away. It judged still frames, not movement. Faults it left open: a pale patch on the youth's cheek below the ear, small flaps where the grafted face meets the ear, a faint flat patch at one elder's temple, a dark beard that looks heavy in profile, no distinct ringlets at the nape, and a hair bag that still sits like a separate cap.

`hair-near.jpg` is the accepted sheet. `kit-near.jpg` is the same picture and replaced the rejected first version.

# Round three: lighter versions for distance

21 December 2026, auditor. Still a plain test scene, not the Agora.

`src/living/people-lod.js` gives each person three versions and picks one by size on screen. The medium version takes over below 230 pixels per metre of person and the far one below 72. A margin of 6% each way stops flicker. In a view 810 pixels high with a 50 degree lens that is about 3.8 m and 12 m.

- **Bodies and clothes** keep their points and get shorter triangle lists, made in the browser when the page loads. Texture position counts in the simplification and open edges stay fixed.
- **Hair and beards** have two lighter files each, with fewer and wider cards. The close version is unchanged.

`distance.jpg` compares versions at the size where they swap: rows 1 and 2 are close and medium, rows 3 and 4 are medium and far. Rows 3 and 4 are enlarged.

## Frame time

Headless Chrome, Apple M4 Max, 1440 by 810 at normal pixel density. People stand 2.5 to 30 m away with animation and shadows. 150 frames each, and a pixel is read back so that the GPU finishes each frame.

| People | Versions | Triangles with shadows | Middle frame | Slowest 5% start at |
| --- | --- | --- | --- | --- |
| 12 | close only | 1,615,110 | 2.8 ms | 4.1 ms |
| 12 | by distance | 473,526 | 2.5 ms | 3.5 ms |
| 24 | by distance | 994,030 | 3.5 ms | 5.1 ms |
| 40 | by distance | 1,605,074 | 5.4 ms | 6.7 ms |

At 60 frames a second a frame lasts 16.7 ms. These are the cost of people alone on a fast computer. The Agora, phones and ordinary laptops are not measured. Runs vary by a few tenths of a millisecond, so the saving for 12 people on this machine is small. Triangles fall by 71%.

Each person takes 12 to 16 draw calls, counting shadows. That number does not fall with distance.

## Independent review

Critic haircritic77 (Sonnet) accepted both swaps from still frames and could not judge them in motion. Faults the swap adds: the far woman's face washes out, the far youth's hair looks speckled, and hair outlines get more ragged. A fault in every version: folds sparkle with dark specks at a distance, worst on the woman's dress.
