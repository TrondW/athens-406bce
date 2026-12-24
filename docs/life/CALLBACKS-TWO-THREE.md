# Books two and three: what later books may call back

For the author of book four. The names and ids are fixed. Code: `src/game/pack-two.js`, `src/game/pack-three.js`, `src/life/court/`, `src/life/sets/`. Test every flag as if it could be missing.

**Status.** Both books stand and are played through in tests (`test/books-two-three.test.mjs`). This list matches the code.

## When
Book two: quests `b2-wall`, `b2-fire`, `b2-claim`, `b2-bench`, `b2-table`, `b2-court`, `b2-temple` (Maimakterion 12 to Poseideon 24). Book three: `b3-money`, `b3-boy`, `b3-cloth`, `b3-steps`, `b3-lenaia`, `b3-jugs`, `b3-door` (Poseideon 30 to Elaphebolion 12). Book four can begin with `needs:['b3-door']`.

## New people (id: who)
- `timokles`: lives from accusing people, polite, frightened of being nobody. Claims that Lykos owes 54 drachmas to the heirs of Kleomedes, his dead owner. Passes buckets beside him at the fire. Asks to dance in the chorus.
- `karion-b2` (not `karion`, who is the goat boy of a side story): freed rower, sells sponges, paid Timokles to be quiet.
- `phanias`: tunes harps, deaf on the left, arbitrator.
- `krates-b2`: potter uphill, brings nine buckets. `b2-guard`: the priestess's helper. `b2-treasurer`: a treasurer of Athena in one sandal. `b2-clerk`: clerk of the court, has a cold.
- `euthias`: comic poet, has come last three times. `midon`: piper. `glaukias`: ten years old, sings, son of `satyra`, who sells salt at the big gate.
- Used again, not ours: `myrto`, `mikon`, `philinna`, `pamphilos`, `simias`, `clerk`, `smikythion` (a juror for nineteen years), `moschion`.

## Choices (in `state.flags`)
| flag | values | what it was |
|---|---|---|
| `b2:gap` | door, wall | a door between Myrto's yard and the next plot, or none |
| `b2:hands` | krates, gate | who helped to raise the wall |
| `b2:coal` | smikythion, philinna | whose fire he carried home |
| `b2:out` | a number: 1, 2 … (missing if never) | how often the coals went out on the way |
| `b2:hush` | laugh, price, proof | his answer when Timokles offered to forget |
| `b2:karion` | speak, rest | asked a frightened man to stand up in court, or spared him |
| `b2:table` | fair, even | how the arbitration went |
| `b2:offer` | city, whole | why he would not pay half |
| `b2:cloak` | own, lent | in his own cloak in court, or in dead Theodoros' |
| `b2:said` | was, free | said “I was a slave”, or only “I am free” |
| `b2:verdict` | won, lost | the court; `b2:votes` is the number of pebbles for him, of 201 |
| `b2:save` | cloth, boxes | carried the old robe out of the fire, or the accounts |
| `b2:line` | roof, column | saved the old roof, or Sannion's column on the new temple |
| `b3:timokles` | in, out | let him dance in the chorus |
| `b3:boy` | wage, letters | what Glaukias gets for singing |
| `b3:look` | sail, blue, bare | what the chorus of oars wore |
| `b3:speech` | keep, soften | what he told Pamphilos about the poet's plea to forgive |
| `b3:gap` | fill, open | closed the empty place in the line at the end of the play, or left it open |
| `b3:told` | oars, quay | how he told the poet what rowing is |
| `b3:place` | fourth, fifth | the place of the play among five; the real first three that year were Aristophanes, Phrynichos and Plato |
| `b3:jug` | won, lost | the drinking match |
| `b3:bowls` | door, table | where he set the four bowls for the dead |
| `b3:sea` | row, wait | what he said when rowers were asked for |

## Promises still open
- **Moschion** stood up for him in court and wants the same when Timokles or another comes for him.
- **The street's pot** (only if `b2:verdict` is lost): the neighbours paid the 54 drachmas; he owes it to them, without a day.
- **The accounts of Athena**: the treasurer found a mistake in the sums on the night of the fire. Nobody has asked yet in whose favour.
- **The name in the theatre**: at the Dionysia somebody calls out that Lykos is free. From then on nobody in Athens can say that he has not heard it.
- **Forgiving**: Pamphilos paid for a play that asked the city to forgive those who left his son in the water. He has not said that he does.
- **The empty place** in the line: four of the dead (Sosias, Theodoros, Timon, Sannion) come to his door at the Anthesteria.
- **The sea**: rowers are wanted for the spring. He has said yes, or not yet.

## Objects
A black foot or a cracked edge on Sannion's column at the Erechtheion (`b2:line`), in words only; the city does not change. `b2list`, the line “Lykos, of Kleomedes”, stays in his bag.
