// The house, one stage after another: what it takes and what it opens. Plain
// data. What it cost to build a house is not recorded anywhere, so the ladder
// of stages and its sums are a GAME CHOICE: 960 obols (160 drachmas) if every
// load is bought, and 180 obols for the ground. What is attested, from the
// auctions of 414 (W. K. Pritchett, The Attic Stelai II, Hesperia 25, 1956; IG
// I3 421-430): plots at 10 to 105 drachmas, a small house in the country at
// 105, a door at 20 drachmas 4 obols, a hive with its bees at 17 drachmas 2
// obols. See docs/life/HISTORY.md, sections 2 and 4.
//
// goods: loads that must lie in the yard. obols: craftsmen, ropes, nails.
// hands: a hand is one man's work until the next lived day.
import {goods} from '../goods.js';
export const stages=[
  {name:'The ruin',stands:'There’s half a wall and a heap of tiles, and a fig tree’s come up through the floor.'},
  {name:'The yard',stands:'The walls are mended and whitewashed, the gate shuts, and there’s an awning and a hearth.',
    task:'Clear the yard, mend the walls, hang an awning',goods:{stone:2,lime:3},obols:6,hands:3,opens:'A place to sleep, a fire to cook on, and a chest for your things.',
    help:'Myrto’s told the whole street that somebody’s doing something about that ruin at last.'},
  {name:'The room',stands:'There’s one room with a tiled roof, a door of its own, and a porch that gets the sun in winter.',
    task:'Raise one room under a roof',goods:{brick:12,stone:6,timber:3,tiles:3,lime:4},obols:10,hands:6,opens:'A dry bed, a table, and a corner for somebody else.',work:['brick','tiles'],
    help:'Six people can put up four walls in a day. They’ll come if they know you.'},
  {name:'The well and the altar',stands:'The house has water of its own now, and an altar to Zeus of the Enclosure in the court.',
    task:'Dig a well and set up the altar',goods:{stone:10,timber:1},obols:25,hands:5,opens:'Water at home, offerings at your own altar, guests.',work:['well'],
    help:'You can’t dig a well by yourself. Somebody has to stay at the top and pull.'},
  {name:'A place to work',stands:'',choice:true,task:'Build a place to work',hands:4,opens:'Something that earns, or somewhere for Korax.',help:'The smith knows a man who’s got some rafters.',
    choices:{
      workshop:{name:'a workshop',text:'A roofed shed with a hatch to the street and a board to sell from.',stands:'A workshop on the street side, with a hatch to sell from.',goods:{brick:8,timber:2,tiles:3,lime:2},obols:12,earns:9},
      kiln:{name:'a small kiln',text:'A round one with a clay dome. Myrto’s going to say that it draws badly, and then she’s going to use it.',stands:'A kiln of your own, and a rack of pots drying beside it.',goods:{brick:14,stone:8,lime:2},obols:50,earns:9},
      stall:{name:'a stall for Korax',text:'Straw and a manger, and a roof to keep the horse dry.',stands:'A dry stall with a manger. Korax has already bitten the rail.',goods:{brick:8,timber:3,tiles:3,lime:2},obols:2,earns:0},
    }},
  {name:'The upper floor',stands:'A second room behind the first, and rooms above them with blue shutters.',
    task:'Build the second room and the upper floor',goods:{brick:24,timber:5,tiles:4,lime:8},obols:30,hands:8,opens:'Room for four people under your roof.',work:['ridge','tiles'],
    help:'The ridge beam takes eight men, and one more to shout at them.'},
  {name:'The garden',stands:'A vine over the back of the court, cabbages in rows, hens, a goat, and a hive on the warm wall.',
    task:'Plant the garden',goods:{timber:1,hen:3,goat:1},obols:104,hands:4,opens:'Eggs, milk, greens and honey. Less bread to buy.',
    help:'Most of the money goes on the bees. Hermaios the gardener says you have to keep them three hundred feet from anybody else’s. It’s the law.'},
  {name:'The men’s room',stands:'A painted room with couches and a floor of pebbles, and a herm at the door.',
    task:'Build and paint the dining room',goods:{brick:10,timber:2,tiles:3,lime:6},obols:40,hands:4,opens:'You can have people to dinner, and lying down, too.',work:['brick'],
    help:'They don’t wait to be asked any more. They just turn up.'},
];
export const LAST=stages.length-1;
/** The ground: ten parts, one on every old and new day. */
export const PARTS=10,PART={parts:18,work:12};
/** What a stage asks for; the fourth depends on what he chose. */
export const need=(n,choice)=>{const s=stages[n];return s?.choices?{...s,...(s.choices[choice]??s.choices.workshop),task:s.task,name:s.name,hands:s.hands}:s};
export const worth=load=>Object.entries(load??{}).reduce((n,[id,k])=>n+goods[id].price*k,0);
/** The price if everything is bought. */
export const cost=(n,choice)=>{const s=need(n,choice);return worth(s.goods)+(s.obols??0)};

// Who can live with him, four at the most. Each has a reason to come and a
// place in the house (in the frame of the plot, see world/home-site.js).
export const household=[
  {id:'mikon',name:'Mikon',stage:2,corner:'the corner by the woodpile',at:[3.35,-7.25,1.2],does:'He eats enough for two, and he hears everything that goes on in the street.',
    why:'He’s been sleeping up against Myrto’s kiln because it’s warm. When she isn’t firing, it’s stone cold. You’ve got a hearth.',
    says:['There’s a cat in the house. I didn’t bring it in, it was just there.','I’m hungry. Is there anything left?','I heard you come in last night. You fell over the bucket.','You talk in your sleep, did you know? It’s all numbers.']},
  {id:'hegeso',name:'Hegeso',stage:3,flag:['home:hegeso','home'],corner:'the bench in the porch',at:[1.9,-8.9,2.4],does:'She takes in weaving, and she keeps the accounts.',
    why:'She came in from Oinoe with her own door on a cart, and nothing to hang it on. It’s hanging on your house now.',
    says:['I’ve oiled that hinge again. It always did squeak, even at my father’s.','Would you please wipe your feet? I’ve only just swept there.','We could see the hills from our door, at Oinoe. I do miss that.','You owe two obols for lamp oil. I’ve put it down.']},
  {id:'syros',name:'Syros',stage:5,name_least:{land:15},corner:'the bed in the back room',at:[-3.6,-5.1,.6],does:'He looks after the garden.',
    why:'The grapes are in, and they’ve paid him off until spring. He knows about vines, and somebody ought to look at yours.',
    says:['The vine needs cutting back. I’ll do it tomorrow, if it’s dry.','The goat’s been at the cabbages again. I’ve tied her up.','It rained in the night. That’s good, it saves me the watering.','At home the roofs are flat, and we slept up there in the summer. My mother used to throw a bucket of water over it first.']},
  {id:'glyke',name:'Glyke',stage:5,done:'jar',corner:'the room upstairs',at:[-1.6,-7.7,-.8],does:'She bakes in your oven, and sells it in the Agora.',
    why:'She’s living up two flights of stairs, with a landlord who counts her visitors. She’d like the upper room, and she wants to know what you’re asking for it.',
    says:['I’ve got to be up before it’s light, so whoever’s singing down there, please go home.','There’s bread in the ash. Leave me the burnt one, I like it like that.','I sold every single loaf today. My feet are killing me.','That fourth step creaks. Don’t mend it, I like to know who’s coming up.']},
];
export const person=id=>household.find(p=>p.id===id);
