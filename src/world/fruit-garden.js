// Builds the orchard of fruit-plan.js: dug ground with a watering ring round
// each tree, walls and hurdles, a well, figs drying on reed mats, a ladder.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {linear,species} from '../plants/species.js';
import {drape,hurdle,leanTo,mattock,PIECE,wellHead,willow} from './farm-kit.js';
import {blockStone,ladder,LONG,look,shade,strip,tones,stoneWall} from './great-grove.js';
import {hewnVessel} from './hewn-vessel.js';
import {hydria} from './kerameikos-kit.js';
import {at,scatter} from './port-kit.js';
import {kit} from './small-kit.js';
import {drying,fruitPoint,fruitTrees,lane,orchard,shelter,well} from './fruit-plan.js';

const {pale,reed,hemp}=tones,skins={fig:[0x4a2f45,0x5c3a4a,0x6e5a3e],pomegranate:species.pomegranate.harvest};
function soilSheet(ground){
  const r=new RNG('fruit soil'),pos=[],col=[],ix=[],step=.42,U=orchard.w/2-.9,V=orchard.d/2-.9,nu=Math.round(2*U/step),nv=Math.round(2*V/step),trees=fruitTrees();
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
    const u=-U+2*U*i/nu,v=-V+2*V*j/nv,[x,z]=fruitPoint(u,v),d=Math.min(...trees.map(t=>Math.hypot(t.x-x,t.z-z)))+.07*Math.sin(5*u+3*v),yard=Math.min(1,Math.max(0,(u-12.6)/1.2)),edge=Math.min(U-Math.abs(u),V-Math.abs(v)),k=r.range(.86,1.12);
    // A rim of earth holds the water given to each tree; the rest was hoed in spring.
    const ring=.085*Math.exp(-(((d-1.02)/.17)**2)),hoed=(1-yard)*.030*Math.sin(3.6*v+.7*Math.sin(.6*u))*Math.min(1,Math.max(0,d-1.3)),damp=d<.9?.62:d<1.25?.86:1,a=[.150,.099,.062],b=[.36,.275,.185];
    pos.push(x,ground(x,z)+.028+ring+hoed,z);col.push(...a.map((c,n)=>(c+(b[n]-c)*(.22+.78*yard))*k*damp),Math.min(1,Math.max(0,edge/.9)));
    if(i&&j){const p=(i-1)*(nv+1)+j-1,q=p+1,s=i*(nv+1)+j-1,t=s+1;ix.push(p,q,s,q,t,s)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(ix);g.computeVertexNormals();return g;
}
export function* growFruitGarden({engine,ground,collisionWorld}){
  const group=new T.Group();group.name='fruit-garden';
  const small=look('small-kit',{roughness:.86,side:T.DoubleSide}),masonry=look('fruit-poros-stone',{roughness:.93}),soil=look('fruit-earth',{roughness:.96,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),trees=fruitTrees(),r=new RNG('fruit garden');
  yield;
  const sheet=(name,g,max)=>{const m=new T.Mesh(g,soil);m.name='fruit:'+name;m.receiveShadow=true;m.renderOrder=1;m.userData.streetDetailMaxDist=max;group.add(m)};
  sheet('soil',soilSheet(ground),110);
  sheet('lane',strip(lane,1.7,ground,{point:(x,z)=>[x,z],across:6,step:.8,color:()=>[.34,.265,.18],dip:t=>-.02*(1-t*t),soft:.6,ends:3}),90);
  yield;
  // Stone on the uphill sides, hurdles on the others.
  const U=orchard.w/2-.4,V=orchard.d/2-.4,walls=[[],[],[]],fence=[];let w=0;
  yield;
  for(const [[a,b],[c,d],kind] of [[[-U,-V],[-U,V],'wall'],[[-U,-V],[U,-V],'wall'],[[-U,V],[U,V],'hurdle'],[[U,-V],[U,V],'hurdle']]){
    const L=Math.hypot(c-a,d-b),n=Math.round(L/(kind==='wall'?LONG:PIECE));
    for(let i=0;i<n;i++){
      const v=b+(d-b)*(i+.5)/n;if(a===U&&c===U&&Math.abs(v-orchard.gate)<1.3)continue;
      const p=fruitPoint(a+(c-a)*i/n,b+(d-b)*i/n),q=fruitPoint(a+(c-a)*(i+1)/n,b+(d-b)*(i+1)/n),y0=ground(...p),y1=ground(...q),x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,yaw=Math.atan2(p[1]-q[1],q[0]-p[0]),wall=kind==='wall';
      (wall?walls[w%3]:fence).push(at(x,(y0+y1)/2-.02,z,yaw,{roll:Math.atan2(y1-y0,L/n),sx:L/n/(wall?LONG:PIECE)*1.01,sy:1+.05*Math.sin(++w*1.7)}));
      collisionWorld?.addOBB({cx:x,cz:z,halfW:L/n/2+.02,halfD:wall?.32:.1,rotY:yaw,minY:Math.min(y0,y1)-.5,maxY:Math.max(y0,y1)+1,tag:'orchard-fence',blocksCamera:false});
    }
  }
  for(const [k,list] of walls.entries()){yield;stoneWall(group,'fruit',k,list,masonry,{max:260})}
  yield;
  {const h=kit('fruit hurdle'),f=kit('fruit hurdle far');hurdle(h);hurdle(f,{far:true});group.add(scatter('fruit:hurdles',h.done(),small,fence,{tier:'near',spread:4,reach:12,cast:true}),scatter('fruit:hurdles-mid',f.done(),small,fence,{tier:'far',spread:4,cast:true,reach:12,max:220}))}
  yield;
  const set=(name,g,u,v,yaw=0,max=120)=>{const [x,z]=fruitPoint(u,v),m=new T.Mesh(g,small);m.name='fruit:'+name;m.position.set(x,ground(x,z)+.03,z);m.rotation.y=yaw;m.castShadow=m.userData.castShadow=m.receiveShadow=true;m.userData.streetDetailMaxDist=max;group.add(m)};
  yield;
  const block=(u,v,a,b,h,tag)=>{const [x,z]=fruitPoint(u,v),y=ground(x,z);collisionWorld?.addOBB({cx:x,cz:z,halfW:a,halfD:b,rotY:0,minY:y-1,maxY:y+h,tag,blocksCamera:false})};
  yield;
  // Well, basin, jars and the mattock that opens the rings.
  {const k=kit('fruit well');wellHead(k,blockStone);for(const s of [-1,1])k.rod([s*.82,-.4,0],[s*.76,1.95,0],.058,shade(pale,.5),8,.05);k.rod([-.95,1.95,0],[.95,1.97,0],.05,pale,9);k.cord([[0,2.03,0],[.08,1.4,.05],[.05,.95,.12],[.3,.74,.25]],.011,hemp,14,5);
    hydria(k,-1.05,0,.75,.44,{glazed:false,turn:.4});hydria(k,-1.4,0,.45,.40,{glazed:false,turn:2});mattock(k,[.05,1.28,-.92],[.12,.04,-1.5]);
    const basin=hewnVessel({seed:'fruit basin',half:[.60,.36],height:.46,depth:.30,leaks:[[.2,.36,.09]]}),a=drape(k.done(),ground,fruitPoint(...well));basin.translate(1.7,-.02,.35);set('well',mergeGeometries([a,basin]),...well,0,140);block(...well,.62,.62,.85,'orchard-well');block(well[0]+1.7,well[1]+.35,.62,.38,.5,'orchard-basin')}
  yield;
  {const k=kit('fruit shelter');leanTo(k,3.6,2.1,{high:2.1,low:1.5});for(const [x,z,f] of [[-1.1,.2,skins.fig],[-.55,.35,skins.pomegranate],[.05,.15,[0x9a9a4a,0xb0a653]]])k.basket(.25,.27,willow,[x,0,z],{fill:linear(f[0]),lump:.045});k.basket(.23,.22,reed,[.7,0,.3]);set('shelter',drape(k.done(),ground,fruitPoint(...shelter)),...shelter,0,140);block(...shelter,1.7,.25,1.6,'orchard-shelter')}
  yield;
  // Split figs on reed mats, laid on poles off the ground and turned by hand.
  {const k=kit('fig mats'),{rng}=k;for(let i=0;i<3;i++){const v=i*2.05;for(const x of [-2.1,0,2.1])for(const s of [-.62,.62])k.rod([x,-.2,v+s],[x+rng.range(-.02,.02),.46,v+s],.026,shade(pale,.7),6);for(const s of [-.62,.62])k.rod([-2.3,.47,v+s],[2.3,.48,v+s],.022,pale,6);
      for(let j=0;j<74;j++){const x=-2.25+4.5*j/73;k.rod([x,.505+.008*Math.sin(j),v-.72+rng.range(-.03,.03)],[x+rng.range(-.02,.02),.505,v+.72+rng.range(-.03,.03)],.016,shade(reed,rng.range(.72,1.12)),4)}}
    const [u,v]=[(drying.u[0]+drying.u[1])/2,drying.v[0]+.9];set('fig-mats',drape(k.done(),ground,fruitPoint(u,v)),u,v,0,90);
    const list=[],tint=[],[X,Z]=fruitPoint(u,v),y=ground(X,Z);for(let i=0;i<3;i++){block(u,v+i*2.05,2.3,.72,.55,'fig-mats');for(let a=0;a<40;a++)for(let b=0;b<11;b++){if(r.chance(i===2?.55:.14))continue;const x=-2.12+a*.108+r.range(-.02,.02),z=i*2.05-.6+b*.12+r.range(-.02,.02);list.push(at(X+x,ground(X+x,Z+z)+.03+.530,Z+z,r.range(0,6.283),{sx:r.range(.85,1.1),sz:r.range(.85,1.1)}));const s=r.range(.75,1.15),open=r.chance(.7);tint.push(new T.Color(...(open?[.40,.17,.075]:[.17,.10,.075]).map(c=>c*s)))}}
    const f=new T.SphereGeometry(.036,9,5,0,6.2832,0,Math.PI/2).scale(1,.42,1),c=new Float32Array(f.attributes.position.count*3).fill(1);f.setAttribute('color',new T.BufferAttribute(c,3));group.add(scatter('fruit:drying-figs',f,small,list,{max:26,colors:tint}))}
  yield;
  // A ladder in the best fig, and ripe fruit nobody has picked up.
  {const fig=trees.filter(t=>t.kind==='fig').sort((a,b)=>b.scale-a.scale)[0],k=kit('fruit ladder');ladder(k,[1.25,-.05,.35],[.25,2.35,.05]);k.basket(.23,.25,willow,[1.0,0,1.05],{fill:linear(skins.fig[0]),lump:.045});set('ladder',drape(k.done(),ground,[fig.x,fig.z]),fig.x-orchard.at[0],fig.z-orchard.at[1],0,70);
    const f=new T.SphereGeometry(.026,8,6),c=new Float32Array(f.attributes.position.count*3).fill(1),list=[],tint=[];f.setAttribute('color',new T.BufferAttribute(c,3));
    for(const t of trees)if(t.kind!=='almond')for(let i=0;i<14;i++){const [a,b]=r.disk(),x=t.x+a*2,z=t.z+b*2,s=t.kind==='pomegranate'?1.5:r.range(.85,1.15);if(i>5&&t.kind==='pomegranate')break;list.push(at(x,ground(x,z)+.045,z,a*9,{sx:s,sy:s*.85,sz:s}));tint.push(new T.Color(...linear(t.kind==='fig'?r.pick(skins.fig):t.kind==='pear'?0xb5a34e:r.pick(skins.pomegranate))))}
    group.add(scatter('fruit:windfalls',f,small,list,{max:15,colors:tint}))}
  yield;
  engine.addWorld(group,{outsideTemple:true});return {group,trees};
}
