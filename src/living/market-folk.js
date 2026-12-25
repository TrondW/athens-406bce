// Who keeps the small markets of the quarters (city/public-places.js): sellers
// behind their counters and those who bend over the goods, and after dark, when
// the goods are packed away, a man with a lantern who goes round them.
//
// Sources for the customs, not for the persons, who are all conjectural: women
// sold bread, garlic, ribbons and wreaths (Aristophanes, Wasps 1388-1414,
// Lysistrata 457-458, Thesmophoriazusai 446-452); fishmongers and perfumers were men
// (Athenaios 6.224-228; Lysias 24.20). A lantern of horn or thin hide kept the wind
// from the lamp (Aristophanes, Acharnians 938; Athenaios 15.699). That a market
// paid a watchman, and that its goods were packed into chests, is ours.
import {publicPlaces} from '../city/public-places.js';
import {RNG} from '../core/rng.js';

const on=(o,u,v)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw);return [o.x+c*u+s*v,o.z-s*u+c*v]};
const women=new Set(['garlicRail','cheeses','figurines','lamps']),slave={dress:'tunic',bare:true};
/** Where a seller stands: behind his table, clear of its goods and of the rear poles. */
export const BEHIND=-.72;
let markets;
const byMarket=()=>{if(!markets){markets=new Map();for(const s of publicPlaces().stalls){if(!markets.has(s.place))markets.set(s.place,[]);markets.get(s.place).push(s)}}return markets};

export function marketKeepers(){
  const out=[];
  for(const [place,stalls] of byMarket())for(const [i,s] of stalls.entries()){
    // Two stalls in five have somebody behind them; whoever sells at the next one keeps an eye on the rest.
    if(i%5!==0&&i%5!==2)continue;
    const r=new RNG('keeper/'+place+i),[x,z]=on(s,r.range(-.12,.12)+(s.trade==='faggots'?.5:0),BEHIND),she=women.has(s.trade)||r.chance(.22),people=[{x,z,yaw:s.yaw+r.range(-.2,.2),room:.22,
      act:r.pick(['talk','hip','standR','folded','point']),who:she?{sex:'women',age:r.chance(.35)?'elder':'adult',cap:true}:{sex:'men',age:r.pick(['adult','adult','elder','youth']),...slave,wears:r.chance(.4)?['pilos']:[]},things:[]}];
    if(r.chance(.62)){
      const u=r.range(-.35,.35),[a,b]=on(s,u,1.52),maid=r.chance(.45);
      people.push({x:a,z:b,yaw:s.yaw+Math.PI+r.range(-.25,.25),room:.25,act:r.pick(['chin','hip','talk','standR','stand']),who:maid?{sex:'women',age:'adult',wears:r.chance(.5)?['veil']:[]}:{sex:'men',age:r.pick(['adult','elder']),dress:'himation'},things:r.chance(.5)?['hand-basket']:[]});
      if(r.chance(.35)){const [p,q]=on(s,u+(u>0?-.85:.85),1.72);people.push({x:p,z:q,yaw:s.yaw+Math.PI,room:.25,act:'standR',who:{sex:'men',age:'youth',...slave},things:['hand-basket']})}
    }
    out.push({x,z,when:'work',talk:false,people,market:place});
  }
  return out;
}

const inside=(o,x,z,pad)=>{const dx=x-o.x,dz=z-o.z,c=Math.cos(o.yaw),s=Math.sin(o.yaw);return Math.abs(c*dx-s*dz)<o.w+pad&&Math.abs(s*dx+c*dz)<o.d+pad};
/** The round of the watchman: [x, z] corners, each leg free of stalls, seats and workshops. */
export function watchRounds(){
  const {benches,crafts,stalls:all}=publicPlaces(),out=[];
  for(const [place,stalls] of byMarket()){
    const f={x:stalls.reduce((s,o)=>s+o.x,0)/stalls.length,z:stalls.reduce((s,o)=>s+o.z,0)/stalls.length,yaw:stalls[0].yaw},c=Math.cos(f.yaw),s=Math.sin(f.yaw);
    const L=stalls.map(o=>[c*(o.x-f.x)-s*(o.z-f.z),s*(o.x-f.x)+c*(o.z-f.z)]),u0=Math.min(...L.map(p=>p[0])),u1=Math.max(...L.map(p=>p[0])),v0=Math.min(...L.map(p=>p[1])),v1=Math.max(...L.map(p=>p[1]));
    const near=[...benches,...crafts,...all].filter(o=>Math.hypot(o.x-f.x,o.z-f.z)<60);
    const free=(a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.3);for(let i=0;i<=n;i++){const [x,z]=on(f,a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);if(near.some(o=>inside(o,x,z,.45)))return false}return true};
    let round=null;
    for(const e of [1.75,2.1,1.5,2.5])for(const h of [1.75,2.1,1.5,2.5]){
      if(round)break;const q=[[u0-e,v0-h],[u1+e,v0-h],[u1+e,v1+h],[u0-e,v1+h]];if(q.every((p,i)=>free(p,q[(i+1)%4])))round=q;
    }
    // Where seats bar the way round, up and down one side.
    if(!round)search:for(const v of [v1+1.6,v0-1.6,v1+2.1,v0-2.1])for(const cut of [0,2,4,7]){const q=[[u0+cut,v],[u1-cut,v]];if(q[1][0]-q[0][0]>5&&free(...q)){round=q;break search}}
    if(round)out.push({place,at:[f.x,f.z],yaw:f.yaw,round:round.map(p=>on(f,...p))});
  }
  return out;
}
export function marketWatch(){
  return watchRounds().map(({at:[x,z],round},i)=>{
    const who={sex:'men',age:i%2?'elder':'adult',dress:'tunic',wears:['pilos'],seed:4060+i*7},stops=round.map(([a,b],k)=>{const [p,q]=round[(k+1)%round.length];return {x:a,z:b,yaw:Math.atan2(x-a,z-b),act:k%2?'standR':'peer',who,things:['hand-lantern'],take:['hand-lantern'],wait:[5+4*(k%2),14+6*(k%2)],to:Math.hypot(p-a,q-b)}});
    return {x,z,when:'nightwatch',talk:false,watch:true,people:[{...stops[0],round:stops,pace:.72}]};
  });
}
/** A dog that sleeps by the packed goods. */
export const marketDogs=()=>watchRounds().filter((w,i)=>i%2===0).map(({round},i)=>{const [a,b]=round,t=.4,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;return ['dog_resting',x+.5,z+.5,i*1.9,i*3.1+50,{}]});

/** The light that goes with the lanterns: guests of the night lights (core/night-lights.js). */
export function lanternLight(){
  const lit=new Map();
  return (people,lights)=>{
    if(!lights?.guests)return;const seen=new Set();
    for(const p of people)if(p.post?.watch&&p.look){
      seen.add(p);let g=lit.get(p);if(!g)lit.set(p,g={power:.55,story:'market watch',nx:undefined});
      // In the right hand, by the thigh.
      g.x=p.x-Math.cos(p.yaw)*.34+Math.sin(p.yaw)*.10;g.y=p.y+.55;g.z=p.z+Math.sin(p.yaw)*.34+Math.cos(p.yaw)*.10;
      if(!lights.guests.includes(g))lights.guests.push(g);
    }
    for(const [p,g] of lit)if(!seen.has(p)){lit.delete(p);const i=lights.guests.indexOf(g);if(i>=0)lights.guests.splice(i,1)}
  };
}
