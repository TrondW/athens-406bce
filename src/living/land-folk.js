// The people of the pasture, the threshing floor and the kitchen gardens, and
// the flock. Where they belong is set in world/pasture-plan.js and
// world/garden-plan.js; what they do there is set here.
//
// Read in translation (theoi.com), all but the liknon: a man with a mattock leads water between
// his plants (Iliad 21.257-262); wind takes the chaff on the threshing floor
// (Iliad 5.499-502); grain was also winnowed from a basket, the liknon;
// herdsmen and dogs stay with the flock (Odyssey 14.5-22).
// Conjectural: each of these people, and how the work is shared out.
import {flock,herders,threshing,well} from '../world/pasture-plan.js';
import {gardeners,gardens,gardenPoint,bedsOf,relief,PITCH} from '../world/garden-plan.js';

const wool=[0xc7b48f,0x9a8f80,0xd9cfb6,0x7c6a55,0xa7705a,0xb99a68,0x8b939a,0xe2dac6],edging=[0x4c3420,0x5b2333,0x3f4a55,0xd8ccb0];
const who=(n,sex,age,more={})=>({sex,age,cloth:wool[n%wool.length],border:edging[n%edging.length],...(sex==='women'?{cap:true}:{dress:'tunic',bare:true}),...more});
const straw={wears:['strawHat']},felt={wears:['pilos']};
const at=(x,z,X,Z)=>({x,z,yaw:Math.atan2(X-x,Z-z)});
const post=(when,...people)=>({x:people[0].x,z:people[0].z,when,talk:false,people});
const going=(when,person,round,pace=.7)=>post(when,{...round[0],who:person,round,pace});
const role=(list,word)=>{const p=list.find(p=>p.role.includes(word));if(!p)throw Error('No '+word+' in the plan');return p};
/** A place at the head of the well, on the side of (x,z). */
const beside=([wx,wz],x,z,d=1.22)=>{const l=Math.hypot(x-wx,z-wz);return at(wx+(x-wx)/l*d,wz+(z-wz)/l*d,wx,wz)};

export function pasturePosts(){
  const out=[],mean=k=>{const l=flock.filter(a=>a.kind===k&&a.act!=='lie'&&a.act!=='drink');return [l.reduce((s,a)=>s+a.x,0)/l.length,l.reduce((s,a)=>s+a.z,0)/l.length]};
  const [sx,sz]=mean('sheep'),[gx,gz]=mean('goat');
  const s=role(herders,'shepherd'),b=role(herders,'sling'),w=role(herders,'draws');
  out.push(post('watch',{...at(s.x,s.z,sx,sz),act:'lean',who:who(3,'men','elder',felt),things:['staff']}));
  // The boy walks the edge of the goats and looks for the ones that stray.
  out.push(going('watch',who(1,'men','youth',straw),[
    {...at(b.x,b.z,gx,gz),act:'peer',wait:[14,26]},{...at(b.x-3.4,b.z+4.2,gx,gz),act:'standR',wait:[16,34]},{...at(b.x+1.2,b.z+3.4,gx,gz),act:'hip',wait:[12,24]}],.8));
  const h=beside(well,w.x,w.z);
  out.push(going('work',who(5,'men','adult',felt),[{...h,act:'draw',things:['wellRope'],wait:[34,60]},{...h,act:'hip',wait:[7,13]}]));
  const from=out.length,[tx,tz]=threshing.at,on=(x,z,X,Z)=>at(tx+x,tz+z,tx+X,tz+Z);
  // Grain out of the heap into the basket, and slowly out again for the wind.
  // He walks round the winnowing fan that lies between the two places.
  const round=[[tx+.30,tz+3.28],[tx+.02,tz+2.3]];
  out.push(going('work',who(2,'men','adult',straw),[{...on(.885,1.33,1.5,1.7),act:'scoop',things:['groundGrain'],wait:[14,23],take:['hand-grain'],via:[...round].reverse()},{...on(.95,3.36,2.2,3.4),act:'tip',grain:true,things:['tipBasket'],wait:[17.5,18],take:['hand-empty'],via:round}]));
  out.push(going('work',who(4,'women','adult',straw),[{...on(3.0,1.5,1.5,1.7),act:'sweep',things:['broom'],wait:[24,40],take:['broom']},{...on(4.2,0,1.5,.8),act:'sweep',things:['broom'],wait:[20,34],take:['broom']}],.6));
  const l=role(herders,'straw');
  out.push(going('work',who(0,'men','youth'),[{...at(l.x,l.z,tx+10.4,tz-5.2),act:'turnOver',wait:[20,34]},{...at(l.x-.5,l.z-.4,tx+10.4,tz-5.2),act:'hip',wait:[6,11]}]));
  // Barley comes to the floor in June, and the last of it is winnowed before the rains.
  for(const g of out.slice(from))g.days=[150,292];
  return out;
}

