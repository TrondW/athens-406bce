// The comedy in the lane, in the winter without bread (book five, w-play): who
// plays, who watches, on what, and from where one sees it.
//
// The lane falls towards Myrto's, so it is a theatre as it lies: the benches
// stand across it uphill, and below them, before his door and the neighbour's
// landing, there is room to play. The landing is the stage of the one who
// explains everything. The lake is a big jar, the boat is a door laid on the
// ground, and one lamp on a stand has to do for the underworld.
//
// All in the frame of the plot (world/home-site.js), as in meeting.js.
import {homeAt,homeYaw} from '../../world/home-site.js';
import {round} from './round.js';
/** Three benches across the lane; along his wall one gets past them. */
export const benches=[-2.4,-3.6,-4.8].map(u=>[[u,1.02],[u,2.84]]);
/** Somebody's door, off its pins: [u, v] of its middle, along and across the lane, and how thick. */
export const boat={at:[1.12,1.44],w:.84,l:1.88,h:.05};
/** Myrto's big jar. */
export const lake={at:[-.62,1.12],r:.35,h:.94};
export const lamp={at:[-.98,2.78],r:.15,h:1.3};
const stage=[.5,1.7];
const seats={
  'g-phanes':[-.02,2.70,-2.8,1.7,'idle'],mikon:[.35,1.38,-3,1.5,'idle'],myrto:[.64,2.16,-3,1.8,'idle'],
  // Behind Mikon as half a donkey, behind Myrto as a frightened god, and in the boat as the ferryman: it is one place.
  lykos:[1.12,1.70,-3,1.6,'idle'],
  friend:[-2.36,1.32,...stage,'sit'],'g-ampelis':[-2.36,1.92,...stage,'sit'],
};
const kinds={man:{sex:'men',age:'adult'},old:{sex:'men',age:'elder'},woman:{sex:'women',age:'adult'},crone:{sex:'women',age:'elder'},boy:{sex:'men',age:'child',dress:'tunic'}};
const rest=[
  // On the ground before the first bench.
  [-1.46,1.02,'boy','ground'],[-1.40,1.58,'boy','groundHand'],[-1.30,2.14,'woman','ground'],
  [-2.36,2.50,'boy','sit'],
  [-3.56,1.32,'crone','sit'],[-3.56,1.92,'old','sit'],[-3.56,2.52,'man','sitClasp'],
  [-4.76,1.32,'man','sitChin'],[-4.76,1.92,'crone','sit'],[-4.76,2.52,'old','sitClasp'],
  // Whoever found no seat, behind the last bench.
  [-5.62,.78,'man','folded'],[-5.70,1.42,'woman','clasp'],[-5.62,2.06,'man','idle'],[-5.72,2.70,'old','lean'],
  [-6.36,1.06,'woman','hip'],[-6.42,1.72,'man','folded'],[-6.34,2.36,'man','idle'],[-6.44,2.98,'woman','clasp'],
  // And those who came up from Myrto's side and see it all from behind. At [3.6,1.15] there may be Hegeso with her door.
  [3.05,1.96,'man','folded'],[2.98,1.24,'woman','clasp'],[3.42,2.62,'old','lean'],[3.80,1.88,'man','idle'],[4.35,1.36,'boy','behind'],[4.58,2.06,'woman','idle'],
];
export const audience=()=>rest.map(([u,v,k,act],i)=>{const [x,z]=homeAt(u,v);return {x,z,yaw:+homeYaw(Math.atan2(stage[0]-u,stage[1]-v)).toFixed(3),act,who:{seed:8317+i*41,...kinds[k]},things:act==='lean'?['staff']:[]}});
/** As many as the scene says there are: those who watch, those on the bench who have names, and the four who play. */
export const THERE=rest.length+Object.keys(seats).length;
export const around={at:homeAt(-1.4,1.7),r:8.2};
/** What they do in the course of it. Whoever sits stays on his seat, whoever stands stays where he is. The women have one way to sit on a bench. */
const way=(sit,ground,stand,turn=0)=>(m,r)=>{const s=/^sit/.test(m.a.act);return [s?m.a.who.sex==='women'?'sit':sit(r,m):(/^ground/.test(m.a.act)?ground:stand)(r,m),s?(r-.5)*turn:0]};
export const moods={
  here:m=>[m.a.act,0],
  laugh:way(r=>r<.5?'sitCheer':r<.75?'sitLean':'sitTalk',r=>r<.6?'groundCheer':'groundTalk',(r,m)=>r<.6?'talk':m.a.act,.8),
  hush:way(r=>r<.5?'sit':'sitClasp',()=>'ground',(r,m)=>m.a.act),
  frogs:way(r=>r<.7?'sitCheer':'sitTalk',()=>'groundCheer',(r,m)=>m.a.act==='lean'?'lean':r<.8?'treadHips':'talk'),
  clap:way(()=>'sitCheer',()=>'groundCheer',(r,m)=>m.a.act),
};
/** How loud they are. When it is quiet there is nobody to be heard. */
export const loud={here:.05,laugh:.42,hush:0,frogs:.42,clap:.30};
/** And how much of it is seen in their faces. */
export const glad={laugh:1,frogs:.8,clap:.7};

// ---- the pictures ----
export const playing=round({seats,first:'stage',whole:['street','stage','laugh','hush','row'],alias:{over:'stage',two:'stage'},
  wide:{
    // From behind the last of them, down the lane: the backs of the whole street, and a small light at the end of it.
    street:[-7.6,1.75,2.42,.2,1.75,.65,36],
    // From the first bench.
    stage:[-1.85,1.15,2.05,.72,1.80,.67,50],
    // From among those who play: everybody who laughs.
    laugh:[-.10,1.80,1.95,-3.4,1.72,.58,46],
    // From behind him: he, and all of them looking at him.
    hush:[2.38,1.22,2.0,-2.2,1.80,1.05,42],
    // Along the benches, from the wall.
    row:[-1.42,.56,1.80,-4.3,2.20,.80,48],
    // The boy beside the lake.
    lake:[-1.30,1.95,1.42,.02,1.24,.86,38],
  },
  faces:{'g-phanes':[-1.28,1.95,-.12,36],mikon:[-.35,2.10,.10,34],myrto:[-.74,1.72,.02,36],lykos:[-.02,1.60,.02,33],'g-ampelis':[-1.12,1.86,.04,36],friend:[-1.12,1.42,.04,36]},
});
