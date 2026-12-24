// The ground of the Lyceum (city/lyceum-plan.js): sand on the race track, trodden
// earth, the spring in its rock and the runnel that leads its water to the wash
// place, and the low growth under the trees. Strabo (9.1.19, in translation) puts a
// spring close to the Lyceum; its place and its look here are conjectural.
import * as T from 'three';
import {RNG} from '../core/rng.js';
import {declareFinish} from '../materials/finish.js';
import {tread} from '../city/trodden.js';
import {bare,earth,worn,fromLine,lyceumPaths,lyceumPoint,lyceumRunnel,lyceumTrees,lyceumWorn,toRiver,track} from '../city/lyceum-plan.js';
import {cyclamen,planeLitter,seaSquill,waterMint} from '../plants/waste-ground.js';
import {climberMaterial,climberShape} from '../plants/climbers.js';
import {hardRush,loosestrife,spikeMap} from './bank-herbs.js';
import {workedRunnel} from './worked-runnel.js';
import {look,shade,strip,tones} from './great-grove.js';
import {at,scatter} from './port-kit.js';
import {kit} from './small-kit.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

/** The grass must know of it before it grows, so this comes first. */
export function treadLyceum(){
  for(const [u,v,r] of lyceumWorn())tread(...lyceumPoint(u,v),r);
  // No blade grows up through the cut channel.
  for(let i=1;i<channel.length;i++){const [a,b]=channel[i-1],[c,d]=channel[i],n=Math.ceil(Math.hypot(c-a,d-b)/.5);for(let j=0;j<=n;j++)tread(...lyceumPoint(a+(c-a)*j/n,b+(d-b)*j/n),.72)}
  tread(...lyceumPoint(tank.u,tank.v),2.3);tread(...lyceumPoint(104.3,-36.5),2);
}
// The channel leaves the spring's basin and ends over the tank behind the wash place.
export const tank={u:45,v:-17.7,w:2.3,d:1.36,h:.20},channel=[[103.62,-36.5],...lyceumRunnel.slice(1,-1),[45,-18.29]];
const overRunnel=(u,v)=>lyceumPaths.some(p=>fromLine(u,v,p.pts)<p.width/2+.25);

