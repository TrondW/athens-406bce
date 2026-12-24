# The game (design by the lead, 22 December; owner asked for it)

The owner asked for: play modes, quests, a narrative with a main person, a walking and control system with running that feels as good as a big studio's, a map mode, polished controls, a decision on riding in the city, more detail in people, animals, statues and objects, and natural sound.

Tone: a serious, human, quiet historical drama in a real place. No magic, no fantasy, no combat system, no glowing markers in the sky, no points popping up. Polish of a big studio, restraint of a good museum. No nudity, no sexual content, nobody is killed on screen.

## Hero and story: "The Meal Tub"
**The full story with scenes and lines is now in `briefs/STORY.md`; where it differs from this summary, STORY.md wins.**
Anchor: Xenophon, Hellenika 1.6.24-1.7.35. After the sea victory at Arginousai (summer 406) a storm stopped the rescue of the shipwrecked. A nameless man told the Assembly he had been saved on a meal tub, and that the drowning had charged him to report that the generals did not pick up the men who had been bravest for their country (1.7.11). Six generals were condemned; Sokrates, one of the presiding prytaneis, alone refused to put the unlawful motion (1.7.15). Slaves who rowed were freed and given citizen standing (Aristophanes, Frogs 693-694; Hellanikos FGrH 323a F25).
The player IS that man. The name, his past and every private scene are our invention, and the Journal says so.
- **Lykos**, about 22, raised as an enslaved boy in a potter's yard in the Kerameikos; rowed at Arginousai; free for nine days. Short working chiton, belt, sandals, a felt cap (pilos) at his belt, a small leather bag with the dead men's things. Sunburnt, rope-scarred hands. Knows the back lanes, not the front doors.
- Act 1 *Ashore*: Zea harbour at first light. Learn to walk, look, talk, run. Up to the city between the Long Walls (on foot, by cart, or skip), in at a gate.
- Act 2 *Four things in a bag*: he carries a ring, a strigil, a painted cup's foot and a knucklebone from four shipmates. Find four households from what he remembers of their talk: a potter's widow (Kerameikos), a cavalryman's father (Melite; lends the horse), a ribbon-seller's mother (Agora), a stone-carver who worked on the Erechtheion (Acropolis; the building accounts IG I3 474-479 name citizens, metics and slaves side by side at a drachma a day).
- Act 3 *What the sea said*: people who want his words for or against the generals find him. Theramenes' men (families in black, heads shaved: 1.7.8), and a friend of the generals. The player gathers accounts of the storm.
- Act 4 *The presidents*: Tholos and Council house at night; Sokrates (rendered with respect, from the portrait tradition, few words, none invented as quotation) asks him only what he saw.
- Act 5 *The hill*: the Pnyx. The player chooses what to say: the whole truth, only the charge, or nothing. History does not change (the six die, Athens soon regrets it: 1.7.35); what changes is how Lykos and the four families live with it. Epilogue at the public tomb: the empty bier spread for the missing (Thucydides 2.34.3).
Total main story 60 to 90 minutes; each act playable by itself from the menu. The trial fell in October at the Apatouria: move the date on a card between Acts 3 and 4.
- Side tasks (10 or more, 3 to 8 minutes each, each teaching something true): a stray goat, the Skythian archer's red rope before the Assembly, carry water before the jar runs dry, match sherds in the potter's yard, a chorus in rehearsal, knucklebones, buy an Assembly-day supper with real prices, a curse tablet found in a well, race a horse to the Academy, read the law about the olive tree.
- Things to find: "voices", about 24 real inscriptions, ostraka and pots placed where they belong (use the museum notes in src/data).

## Play modes (title screen)
Story · Free roam (walk or ride anywhere, day passes) · Guided walks (the museum mode that exists) · Photo. Plus a Challenge list in the Journal (runs, rides, finds; best times kept locally).

## The horse: yes, with period rules
Cavalry (about 1,000) exercised in and near the Agora; Xenophon wrote on it (Hipparchikos 3; On Horsemanship). So Lykos exercises a horse for the cavalryman's father. No stirrups, no built saddle: bareback or a cloth, bit and reins, mounting by a leap or from a block. Horse of Greek size (about 1.35-1.45 m at the withers), roached or flowing mane, as on the Parthenon frieze. Ride on broad roads, outside the gates, Academy, Hippodrome, Phaleron. In crowds it walks. Not on the Acropolis, in sanctuaries, on stairs or indoors: Lykos dismounts and ties it, someone says why.

## Code contract
- `src/game/bus.js` : `on(name,fn)`, `off`, `emit(name,data)`. Created by whoever comes first, exactly these three.
- **hero** owns `src/core/walker_controller.js`, `src/core/walking-camera.js`, `src/game/hero*.js`, `src/game/horse*.js`, `src/ui/touch.js`. Exposes `game.hero = { kind:'foot'|'horse', view:'first'|'third', setView(v), lock(reason), release(reason), faceTo(x,z), play(gesture), hold(itemId|null), position, speed, mount(id), dismount() }`. Emits `step{surface,foot,speed}`, `land{height}`, `hoof{surface,gait}`, `mount`, `dismount`, `jump`.
- **story** owns `src/game/story*.js`, `src/game/quests*.js`, `src/game/talk*.js`, `src/game/save.js`, `src/ui/*` except touch. Emits `quest{id,state}`, `talk{who,on}`, `act{n}`, `place{id}`. Interact key E / gamepad X.
- **people** owns bodies and animals: named characters come from `src/living/cast.js`: `cast.place(id,{x,z,yaw,clip})`, `cast.remove(id)`, `cast.look(id,point)`, `cast.clip(id,name)`. Until it exists, story places standing figures through the existing hooks.
- **sound** owns `src/core/athens_audio.js`, `src/core/soundscape.js`, `src/game/music*.js`; it only listens to the bus.
- Everything is lazy: nothing of the game may delay the first picture. Picture links (`view=…&walk=0`) and film hooks must keep working unchanged, in first person, with no hero visible. Saves go in localStorage under `athens.game.1`, versioned, wrapped in try/catch.
- All text in plain modern English, short sentences, no fake-archaic speech, no em dashes; Greek names in the project's spelling. No quotations from modern translations: paraphrase, cite the passage.
