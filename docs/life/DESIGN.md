# The Front Door: how Athens becomes a game

Written by the lead on 23 December 2026, after playing and reading the game as it was. It is the contract for everybody who builds on it. The code in `src/life/life.js`, `src/game/quests.js` and `src/game/packs.js` is the other half of this contract. History comes from `docs/life/HISTORY.md`, principles from `docs/life/DESIGN-RESEARCH.md`; where they correct this page, they win, and you say so.

## 1. What the owner asked for
A game as much as a living museum. Things to interact with, every monument a place to learn about. World-class, open world, with quests, tasks and a main storyline. Fun and rewarding, playable for a long time. People to talk to, money to earn, supplies to buy. The main character sets up a homestead, builds it up, and may become an important figure through what he does. A history lesson in every major mission. Tension and pressure, no violence.

## 2. The audit: what we have, what is missing
**Strong, keep and build on:** Lykos and the story "The Meal Tub"; the quiet, dry writing; talk scenes with real cameras and choices; the quest engine; Mikon as the hint system; hands-on work (kiln, flutes, winnowing, well, grapes); Korax the horse; asking the way; a map that remembers where he has walked; labels that separate known, inferred and invented.

**Missing, in order of harm:**
1. *No reason to come back.* The story ends after an hour and nothing goes on. Nothing the player does changes the city or his place in it.
2. *Nothing to earn, buy, own or make better.* The pay he gets in Act 1 is never spent.
3. *People are scenery.* Hundreds walk about; about thirty can be spoken to.
4. *Monuments are plaques.* One card per place, read once, never used again.
5. *No pressure.* Time passes and means nothing. Nothing can be late, lost, dear or scarce.
6. *Too many keys for one idea.* E talks, X looks, L reads, and the player must know which.
7. *Nothing tells him what he can do now,* what day it is, what he has, or what waits for him.
8. *Six side tasks* in a city of this size.

## 3. The idea in one sentence
**A man who was somebody's property gets a front door of his own, and in the end the city knocks on it.**
In "The Meal Tub" he does not know what to do with the front of a street. Everything in the game turns that into play: get a door, keep it, fill the house behind it, and become somebody whose door people come to. We never say this aloud.

## 4. Loops
| Length | What he does | What he gets | Why he goes on |
|---|---|---|---|
| 30 seconds | walks, sees something with a name, does one thing with it | a line, a coin, a discovery, a sound | the next one is in sight |
| 5 minutes | one errand, piece of work, haggle, talk or look at a monument | obols, goods, a skill, a name, a page in the book | it opens a price, a person, a place |
| One day (about 25 minutes from waking to dark) | morning at the door, work, market, people, evening at the hearth | food, money for the rent, one visible thing better at home | tomorrow's festival, ship, knock, weather |
| One month (6 lived days) | earns what falls due on "old and new", the last day | a season's change, a festival, a chapter | the next chapter has a day |
| The whole (about 120 lived days, Metageitnion 406 to spring 404) | from a stranger to a name in the city | a full house, a crown, an ending that remembers | after the end, life goes on |
**Play the day, live the week.** Each month has six lived days. When he goes to sleep, the days until the next one pass in one night: the work he has chosen for them (`life.jobs`, `s.job`), the bread, the builders, the kiln, the garden. `life.dawn()` counts it (`_reckon`) and the night page tells it in three sentences and one line about tomorrow. So prices stay true, walls grow at a believable speed, and no job has to be done by hand more than once or twice. Every night is a good place to stop.
He may also let days pass. Nobody has to grind: main chapters never ask for more than an ordinary week's earnings.

