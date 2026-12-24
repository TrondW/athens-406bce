// The beach at Zea when the ships of 406 come home: crews at the hauling
// cable, men counting and carrying gear, breakfast, water, a few who were hurt,
// and people from the town who look for one face. All of it is ours; that the
// news of the lost crews met the fleet's families is in Xenophon (Hell. 1.7).
import {BOAT,CABLE,CART,FIRES,SAIL} from '../geo/zea-beach.js';

/** On while the story's first morning lasts: then everybody is here. */
export const landing={on:false};

const near=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
export function beachPosts(){
  const posts=[],crew=(o={})=>({sex:'men',dress:'tunic',bare:true,shod:false,...o}),town=(o={})=>({sex:'women',wears:['veil'],...o});
  const P=(x,z,yaw,act,who,things=[],more={})=>({x,z,yaw,act,who,things,trusted:true,room:.26,...more});
  const post=(talk,people,more={})=>posts.push({x:people[0].x,z:people[0].z,when:'landing',talk,people,...more});
  const stop=(x,z,yaw,act,wait,more={})=>({x,z,yaw,act,wait,...more});
  const walks=(stops,who,more={})=>post(false,[{...P(stops[0].x,stops[0].z,stops[0].yaw,stops[0].act,who),round:stops,pace:.92,things:[],...more}]);
  const ring=(x,z,r,n,turn,each)=>Array.from({length:n},(_,i)=>{const a=turn+i*6.283/n;return P(x+r*Math.sin(a),z+r*Math.cos(a),a+Math.PI,...each(i))});

  // Six and six at the cable, facing the ship, and the man who gives the time.
  const [fx,,fz]=CABLE.from,[tx,,tz]=CABLE.to,face=Math.atan2(fx-tx,fz-tz);
  for(const k of [0,1])post(false,[0,1,2].map(i=>{const t=.66+.055*(2*i+k),s=k?1:-1;return P(fx+(tx-fx)*t,fz+(tz-fz)*t+s*.30,face+s*.12,'draw',crew({seed:311+i*7+k*31,wears:i===1?['pilos']:[]}),[],{room:.2})}),{sure:true});
  for(const k of [0,1])post(false,[0,1,2].map(i=>P(-6649.4-1.9*i,3854.35+.05*i,Math.PI+.2*(k-.5),i===1?'lean':'setStone',crew({seed:402+i*5+k*17}),[],{room:.2})).filter((_,i)=>i%2===k),{});
  post(false,[P(-6643.6,3851.0,-1.9,'shout',crew({seed:77,age:'elder',bare:false}))],{sure:true});

  // The rows of gear: two who turn things over for the clerk, two who bring them.
  post(true,[P(-6638.8,3847.7,Math.PI-.2,'hoe',crew({seed:512})),P(-6640.4,3848.3,Math.PI+.3,'folded',crew({seed:519,bare:false}))]);
  walks([stop(-6661.5,3858.6,-1.6,'restLoad',[2,5],{freight:'sack',via:[[-6656,3857.6],[-6648.4,3856.6],[-6645.8,3851.2]]}),stop(-6648.6,3847.9,Math.PI,'hip',[2,4],{freight:false,via:[[-6645.8,3851.2],[-6648.4,3856.6],[-6656,3857.6]]})],crew({seed:533}));
  walks([stop(-6660.0,3867.6,-1.3,'restLoad',[2,5],{freight:'amphora',via:[[-6652,3868.0]]}),stop(-6637.6,3859.6,1.2,'hip',[3,6],{freight:false,via:[[-6652,3868.4]]})],crew({seed:541,wears:['pilos']}));
  walks([stop(-6664.6,3870.4,-1.5,'stand',[4,8]),stop(-6655.6,3870.2,.6,'hip',[4,9]),stop(-6642.6,3874.6,1.0,'folded',[5,11])],crew({seed:548}));

  // At the boat and at the water's edge.
  post(true,[P(BOAT.x+3.6,BOAT.z-1.5,-1.1,'hip',crew({seed:561})),P(BOAT.x+3.9,BOAT.z-2.6,-1.6,'folded',crew({seed:566,age:'elder'}))]);
  post(false,[P(-6665.4,3859.4,-1.5,'peer',crew({seed:571}))]);
  post(false,[P(-6664.6,3872.0,-1.7,'groundHand',crew({seed:577,age:'youth'}))]);
  post(true,[P(-6657.0,3862.6,1.5,'idle',crew({seed:581})),P(-6656.0,3863.0,-1.9,'idle',crew({seed:586})),P(-6656.4,3863.8,-2.8,'chin',crew({seed:588,bare:false}))]);

  // Three fires. Barley porridge, and men who have not sat on land for a month.
  FIRES.forEach(([x,z],f)=>post(true,[...ring(x,z,1.12,f===1?3:4,f*1.1+.3,i=>[['squat','ground','squat','ground'][(i+f)%4],crew({seed:601+f*41+i*9,wears:(i+f)%3===0?['chlamys']:[],age:i===2?'youth':'adult'}),(i+f)%4===1?['bread']:[]])],{sure:f<2}));

  // Those who were hurt sit along the foot of the shed, cloaks round them.
  post(true,[[-6640.6,3879.0],[-6639.2,3879.4],[-6637.5,3879.8],[-6635.6,3880.4]].map(([x,z],i)=>P(x,z,-2.6-.1*i,i===2?'lean':'ground',crew({seed:701+i*13,dress:i===2?'himation':'tunic',bare:false,wears:i===2?[]:['chlamys'],age:i===3?'elder':'adult'}),i===2?['staff']:[])),{sure:true});
  post(false,[P(-6638.4,3878.2,.4,'squat',{sex:'women',age:'elder',wears:['veil'],seed:733},['cup']),P(-6641.6,3877.7,.9,'hold',{sex:'women',seed:737},[])]);

  // The women above the boats. The story's own stand among them.
  post(false,[P(-6648.6,3861.1,-1.55,'cloak',town({seed:811})),P(-6648.2,3870.3,-1.6,'clasp',town({seed:816})),P(-6647.5,3872.2,-1.5,'folded',town({seed:823,age:'elder'}))],{sure:true});
  post(false,[P(-6646.6,3866.4,-1.7,'chin',town({seed:829})),P(-6646.2,3860.2,-1.4,'cloak',{sex:'men',dress:'himation',age:'elder',seed:833},['staff']),P(-6645.7,3871.2,-1.8,'clasp',{sex:'women',seed:839})],{sure:true});
  post(false,[P(-6645.9,3862.6,-1.6,'peer',{sex:'men',age:'child',dress:'tunic',seed:844})]);

  // Water and bread for sale at the cart, and those who drink.
  const c=Math.cos(CART.yaw),s=Math.sin(CART.yaw),cart=(u,v)=>[CART.x+u*c+v*s,CART.z-u*s+v*c];
  {const [x,z]=cart(-1.15,-.3),[a,b]=cart(-2.0,.5),[d,e]=cart(-1.9,-1.0);post(true,[P(x,z,near([x,z],[a,b]),'hold',{sex:'men',dress:'tunic',age:'elder',seed:861,wears:['petasos']},['cup']),P(a,b,near([a,b],[x,z]),'drink',crew({seed:866}),['cup']),P(d,e,near([d,e],[x,z]),'hip',crew({seed:869}))],{sure:true})}
  walks([stop(-6647.0,3859.2,-1.2,'hip',[5,9]),stop(-6656.4,3866.0,-1.6,'hold',[5,9]),stop(-6652.2,3868.4,.8,'hip',[4,8])],{sex:'women',seed:877},{pace:.8,gait:'carry',things:['head-hydria']});

  // By the hung sail: one who feels whether it is dry, and the man who shouts at boys.
  post(false,[P(SAIL.x-1.5,SAIL.z+2.1,1.4,'handUp',crew({seed:881})),P(-6638.6,3862.9,-2.4,'hip',crew({seed:887,age:'elder',bare:false}))],{sure:true});

  // The slope behind, where the town comes down.
  post(true,[P(-6629.6,3864.6,-1.5,'idle',{sex:'men',dress:'himation',seed:901}),P(-6629.9,3865.9,-1.9,'idle',{sex:'men',dress:'himation',age:'elder',seed:907},['staff']),P(-6628.6,3865.4,-1.6,'idle',{sex:'men',dress:'himation',seed:911})]);
  post(true,[P(-6627.4,3857.6,-1.4,'idle',town({seed:917})),P(-6627.0,3858.6,-1.8,'idle',{sex:'women',seed:921}),P(-6626.4,3858.0,-1.5,'idle',{sex:'women',age:'child',seed:924})]);
  post(true,[P(-6616.4,3853.2,-1.5,'cloak',{sex:'men',dress:'himation',age:'elder',seed:931}),P(-6615.8,3852.0,-1.8,'hip',{sex:'men',dress:'tunic',seed:933})]);
  walks([stop(-6611.0,3849.6,-1.6,'stand',[1,3],{via:[[-6623,3852.8],[-6631.2,3857.4],[-6633,3860.6]]}),stop(-6642.4,3861.4,-1.5,'peer',[9,20],{via:[[-6633,3860.6],[-6631.2,3857.4],[-6623,3852.8]]})],town({seed:941}));
  walks([stop(-6614.6,3851.0,-1.6,'stand',[2,4],{via:[[-6623,3853.6],[-6631.4,3857.2],[-6633,3860.8],[-6641,3861.3]]}),stop(-6649.4,3859.4,-1.4,'folded',[8,16],{via:[[-6641,3861.3],[-6633,3860.8],[-6631.4,3857.2],[-6623,3853.6]]})],{sex:'men',dress:'himation',seed:947});
  walks([stop(-6612.0,3875.6,-1.6,'hip',[2,4],{via:[[-6622,3875.4],[-6631,3874.4],[-6641.4,3874.4],[-6649,3873.9]]}),stop(-6652.6,3870.0,-1.4,'hip',[4,9],{via:[[-6649,3873.9],[-6641.4,3874.4],[-6631,3874.4],[-6622,3875.4]]})],{sex:'men',dress:'tunic',slave:true,seed:953},{pace:1});
  walks([stop(-6646.0,3856.6,-1.4,'peer',[2,4]),stop(-6655.8,3858.2,-1.2,'squat',[2,5]),stop(-6658.6,3871.8,-1.6,'peer',[2,4],{via:[[-6652,3869.8],[-6649.8,3862]]})],{sex:'men',age:'child',dress:'tunic',seed:961},{pace:1.25});
  return posts;
}
/** kind, x, z, turn, for living/beasts.js. */
export const beachBeasts=()=>[['dog_standing',-6641.8,3860.2,2.4],['dog_resting',-6651.5,3877.5,.6],['dog_standing',-6657.0,3868.8,-1.4],['cat_resting',-6645.6,3845.3,1.2],['donkey_laden',-6625.5,3848.6,-1.9],
  ['pigeon_perched',-6661.8,3860.2,.4],['pigeon_perched',-6661.2,3860.8,2.1]];
