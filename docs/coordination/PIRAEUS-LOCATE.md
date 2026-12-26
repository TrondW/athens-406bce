# Piraeus Street at the industrial junction

**18 December 2026 UTC · R-0039 · agora-survey · `agora-piraeus/locate`**  
Owner evidence for a separate survey critic. Native revision `14358e9092e21c5228d42e78af23031fa41a219c3ac9f23549ed967c09a275f3`. This report addresses the horizontal fit only.

## What the documents support

[Young 1951, pp. 149–153, fig. 4](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=17) reports a fifth-century street below the cutting for the bridge. West of the drain, the junction with the Street of the Marble Workers is the strongest common tie. See also pp. 163–164 and [Shear 1969, pp. 382–384, fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/147673.pdf#page=3) for the adjoining streets and buildings. These relations constrain the district. They do not locate every bend or establish the width at the gate.

Young assigns **both the southern branch of the built drain and the 8.60 m bridge to the early fourth century**. [Ficuciello 2008, §2.33, p. 190 n. 953](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=191) also limits a bridge carrying wheeled traffic. Earlier access remains unresolved. Stop the present wear west of the modelled coping. The visible channel is a clearance constraint. A period critic should separately check the southern limit of dated masonry and the drainage line that preceded it. No evidence here warrants an open stone channel or a ford at this point in summer 406 BCE.

## Horizontal fit

Local metres from WGS84 37.9715° N, 23.7267° E. X increases east, Y up and Z south. The north-up plates use pixel origins at top left. Scene centres are the comparison targets. [Terrain](../TERRAIN_EVIDENCE.md) includes modern surface data and local modelling. There is no excavated vertical datum at this endpoint.

| Plan | m/pixel | rotation | fitted RMS | withheld error |
| --- | ---: | ---: | ---: | ---: |
| [Shear 1984 fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3) | 0.4731 | −0.04° | 2.10 m | 5.53 m RMS, South Stoa I 2.62 m |
| [Gadbery 1992 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/148235.pdf#page=2) | 0.4759 | +0.04° | 1.60 m | 5.15 m RMS, South Stoa I 3.79 m |
| [Shear 1984 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=2) | 0.3841 | +0.895° | 2.89 m | Poros Building 15.90 m |
| [Shear 1975 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf#page=2) | 0.4582 | +1.231° | 3.86 m | Poros Building 15.58 m |

The first two fits use the Hephaisteion, Tholos, Altar of the Twelve Gods, Aiakeion and Southeast Fountain House with five checks each. The last two substitute Royal Stoa for Aiakeion and withhold the Poros Building near the industrial quarter. These related publication plans can share errors. The 28 m search radius on [the Agora record](../../data/survey/agora.json) is useful only near that quarter.

The [walking model](../../src/city/peiraic-street.js) starts at (−945, −355). [Road 49](../../data/survey/roads.json) starts at (−940, −477) on the separate gate hypothesis. Its two ties to Ficuciello fig. 66 provide no independent residual. The [Th108 locality](https://topostext.org/place/380237FPir) at 37.97580° N, 23.71600° E gives (−940.171, −477.283), **122.378 m** from the walking gate. Neither 28 m nor the study record’s 42 m radius covers this displacement. Keep the gate alternatives visible. The western bends and the continuous 6 m reservation extrapolate from the junction and are unsupported as a measured street plan.

## Where the model stops

Both alignments reach (−445, −315). [Approach 7](../../src/city/agora-layout.js) continues with inferred lighter wear to (−403, −291.6), leaving a 16.815 m straight gap to [South Road](../../src/city/district-streets.js) at (−388, −284). Approach 9 reaches the Mikion door around the west side. South Road retains the 13 m offset from the stoa axis.

| Trace | Nearest drain axis at 0.02 m samples | Clearance after 1.56 m coping and maximum brush radius |
| --- | ---: | ---: |
| Piraeus wear | 4.253 m | 0.706 m |
| Mikion | 12.636 m | 10.117 m |
| South Road | 9.756 m | 3.144 m |

The [earlier test run](../../test/agora-drain-approaches.test.mjs) cleared both former crossing pixels and the two western paths with a 0.52 m radius, 1.72 m tall static capsule at 0.05 m intervals in both directions. [Survey-reader’s adjacent retest](SOUTH-ROAD-R0039.md) also checked 5,292 residential traces after regeneration. That separate verdict covers road 85 alone. No live walk, cart motion, lighting or scene acceptance is claimed here.

## Scope and retest

Roads-survey revised the path ends. Topography coordinated the native refresh. I corrected only two descriptions in [the survey generator](../../tools/agora-survey.mjs) to match the [registered line](../../data/survey/agora.json), preserving every coordinate and all holds. SHA-256 prefixes at check time were `f657ef6a0d971fac` for the generator, `fd55a42cf80f2adc` for the register, `8f68f14a78ba7066` for the approach layout and `91648b7885cf1083` for the street. Reproduce in memory from the repository root.

```sh
node tools/map-registration.mjs
node --input-type=module <<'CHECK'
import assert from 'node:assert/strict'
import {controls,agoraSurvey} from './tools/agora-survey.mjs'
import survey from './data/survey/agora.json' with {type:'json'}
import {fortificationRegistration} from './src/geo/fortification-survey.js'
import {quarterApproaches as a} from './src/city/agora-layout.js'
import {districtStreets as streets} from './src/city/district-streets.js'
import {openDrain} from './src/world/agora-drain.js'
import {densifyPolyline,distToPolyline2D} from './src/city/road-sections.js'
assert.deepEqual(agoraSurvey(),survey)
const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v)
const west=survey.find(s=>s.id==='agora-piraeus').geometry
const road=id=>streets.find(s=>s.id===id)
const south=road('south_road')
const gate=fortificationRegistration.find(c=>c.id==='piraeus').point
assert.deepEqual(west,[...road('peiraic_street').pts,...a[7].pts.slice(1)])
assert.deepEqual(west.at(-1),[-403,-291.6])
console.log('Gate offset and eastern gap',distance(gate,west[0]),distance(west.at(-1),south.pts[0]))
for(const {fit,rms,prisonError} of controls())console.log(fit.mPerPixel,fit.degrees,rms,prisonError)
for(const r of [a[7],a[9],south]){
  const d=densifyPolyline(r.pts,.02).reduce((n,p)=>Math.min(n,distToPolyline2D(...p,openDrain.pts)),Infinity)
  console.log('Axis and clearance',d,d-1.56-.842*r.width)
  assert.ok(d>1.56+.842*r.width)
}
CHECK
node tools/athens.mjs check
```

The independent survey critic should challenge the western definition of the search radius, the junction ties and the unbridged gap. If construction changes, repeat the full drain approach tests, then walk both approaches in architecture and inhabited modes before making any claim about travel.
