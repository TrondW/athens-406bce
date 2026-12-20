# The east chamber of the Parthenon in 406 BCE

The first view through the east door should show Athena standing clear of the overhead beams, with the two tiers of columns framing her. The most defensible changes are a wider pedestal, a narrative relief across its front and a winged Nike on Athena’s extended right hand. A shallow water surface is a plausible alternative for a summer visit. Its presence in 406 BCE remains uncertain.

The **346e8ac** column in the scale table describes the earlier checkpoint. The [18 December 2026 period study](coordination/ATHENA-PERIOD.md) checks the revised sculpture and records the two open findings. All model coordinates are local metres, with positive Z toward the east entrance, positive X toward the north and Y measured up from the stylobate. Heights in the table are measured from the finished nave pavement at Y = 0.470 m.

## Modelling decisions

The current model adopts the 8.065 × 4.10 m footprint and the 1.437 m pedestal height proposed by Stevens. The crest reaches 11.544 m above the nave. The overhead deck is 13.09 m above the pavement. The timber strips below it leave at least 1.20 m of clear air above the crest. The lower colonnade rests on the 40 mm raised aisle course. The old doorway dimensions are retained for now.

**Athena Parthenos, reconstructed from substitutes.** SMK KAS255 (Pallas Giustiniani) supplies the body and serpent. A new right arm bears a winged adaptation of KAS2918 (Hebe). The held wreath, pose and shallow gilt disc joining the feet to the palm are artistic choices. The model keeps the serpent on Athena’s right and leaves the space directly below the hand open. Evidence for the side of the serpent and for a separate upright conflicts. Keep both questions open for 406 BCE.

The relief depicts Pandora among 21 figures in all, with two horses. It uses gold and ivory against a dark bronze backing. The finish of the backing, the gestures and the lampstands are artistic choices. The default nave remains dry. Capsule tests clear two paths around the pedestal. Check the aisles and return routes in motion before accepting the walk.

## Scale and structure

| Element | Checkpoint | Evidence and implications |
| --- | --- | --- |
| Column seats | Side aisles 40 mm above the nave | Stevens reports a 41 mm rise at the columns. Preserve the low bedding course and the direct contact of the Doric shafts with stone. The game’s individual joints remain a reconstruction. [1, p. 269] |
| Pedestal footprint | 5.58 m across × 3.75 m deep | Dinsmoor read an outline of 8.043 × 4.096 m. Stevens gives 8.065 m across and measures 2.05 m for half the depth. An approximately 8.05 × 4.10 m pedestal fits between the inner aisles. The smaller limestone foundation within it should be concealed. [1, pp. 245, 254–255] [2] |
| Pedestal height | 1.12 m | The six surviving lower blocks suggest a course of about 0.30 m. Stevens proposes 1.437 m overall, comprising a 0.30 m bottom course, 0.937 m middle course and 0.20 m crown. The latter two heights depend on his restoration. [1, pp. 255–257] [2] |
| Floor to highest point of statue | 9.36 m, including the pedestal | Stevens reads the ancient figure of 26 cubits as 11.544 m **including** the pedestal. His proposal leaves 10.107 m for the figure. The lost statue and its pedestal cannot be measured directly. [1, figs. 9–11] |
| Overhead clearance | 9.72 m to ceiling, 9.504 m to lowest transverse trim | Stevens reconstructs 13.09 m to the underside of the nave beams and about 1.55 m of space above Athena. Even the shorter pedestal leaves too little clearance for a full-size statue within the checkpoint ceiling. [1, pp. 251–255] |
| East entrance | 4.69 × 8.87 m opening | Stevens estimates about 4.80 × 9.60 m. Verify the clear opening from the sill to the underside of the lintel. The porch and colonnade affect the light that actually reaches the hall. [1, p. 243] |

