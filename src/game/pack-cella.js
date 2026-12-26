// One errand for the hands in the oldest room of the rock: the golden lamp wants its oil. The rope at the door
// (src/core/temple-rope.js) is taken down when it begins, and stays down for him afterwards.
// Syeris bears the name of a woman who served beside the priestess Lysimache; that she did so in 406, and every word
// she says, is ours.
export const people={
  'c-syeris':{name:'Syeris',called:'the woman by the rope',who:{seed:4803,sex:'women',age:'adult',cloth:0xcabf9f,border:0x6b3a34,cap:true}},
};
export const spots={syeris:[-12.84,-68.09],jars:[-27.6,-63],lamp:[-18.86,-67.44]};
const S=spots;
export const things={
  'c-oil':{name:'A jar of oil',of:'the goddess',text:'From her own trees, says Syeris. It isn’t any heavier than a jar of wine. It only feels like it.'},
};
const line=(d,w=2.4,c='#1b1512')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const drawings={
  'c-oil':`<svg viewBox="0 0 200 160" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M86 34L114 34L112 52C136 62 142 96 118 126L122 136L78 136L82 126C58 96 64 62 88 52Z" fill="#c98a55"/>${line('M82 24L118 24L114 34L112 52C136 62 142 96 118 126L122 136L78 136L82 126C58 96 64 62 88 52L86 34Z')}${line('M86 38C66 38 60 56 70 70M114 38C134 38 140 56 130 70',2.6)}${line('M68 88L132 88M70 96L130 96',2)}</svg>`,
};
export const quests=[
 {id:'cella-lamp',side:true,title:'A year on one filling',tale:'In the old temple burns a lamp that is filled once a year. Today somebody has to do it.',steps:[
  {id:'jar',do:'find',thing:'c-jar',at:S.jars,gives:'c-oil',prompt:'Take a full jar',task:'Fetch a jar of oil',where:'In the rooms behind the west front, three metres further down. Round by the north porch and through the great door, past the salt well.',note:'By the wall stood a plate with a honey cake, in front of a hole. He walked round it on tiptoe, as if there was a dog asleep there.'},
  {id:'pour',do:'work',work:'Oil',need:.4,with:{who:'Syeris'},at:S.lamp,takes:'c-oil',prompt:'Pour the oil in, slowly',task:'Fill the golden lamp',where:'The rope is down. To the right of the goddess, under the bronze palm. Not over the flame.',note:'It took three swallows, and then it was full. After a year.'},
  {id:'end',do:'talk',scene:'cella-end',at:S.syeris,task:'Bring Syeris the empty jar',where:'She’s standing by the door again, with her hands behind her back.',note:'She lets him in now. She looks at his hands first.'},
 ],reward:{name:{gods:5}},lesson:'c-lamp'},
];
export const asks=[{side:'cella-lamp',who:'c-syeris',scene:'cella-ask',flag:'cellaJob'}];
// She stands turned from the open leaf, and the lens goes to the side of the porch: test/pack-cella.test.mjs asks
// from every place he can take whether a door or a column hides one of the two.
export const cast=[{id:'c-syeris',task:'cella-lamp',at:S.syeris,yaw:2.24,side:-1,clip:'idle',act:2}];
export const scenes={
  'cella-ask':{who:['c-syeris','lykos'],beats:[
    ['c-syeris','You can look from there. The rope’s where you stop.'],['lykos','Is that her?'],
    ['c-syeris','That’s her. Everybody expects something bigger. The big one next door was made to order. This one fell out of the sky.'],['lykos','Did she get hurt?'],{pause:1.6},['c-syeris','Show me your hands.'],
    ['lykos','It’s only clay.'],['c-syeris','Clay’s clean. You see that lamp at the back? It burns for a year on one filling, and today’s the day. And I’ve got the key to mind, and the rope, and two little girls who spill.'],
    {choose:'cellaJob',options:[
      {say:'What do you want me to do?',value:'yes',then:[['c-syeris','The oil’s down below, by the sea. We’ve got our own, under the floor. You go round by the north, through the great door. And bring a full jar, not an empty one. The last boy brought an empty one.']]},
      {say:'Is it the same day every year?',value:'day',then:[['c-syeris','Always the same.'],['lykos','Which one?'],['c-syeris','Today. The oil’s down below, by the sea. We’ve got our own, under the floor. Go round by the north porch.']]},
      {say:'I’ve got things to do.',value:'no',then:[['c-syeris','Then don’t lean on the rope.']]},
    ]}]},
  'cella-end':{who:['c-syeris','lykos'],beats:[
    ['lykos','It was nearly full.'],['c-syeris','Yes.'],['lykos','After a whole year.'],['c-syeris','It’s a very good lamp.'],
    {pause:1.8,say:'She has a small jug behind her back. It cannot be seen, but it can be smelt.'},
    {choose:'cella',options:[
      {say:'How often do you come in here at night?',value:'night',then:[['c-syeris','When I can’t sleep.'],['lykos','And how often is that?'],['c-syeris','I haven’t slept since they gave me the key.']]},
      {say:'Yes. A very good lamp.',value:'quiet',then:[{pause:1.4},['c-syeris','You’d do well in a temple.'],['lykos','I’d break something.'],['c-syeris','We all have. Look at her left foot. No, don’t.']]},
      {say:'So it doesn’t burn for a year.',value:'trick',then:[['c-syeris','The man who made it swears it does. I’ve never let it come to that. What if he’s counted wrong?']]},
    ]},
    ['c-syeris','You needn’t stop at the rope any more. Come in when you like. Only don’t tell her about the war. She gets enough of that next door.'],
  ]},
};
export const later=[];
export const evidence={
  'cella-lamp':{title:'A year on one filling',known:[
    ['The lamp','Kallimachos made a lamp of gold for the goddess. It burned day and night and was filled once a year, on the same day. The wick was of flax from Karpasos, which does not burn, and a bronze palm over it led the smoke to the roof.','Pausanias 1.26.6-7'],
    ['Never put out','A lamp that never goes out in the old temple of Athena is also known to the geographer.','Strabo 9.1.16'],
    ['Who looked after it','Women past the age of marriage kept such a fire at Athens.','Plutarch, Numa 9'],
    ['Syeris','A small old woman of bronze stood by the temple and said that she was the servant of Lysimache. A stone base seems to give her name.','Pausanias 1.27.4; IG II² 3464; Keesling, Hesperia 81 (2012)'],
  ],ours:'That the lamp was already here in 406 is likely, no more: Kallimachos worked about this time. Syeris’ years of service, the rope, the jars below, and the jug behind her back are invented.'},
};
export const lessons={
  'c-lamp':{title:'A year on one filling',text:'Athena’s golden lamp, the work of Kallimachos, burned day and night and was filled on one day of the year. Its wick was a flax that fire does not eat, probably asbestos. A hollow palm of bronze took the smoke to the roof. A clay lamp would drink about eighty litres in that time. Our bowl holds four.',source:'Pausanias 1.26.6-7; Strabo 9.1.16. The litres are our reckoning.',sure:'attested'},
};
