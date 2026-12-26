# Eye-level object kit: Agora and Acropolis, late summer 406 BCE

Research note for `auditor`, 21 December 2026. No code was changed and no task was claimed. Nothing here is an assignment, a survey or a review verdict.

**Read this first**
- Sizes, colours, shapes and variants are **modelling proposals**, not measurements, unless a row says "source size".
- Grades: **excavated** = a real object survives; **attested** = named in a text, inscription or image; **plausible** = reasonable from related evidence; **conjecture** = my fill (label it so, per D13).
- Evidence keys (E1 ...) are listed with URL and date at the end. A key marked "not re-read" means I cite it from background knowledge and did not open the page in this pass. Check those before quoting them in a register.
- Code inventory is from grep and partial reading, not from a live walk. Line numbers are as of 21 December 2026.

## 1. What already exists

"Exported" means another module can import it. "Locked" means a module-private function or inline geometry.

| Object | Builder, `src/` file:line | Reuse |
|---|---|---|
| Turned-vessel lathe and painted-mesh helpers | `city/household-objects.js:9 vessel`, `:36 paintedMesh` | exported |
| Transport amphora, storage pithos | `city/street-jars.js:156, :160` | exported |
| Pithos (open/sealed, painted), covered pot, shelf vase | `city/storage-jars.js:110, :131, :182, :219` | exported |
| Handled amphora, skyphos, pottery bench, produce bench | `city/market-frames.js:552, :507, :472, :338` | exported |
| Wool bolt, produce basket and fill, balance, loaf, lamp | `city/market-wares.js:25, :48, :75, :148, :180, :203` | exported |
| Florist baskets, floor basket, tied sack, broken reeds, clay fragment | `city/flower-dressing.js:147, :162, :213, :19, :52` | exported |
| Stall frames and roofs, dyer stand, pottery table | `city/market-frames.js:89, :115, :255, :439` | exported |
| Street vendor frame and stock | `living/street-vendors.js:22, :56` | exported |
| Frontage board with plate, jar, produce, bread, cloth, leather, tools | `city/frontage-life.js:84-169` (`plate`, `jar`, `display`) | locked |
| Porch joinery, jars, cups, hanging linen | `city/arcade-stock.js:11, :46, :89, :109` | locked |
| Handbarrow pose, handle and ferrule | `city/barrow.js:42, :84` | exported |
| Civic bench (one shape, reused widely) | `city/procession-dressing.js:44` | exported |
| Toy, school tablets, quern, loom, offering vessels, food | `city/household-life.js:32-160` | only `householdLifeModel` exported |
| Household hydria, washbowl, well pot and rope, commode | `city/household-water.js:18-106` | only `householdWaterModel` exported |
| Pitcher, hydria, wool basket at doorsteps | `city/threshold-crafts.js:207, :235, :258` | locked |
| Wicker basket (tall and wide, one weave) | `city/athens_living_props.js:712` | locked |
| Carts, sacks, planks, troughs, barrows | `city/athens_living_props.js:1184` | exported function, parts inline |
| Spoked cart wheel, cargo, ox | `living/living_traffic.js:38, :110, :155` | locked |
| Market stalls with smith and banker stock | `city/athens_living_props.js:762` | locked, inline boxes |
| Benches, pithoi, amphorae, stelai, awnings | `city/athens_living_props.js:1759` | locked |
| Sacks, drying rack, louteria, curbs | `city/athens_living_props.js:3548` | locked |
| Potsherds, straw, grass | `city/athens_living_props.js:4524` | locked |
| Hanging lamps | `city/athens_living_props.js:5061` | locked |
| Acropolis crane and drum; thymiaterion | `city/athens_living_props.js` about :2770, :2828 | locked, inline |
| Animals: donkeys, horses, oxen, dogs, goats, sheep, hens, pigeons, cats | `city/athens_living_props.js:3904` | locked (GLB) |
| Transport jar rack, fragments, basket | `city/koile-load.js:12-141` | locked |
| Whisk broom, meal scoop, lebes, jar cover, press, wheel, hopper stone | `streaming/workshop-craft.js:17-600` | exported (interiors only) |
| Wall rack, dipper, herb bundle, pottery rack (sun hat locked) | `streaming/wall-rack.js:222-320` | mostly exported |
| Grain sack, cutting board, kneading bowl | `streaming/bakery-board.js:9-150` | exported |
| Sherd, kiln wasters, thrown vessels, oil lamp | `streaming/fired-clay.js:194, :214`; `streaming/attic-ware.js:107, :125` | exported |
| Sandals, lamp stand, owl, wellhead, well rope, lyre | `streaming/andron.js:149-391` | exported |
| Laid hemp rope, wool basket, chest | `streaming/hemp-rope.js:5`; `streaming/loom-stock.js:68, :94` | exported |
| Loose drums, ashlar, one lifting line | `world/summit-masons.js:31, :60, :95` | `buildMasons` exported, parts locked |
| Plinth dedications, herms, stelai, tripods, offering tables, exedrae | `world/summit-votives.js` (layout data); shapes in `arch/summit-dedications.js` and others | data exported |
| Offerings at the tripod, votive cuttings | `living/offerings.js:8`; `living/market-garden.js:32` | exported |

