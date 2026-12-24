// Views worth stopping for. Each guided walk ends at one, and each can also be
// found on foot. `at` is where the visitor stands. The gaze moves from the
// first bearing and pitch to the second (degrees, clockwise from north) while
// the hour runs from one time to the other.
export const outlooks=[
  {id:'salamis',name:'Sunset over Salamis',at:[-172,-17],r:12,gaze:[[238,-3],[277,-1]],fov:[58,40],hours:[18.05,18.95],rise:1.2,seconds:26,
    words:['Below you is the way you came. Beyond the plain the sun goes down behind Salamis, where the city staked everything on its ships.',
      'Its last fleet has just won at Arginousai. In two years there will be none left.']},
  {id:'agora-view',name:'The square from the temple hill',at:[-431,-450],r:9,gaze:[[95,-7],[136,3]],fov:[60,42],hours:[9.1,10.4],rise:.6,seconds:24,
    words:['Laws, painting, shoes, water, dinner: you have walked round all of it before the heat of the day.',
      'And above it, wherever you stand in the square, the rock.']},
  {id:'lamps',name:'Lamps at the gate',at:[-722,-826],r:12,gaze:[[62,-1],[137,1]],fov:[56,38],hours:[18.6,19.75],rise:.5,seconds:26,
    words:['Out here the road belongs to the dead. Perikles told their families that the whole earth is the tomb of famous men.',
      'Lamps are being lit inside the wall. The gate will soon be shut for the night, and you should be on the right side of it.'],cite:['Thucydides 2.43']},
  {id:'theatre-view',name:'From the top of the theatre',at:[95,84],r:9,gaze:[[215,-13],[168,-5]],fov:[58,44],hours:[16.9,18.5],rise:.8,seconds:24,
    words:['Sit where a stonemason or a sailor sat, a long way up and with a good view.',
      'This spring the crowd watched without Euripides. Next winter Aristophanes will send Dionysos down to the dead to fetch a poet back.']},
  {id:'dawn-ships',name:'Dawn over the harbours',at:[-6106,3612],r:16,gaze:[[66,-3],[130,-13]],fov:[60,40],hours:[4.95,6.2],rise:1.4,seconds:28,
    words:['It is early the next morning, on the hill of Mounichia. The sun comes up over Hymettos and finds the little harbour.',
      'Grain from the Black Sea, timber from Macedon, news of the fleet: everything the city waits for arrives below you.']},
];
export const outlookById=new Map(outlooks.map(o=>[o.id,o]));