## 5. Systems and their rules
**Money.** Obols are the unit in code. Shown as drachmas and obols; the four-drachma coin is called an owl. A skilled day is worth 6 obols, a labourer's 3 to 4, a juror's 3, the poor relief 2. Food for one is about an obol a day, bought by itself if the larder is empty. A month's rent for the yard is about 18. He starts with 48. First real purchase within 20 minutes of reaching the city. Per lived day a carrier makes about 15 obols from the days between, a skilled man about 30, and 5 to 15 more from what he does with his own hands. The house costs about 220 drachmas in all, its first stages also payable in labour and favours. Money must always have something better to do than lie in a chest: the house, the household, gifts, vows, chorus, neighbours' loans, grain before the siege.
**Goods.** In the satchel (12 kg, more with a basket, a handcart, a donkey) and in store at home. Prices breathe with season, supply and news, and speak of the war.
**A good name**, kept by seven circles (`name.js`). Never shown as a number: people greet him differently, ask him in, lend, warn, knock. Six ranks from "A stranger" to "A name in the city". Harm counts in full, and can be made good.
**Hands.** Seven skills learned by doing. Better hands: better ware, better pay, shorter work, new work. Never a menu of points to spend.
**Days.** `calendar.js`. Rent and debts fall due on the old and new day. Food is eaten daily: a hungry man is slower and works worse, and nobody dies.
**Home.** The ruined yard beside Myrto's, inside the Dipylon. It grows in stages that one sees from the street.
**Knowledge** is a tool. What he has noticed at a monument earns money (he shows foreigners round), wins arguments (law, precedent, weights), opens talk, and solves tasks. We never set a quiz. A person needs to know something, and he does or does not.
**Pressure without violence**, always announced, always survivable, never by surprise at save time:
rent on the last day · a gate that closes at dark · the water clock in court · a boat in a rising wind · a kiln that runs too hot · food that spoils · bad coin · a rumour · a lost child at a festival · a fire and a chain of buckets · the night watch with its bell · a race · a neighbour in need when he has just enough for himself · the siege. Failure changes what happens next; it is never a black screen and "try again".

**Fair pressure.** Announced a lived day ahead · seen in the world, not in a counter · two ways out, one of which costs only pride · failing opens a scene · the price is time, money or standing, never the home, a friend or the save · at most two at once · the clock stands still in talk, pages and menus · each one slows down or switches off with `life.pressure` (full, gentle, off).
**We never pay for looking, reading or learning.** We pay for work, trade and service. Gifts come later and unannounced. What people say about a deed names what he did, not what he should do next.
**Consequences live in people.** Each remembered choice (`flags`) gets three later mentions by somebody, somewhere else, a day or two later, before anybody writes a new choice.
**Learning:** one question, one thing for the hands, one person who cares, one later use. Meet it, use it, use it again one to three lived days later, tell somebody. First layer at most 50 words, second on request up to 150, every line marked attested, likely or ours.

## 6. The main story, in five books
Book One exists. Every mission has: a person who wants something, a thing for the hands or feet or head, a choice that is remembered, a place in the real city, a turn, and **one lesson that the player needs in order to do it**. The lesson card comes after the deed and is at most 70 words, with its source and whether it is attested, inferred or disputed.

**One. The Meal Tub** (Metageitnion to Maimakterion 406). As built. The yard next door opens as soon as Myrto's kiln has been fired, so home and work run beside the story.
**Two. The House Next Door** (Maimakterion to Gamelion). *Four walls*: neighbours raise a room in a day. *Fire from a neighbour*: the hearth, figs and nuts over a new member of the house (Mikon). *Whose man are you*: somebody says that Lykos was never properly freed and wants money to forget it. He looks for witnesses; arbitration; then the court with its water clock. *The old temple*: at night the old temple of Athena burns (Xenophon, Hellenika 1.6.1; date and passage disputed, say so): buckets, people, what to carry out.
**Three. The Chorus Is One Short** (Gamelion to Elaphebolion 405). Pamphilos has to pay for a comic chorus and would rather not. Costumes on a budget, a boy who can sing, a rehearsal on the beat, the Lenaia, a poet who tells the city to forgive (our words, no quotation). Then the Anthesteria, when the dead walk: he has a door now, and four men to open it for.
**Four. The Grain Road** (Mounichion to Boedromion 405). A share in a ship. The harbour, measures, a loan on a hull. The fleet leaves with friends in it. Then the night the Paralos came in, and the crying went up along the Long Walls from the harbour to the city, one man passing it to the next (Hellenika 2.2.3): he is on that road.
**Five. The Long Winter** (Maimakterion 405 to Mounichion 404). The harbours blocked. What is in the store, who is at the table, who is at the door. The lists of the dishonoured are wiped. Korax eats too. The walls come down to the sound of pipes (2.2.23), and he carries one stone home for his doorstep. Then his neighbours meet, and what they say about him depends on everything. A card tells what came after. Life goes on for as long as the player likes.

## 7. What a player can do with anything
**E does the obvious thing** with whatever is in front of him: talk, look, take, open, sit, buy, work. **Hold E** (or press R) shows what else is possible with it: at most five choices, each a short verb. X and L keep working for those who know them. Offers carry `more:[{text,act}]` for this.
On a gamepad A does the obvious thing in talk and on pages; the pad's act button does it in the street. At most three things are on the screen while he walks, each leaves by itself, and the empty view is the normal one. A marker or a line on the ground is only for those who switch it on.
People: greet, ask about this place, ask for news, ask for work, buy or sell, give, show, promise.
Places: look closely, touch, leave something, ask somebody who knows, sit down.

