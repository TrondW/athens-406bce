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
  {name:'The ruin',stands:'Rubble walls, fallen tiles, and a fig tree that came up through somebody’s floor.'},
  {name:'The yard',stands:'Walls mended and white, a gate that shuts, an awning and a hearth of stones.',
    task:'Clear the yard, mend the walls, hang an awning',goods:{stone:2,lime:3},obols:6,hands:3,opens:'A place to sleep, a fire to cook on, and a chest for your things.',
    help:'Myrto has sent word along the street that somebody is finally moving the stones.'},
  {name:'The room',stands:'One room with a tiled roof, a door of your own, and a porch that faces the winter sun.',
    task:'Raise one room under a roof',goods:{brick:12,stone:6,timber:3,tiles:3,lime:4},obols:10,hands:6,opens:'A dry bed, a table, and a corner for somebody else.',work:['brick','tiles'],
    help:'Four walls take a day if six people come. They come if they know you.'},
  {name:'The well and the altar',stands:'Water of your own, and an altar to Zeus of the Enclosure in the court.',
    task:'Dig a well and set up the altar',goods:{stone:10,timber:1},obols:25,hands:5,opens:'Water at home, offerings at your own altar, guests.',work:['well'],
    help:'Nobody digs a well alone. Somebody has to be at the top.'},
  {name:'A place to work',stands:'',choice:true,task:'Build a place to work',hands:4,opens:'Something that earns, or somewhere for Korax.',help:'The smith knows a man who knows a man with rafters.',
    choices:{
      workshop:{name:'a workshop',text:'A roofed shed with a hatch to the street and a board to sell from.',stands:'A workshop on the street side, with a hatch to sell from.',goods:{brick:8,timber:2,tiles:3,lime:2},obols:12,earns:9},
      kiln:{name:'a small kiln',text:'Round, with a dome of clay. Myrto will say that it draws badly. Then she will use it.',stands:'A kiln of your own, and a rack of pots drying beside it.',goods:{brick:14,stone:8,lime:2},obols:50,earns:9},
      stall:{name:'a stall for Korax',text:'Straw, a manger, and a roof over a horse who thinks he is a guest.',stands:'A dry stall with a manger. Korax has already bitten the rail.',goods:{brick:8,timber:3,tiles:3,lime:2},obols:2,earns:0},
    }},
  {name:'The upper floor',stands:'A second room behind the first, and rooms above them with blue shutters.',
    task:'Build the second room and the upper floor',goods:{brick:24,timber:5,tiles:4,lime:8},obols:30,hands:8,opens:'Room for four people under your roof.',work:['ridge','tiles'],
    help:'The ridge beam wants eight men and one who shouts.'},
  {name:'The garden',stands:'A vine over the back of the court, cabbages in rows, hens, a goat, and a hive on the warm wall.',
    task:'Plant the garden',goods:{timber:1,hen:3,goat:1},obols:104,hands:4,opens:'Eggs, milk, greens and honey. Less bread to buy.',
    help:'Most of the money is for the bees. Hermaios the gardener says to keep them three hundred feet from anybody else’s, because there is a law.'},
  {name:'The men’s room',stands:'A painted room with couches and a floor of pebbles, and a herm at the door.',
    task:'Build and paint the dining room',goods:{brick:10,timber:2,tiles:3,lime:6},obols:40,hands:4,opens:'Friends at your own table, and people who come because others do.',work:['brick'],
    help:'By now they ask when, not whether.'},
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
  {id:'mikon',name:'Mikon',stage:2,corner:'the corner by the woodpile',at:[3.35,-7.25,1.2],does:'He eats like two and hears everything.',
    why:'He has been sleeping against Myrto’s kiln because it stays warm. A kiln goes cold. A hearth does not have to.',
    says:['There’s a cat. I didn’t bring it. It was there.','I counted the tiles. One is a different colour.','If I sleep by the door I hear who comes home late. It’s mostly you.','You snore in Phoenician.']},
  {id:'hegeso',name:'Hegeso',stage:3,flag:['home:hegeso','home'],corner:'the bench in the porch',at:[1.9,-8.9,2.4],does:'She weaves for others and keeps the reckoning.',
    why:'She came in from Oinoe with a door and no house to hang it in. You have a house, and it has her door.',
    says:['I oiled the hinge. It was my father’s hinge, so I know what it likes.','At Oinoe we could see the hills. Here I see your washing.','Nobody has knocked today. That’s what a door is for.','The neighbour borrowed fire and brought it back. That doesn’t happen.']},
  {id:'syros',name:'Syros',stage:5,name_least:{land:15},corner:'the bed in the back room',at:[-3.6,-5.1,.6],does:'He looks after what grows, and does not say so.',
    why:'The vintage is over, and he is paid off until spring. He knows vines, and yours needs somebody who does.',
    says:['The vine wants cutting back. So do most things.','Six people have told me how to feed that goat.','It rained in the night. The well knows already.','Where I was born the houses have flat roofs. You sleep up there, with the stars.']},
  {id:'glyke',name:'Glyke',stage:5,done:'jar',corner:'the room upstairs',at:[-1.6,-7.7,-.8],does:'She sells bread in the Agora from your oven.',
    why:'Two flights of stairs and a landlord who counts her visitors. She asks what you want for the upper room, and she asks it like a person who pays.',
    says:['I’m free. Did I say? I’ve stopped saying it.','The stair creaks on the fourth step. Good. Then I know.','Bread’s in the ash. Leave the burnt one, that’s mine.','You could sell from that wall. Everybody looks at it.']},
];
export const person=id=>household.find(p=>p.id===id);
