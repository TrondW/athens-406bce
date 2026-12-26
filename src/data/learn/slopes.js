// Things to notice under the rock. Form of a spot: see index.js.
import {site} from './index.js';
import {roads} from './roads.js';
const T=site('theatre_dionysus'),end=id=>roads.find(r=>r.id===id).want;
export const places={
 theatre:[
  {id:'altar',ask:'Stand where the piper stands',name:'Every play is a sacrifice',from:T(1.5,1.6),see:T(0,3.4),h:.7,fov:48,pic:'altar',tags:['gods','poets'],
   say:'One forgets it, with all the shouting: this is a service. First the piglets, then the wine, then the orphans in armour, then a man in a mask who has killed his father. And the god sits in the front row, carved in wood.',
   facts:[['attested','The plays were part of the festival of Dionysos. His old wooden image was brought to the theatre and watched.','Haigh, The Attic Theatre (1907)'],
    ['attested','Before the tragedies the generals poured wine, and sons of men killed in war were shown in armour.','Isokrates 8.82; Aischines 3.154'],
    ['likely','Whether an altar stood in the middle of the dancing floor, or at its edge, or was only a prop, is disputed. So is the floor’s shape: round, or a broad rectangle.','Weller, Athens and its Monuments (1913); Pöhlmann, Logeion 10 (2020)'],
    ['ours','Ours is round, with the altar near the stage.','']]},
  {id:'masks',ask:'Look into a mask',name:'What the audience never sees',from:T(5.95,21.75),see:T(5.95,23.12),h:1.25,fov:40,lift:1.7,pic:'mask',tags:['poets','craft','strange'],
   do:{kind:'hold',word:'Hold it to his face',secs:2.2,start:'Stiffened linen, painted, with hair. Inside it smells of glue and of whoever wore it last.',during:['It is dark, and warm at once.','Two holes, each as wide as a thumbnail. One sees a piece of floor.','His own breath comes back to him as somebody else’s.'],sound:'cloth',end:'cloth'},
   say:'It has two holes for the world and one for the voice. An actor cannot see his own feet, or whoever stands beside him. So he counts his steps. That is what looks like dignity.',
   facts:[['attested','Actors, all men, wore masks covering the head with hair attached; three of them shared all the parts.','Haigh, The Attic Theatre (1907); Aristotle, Poetics 1449a18'],
    ['likely','They were made of light stuff, most likely stiffened linen. None survives.','Haigh, The Attic Theatre (1907); Wikipedia, Theatre of ancient Greece'],
    ['ours','The shelf and the masks on it are ours, painted after vases.','']]},
  {id:'crane',ask:'Pull on the crane',name:'How to become a god',from:T(2.6,24.6),see:T(4.4,24.72),h:4.4,fov:66,pic:'crane',tags:['poets','craft','strange'],
   do:{kind:'hold',word:'Pull',secs:3.2,back:true,pic:'rope',start:'A beam, a rope, a hook, a counterweight, and a heap of sand for the days when it goes wrong.',during:['It creaks.','The hook comes up off the ground.','Now it swings out over the roof, where the god would be.'],end:'wood'},
   say:'A god does not come in by the door. He is hung on this and swung over the roof, and everyone looks up and forgets the rope. In one comedy the man on the hook begs the crane-man, aloud, to watch what he is doing.',
   facts:[['attested','A flying hero in a comedy of 421 calls out to the machine’s operator to take care.','Aristophanes, Peace 174-176'],
    ['likely','Such a crane was in use by the 420s. Euripides was teased for ending his plays with it.','Aristophanes fr. 192; Plato, Kratylos 425d'],
    ['ours','Its build is ours. No part of one has been found.','']]},
  {id:'trolley',ask:'Give the platform a push',name:'The inside, rolled out',from:T(-4.35,18.9),see:T(-4.35,20.75),h:.6,fov:58,lift:1.9,pic:'trolley',tags:['poets','craft','death'],
   do:{kind:'hold',word:'Push',secs:2.6,start:'A low platform on wheels, stained in places. The stains are paint. He hopes.',during:['It sticks.','Then it rolls, all at once.','Out through the door, with nobody on it.'],end:'wood'},
   say:'No one is killed in a play. One hears it, behind the door. Then the door opens and this rolls out, with what has happened lying on it. The shriek comes from the seats, and a moment later the laughter, because one wheel squeaks.',
   facts:[['attested','In a comedy of 425 Euripides is too busy to come down, and has himself rolled out.','Aristophanes, Acharnians 408-409'],
    ['likely','So there was such a machine by then. How old it was, and whether tragedies used it for their dead, is argued from the texts alone.','Haigh, The Attic Theatre (1907)'],
    ['ours','Its wheels, and the squeak, are ours.','']]},
  {id:'seats',ask:'Look up at the seats',name:'Six thousand opinions',from:T(0,-1),see:T(0,-19),h:7,fov:62,pic:'seats',tags:['poets','money','law'],
   do:{kind:'count',n:7,word:'row',to:T(0,-22),h2:9.4,start:'Row above row, up to the rock. He begins to count.'},
   say:'He gives up at seven. When it’s full there are more people here than in most cities, and every one of them knows better. They drum with their heels. A bad play sounds like hail.',
   facts:[['attested','People sat on wooden stands on the slope; women’s husbands come home from “the planks” in a comedy of 411.','Aristophanes, Women at the Thesmophoria 395'],
    ['likely','Room for five to seven thousand, by the newer reckoning. Older books give fourteen to seventeen thousand, which is the stone theatre of eighty years later.','Oxford University Press blog, on Aristophanes, 2017; Weller, Athens and its Monuments (1913)'],
    ['attested','They hissed, clucked, kicked the wood and threw things.','Demosthenes 21.226; Pollux 4.122'],
    ['ours','The number and the curve of the rows here are ours.','']]},
  {id:'speak',ask:'Say one line to the top row',name:'One line, to the top row',from:T(0,15.6),see:T(0,-24),h:9,fov:60,pic:'mask',tags:['poets'],want:end('drama'),
   do:{kind:'choose',start:'The whole hill, row above row, and a man asleep in the ninth. One line.',options:[
    {say:'“I am home.”',then:'It goes up, row by row, and comes back a little later, as if somebody up there had agreed.'},
    {say:'“Somebody give that man a cushion.”',then:'The man in the ninth row says, without opening his eyes: “Louder.”'},
    {say:'The names of the others from the ship',then:'He doesn’t shout them. It isn’t necessary. The top row hears.'}]},
   say:'It was not loud. One needn’t be loud here. The whole hill is an ear, and somebody only had to notice and put in some benches.',
   facts:[['likely','Speech carries well up a slope like this, though the early wooden theatre can no longer be measured.','Vitruvius 5.3.6–8, on how the voice climbs the rows'],
    ['ours','The sleeper is ours. There is one in every theatre.','']]},
 ],
};
export const people=[
 {id:'book-prompter',name:'Philonides',called:'a man with wool in one ear',circle:'hill',at:T(-7,12.6),yaw:2.6,clip:'idle',hours:[9,18],who:{seed:4442,sex:'men',age:'elder',dress:'himation',cloth:0x7a3f4c,border:0xd0a85c,pattern:2},
  hello:[['x','Don’t stand there. That’s where the king dies.'],['lykos','Which king?'],['x','It’s always there. I’ve only got the one door.']],
  again:'Quiet, please! We’re trying to remember something.',told:'You’ve seen how it all works. Don’t tell your friends. They’ll only look for the ropes.',
  asks:[
   {say:'What do you do here?',then:[['x','I teach fifteen men to turn round at the same time. It takes me four months. Then they do it once, in front of everybody, and it’s over.']]},
   {say:'Who pays for all this?',then:[['x','One rich man, every time. It’s his turn, so he has to. They get a choice, you see, it’s a play or a warship. This one wanted the ship. He comes and sighs at the costumes.']]},
   {say:'I’ve looked through one of the masks.',want:{known:'theatre/masks'},then:[['x','Then you know what it’s like. You can’t see your own feet! We had one who walked straight off the edge, in the middle of a curse. He finished the curse down there. We won.']]},
   {say:'Does the crane ever go wrong?',want:{known:'theatre/crane'},then:[['x','It got stuck once with Hermes on it. He hung there for a whole choral song, going round and round, and every time he came past he blessed the audience.'],['x','They thought it was meant. People still come and ask me if we’ll do it again.']]},
   {say:'How many people get in here?',want:{known:'theatre/seats'},then:[['x','The man who sells the places says four thousand. He has to pay by the head. The man he pays it to has counted seven.']]},
  ]},
];
