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
  list:{kind:'read',name:'The ship’s list',what:'“Lykos, of Kleomedes.” It says he was a slave, and it says he was on board.',say:'Clerk, read the line from the Halkyone.',read:'“Lykos, of Kleomedes.” Third from the bottom.',
    fits:{who:[15,'He has brought the worst of it himself. They have not seen that before.'],row:[13,'If he is on the list, he was on the ship. It goes along the rows from man to man, and not one of them can find anything wrong with it.']}},
  moschion:{kind:'witness',who:'moschion',name:'Moschion, of the next bench',what:'He sat behind you for three months.',say:'I call Moschion. He rowed on the bench behind mine.',read:'Moschion: “I never saw his face till we were swimming! But I’d know that back anywhere. He breathes out at the wrong end of the stroke!”',
    fits:{row:[15,'Half the front bench has rowed. They look at Moschion’s hands, and that is enough.'],who:[8,'They like Moschion. It is not what they asked, though.']}},
  simias:{kind:'witness',who:'simias',name:'Simias, who lost three',what:'He owned three of the rowers, and was never paid for them.',say:'I call Simias, the stone-worker. He is not my friend. He is angry.',read:'Simias: “I had three men on those ships! The city set them free, and what did I get? Nothing! Not a price, not a day’s hire! I’ve been to every office there is!”',
    fits:{freed:[17,'He came to complain, and now he has said it: they were free, all of them, from that day. Somebody says “Oh!” quite loudly.'],why:[7,'So a man can lose three slaves, and not take anybody to court.']}},
  decree:{kind:'read',name:'What the people decided',what:'The Assembly voted on it before the ships went out. The clerk has the words.',say:'Clerk, read what the people decided, before the ships went out.',read:'“Whoever goes on board is to be free, and is to be as the Plataians are.” The clerk sneezes.',
    fits:{freed:[13,'Most of them put their hands up for that. They have not heard it since.'],us:[6,'That is what they decided. They would like to know what it has to do with them now.']}},
  karion:{kind:'witness',who:'karion-b2',name:'Karion, who sells sponges',what:'He paid Timokles thirty drachmas. He is frightened.',say:'I call Karion. He would rather not.',read:'Karion looks at the ground. “Twenty. And then ten. He said he’d lost my list.” You can only hear him because it is so quiet.',
    fits:{why:[17,'Two hundred heads turn to look at Timokles.'],us:[9,'He is still standing there. Nobody has told him that he can go.']}},
  sponge:{kind:'word',name:'A man who sells something soft',what:'He paid Timokles too. You promised not to say who he is.',say:'I know a man who’s paid him thirty drachmas already. He sells something soft. He’s asked me not to say who he is.',read:'',water:12,
    fits:{why:[8,'They would like to have the name. Some of them think they know.'],us:[4,'“Who?” they ask each other. “Who is it?”']}},
  slip:{kind:'knot',name:'“Since the day they were freed”',what:'He said it himself.',say:'You heard him. “Since the day they were freed.” That’s what he said. I couldn’t have put it better myself.',read:'',water:8,
    fits:{freed:[16,'None of them had noticed. Now every one of them noticed it first.']}},
  winter:{kind:'knot',name:'What Kleomedes said in winter',what:'This winter? He died in the autumn. Of a pear.',say:'Kleomedes was at his house this winter? Kleomedes died in the autumn! He told me so himself, at my door. It was a pear.',read:'',water:9,
    fits:{why:[14,'It takes them a moment. Then the whole left side starts to laugh.','laugh'],freed:[6,'It is funny. It is not an answer.','laugh']}},
  never:{kind:'knot',name:'“Not an obol, from anybody”',what:'He asked you for twenty, in front of two witnesses.',say:'Not an obol, he says! At my door it was twenty drachmas. In front of the harps it was ten. Another week, and he’d have been paying me.',read:'',water:9,
    fits:{why:[14,'They can all do that sum.','laugh']}},
};
/** What he has with him, from what he has done. */
export const brought=(flags={})=>['list','moschion','simias','decree',flags['b2:karion']==='speak'?'karion':'sponge'];

