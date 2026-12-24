// The case of Timokles, for the heirs of Kleomedes, against Lykos: what is
// said on both sides. Plain data for contest.js, twice: before Phanias, who
// tunes harps, and before two hundred and one jurors.
//
// claims    what the other man says. false: it cannot be true, and a careful
//           listener knows why. Whoever ties a knot at it has a card more.
// asks      what the hearers want to know, one after another. plain: what he
//           can say himself; points, and how they take it: still, murmur, laugh
// cards     what he has brought. law and witness stop the water. fits: the
//           questions it answers, with points; everything else is out of place
// Words, people and points are ours.
export const cards={
  list:{kind:'read',name:'The ship’s list',what:'“Lykos, of Kleomedes.” On board, and owned.',say:'Clerk, read the line from the Halkyone.',read:'“Lykos, of Kleomedes.” Third from the bottom.',
    fits:{who:[15,'He has brought the worst of it himself. That is new.'],row:[13,'If he is on the list, he was on the ship. It goes along the rows, and nobody can find the hole in it.']}},
  moschion:{kind:'witness',who:'moschion',name:'Moschion, of the next bench',what:'Three months behind your back.',say:'I call Moschion. He had the bench behind mine.',read:'Moschion: “I never saw his face until we were in the water. But I’d know that back in any court.”',
    fits:{row:[15,'Half the front bench has rowed. They look at Moschion’s hands and ask nothing more.'],who:[8,'They like Moschion. They had asked something else.']}},
  simias:{kind:'witness',who:'simias',name:'Simias, who lost three',what:'An owner who was never paid.',say:'I call Simias, the stone-worker. He is not my friend. He is angry.',read:'Simias: “I had three men on those ships. The city set them free, and I got nothing! No price, no hire! I’ve been to every office!”',
    fits:{freed:[17,'He came to complain, and he has said it: free, all of them, on that day. Somebody says “oh”, quite loudly.'],why:[7,'So it can be done. One can lose three men and sue nobody.']}},
  decree:{kind:'read',name:'What the people decided',what:'The clerk has it. It is short.',say:'Clerk, read what the people decided, before the ships went out.',read:'“Those who go on board are to be free, and to be as the Plataians are.” The clerk sneezes.',
    fits:{freed:[13,'Most of them put up a hand for that. They had not heard it read since.'],us:[6,'They know it by now.']}},
  karion:{kind:'witness',who:'karion-b2',name:'Karion, who sells sponges',what:'He paid. He is frightened.',say:'I call Karion. He would rather not.',read:'Karion looks at the ground. “Twenty. And then ten. He said he’d lost my list.” One can hear it only because it is so quiet.',
    fits:{why:[17,'Two hundred heads turn, all at the same time, to look at Timokles.'],us:[9,'He is still standing there. He has forgotten that he may go.']}},
  sponge:{kind:'word',name:'A man who sells something soft',what:'He paid. You promised not to say who.',say:'There’s a man who has paid him thirty drachmas. He asked me not to say his name.',read:'',water:12,
    fits:{why:[8,'They would like the name. Some of them seem to have an idea.'],us:[4,'Who? they ask each other. Who?']}},
  slip:{kind:'knot',name:'“Since the day they were freed”',what:'He said it himself.',say:'You heard him. “Since the day they were freed.” Those are his words. I couldn’t have put it better.',read:'',water:8,
    fits:{freed:[16,'They had not noticed. Now each of them has noticed first.']}},
  winter:{kind:'knot',name:'What Kleomedes said in winter',what:'He died in the autumn. Of a pear.',say:'Kleomedes told him that this winter? Kleomedes died in the autumn. He told me so himself, at my door. It was a pear.',read:'',water:9,
    fits:{why:[14,'It takes a moment. Then the whole left side goes.','laugh'],freed:[6,'It is funny. It does not answer them.','laugh']}},
  never:{kind:'knot',name:'“Not an obol, from anybody”',what:'He asked you for twenty, with two witnesses.',say:'Not an obol, he says. At my door it was twenty drachmas. In front of the harps it was ten. In a week he would have paid me.',read:'',water:9,
    fits:{why:[14,'That is arithmetic, and they can all do it.','laugh']}},
};
/** What he has with him, from what he has done. */
export const brought=(flags={})=>['list','moschion','simias','decree',flags['b2:karion']==='speak'?'karion':'sponge'];

