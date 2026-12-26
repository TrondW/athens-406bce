# Can a resident use the washing equipment?

19 December 2026 UTC · services · wash-night for topography · Summer 406 BCE · Independent neighbourhood review pending

**The exterior water network ends before the household task is complete.** The model places 217 water-related assemblies in private houses. Every sampled standing position around them overlaps that house’s own collision box. None of the six properties below has a demonstrated disposal destination. This report changes no scene, register of excavations, route, camera or collision setting.

[Source register](evidence/wash-night-sources-20261219.json) · [Field references and validation](evidence/wash-night-register.mjs) · [Model observations, input hashes and proposed trials](evidence/wash-night-model-20261219.json) · [Reproduction](evidence/wash-night-model.mjs)

## Excavation and comparisons

![Internal plan and depth measurements of two pits near the north foot of the Areopagus](visuals/wash-night-pits-20261219.png)

- **Pits and latrines.** [Thompson 1959, pp. 101–102, pl. 21a–b](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=11) records pottery-bearing fill late in the fifth century in both unplastered pits. A dark patch on the court pit floor contributed to his cesspool hypothesis. A connection from an indoor latrine to a pit in the street is his reconstruction. The western unlined pit was much earlier. The fill date does not establish which side of summer 406 either closure fell on. Retain the uncertain status of agora-north-pit-court and agora-north-pit-lane. The dung-collector reference in n. 25, later Piraeus decree and later Athenian sewers provide no route for these houses.
- **Disposal.** At House B, [Young 1951, pp. 200–201](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=66) infers discharge to the street despite finding no early drainage arrangement. The pit with bones, cinders and fourth-century sherds in the later house may have received kitchen debris. A rubbish deposit, a toilet, a rainwater outlet and the destination of spent wash water are four separate claims.
- **Local drains.** [Young, pp. 205–207, fig. 11](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=71) distinguishes the deeper southern tile run in House C room 6 from the higher northern drain. He suggests court runoff and a possible bathroom respectively. The inferred eastward drainage, westward description of the buried run and later inlet leave the early outlet unresolved. Preserve the [section hold](HELIUM-HOUSEC-DRAIN-20261218.md). No built Great Drain connection or toilet follows for 406.
- **Drawing water.** [Young, pp. 242–243, pl. 77a](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=108) gives a local parallel at House K. Late fifth-century jars lay at the bottom of its well. The well closed around the early fourth-century workshop conversion. A later basin actually covered it in the [mid-fourth-century reconstruction, pp. 244–245](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=110). Keep these installations apart. [Lynch 2001, pp. 171–173, nn. 50–51](https://www.ascsa.edu.gr/uploads/media/hesperia/2668481.pdf#page=9) uses earlier J 2:4 and other use deposits to explain vessel loss during drawing. Rope and bail are plausible comparisons. The wellhead geometry and right to draw need separate support.
- **Washing.** [Amyx 1958, pp. 223–225](https://www.ascsa.edu.gr/uploads/media/hesperia/147278.pdf#page=61) describes bathing beside raised bowls in fifth- and fourth-century images, including dipping and pouring. Shape also allows ritual uses. [Dema report, nn. 13 and 15](https://www.cambridge.org/core/journals/annual-of-the-british-school-at-athens/article/abs/dema-house-in-attica/BA4907B5AAF4DE85114C6536C0F74D95) compares terracotta bowls in Agora houses and acknowledges Olynthian dimensional analogies. The [modeled](../../src/city/household-water.js) 0.676 m bowl diameter and 0.842 m rim height are design choices. A small personal wash is plausible. A dedicated laundry lacks support.
- **Portable sanitation and storage.** [Lynch and Papadopoulos 2006, pp. 27–29, B7](https://www.ascsa.edu.gr/uploads/media/hesperia/25067974.pdf#page=28) publish two early fifth-century fragments from fill M 17:4. The rolled rim, openings and comparisons support a child's seat. The base, receiver and disposal sequence remain open. [Thompson, p. 100](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) records five jar beddings and grills in adjacent rooms. A pithos in the generic store assembly may hold various goods.

## Current model and next trials

![Six graph lengths, repeated assignments and well frontage](visuals/wash-night-model-20261219.png)

The [atlas](../Reconstruction.html) on 594c54ad and paths on 1dc42c9e agree with the rebuilt destination, length and every point of 4,491 water routes. Of 5,045 modeled properties, 554 lack a route in this network, including peripheral coverage gaps. The routes use 42 different water courts. **2,011 assignments lack a provider street-frontage flag** and 1,865 point to a different provider than the one closest in plan. These counts can overlap. The algorithm chooses reachable providers by network cost. Repeated assignments count origins, including self-routes, without estimating residents, queues, well yield or rights.

The following are **proposed tests**. Areas indicate model scale only. Modest and affluent use cases are comparative scenarios, with household means and labour unresolved. Plan distance goes to the nearest well centre. Route distance follows the external network to the selected well, which can differ, as at 1538 and the southern home.

| Property | Plan / route | What to check with people |
| --- | ---: | --- |
| [8190, Kollytos rear court](../Reconstruction.html#lot--2152-3035) | 20 / 59 m | Separate a proposed basin and wet set-down from the quern and both turns. Test an admitted resident and a visitor stopped outside. Open leaves screen views only. |
| [1538, pottery](../Reconstruction.html#lot--7449--6121) | 153 / 558 m | Follow the loaded return to the exterior. Check an admitted handoff, a separate decanting place and collection of clay-rich water clear of drying stock. Production supply and sediment disposal remain open. |
| [8576, leather](../Reconstruction.html#lot-1375-3299) | 55 / 137 m | Test hand washing and dry offcut collection separately for cutting or stitching. Omit tanning vats and industrial discharge. Neither craft plot has public frontage. |
| [67 m², inner Kerameikos](../Reconstruction.html#lot--8027--4949) | 51 / 136 m | The assigned well lacks street frontage. Verify permission there and private access at home. Test lifting the jar, pouring and emptying the bowl behind screening. |
| [195 m², Skambonidai](../Reconstruction.html#lot-2568--5653) | 46 / 201 m | Check a rope lift with the private pot, then the external fallback separately. The graph ignores private draw props. No supply follows from floor area. |
| [118 m², southern hills](../Reconstruction.html#lot--4942-5740) | 359 / 757 m | A caregiver needs working room, screening and a separate receiver under the open seat. This is a water journey only. The destination of waste remains unknown. |

### Why the standing test fails

The [assignment rule](../../src/city/household-plan.js) selects one vignette at most on eligible templates. The first three cases use templates 3, 8 and 8, outside its water list. The [Kollytos passage and quern](../../src/city/kollytos-court.js) are fitted separately. Missing assemblies say nothing about historical absence.

The probe reads the accepted instance matrices after the terrain filter. It measures from the basin, wellhead, pithos or seat axis in world metres. Each of the 28 washes, 39 draws, 95 stores and 55 seats sits in a house represented by one solid oriented box. Minimum inset to its side is 0.885 m across all examples. At each prop, all 16 positions spaced evenly around a 0.85 m radius triggered the [house collider](../../src/core/collision_world.js) for a 0.42 m radius, 1.72 m high capsule at prop-base height. These are selected test distances. On the split collider at 8190, the five route points were clear and the quern centre registered a hit. The defect for these scenarios is the closed shell. Moving a bowl within the same shell cannot provide an interior walk.

This local diagnostic excludes movement, crowds, terrain support under the walker, other obstacles and rendering. Preserve the [earlier exterior test and traffic exceptions](HOUSE-READER-CROSSING-20261218.md). For an inhabited trial, first secure a usable controlled entrance on one property, test actual clearances and stable support, then follow fresh water, wash water, solids and human waste separately. Hold disposal endpoints until source, phase, right of access and a physical receiving place can be shown. D09 matched Chrome passes in architecture and inhabited modes, with motion, loads, performance and independent review, remain open.

## Reproduce from the checkout

```sh
node docs/coordination/evidence/wash-night-register.mjs
node docs/coordination/evidence/wash-night-register.mjs --links
node docs/coordination/evidence/wash-night-model.mjs --check
node docs/coordination/evidence/wash-night-register.mjs --plan | rsvg-convert -o /tmp/wash-night-pits.png
node docs/coordination/evidence/wash-night-model.mjs --plot | rsvg-convert -o /tmp/wash-night-model.png
node --test --test-concurrency=2 test/{household-water,household-life,household-routes,water-journey,kollytos-court,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
```

Node 25.1.0. All 37 focused tests passed. The desk flagged changed scene-market and scene-tripods tasks for recheck. Field validation resolves 57 references from 11 records, compares native source identifiers and measured pit dimensions, and rejects six corrupted variants. It checks locators offline. Text and phase interpretation still require human review. Source pages were read separately. The model receipt includes input SHA-256 values and a digest of all water paths. No shared runtime files changed.