export const cases={
 table:{title:'Before Phanias',small:'In front of the Painted Stoa',hearers:'one',water:null,knots:0,start:0,win:18,
  moods:{still:'Phanias is listening.',murmur:'Phanias is tapping on the wood.',laugh:'Phanias is smiling, on one side.'},
  opening:'Phanias lays one finger across the strings, to keep them quiet.',
  claims:[{text:'He belonged to Kleomedes, and Kleomedes is dead. So whatever he earned this summer belongs to the widow. That’s all it is. I’m almost sorry.'}],
  asks:[
   {id:'who',text:'Did you belong to Kleomedes?',plain:[
     {say:'Yes. Until the ships.',points:12,mood:'still',then:'He nods. “Clean,” he says.',set:{'b2:said':'was'}},
     {say:'I’m a free man.',points:3,mood:'murmur',then:'“That isn’t what I asked you,” says Phanias.',set:{'b2:said':'free'}},
     {say:'He’s only after money.',points:-4,mood:'murmur',then:'“Who isn’t? Did you belong to Kleomedes?”'}]},
   {id:'freed',text:'And who says you don’t any more?',plain:[
     {say:'The city does. They voted on it before we sailed.',points:9,mood:'still',then:'He turns his good ear to it.'},
     {say:'Everybody knows that.',points:-3,mood:'murmur',then:'“Everybody’s never there when you need him,” says Phanias.'},
     {say:'Ask the sea.',points:2,mood:'laugh',then:'“Very pretty,” says Phanias. “I asked you a question.”'}]},
   {id:'why',text:'What does Timokles want? No, not you, Timokles. I’m asking him.',plain:[
     {say:'Twenty drachmas, to go away.',points:11,mood:'laugh',then:'Timokles has become very interested in the paintings.'},
     {say:'He’s a thief.',points:-4,mood:'murmur',then:'The tapping gets faster. “Lower,” says Phanias.'},
     {say:'Ask him.',points:4,mood:'still',then:'Phanias looks at Timokles for some time. He does not ask him.'}]},
  ],bring:['list','simias','decree']},

 court:{title:'Timokles against Lykos',small:'For a slave’s hire, 54 drachmas',hearers:'jury',water:100,knots:3,start:79,win:101,
  moods:{still:'The benches are listening.',murmur:'The benches are talking to each other.',laugh:'The benches are laughing.'},
  opening:'The herald calls the case. The clerk pulls the plug out of the jar, and the water begins to run. Timokles speaks first.',
  claims:[
   {text:'Men of the court, this man was a slave. He belonged to Kleomedes. I don’t suppose he’ll deny it. There’s a list.'},
   {text:'Kleomedes hired him out to the ships, as you might hire out a mule. And when you hire out your mule, who gets the money? The mule? That’s the law, and nobody’s ever changed it.'},
   {text:'And since the day they were freed, the family hasn’t seen an obol of it.',false:'slip',caught:'He tied a knot. “Freed,” the man had said. He had not even noticed.'},
   {text:'I’ve nothing to gain by this. I’ve never taken an obol from any of these men, and I’ve never asked for one. Not an obol, from anybody.',false:'never',caught:'He tied a knot, and pulled it tight.'},
   {text:'Kleomedes sat in my house this winter and wept about it. “My good Lykos”, he said. “Who’s feeding him?”',false:'winter',caught:'He tied a knot. This winter? Kleomedes had died in the autumn.'},
   {text:'His widow’s sitting outside the gate there. Last month she had to sell her loom. I don’t ask you for anything for myself. I only ask you to think of that loom.'},
  ],
  asks:[
   {id:'who',text:'Well, were you his slave, or weren’t you?',plain:[
     {say:'I was. He hired me out by the day, and he kept the money.',points:14,mood:'still',then:'They had expected something longer. It goes quiet, from the front to the back.',set:{'b2:said':'was'}},
     {say:'I’m a free man. You made me one.',points:6,mood:'murmur',then:'That is true. It is not what they asked, and they notice.',set:{'b2:said':'free'}},
     {say:'Never! That’s some other Lykos.',points:-16,mood:'murmur',then:'The clerk holds up the list. He does not have to say anything.',set:{'b2:said':'free'}}]},
   {id:'row',text:'Everybody says he rowed! Who saw you?',plain:[
     {say:'Look at my hands. That was the summer, and they still look like this.',points:9,mood:'still',then:'The first row looks at his hands. In the second row two men look at their own.'},
     {say:'The man in front of me didn’t. He had his head over the side, being sick.',points:7,mood:'laugh',then:'They laugh. Nobody would make that up.'},
     {say:'A hundred and seventy men. You’ll have to dive for them.',points:-6,mood:'murmur',then:'It goes cold in the yard. Some of them have a son down there.'}]},
   {id:'freed',text:'And who set you free? Your owner never said so!',plain:[
     {say:'You did. You all put your hands up, on the hill, and then you went to lunch.',points:11,mood:'laugh',then:'They laugh, and then they stop. They did go to lunch.'},
     {say:'I don’t know. They read something out, and we rowed.',points:5,mood:'still',then:'It is honest. It does not help him very much.'},
     {say:'Kleomedes never complained.',points:-5,mood:'murmur',then:'“He’s dead!” somebody shouts. “They don’t, much!”'}]},
   {id:'why',text:'So why’s he only coming with this now?',plain:[
     {say:'He’s got a list. I’m the fourth. He’s been busy.',points:8,mood:'laugh',then:'They know him, or they know somebody just like him.'},
     {say:'Because Kleomedes is dead, and can’t say it isn’t true.',points:9,mood:'still',then:'Timokles looks at the jar, as if there might be some water in it for him.'},
     {say:'Because he’s a liar and a thief.',points:-8,mood:'murmur',then:'They hear that in every case, from both sides. Some of them start looking round for the man with the chickpeas.'}]},
   {id:'us',text:'And what’s it got to do with us?',plain:[
     {say:'You told us we were free. There’s a hundred of us down by the cheese who’d like to know if you meant it.',points:14,mood:'still',then:'Nobody coughs. It was their own vote, after all.',set:{'b2:last':'cheese'}},
     {say:'Nothing. I’d just like to go home. I’ve left a fire in.',points:12,mood:'still',then:'It takes them a moment. A man with a hearth, in Athens. That was the answer.',set:{'b2:last':'home'}},
     {say:'Look at this poor boy! Who’s going to feed him?',points:-7,mood:'laugh',then:'They groan. Last week a man brought in seven children, and before that it was puppies.',set:{'b2:last':'boy'}}]},
  ]},
};