export {bare};
/** Low plants, each kind where it would stand: [kind,u,v,yaw,size]. */
export function lyceumUnderstorey(){
  const r=new RNG('lyceum understorey'),out=[],trees=lyceumTrees();
  const block=[[27.6,107,-1.6,10.4],[46,70,-18,-1],[37.6,51,-19.4,-9.6],[7,30,-6,12],[-6,190,13.4,22.6],[-28,26,27.4,44],[-6,6,-20.4,-10],[-13.6,-1,1.4,10],[6.6,37.4,-36.6,-9.4]];
  const free=(u,v,m=.35)=>toRiver(u,v)>4.4&&!lyceumPaths.some(p=>fromLine(u,v,p.pts)<p.width/2+m)&&!block.some(([a,b,c,d])=>u>a&&u<b&&v>c&&v<d)&&fromLine(u,v,lyceumRunnel)>.62;
  const put=(kind,u,v,size,m)=>{if(free(u,v,m))out.push({kind,u,v,yaw:r.range(0,6.283),size})};
  for(const t of trees){
    if(/plane|elm|poplar/.test(t.kind)){
      for(let i=0;i<(t.kind==='plane'?5:2);i++){const [a,b]=r.disk();put('litter',t.u+4.4*a,t.v+4.4*b,r.range(.9,1.3),-.7)}
      // Cyclamen come up in tight company on the shady side of a root.
      if(r.chance(.55)){const a=r.range(0,6.283);for(let i=0;i<7;i++){const [x,y]=r.disk();put('cyclamen',t.u+Math.cos(a)*1.3+x*.7,t.v+Math.sin(a)*1.3+y*.7,r.range(.9,1.4))}}
      if(r.chance(.42)){const a=r.range(0,6.283),n=r.int?.(1,3)??2;for(let i=0;i<n;i++)put('bush',t.u+Math.cos(a+i*.5)*(2+.5*i),t.v+Math.sin(a+i*.5)*(2+.5*i),r.range(.5,.85),.7)}
    }else if(/olive/.test(t.kind)&&r.chance(.3)){const a=r.range(0,6.283);for(let i=0;i<3;i++)put('squill',t.u+Math.cos(a+i)*1.7,t.v+Math.sin(a+i)*1.7,r.range(.8,1.15))}
  }
  // Along the water: mint at the edge, rushes and loosestrife where it seeps.
  for(let i=1;i<lyceumRunnel.length;i++){
    const [a,b]=lyceumRunnel[i-1],[c,d]=lyceumRunnel[i],L=Math.hypot(c-a,d-b),nx=-(d-b)/L,ny=(c-a)/L;
    for(let q=.4;q<L;q+=.75){const s=r.chance(.5)?1:-1,k=r.range(.66,1.15);put('mint',a+(c-a)*q/L+nx*s*k,b+(d-b)*q/L+ny*s*k,r.range(.85,1.35),.05)
      if(Math.sin(q*.45+i)>.35&&r.chance(.6))put(r.chance(.45)?'spikes':'rush',a+(c-a)*q/L+nx*s*(k+.45),b+(d-b)*q/L+ny*s*(k+.45),r.range(.75,1.1),.2)}
  }
  for(let i=0;i<26;i++){const a=r.range(-2.6,2.6),d=r.range(1.6,2.8);put(i%3?'mint':i%2?'rush':'spikes',104.4+Math.cos(a)*d,-36.5+Math.sin(a)*d,r.range(.8,1.2),.1)}
  // A clipped edge of myrtle either side of the way to the temple gate and before the seats of the grove.
  for(const [u0,v0,u1,v1] of [[8,-7.9,18.6,-7.9],[23.4,-7.9,36,-7.9],[51,-32.6,61,-32.8],[72,-33,81.6,-33.1],[86.6,-33.1,94,-33.1]]){const L=Math.hypot(u1-u0,v1-v0);for(let q=0;q<=L;q+=.95)out.push({kind:'bush',u:u0+(u1-u0)*q/L,v:v0+(v1-v0)*q/L,yaw:q*2.4,size:.56+.08*Math.sin(q*3)})}
  return out;
}
/** A weathered boulder: blunt planes and shallow pits, damp and darker towards the ground. */
function boulder(rng,[x,y,z],[a,b,c],tone){
  const g=mergeVertices(new T.IcosahedronGeometry(1,12).deleteAttribute('uv').deleteAttribute('normal')),p=g.attributes.position,v=new T.Vector3(),cuts=[],turn=rng.range(0,6.283),q=[rng.range(0,9),rng.range(0,9),rng.range(0,9)];
  for(let i=0;i<15;i++)cuts.push([new T.Vector3(...rng.sphere()).normalize(),rng.range(.58,.86)]);
  const col=new Float32Array(p.count*3),lime=tones.stone;
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);const n=v.clone();
    for(const [n1,d] of cuts){const o=v.dot(n1)-d;if(o>0)v.addScaledVector(n1,-.88*o)}
    // Bedded limestone: open joints along the beds, solution pits, a rough skin.
    const w=.35*Math.sin(n.x*2.3+q[0])+.25*Math.sin(n.z*3.1+q[1]),bed=Math.pow(Math.abs(Math.sin((n.y+.18*w)*7.5+q[2])),.35),pit=Math.sin(n.x*6.1+q[0]+2*w)*Math.sin(n.y*7.3+q[1])*Math.sin(n.z*6.7+q[2]),fine=Math.sin(n.x*23+n.y*17+q[1]+3*pit)*Math.sin(n.z*27-n.x*13+q[2]),grit=Math.sin(n.x*61+n.z*37+5*fine)*Math.sin(n.y*53-n.z*41+q[0]);
    v.addScaledVector(n,.055*Math.min(0,pit)*2+.024*fine+.009*grit-.075*(1-bed));
    const X=v.x*a,Y=v.y*b,Z=v.z*c,C=Math.cos(turn),S=Math.sin(turn);p.setXYZ(i,x+C*X+S*Z,y+Y,z-S*X+C*Z);
    const wet=Math.min(1,Math.max(.42,.55+.9*(y+Y))),t=tone*wet*(.80+.22*bed+.14*pit+.12*fine+.10*grit);for(let j=0;j<3;j++)col[i*3+j]=lime[j]*t*(j===2?.95:1);
  }
  g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();return g.toNonIndexed();
}
/** Rock with the spring under it and a basin cut before it; the water leaves to -x. */
export function springRock(){
  const k=kit('lyceum spring'),{rng}=k,parts=[];
  for(const [x,y,z,a,b,c] of [[1.6,.35,-.1,1.2,1.05,1.35],[1.05,.2,1.5,.95,.78,.8],[.95,.15,-1.6,.9,.66,.85],[2.6,.1,1.1,1.0,.8,1.0],[2.4,.2,-1.5,1.1,.75,.9],[1.75,1.05,.4,.72,.40,.78],[-.1,.0,1.9,.55,.42,.5],[-.2,-.02,-1.9,.6,.38,.55],[-1.2,-.05,1.55,.34,.26,.3],[-1.35,-.06,-1.5,.3,.24,.34]])parts.push(boulder(rng,[x,y,z],[a,b,c],rng.range(.86,1.18)));
  // The rim is of dressed slabs; the hollow under the rock is dark.
  for(const [x,z,w,d] of [[-.42,.98,1.5,.24],[-.42,-.98,1.5,.24],[-1.05,.62,.24,.52],[-1.05,-.62,.24,.52]])k.box(w,.34,d,shade(tones.lime,rng.range(.9,1.05)),[x,.12,z]);
  for(let i=0;i<6;i++)k.box(.52,.10,.88,shade(tones.lime,rng.range(.50,.66)),[-.88+.53*(i%3),.065+rng.range(-.006,.006),i<3?-.445:.445]); // the floor of the basin, seen through the water
  const rim=k.done();for(const n of Object.keys(rim.attributes))if(!['position','normal','color'].includes(n))rim.deleteAttribute(n);
  return mergeGeometries([rim.index?rim.toNonIndexed():rim,...parts]);
}
export function* growLyceum({engine,ground,collisionWorld}){
  const group=new T.Group();group.name='lyceum-ground';
  const place=(u,v)=>{const [x,z]=lyceumPoint(u,v);return [x,ground(x,z),z]};
  const soil=look('lyceum-earth',{roughness:.97,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  const lay=(name,pts,width,color,{across=8,step=.8,soft=.55,ends=2,order=1,tone,max=230}={})=>{
    const m=new T.Mesh(strip(pts,width,ground,{point:lyceumPoint,across,step,lift:.028+.006*order,color:tone??(()=>color),soft,ends}),soil);
    m.name='lyceum:'+name;m.receiveShadow=true;m.renderOrder=order;m.userData.streetDetailMaxDist=max;group.add(m);
  };
  for(const [name,pts,width,color,soft,ends] of bare){yield;
    const race=name==='race-track';
    lay(name,pts,width,color,{across:race?22:16,step:race?.7:.8,soft,ends,order:race?3:1,
      // The rake leaves long low ridges; between the lanes the sand is darker with use.
      tone:race?((t,i)=>{const k=.95+.06*Math.cos(t*4.4*2*Math.PI/1.45)+.03*Math.sin(i*.21+t*3);return color.map(c=>c*k)}):((t,i)=>{const k=.97+.07*Math.sin(i*.34+t*2.6)*Math.sin(t*5.1+i*.11);return color.map(c=>c*k)})})}
  for(const p of lyceumPaths){yield;lay('path-'+p.id,p.pts,p.width*1.25,p.id==='avenue'?worn:earth,{across:8,step:.7,soft:.6,ends:p.id==='avenue'?.8:2,order:2})}
  yield;
  const spring=place(104.6,-36.5),run=workedRunnel({name:'lyceum-runnel',point:lyceumPoint,ground,line:channel,start:spring[1]+.245,covered:overRunnel,tank});
  group.add(run.group);collisionWorld?.addOBB({...run.tank,tag:'wash-tank',blocksCamera:false});
  yield;
  {
    const masonry=declareFinish(look('lyceum-poros-stone',{roughness:.93}),{kind:'stone',tinted:true}),[x,y,z]=spring;
    const [a,b]=lyceumPoint(1,0),[c,d]=lyceumPoint(0,0),turn=Math.atan2(-(b-d),a-c);
    const m=new T.Mesh(springRock(),masonry);m.name='lyceum:spring';m.position.set(x,y-.04,z);m.rotation.y=turn;m.castShadow=m.userData.castShadow=m.receiveShadow=true;m.userData.streetDetailMaxDist=160;group.add(m);
    const water=run.water,pool=new T.Mesh(new T.PlaneGeometry(1.5,1.72).rotateX(-Math.PI/2),water);
    pool.name='lyceum:spring-water';pool.position.set(x-.35*Math.cos(turn),y+.16,z+.35*Math.sin(turn));pool.rotation.y=turn;pool.receiveShadow=true;pool.userData.streetDetailMaxDist=90;group.add(pool);
    const [ox,oz]=lyceumPoint(106.5,-36.5);collisionWorld?.addCylinder({cx:ox,cz:oz,radius:1.75,minY:y-1,maxY:y+1.3,tag:'spring-rock',blocksCamera:false});
  }
  yield;
  const small=look('small-kit',{roughness:.88,side:T.DoubleSide}),all=lyceumUnderstorey();
  const seats=kind=>all.filter(p=>p.kind===kind).map((p,i)=>{const [x,y,z]=place(p.u,p.v);return at(x,y-.02,z,p.yaw,{sx:p.size,sy:p.size*(.9+.1*Math.sin(i*2.1)),sz:p.size})});
  for(const [kind,make,max] of [['litter',planeLitter,34],['cyclamen',cyclamen,20],['mint',waterMint,34],['squill',seaSquill,55],['rush',hardRush,60]]){yield;group.add(scatter('lyceum:'+kind,make(),small,seats(kind),{max}))}
  yield;
  {const m=new T.MeshStandardMaterial({map:spikeMap(),alphaTest:.32,vertexColors:true,side:T.DoubleSide,roughness:.86});m.name='lyceum-bank-herbs';group.add(scatter('lyceum:spikes',loosestrife(),m,seats('spikes'),{max:60}))}
  yield;
  {const shape=climberShape('myrtle','bush',2),leaf=climberMaterial('myrtle'),list=seats('bush');
    group.add(scatter('lyceum:bushes',shape.near,leaf,list,{tier:'near',spread:4,reach:18,cast:true}),scatter('lyceum:bushes-mid',shape.far,leaf,list,{tier:'far',spread:4,reach:18,max:130,cast:true}))}
  engine.addWorld(group,{outsideTemple:true});return {group};
}