export const cases={
 table:{title:'Before Phanias',small:'In front of the Painted Stoa',hearers:'one',water:null,knots:0,start:0,win:18,
  moods:{still:'Phanias is listening.',murmur:'Phanias is tapping on the wood.',laugh:'Phanias is smiling with one side.'},
  opening:'Phanias has put a finger on one string, so that it cannot sound.',
  claims:[{text:'He belonged to Kleomedes. Kleomedes is dead. What belonged to him belongs to his heirs, and so does the hire. That’s all. I’m almost sorry.'}],
  asks:[
   {id:'who',text:'Did you belong to Kleomedes?',plain:[
     {say:'Yes. Until the ships.',points:12,mood:'still',then:'He nods. It was a short note, and a clean one.',set:{'b2:said':'was'}},
     {say:'I’m a free man.',points:3,mood:'murmur',then:'“That isn’t what I asked”, says Phanias.',set:{'b2:said':'free'}},
     {say:'He’s only after money.',points:-4,mood:'murmur',then:'“So is everybody. Did you?”'}]},
   {id:'freed',text:'And who says that you don’t any more?',plain:[
     {say:'The city. Before we sailed, and out loud.',points:9,mood:'still',then:'He turns his good ear.'},
     {say:'Everybody knows that.',points:-3,mood:'murmur',then:'“Everybody is never there when one needs him.”'},
     {say:'The sea does.',points:2,mood:'laugh',then:'“Pretty”, says Phanias. “I said no tunes.”'}]},
   {id:'why',text:'Timokles. No, you, Lykos. What does he want, do you think?',plain:[
     {say:'Twenty drachmas. The rest is wrapping.',points:11,mood:'laugh',then:'Timokles studies the paintings in the stoa. They are very fine.'},
     {say:'He’s a thief.',points:-4,mood:'murmur',then:'The tapping gets faster. Phanias does not like that key.'},
     {say:'Ask him.',points:4,mood:'still',then:'“I shall”, says Phanias, and looks at Timokles for a long time, and does not.'}]},
  ],bring:['list','simias','decree']},

 court:{title:'Timokles against Lykos',small:'For a slave’s hire, 54 drachmas',hearers:'jury',water:100,knots:3,start:79,win:101,
  moods:{still:'The benches are listening.',murmur:'The benches are talking to each other.',laugh:'The benches are laughing.'},
  opening:'The herald calls the case. The clerk pulls the plug from the jar, and the water begins to run. It is his water first.',
  claims:[
   {text:'Men of the court, this man was a slave of Kleomedes. I don’t think that he’ll deny it. There’s a list.'},
   {text:'Kleomedes hired him out to the ships in spring, as a man might hire out a mule. The hire was his. That’s the law, and nobody has ever changed it.'},
   {text:'And since the day they were freed, the family hasn’t seen an obol of it.',false:'slip',caught:'He tied a knot. “Freed”, the man had said. As if it were nothing.'},
   {text:'I’ve nothing to gain. I’ve never taken an obol from any of these men, nor asked for one. Not an obol, from anybody.',false:'never',caught:'He tied a knot. It was a tight one.'},
   {text:'Kleomedes sat in my house this winter and wept about it. “My good Lykos”, he said. “Who’s feeding him?”',false:'winter',caught:'He tied a knot. This winter. In the autumn there had been a pear.'},
   {text:'His widow is sitting outside the gate. She sold her loom last month. I ask nothing for myself. I ask you to think of her loom.'},
  ],
  asks:[
   {id:'who',text:'Was he a slave, or wasn’t he?',plain:[
     {say:'I was. Kleomedes hired me out by the day, and the day was his.',points:14,mood:'still',then:'They had expected something longer. It gets quiet from the front to the back.',set:{'b2:said':'was'}},
     {say:'I’m a free man. You made me one.',points:6,mood:'murmur',then:'That is true, and it is not what they asked. They notice.',set:{'b2:said':'free'}},
     {say:'Never. It’s another Lykos.',points:-16,mood:'murmur',then:'The clerk holds up the list. He need not say anything.',set:{'b2:said':'free'}}]},
   {id:'row',text:'Rowed! This summer everybody rowed. Who saw it?',plain:[
     {say:'Look at my hands. I haven’t had an oar in them since the summer.',points:9,mood:'still',then:'The first row looks. In the second row two men look at their own.'},
     {say:'The man in front of me saw nothing. He was ashore, being sick on a rock.',points:7,mood:'laugh',then:'They laugh. It is the sort of thing that one does not make up.'},
     {say:'A hundred and seventy men. Go and dive for them.',points:-6,mood:'murmur',then:'It gets cold in the yard. Some of them have a son there.'}]},
   {id:'freed',text:'And who set him free? His owner never said a word.',plain:[
     {say:'You did. You put up your hands on the Pnyx, and then you went to eat.',points:11,mood:'laugh',then:'A laugh, and after it something that is not a laugh. They did go and eat.'},
     {say:'I don’t know. They read it out, and we rowed.',points:5,mood:'still',then:'It is honest. It is a little thin.'},
     {say:'Kleomedes never complained.',points:-5,mood:'murmur',then:'“He’s dead!” somebody calls out. “Dead men don’t!”'}]},
   {id:'why',text:'Why does he come with this now?',plain:[
     {say:'I’m the fourth on his list. He’s got to the letter L.',points:8,mood:'laugh',then:'They know him, or they know one like him.'},
     {say:'Because the man I belonged to can’t say no any more.',points:9,mood:'still',then:'Timokles looks at the jar, as if it were running for him.'},
     {say:'Because he’s a liar and a thief.',points:-8,mood:'murmur',then:'They hear that in every case, from both sides. They begin to look about for the chickpea man.'}]},
   {id:'us',text:'And what is it to us?',plain:[
     {say:'There are a hundred like me by the cheese on the last day of the month. They want to know what you meant.',points:14,mood:'still',then:'Nobody coughs. It is their own sentence, after all. They are being asked to finish it.',set:{'b2:last':'cheese'}},
     {say:'Nothing. I’d like to go home. I’ve a fire burning.',points:12,mood:'still',then:'It takes them a moment. Then they see that it was the answer.',set:{'b2:last':'home'}},
     {say:'Look at this boy! Who’ll feed him?',points:-7,mood:'laugh',then:'They groan. Last week a man had brought in seven. On other days it is puppies.',set:{'b2:last':'boy'}}]},
  ]},
};