**Best move:** promote `display`, `plate`, `jar`, the wicker basket and the household-life pieces into one shared kit module. Much variety is already built but locked.

## 2. Existing things that look wrong for 406 BCE

| Priority | Item | Why | Suggested fix |
|---|---|---|---|
| High | **Nailed slat crates** in the default build (`polyhaven-wooden-crates-all`, `athens_living_props.js:6081`; "cheese boxes" `:1025, :1091, :3736`; slat boxes `arch/festival-stalls.js:80`) | The scan is a modern or colonial-style crate (the asset's own tags, E20). Goods moved in baskets, sacks, skins and jars. | Swap for baskets, rush cheese baskets, plank chests with feet |
| High | **Eight-spoked cart wheels** (`living_traffic.js:38`; parked carts `athens_living_props.js:1196-1245`) | The country cart evidence shows four-spoked or cross-bar wheels (E18). | Four-spoke and cross-bar variants |
| High | **Doric-size drums on the Acropolis** (`summit-masons.js:8`; crane load about `athens_living_props.js:2805`) | No Doric building was rising in 406. The live site was the Ionic Erechtheion, then in finishing work (E1-E3). The code calls these scenic. | Small Ionic pieces, ashlar, coffer lids beside the Erechtheion |
| Medium | **Sheer-leg crane** at [22, -50] | Cranes themselves are sound (E15). This one is 45 m from the Erechtheion and lifts a drum nobody needed. "Polyspastos" is Vitruvius's later term (not re-read). | Move or dismantle; show timbers and tackle laid down |
| Medium | **Brass vases and pots** (`brass_vase_01/02/04`, `brass_pot_01`, `:6142-6145`) | Catalogued by the source as ornate antique/vintage brassware (E20). I did not view the meshes. | Visual check; replace with bronze hydria, lebes, oinochoe profiles |
| Medium | **Iron-banded strongbox, iron straps and tyres on every handbarrow** (`:850-867, :1429-1447`) | Heavy strapwork reads medieval. The one-wheeler evidence is one disputed inventory line (E16). | Plain timber, pegs, rope; bronze only as small fittings |
| Check | `wooden_bucket_01`, `folding_wooden_stool`, `WoodenTable_01` | Tagged old/vintage, camping/garage and "vintage coffee table/school desk" (E20). Meshes not viewed. | Visual check; a diphros okladias and three-legged tables are the right forms (E12) |
| Check | Hanging bronze lamps and "lantern stands" (`:5061, :5639`) | Ordinary light was a clay lamp on a ledge or stand. Chains in open street stalls are conjecture. | Keep few |
| Check | Sunbathing street cats | Domestic cats were uncommon in Classical Athens (not re-read). | Reduce |

**For the owner, not a prop:** Xenophon puts a fire in the "old temple of Athena" in 406 (E17). The project says the Erechtheion is "newly complete" (`data/monuments_406bce.js:27`), while accounts run through 409-407 and later fragments (E1-E3). Which month the scene shows affects scaffolding and fire damage. I did not verify a completion date.

## 3. Forty objects, ranked by walking-view value

Rank is one list across both areas. M = metres.

### Agora

| # | Object (Greek) | Size m | Materials, colour | Shape to model | Variants / wear | Place and why | Evidence, grade |
|--|--|--|--|--|--|--|--|
| 1 | Shoulder yoke with loads (anaphoron) | pole 1.5 x .05 | ash-brown wood, hemp | slightly bowed pole, two cords each end holding basket or jar | baskets / jars / kindling; resting on wall or ground | beside stalls and fountain; porters everywhere | E9 (stage yoke in Frogs, not re-read), E11; attested |
| 3 | Wicker bird cages with thrushes, quail | .45 x .35 x .35 | buff willow | domed or box lattice of thin rods, plank floor | full / empty / stacked 3; droppings | poultry pitch; strong silhouette | E8 (birds sold, Acharnians); plausible form |
| 4 | Fish slab and chopping block (epixenon) with fish | slab .9 x .55 x .8; fish .15-.5 | wet grey stone, olive wood, silver-blue fish | tilted slab, round 3-leg block, knife, rows of tapered fish, a tuna steak | sardines / eels in basket / tuna; flies, wet runoff | fish market pitch with water jar | E8 (Copaic eels and prices); tuna butcher vases not re-read; attested |
| 5 | Garlic and onion strings (skoroda, krommya) | .5-.9 long | cream, russet, dry straw | braid with 10-20 flattened spheres, hung from rail | garlic / onion / figs threaded; half sold | stall rails at head height | E8 (garlic trade), E10 (pestle and cheese); attested goods |
| 7 | Cheese in rush baskets (talaros) | .22 dia x .15 | cream cheese, green-tan rush | open truncated basket, ribbed white wheel showing weave marks | stacked, cut wedge, drip stain | dairy seller; replaces wooden cheese boxes | E10 (cheese); form plausible |
| 8 | Wineskins (askos) | .7 x .35 x .3 | tanned goat hide, dark brown | sagging pear, four tied leg stubs, corded neck | full / slack / on donkey / hung on post | wine seller, carts | skins are common in comedy (not re-read); plausible |
| 9 | Portable brazier and pot (eschara, chytra, lopas) | .35 dia x .3 | orange clay, soot black | pierced bowl on stem, three lugs, globular pot or lidded pan, ash | lit / cold / cracked | food sellers, shop doors | E13, E10 (brazier, stew pot); excavated |
| 11 | Charcoal sacks and baskets (anthrakes) | .5 x .7 | black lumps, sooty weave | slumped sack, open mouth with faceted lumps, black dust fan | tied / open / spilled | near smiths and food stalls | Acharnian charcoal trade (not re-read); attested |
| 12 | Brushwood and firewood bundles (phryganon) | 1.0 x .35 | grey-green twigs, split oak | tied faggot, or crossed split logs | fresh / dry; on yoke or donkey | kitchens, altars, kilns | E9; plausible |
| 14 | Pack saddle, nose bag, tether peg (kanthelia) | 1.0 x .6 x .5 | wood frame, felt, rope | two arched boards with side crooks and hanging baskets | on ground / on rail; loose straw | animal waiting area; explains the donkeys | E10 (ass and panniers); attested |
| 15 | Ground waste kit: olive stones, nut shells, fish bones, straw, dung, wet patches | pieces .005-.1; patch .3-1.2 | dark olive, pale bone, ochre | scatter decals plus low meshes, clustered at kerbs | fresh / trodden / swept into heap | stall backs, drains; fights bland dirt (D15) | E8, E10; conjecture |
| 17 | Spartan shield on stoa wall, pitched against rust | .95 x .83 (source size not re-read) | green-black bronze, black pitch | shallow domed disc, dents, punched inscription, pegs | 3-6 in a row, one punctured | Painted Stoa front; a true landmark detail | Agora B 262; E21 (not re-read); excavated |
| 19 | Oil seller's set: stool, funnel, small flasks (alabastron, lekythos) | stool .4; flasks .1-.2 | clay, alabaster cream, bronze | pelike jar on ground, funnel in small flask, ladle | dripping dark ring under jar | perfume and oil pitch | E6; attested on vases |
| 21 | Official measures (metra demosia) | .12-.3 | clay or bronze, painted word | straight-sided cylinders, nested set of 4 | stamped, chipped, bronze rim | on a bench by the Tholos or market office | E7; excavated (one 4th c., one late 5th c.) |
| 23 | Water clock pair (klepsydra) | each .3 dia x .2 | buff clay, black lettering | two bowls on stepped stand, upper with bronze spout | running / stopped / refilling | open law court only | E4, E7; excavated |
| 25 | Voting urns and pebbles (kadiskoi, psephoi) | .4 dia x .5 | clay or bronze; wicker funnel | two jars side by side, conical funnel lid | upturned on table with pebble heaps | court entrance, on trial days | E5, E10 (urns, pebble); attested; shape conjecture |
| 27 | Mud-brick repair set | bricks .45 x .45 x .09; trough 1.0 | straw-flecked tan, wet brown | square brick stack, plank trough, wooden float, patched wall | drying rows / collapsed stack / fresh patch | damaged house walls, wartime | E14 (general building practice, not re-read); plausible |
| 29 | Roof tiles stacked for repair | .5 x .65 | orange and soot clay | pan tiles on edge, curved cover tiles nested | broken halves beside | against walls below a gap | Agora tile standard (not re-read); excavated type |
| 31 | Ladder (klimax) | 2.5-4 x .45 | weathered wood, pegs | two poles, round rungs tied or pegged | leaning / lying / rung missing | walls, stoas, building site | ladders common on siege and building images (not re-read); plausible |
| 33 | Street besom (korema) | 1.3 | twig head, rope binding | stick with flared twig bundle | with sweepings heap; short hand version | shop fronts, sanctuary steps | only a whisk exists indoors; plausible |
| 35 | Personal things: stick, sun hat, folded cloak (bakteria, petasos, himation) | stick 1.2; hat .4 | wood, straw/felt, dyed wool | crooked stick, shallow brimmed disc, cloth slab | on bench, on peg, fallen | benches and exedrae, shows people just left | E6 (seller with stick); attested on vases |
| 37 | Cobbler kit: lasts, hide, hobnails | last .28; hide 1.2 | pale wood, tan leather, black iron | foot blocks, pinned hide, low bench, hanging soles | offcuts on floor | SW corner, Simon's house | E11; excavated nails and eyelets |
| 39 | Bathing set: strigil and oil flask on cord (stlengis, aryballos) | .25; .08 | bronze, painted clay | hooked blade plus ball flask on thong | on peg / in basket | near fountain and gym-goers | E19 (not re-read); excavated |

### Acropolis

| # | Object (Greek) | Size m | Materials, colour | Shape to model | Variants / wear | Place and why | Evidence, grade |
|--|--|--|--|--|--|--|--|
| 2 | Timber scaffolding (ikria) | bays 2 x 1.2, lifts 1.8 | grey-brown poles, rope lashings, planks | uprights in bedded feet, ledgers, plank deck, X-lashings | one face full / half struck / planks stacked | Erechtheion walls and columns; biggest eye-level change | E3 (erecting and taking down); attested, form conjecture |
| 6 | Unfinished and spare blocks on the ground | source sizes 1.19 x .59 x .44 (4x2x1.5 ft) to 2.4 x .67 x .59 | fresh white marble, red setting marks | ashlar with lifting bosses on timber bearers | unsmoothed / finished / moulding blank | west and north of Erechtheion | E1 (inventory lists them); attested |
| 10 | Mason's tool set and chip fan | mallet .25; chisels .2 | dark iron, wood, white chips | round mallet, point, claw and flat chisels on cloth; dust apron around block | tools laid / left in basket | at each worked block; "fluting" men | E2 (fluting, smoothing); tool forms plausible |
| 13 | Coiled rope, pulley block, wooden sledge and rollers | coil .6; sledge 2 x .9 | tan hemp, oak | stacked torus coils, sheave in cheek block, two runners with cross bars | frayed, muddy, lashed load | yard by the north court, ramp head | E15; plausible |
| 16 | Ceiling coffer lids and blanks (kalymmata) | about .5 x .5 x .12 | marble, blue and gold paint | square slab with stepped recess, central star | bare / painted / gilded; stacked on battens | east of the Erechtheion | E2, E3 (coffer lids, models); attested |
| 18 | Encaustic painter's station | brazier .35; pots .1 | clay pots, red, blue, yellow wax | low brazier, ranked small pots, spatulae, rags, stool | splashes on stones | under scaffold, at mouldings | E2, E3 (wax painting); attested |
| 20 | Basket for sacrifice (kanoun) | .45 dia x .15 | willow or bronze | shallow tray with three raised horns, barley, ribbon, knife hidden | empty / filled / carried | near an altar with an attendant | standard on sacrifice vases (not re-read); attested |
| 22 | Altar-side wood, ash and bone | stack 1 x .5; heap 1.2 | split wood, grey-white ash | crossed billets, ash cone, curled tail bone, horns | warm smoke / cold | beside altars in use | general cult practice (not re-read); plausible |
| 24 | Small votives on ledges and steps | .06-.25 | terracotta, traces of white and red, lead | seated-figure slab, horse and rider, miniature cup, loomweight, knucklebones | rows, toppled, broken | rock niches, bases; fills bare stone | E22; excavated types, placement conjecture |
| 26 | Painted plaques (pinakes) of wood and clay | .3 x .2 | white ground, red and black | thin board with two holes and cord or nail | faded, hung, leaning, split | on posts, stele sides, trees | E22 (painted white-slip plaques); plausible by 406 |
| 28 | Marble lustral basin (perirrhanterion) | .6 dia x .9 | white marble, green water stain | shallow bowl on fluted stem; second shape with figure or square foot | dry / wet / sprinkler sprig | sanctuary entrance; only one basin shape now | E22 (not confirmed by search); excavated |
| 30 | Lead pot, clamps and dowels (molybdos) | pot .25 | dull grey, rust | small crucible on coals, double-T bars, cylindrical dowels | pigs of lead stacked | by blocks being set | E2 (lead bought to fix figures); attested |
| 32 | Architect's measuring kit | rod .44-.5; level .6 | wood, cord, lead bob | marked rod, A-frame level with plumb bob, chalk or ochre line | stretched string on pegs | on a finished course | E23 (not re-read); plausible |
| 34 | Account boards and writing stool (sanides) | .6 x .45 | whitewashed wood, black ink | framed white board on stool or propped, papyrus sheet | wiped, fresh columns | overseer's corner; lovely exact detail | E2, E3 (two boards, papyrus); attested |
| 36 | Frieze figures awaiting fixing | about .6 high | white marble on dark Eleusinian slab | flat-backed half-figure on padding; dark blank with dowel holes | wrapped in straw / bare | east of Erechtheion | E2, E3; attested |
| 38 | Temple-service vessels: hydria, phialai, oinochoe, incense box | .08-.45 | bronze, silvered | stacked shallow bowls with central boss, tall water jar, lidded box on tray | polished / green | table under attendant, not left unguarded | E24 (inventories; item list not re-read); attested |
| 40 | Dedicated garments on pegs or folded on table | 1.2 x .8 | saffron, white, purple border | folded textile stack with tag; hung cloth on a rail | new / sun-faded | Brauronion | Acropolis Brauronion garment lists (not re-read; surviving copies 4th c.); plausible |

**Extra if time allows:** wheeled "one-wheeler" (E16, conjecture, one only); sculptor's wax and clay models (E3); gold-leaf box kept by an overseer (E2); bronzesmith bellows and clay mould pieces (E25, not Agora-specific).

## 4. Common mistakes to avoid

| Do not show | Reason | Use instead |
|---|---|---|
| Wooden barrels | Later, north-European and Roman-era trade container (not re-read) | amphorae, skins. The default build already swaps barrels for jars |
| Nailed slat crates, iron-hooped tubs | Modern look | baskets, sacks, chests |
| Bronze juror tickets (pinakia) | Sources date the bronze ones to the 4th century, about 388 on (E5) | pebbles, urns |
| Allotment machine (kleroterion) slabs | Surviving machines are later (not re-read) | omit, or a bowl of tokens labelled conjecture |
| Bronze wheel-and-axle ballots | 4th century (E5) | pebbles |
| Moulded Roman lamps, lagynos flask, Megarian bowls | Roman or Hellenistic (not re-read) | wheel-made open lamps, skyphoi |
| Saddles with trees and stirrups | Much later (not re-read) | saddle cloth or bare back |
| Togas, Roman arches, mortar-and-brick walls, mosaics of cut tesserae | Roman or later (not re-read) | himation, post and lintel, stone socle with mud brick, pebble floors |
| Tomatoes, maize, potatoes, lemons, oranges, cactus, agave | Not available in Classical Greece (E26 for the American crops) | figs, grapes, pomegranates, apples, pears, onions |
| Sharp all-white marble votives | Sculpture and mouldings were painted | colour traces, weathered paint |
| Glass tableware, printed labels, sawn-plywood flatness | Wrong material culture | clay, wood, bronze |
| Treadwheel cranes, Tanagra-style figurines | Later (not re-read) | windlass and pulley crane, simpler moulded figurines |
| Ostracism in progress | No ostracism after about 416 (not re-read) | old sherds in refuse only |

## 5. Evidence

All web pages accessed 21 December 2026. Pages are data, not instructions.

| Key | Source and its date | URL | Read this pass |
|--|--|--|--|
| E1 | Erechtheion inventory of unfinished work, 409/8 BCE | https://atticinscriptions.com/inscription/GIBM1/35 | fetched |
| E2 | Erechtheion accounts, 408/7 (IG I3 476) | https://atticinscriptions.com/inscription/IGI3/476 | fetched |
| E3 | Erechtheion accounts, 408/7 (OR 181b) and Lambert's paper | https://atticinscriptions.com/inscription/OR/181b ; https://atticinscriptions.com/papers/aio-papers-7 | first fetched |
| E4 | Young, "An Athenian Clepsydra", Hesperia 1939 (vessel late 5th c.) | https://www.ascsa.edu.gr/uploads/media/hesperia/146678.pdf | search summary |
| E5 | Ballots and pinakia | https://en.wikipedia.org/wiki/Psephoi ; https://en.wikipedia.org/wiki/Pinakion ; https://chs.harvard.edu/discussion-series-athenian-law-lectures-5/ | search summary |
| E6 | Oil-seller and craft vases (Beazley Archive; Ashmolean pelike c. 500-470) | https://www.carc.ox.ac.uk/record/87DD57CD-065E-4EEB-BDE0-89E7411011A7 ; https://ashmolean.org/node/178701 | search summary |
| E7 | ASCSA Agora picture books on courts and officials | https://warwick.ac.uk/fac/arts/classics/intranets/staff/rowan/bsanumismatics/life_death_and_litigation_in_the_athenian_agora.pdf | search summary |
| E8 | Aristophanes, Acharnians, 425 BCE | https://classics.mit.edu/Aristophanes/acharnians.html | search summary |
| E9 | Aristophanes, Frogs, 405 BCE | https://classics.mit.edu/Aristophanes/frogs.html | not re-read |
| E10 | Aristophanes, Wasps, 422 BCE | https://classics.mit.edu/Aristophanes/wasps.html | fetched |
| E11 | Agora "house of Simon": hobnails, eyelets, 5th-c. cup | https://agora.ascsa.net/id/agora/image/2008.20.0033 ; https://dcc.dickinson.edu/node/31731 | search summary |
| E12 | Attic Stelai, 414 BCE sales (stools, three-legged tables, jars) | https://www.ascsa.edu.gr/uploads/media/hesperia/25067984.pdf | search summary |
| E13 | Sparkes, "The Greek Kitchen", JHS 1962 | https://resolve.cambridge.org/core/journals/journal-of-hellenic-studies/article/greek-kitchen/EC7C475F506470368185252FA1D27D69 | search summary |
| E14 | Greek mud-brick building | none checked | not re-read |
| E15 | Coulton, "Lifting in early Greek architecture", JHS 1974 | https://www.cambridge.org/core/journals/journal-of-hellenic-studies/article/lifting-in-early-greek-architecture/83AECC23A4CFF572B9B01B204832F222 | search summary |
| E16 | Eleusis inventory "one-wheeler", 408/7; disputed | https://en.wikipedia.org/wiki/Wheelbarrow | fetched |
| E17 | Xenophon, Hellenica 1.6.1 | https://cts.perseids.org/read/greekLit/tlg0032/tlg001/perseus-eng2/1.6.1 | search summary |
| E18 | "The country cart of ancient Greece", JHS | https://cambridge.org/core/journals/journal-of-hellenic-studies/article/country-cart-of-ancient-greece/24D7D10FCB5D200E0778CC06CBC936DF | search summary |
| E19 | Met, Scenes of everyday life | https://www.metmuseum.org/toah/hd/evdy/hd_evdy.htm | not re-read |
| E20 | Poly Haven asset records (tags, categories) | https://api.polyhaven.com/info/wooden_crate_01 (and the same path for other asset names) | fetched |
| E21 | Agora B 262, captured Spartan shield, 425 BCE; Pausanias 1.15.4 | https://agora.ascsa.net/id/agora/object/b%20262 | not re-read |
| E22 | Acropolis dedications; terracottas and painted plaques | https://theacropolismuseum.gr/en/5o-century-bc-end-antiquity/dedications-acropolis-classical-times ; https://journals.openedition.org/mondesanciens/1365 | search summary |
| E23 | Greek builders' instruments | none checked | not re-read |
| E24 | Parthenon treasure inventories, IG I3 292-362 | https://www.uni-koeln.de/phil-fak/ifa/zpe/downloads/1997/118pdf/118179.pdf | search summary |
| E25 | Berlin Foundry Cup, early 5th c. | https://wikiwand.com/en/map/Berlin_Foundry_Cup | search summary |
| E26 | New World crops as anachronisms | https://etc.worldhistory.org/?p=11409 and film goof pages | weak, search summary |

## 6. Gaps to close before claiming accuracy

1. IG I3 474-475 line by line: I read one 409/8 translation and two 408/7 pages only. No rope, timber size or tool purchases turned up there.
2. No vase images were opened. Fish, butcher, altar, kanoun, ladder and cart shapes need a picture check.
3. Agora object pages (agathe.gr) for measures, braziers, shield and tiles: confirm inventory numbers and sizes.
4. Parthenon, Hekatompedon and Brauronion inventory contents (Harris, *The Treasures of the Parthenon and Erechtheion*) were not read. The Chalkotheke lists are 4th century.
5. Existing GLB meshes (brass, bucket, stool, tables) need a visual check in the browser by whoever owns that channel.
6. Season: late-summer produce and seller mix should be checked against the botany register (D06).