The two-tiered arrangement and unequal chambers are well established. The exact treatment of the rear corners remains disputed. See the [architecture audit](ARCHITECTURE_AUDIT.md#parthenon) for the competing plans. [3]

## Athena and the pedestal

**Silhouette.** The Pallas Giustiniani cast in the checkpoint is a substitute. From the east door, Athena’s right hand appears on the viewer’s left. Place the small winged Victory there with clear space around her wings. A support under the hand occurs in later imagery. Its form and date remain uncertain. A Roman replica in Athens suggests the weight on the right leg, a relaxed left knee, a belted peplos and strands of hair descending from the nape. The replica is fragmentary. [1, pp. 263–267, 276] [3] [4]

**Surface.** Distinguish ivory faces, hands and feet from the gold sheet drapery on both figures. Small coloured stone pupils and the transition from the ivory face to the hair are useful close-up details. Gold should catch the doorway in broken highlights running across the folds. The gold olive wreath worn by Victory is attested in fourth-century BCE inventories, which are later than this scene. Its use here is an inference. [5, pp. 123–124]

**Pedestal front.** The birth of Pandora gives a subject for the nine-rosette panel in the checkpoint. Stevens reconstructs 21 figures across a 7.505 m field, approximately 0.75 m high and recessed about 0.28 m from the plinth face. Use that spacing as a guide, with the central figure readable from the doorway. The count and the identities and poses of the others are open to interpretation. Stevens suggests marble figures on a painted field. Palagia discusses gold and ivory figures against blue-black Eleusinian limestone. Record which treatment the scene follows. [1, pp. 250–257, 260–261] [5, pp. 123–124]

## A shallow basin

Stevens recorded bands of tool marks about 2.5 mm below the paving and a dowel. He interpreted the marks as the bedding for a low raised rim around the level nave floor. The **2.5 mm measurement describes the tooling**. He inferred a rim about 41 mm high from the adjacent column course. A barrier is another interpretation of the marks. Pausanias, writing centuries later, associates water with the conservation of the ivory in Athens. Stevens dates the installation after the dedication of 438 BCE and before the visit of Pausanias around 150 CE. This range includes 406 BCE without establishing the condition of the floor that year. [1, fig. 1 and pp. 267–270, 276] [6, figs. 11–13]

For an optional wet reconstruction, retain the pale slab joints beneath a thin, nearly still layer. De Lara modelled roughly 90 m² and 30 mm of water. His simulations found little extra illumination from water over polished marble. The effect is strongest at a grazing angle. Avoid a glowing surface, a full-height reflected spotlight or a dark stone bed copied from Olympia. [6, figs. 35–38]

**Earlier design study.** Stevens’s figure 1 places the front rim at the fifth interior column line counting from the east. On this grid it falls near Z = 9.56 m. The side courses bound the nave at X = ±6.00 m. A 4.10 m deep pedestal centred at Z = 0.625 m would bring its front to Z = 2.675 m. That gives roughly 83 m² before allowance for the rim.

**Implemented comparison, 18 December 2026.** The [pedestal](../src/arch/naos.js) is centred at Z = 0.60 m, front Z = 2.65 m. Only `?naos=water` enables the [basin](../src/arch/naos-basin.js). It starts at Z = 4.45 m and extends 90 m² divided by the current nave width toward the door, with 30 mm of water and a 41 mm rim. The area follows the modern simulation. The earlier fifth-column alignment remains a separate proposal.

## Light and movement

Two openings high in the east wall, each approximately 2.5 m wide and 2.5–3 m tall, aligned with the lateral aisles. De Lara reports no surviving marks for shutters or grilles. In his simulations these openings brightened the side walls considerably while the colonnade screened the statue. Keep the doorway as the principal source for Athena. In his summer alignment study the direct sun reached the lower body. The face received reflected light. The precise hour depends on date, the local horizon and the geometry of the entrance. Large standing lamps have weak support for this Classical Aegean context. Treat them as conjectural. [6, figs. 14–17, 30–33, 39–41]

Check the scene at walking height in three places.

1. **East sill.** Frame the statue between the colonnades. Check that the view clears the lintel and that highlights on the drapery retain detail as the eye adapts.
2. **Fifth interior bay.** Check the pedestal front, the silhouette of Nike and the legibility of the marble floor. The original east walk begins braking at Z = 9.75 m and can coast across the reconstructed rim. Account for that distance before adding any new barrier.
3. **Side aisles.** Look back toward the bright openings, then toward the statue. Keep bearing surfaces visible, leave a continuous route around the plinth and check the depth of reliefs from oblique angles.

## Integration checks

- In [the chamber model](../src/arch/parthenon.js), adjust the ceiling, transverse beams, upper colonnade, chamber visibility limit and partition together. [The shared temple](../src/arch/temple.js) also has a solid slab at about Y = 12.96 m. A 13.09 m beam height above the pavement would place the undersides at Y = 13.56 m. The inner span of that slab must clear the raised nave.
- Match the pedestal collision footprint in [collision_world.js](../src/core/collision_world.js), the cast origin in [parthenon-cast.js](../src/arch/parthenon-cast.js) and [the chamber tests](../test/parthenon.test.mjs). A higher pedestal alone can push the existing cast into the beams.
- When cutting window openings, update the wall geometry and its occlusion volumes. Rebuild the lighting and check the [east walk](../tools/market-walk.js) as well as the static Blender cameras. An architectural study cannot establish that the walking route works.

## Sources

1. Gorham Phillips Stevens, [“Remarks upon the Colossal Chryselephantine Statue of Athena in the Parthenon,”](https://www.ascsa.edu.gr/uploads/media/hesperia/147073.pdf) *Hesperia* 24 (1955), 240–276. See the [floor plan](https://www.ascsa.edu.gr/uploads/media/hesperia/147073.pdf#page=2), [pedestal section](https://www.ascsa.edu.gr/uploads/media/hesperia/147073.pdf#page=18) and [basin discussion](https://www.ascsa.edu.gr/uploads/media/hesperia/147073.pdf#page=28).
2. William Bell Dinsmoor, [“The Repair of the Athena Parthenos,”](https://penelope.uchicago.edu/Thayer/E/Journals/AJA/38/1/Athena_Parthenos%2A.html) *American Journal of Archaeology* 38 (1934), 93–106. The opening pages distinguish the foundation from the pedestal outline.
3. Acropolis Restoration Service, [“Parthenon.”](https://www.ysma.gr/en/monuments/parthenon/) Architectural arrangement, chronology and placement of Victory.
4. Acropolis Museum, [“Statue of Athena Parthenos,”](https://www.theacropolismuseum.gr/en/statue-athena-parthenos) inventory 1362, 150–200 CE. Evidence for stance, clothing and hair in a Roman copy.
5. Olga Palagia, [“Classical Athens,”](https://eclass.uoa.gr/modules/document/file.php/ARCH247/Palagia%20CLASSICAL%20ATHENS.pdf#page=7) in *Greek Sculpture* (Cambridge University Press, 2006), especially 123–124.
6. Juan de Lara, [“Illuminating the Parthenon,”](https://doi.org/10.1017/S0068245424000145) *Annual of the British School at Athens* 120 (2025), 321–366. The reported lighting conditions are results of a modern simulation.