## 8. Contract
- `Life` (`src/life/life.js`) holds `purse, satchel, stash, name, skill`, the calendar, debts, lessons, news. Plugins have the shape described at the head of that file and live in `src/life/<area>/index.js`. Own state: `life.mine(id)`, plain data, with `fresh()` and `clean(raw)`.
- **Quests are packs**: `src/game/pack-<area>.js`, plain data, joined in `src/game/packs.js`. New step kinds: `life {want}`, `work {work, at, need, prompt}`. New fields: step and quest `reward`, `lesson`; quest `when`, `days`, `late`, `open`, `close`; cast `want`; asks `want`. Words for wants and rewards are in `life.wants` and `life.gives`; a plugin can add words.
- **Work for the hands** is a class in `src/life/<area>/works/`, listed in `works` in `src/life/plugins.js`: `new Work(life,opts,done)`, `begin() update(dt) key(e) pad(act,way) gone()`, `done(score 0..1)` or `done(null)` when he gives up. 20 to 90 seconds. Playable with keys, gamepad and touch, readable without sound, playable without time pressure when `life.host.settings.calm` is true.
- **Pages** use `src/life/screen.js`. Styles in your own css file, imported by your plugin, with the variables of `src/ui/experience.css`. One visual language: papyrus card for reading, words in the view for glancing, clay red for the one thing to press. No icons from a font, no emoji: draw small marks as SVG like `story-drawings.js`.
- **Events** go over `src/game/bus.js` as `life:coin, goods, moved, day, name, skill, debt, late, paid, lesson, noted, news, tip, ate, worked, open`. The HUD listens; nobody calls the HUD.
- The picture comes first: nothing may be loaded before the first picture, no plugin may use more than 0.3 ms a frame, geometry is merged and uses existing finishes (`declareFinish`, `declareRole`), nothing is allocated each frame.
- Free roam, guided walks, picture links and film hooks stay as they are.

## 9. Who owns which files
| Area | Files |
|---|---|
| core (lead) | `src/life/*.js`, `src/game/quests.js`, `packs.js`, `save.js`, joins in `story-mode.js` |
| home | `src/life/home/`, `src/world/home-plot.js`, `src/game/pack-home.js` |
| market | `src/life/market/`, `src/life/goods.js`, `docs/life/PRICES.md`, `src/game/pack-market.js` |
| trades | `src/life/trades/`, `src/game/pack-trades.js` |
| people | `src/life/people/`, `src/game/pack-people.js` |
| book of the city | `src/life/book/`, `src/data/learn/` |
| hud, map, journal, first half hour | `src/life/hud/`, `src/ui/` except `touch.js` |
| story, books two and three | `src/game/pack-two.js`, `pack-three.js`, `src/life/court/` |
| story, books four and five, festivals | `src/game/pack-four.js`, `pack-five.js`, `src/life/days/` |
Need a change in somebody else's file? Make the smallest one, name it in your report. Never rename an id that is in a save.

## 10. How it should sound
Like `src/game/story-text.js` and `story-side.js`: read them first. Plain modern English, short sentences, dry, people talk past each other a little, hands and things rather than feelings. No fake-old speech, no em dashes, no exclamation marks in narration, no speeches about history. Nothing quoted from an ancient text or a modern translation: paraphrase and cite. Real people who lived (Sokrates, Theramenes, Aristophanes, Kleophon, Xenophon) are seen seldom, say little, and nothing is put in their mouths as a quotation. Slavery is neither prettified nor shown for effect: Lykos was one, and notices. No sexual content; a brothel is a building one walks past. Nobody is killed on the screen.
Greek names in the project's spelling (Kerameikos, Dionysos, Sokrates).

## 11. Is it good? Questions the critic asks
1. Do I always know one thing I could do next, and do I want to? 2. Did something happen in the last two minutes that I did not expect? 3. Did I use something I had learned? 4. Did a choice come back to me? 5. Was I under pressure at least once an hour, and could I see it coming? 6. Is there something at home I am saving for? 7. Do I remember three people by name? 8. Could I explain one thing about Athens at dinner tonight? 9. Can I put it down at any moment and find my place again? 10. Is any line dull, false or modern?