/** The nearest firm path between the beds: nobody treads on the crop or in the water. */
export function footing(g,u,v){
  const beds=bedsOf(g);
  for(let r=0;r<2.4;r+=.05)for(let i=0;i<24;i++){
    const a=i*Math.PI/12,U=u+Math.cos(a)*r,V=v+Math.sin(a)*r;
    if([[0,0],[.12,0],[-.12,0],[0,.12],[0,-.12]].every(([p,q])=>relief(g,beds,U+p,V+q).kind==='path'))return [U,V];
  }
  return [u,v];
}
/** Beside a bed of this crop, near (u,v), on the dry side of it. */
function atBed(g,crop,u,v){
  const b=bedsOf(g).filter(b=>b.crop===crop).sort((a,b)=>Math.hypot(a.u-u,(a.v0+a.v1)/2-v)-Math.hypot(b.u-u,(b.v0+b.v1)/2-v))[0];
  if(!b)return null;const side=b.wet?-1:1,U=b.u+side*PITCH/2; // water runs in the gap after every wet bed
  return [0,1].map(k=>{const V=Math.min(b.v1-.6,Math.max(b.v0+.6,(b.v0+b.v1)/2+(k-.5)*1.5));return {b,p:footing(g,U,V),to:[b.u,V]}});
}
export function gardenPosts(){
  const out=[];
  for(const [n,m] of gardeners.entries()){
    const g=gardens.find(g=>g.id===m.garden),P=(u,v)=>gardenPoint(g,u,v),face=([u,v],[a,b])=>at(...P(u,v),...P(a,b)),head=[-g.w/2+1.2+(g.sweep?.6:0),0];
    if(/sweep/.test(m.role)){
      // Up with the bucket, over into a jar, and to the bed the channel does
      // not reach. He stands opposite the jars, so his way is open.
      const h=face([head[0]+.1,-1.22],head),dry=bedsOf(g).filter(b=>b.side<0&&!b.wet).sort((a,b)=>a.u-b.u)[0],p=footing(g,dry.u-PITCH/2+.25,-1.9)
        ,way=[[head[0]+1.2,-1.5],[-g.w/2+g.yard-.3,-.5],[p[0],-.46]];
      out.push(going('work',who(3,'men','adult',straw),[
        {...h,act:'draw',things:['wellRope'],wait:[26,40],gait:'shoulder',take:['amphora'],via:way.map(q=>P(...q))},
        {...face(p,[dry.u,p[1]]),act:'pour',things:['tipJar'],wait:[6,6.4],take:['hand-jug'],via:[...way].reverse().map(q=>P(...q))}],.8));
    }else if(/jar/.test(m.role)){
      const h=face([head[0]+(g.sweep?-.25:.15),1.22],head);
      out.push(going('work',/jar/.test(m.role)?who(7,'women','adult'):who(3,'men','adult',straw),[{...h,act:'draw',things:['wellRope'],wait:[30,55]},{...h,act:/jar/.test(m.role)?'standR':'hip',wait:[7,14]}]));
    }else if(/mattock/.test(m.role)){
      const stops=[0,PITCH*2].map(d=>{const p=footing(g,m.u+d,m.v);return {...face(p,[p[0]+.4,0]),act:'hoe',things:['mattock'],wait:[22,40],take:['mattock'],via:[P(p[0],p[1])]}});
      out.push(going('work',who(1,'men','adult',{...straw,shod:false}),[...stops,{...stops[0],act:'hip',things:[],wait:[6,11]}],.6));
    }else{
      const crop=/onion/.test(m.role)?'onion':/cabbage/.test(m.role)?'cabbage':'leek',list=atBed(g,crop,m.u,m.v);if(!list)continue;
      const [a,b]=list.map(l=>({...face(l.p,l.to),act:'turnOver',wait:[22,40],take:[crop==='leek'?'hand-leeks':'hand-basket']}));
      const person=who(n+4,n%2?'men':'women',n%2?'elder':'adult',straw);
      if(/basket/.test(m.role)){
        // Along the gap to the main path, and by that to the yard.
        const s=Math.sign(list[0].p[1]),way=[[list[0].p[0],s*.44],[-g.w/2+g.yard,s*.6]],yard=[-g.w/2+g.yard-.9,s*1.5];
        a.via=way.map(p=>P(...p));out.push(going('work',person,[a,{...face(yard,[-g.w/2+g.yard-2,s*2.6]),act:'hip',things:a.take,wait:[9,16],via:[...way].reverse().map(p=>P(...p))}],.75));
      }else out.push(going('work',person,[a,b,{...b,act:'hip',wait:[5,10]}],.55));
    }
  }
  return out;
}
export const landPosts=()=>[...pasturePosts(),...gardenPosts()];

/** [id,x,z,yaw,seed,more] for every animal of the flock, and the dog. */
export function flockBeasts(){
  const out=[];let drunk=0;
  // Three at the trough, the rest behind them. The troughs stand as pasture-land.js sets them.
  const turn=-.24,ax=[Math.cos(turn),-Math.sin(turn)],nx=[Math.sin(turn),Math.cos(turn)],trough=[well[0]+2.3,well[1]+1.9];
  for(const [i,a] of flock.entries()){
    const {kind,act}=a,id=act==='graze'?kind+'_grazing':kind==='goat'?'goat_standing':'sheep_alert';
    let {x,z}=a,yaw=Math.atan2(Math.cos(a.heading),Math.sin(a.heading));const more={};
    if(act==='drink'&&drunk<3){const k=(drunk++-1)*.62;x=trough[0]+ax[0]*k+nx[0]*.86;z=trough[1]+ax[1]*k+nx[1]*.86;yaw=Math.atan2(-nx[0],-nx[1])+(k*.15);more.drinks=true}
    if(act==='lie')more.lies=true;
    out.push([id,x,z,yaw,i*3.3+7,more]);
  }
  const d=herders.find(h=>h.role==='dog');out.push(['dog_standing',d.x,d.z,-1.9,4,{}]);
  return out;
}
