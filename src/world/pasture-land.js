// Builds the land of pasture-plan.js: thorn cushions, weeds that sheep leave,
// worn paths, droppings, the fold with its brushwood fence, the well with two
// troughs, a herdsman's camp, and the threshing floor after the harvest.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {climberMaterial,climberShape} from '../plants/climbers.js';
import {asphodel,mullein,thistle} from './civic-plants.js';
import {bark,brushFence,drape,dung,fleece,fork,grain,hurdle,leanTo,linen,painted,PIECE,shovel,soot,straw,strawStack,wellHead,willow} from './farm-kit.js';
import {blockStone,look,shade,strip,tones} from './great-grove.js';
import {hewnVessel} from './hewn-vessel.js';
import {hydria} from './kerameikos-kit.js';
import {at,scatter} from './port-kit.js';
import {declareFinish} from '../materials/finish.js';
import {kit} from './small-kit.js';
import {camp,fold,growth,threshing,tracks,well} from './pasture-plan.js';

const {wood,pale,reed,clay,stone,lime,hemp}=tones;
const world=(u,v)=>[u,v];
const join=(k,...g)=>{const a=k.done(),out=mergeGeometries([a,...g]);a.dispose();g.forEach(q=>q.dispose());return out};

// The floor: hard clay, pale where hooves and brooms went, with a kerb.
function floorSheet(ground){
  const {at:[X,Z],r}=threshing,rng=new RNG('threshing floor'),pos=[],col=[],ix=[],N=72,R=22;
  for(let j=0;j<=R;j++)for(let i=0;i<N;i++){
    const d=r*j/R,a=i/N*6.2832,x=X+d*Math.cos(a),z=Z+d*Math.sin(a),chaff=.5+.5*Math.sin(3*a+1.3*d)*Math.sin(1.9*d-a),k=rng.range(.90,1.10),t=Math.min(.75,Math.max(0,chaff-.25)*(.45+.6*d/r));
    pos.push(x,ground(x,z)+.055+.006*Math.sin(9*a+3*d),z);col.push(...[.31,.235,.155].map((v,n)=>(v+([.52,.40,.21][n]-v)*t)*k),1);
    if(j){const p=j*N+i,q=j*N+(i+1)%N;ix.push(p-N,q-N,p,q-N,q,p)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(ix);g.computeVertexNormals();
  if(g.attributes.normal.getY(5*N)<0){for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];g.setIndex(ix);g.computeVertexNormals()}
  return g;
}
function heap(rng,w,h,colour,rough=.05){
  const g=new T.SphereGeometry(1,40,16,0,6.2832,0,Math.PI/2),p=g.attributes.position,s=rng.range(0,6);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),m=1+.10*Math.sin(3*x+4*z+s)+.05*Math.sin(9*x-7*z);p.setXYZ(i,w*x*m,h*(1-Math.pow(Math.hypot(x,z),1.25))*m+rough*rng.range(-1,1)*y-.02,w*.85*z*m)}
  g.computeVertexNormals();return painted(g,()=>shade(colour,.72*(rough<.02?rng.range(.93,1.07):rng.range(.72,1.25)))); // threshed grain lies smooth
}
/** A sack of goat hair cloth: slumped at the foot, dented where hands took it, its neck tied, or rolled back over the grain. */
function grainSack(k,x,z,turn,{open=false,lean=.04}={}){
  const cloth=[.40,.31,.19],n=40,s=turn*7,rows=open?[[0,.0],[.20,.0],[.275,.05],[.285,.16],[.262,.30],[.245,.40],[.262,.455],[.275,.44],[.272,.405]]:[[0,.0],[.20,.0],[.275,.05],[.29,.16],[.268,.32],[.225,.46],[.145,.56],[.062,.615],[.044,.64],[.060,.67],[.098,.735],[.090,.745],[.02,.70]];
  const curve=new T.CatmullRomCurve3(rows.map(([r,y])=>new T.Vector3(r,y,0)),false,'centripetal').getPoints(34).map(p=>new T.Vector2(Math.max(0,p.x),p.y)),g=new T.LatheGeometry(curve,n),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const X=p.getX(i),y=p.getY(i),Z=p.getZ(i),a=Math.atan2(Z,X),r=Math.hypot(X,Z);
    // Folds gather towards the neck, the belly sags to one side, the grain dents it.
    const neck=open?0:Math.max(0,Math.min(1,(y-.34)/.24)),fold=1+neck*(.13*Math.sin(11*a+s)+.07*Math.sin(17*a-2*s))+.045*Math.sin(3*a+s+9*y)+.030*Math.sin(5*a-s-13*y)+(open?.05*Math.sin(7*a)*Math.max(0,(y-.36)/.09):0);
    const sag=.035*Math.sin(Math.min(1,y/.5)*3.14);p.setXYZ(i,X*fold+sag*Math.cos(s),y*(1-.05*Math.cos(a-s)*Math.min(1,r/.2)),Z*fold*.86+sag*Math.sin(s));
  }
  g.computeVertexNormals();k.as('cloth',()=>k.add(g,shade(cloth,k.rng.range(.85,1.1)),[x,0,z],[0,turn,lean],1,.04));
  if(open){const h=new T.SphereGeometry(.262,20,6,0,6.2832,0,1.57);h.scale(1,.26,.86);k.add(h,grain,[x,.375,z],[0,turn,0],1,.04);for(let i=0;i<40;i++)k.ball(.011,shade(grain,k.rng.range(.8,1.2)),[x+k.rng.range(-.36,.42),.012,z+k.rng.range(-.36,.40)],[1.5,.7,.8],[0,i,0],0)}
  else k.cord([0,1,2,3,4,5,6,7].map(i=>{const a=i*1.05;return [x+.054*Math.cos(a)-lean*.62,.630+.008*i,z+.050*Math.sin(a)]}),.0075,hemp,26,5);
}
function floorThings(){
  const k=kit('threshing things'),{rng}=k,r=threshing.r;
  for(let i=0;i<46;i++){const a=i/46*6.2832;if(i>9&&i<13)continue;const long=rng.range(.24,.46);k.add(blockStone(rng),shade(stone,rng.range(.72,1.15)),[(r+.16+rng.range(-.04,.05))*Math.cos(a),rng.range(-.02,.045),(r+.16)*Math.sin(a)],[rng.range(-.12,.12),-a+rng.range(-.14,.14),rng.range(-.1,.1)],[rng.range(.13,.21),.14,long],.05)}
  // The post in the middle, to which the animals were tied, worn thin by rope.
  k.rod([0,-.4,0],[.02,.55,0],.075,wood,10,.060);k.rod([.02,.55,0],[.03,.72,0],.056,wood,10,.056);k.rod([.03,.72,0],[.05,1.35,.01],.072,wood,10,.06);k.cord([[.09,.62,0],[.2,.4,.3],[.5,.10,.6],[1.1,.085,.8],[1.4,.085,.5]],.014,hemp,24,5);
  const g=[heap(rng,1.75,.72,straw,.07).translate(-2.4,.05,-1.6),heap(rng,.62,.34,grain,.008).translate(1.5,.06,1.7),heap(rng,1.0,.26,shade(straw,1.15),.04).translate(2.2,.05,3.4)];
  shovel(k,[1.72,1.42,1.95],[1.52,.45,1.75]);shovel(k,[-6.75,.10,1.0],[-6.7,.12,2.3]);
  fork(k,[-1.5,1.55,-.55],[-2.0,.62,-1.25]);fork(k,[8.62,1.62,-4.7],[7.95,.10,-4.35]);
  for(const [x,z,w,h,n,c] of [[-2.4,-1.6,1.75,.72,900,straw],[2.2,3.4,1.0,.26,300,shade(straw,1.15)]])for(let i=0;i<n;i++){const d=Math.sqrt(rng.random())*1.18,a=rng.range(0,6.283),b=rng.range(0,6.283),l=rng.range(.06,.15),y=.06+h*Math.max(0,1-Math.pow(d,1.25))+.015,X=x+w*d*Math.cos(a),Z=z+w*.85*d*Math.sin(a);k.rod([X,y,Z],[X+l*Math.cos(b),y+rng.range(-.03,.05),Z+l*Math.sin(b)],.0045,shade(c,rng.range(.6,1.35)),3)}
  // Winnowing baskets, open on one side; the sieve; full baskets for the store.
  for(const [x,z,t] of [[.75,2.5,.4],[2.45,1.35,2.4]]){const b=new T.SphereGeometry(.38,22,9,0,6.2832,1.95,1.19);b.scale(1,.62,.8);b.translate(0,.27,0);const p=b.attributes.position;for(let i=0;i<p.count;i++)if(p.getX(i)>.15)p.setY(i,p.getY(i)*Math.max(.12,1-(p.getX(i)-.15)*4));b.computeVertexNormals();k.add(b,reed,[x,.018,z],[0,t,0])}
  k.basket(.29,.36,reed,[-6.9,0,-1.3],{fill:grain,lump:.03});k.basket(.29,.36,reed,[-7.35,0,-.7],{fill:grain,lump:.03});k.basket(.31,.30,willow,[-6.95,.0,-.1]);
  grainSack(k,-7.6,-1.7,.2);grainSack(k,-8.0,-1.05,1.3,{lean:.10});grainSack(k,-7.72,-2.45,2.2,{open:true});
  hydria(k,-7.2,0,2.4,.44,{glazed:false,turn:1});
  k.rod([5.6,.09,-2.4],[4.6,.10,-2.9],.014,pale,6);for(let i=0;i<30;i++)k.rod([4.62,.10,-2.9],[4.2+rng.range(-.13,.13),.07,-3.12+rng.range(-.2,.2)],.004,bark,3);
  return join(k,...g);
}
function wellThings(ground){
  const k=kit('pasture well'),parts=[];wellHead(k,blockStone);
  for(const s of [-1,1])k.rod([s*.82,-.4,0],[s*.74,1.85,0],.06,bark,8,.05);k.rod([-.95,1.86,0],[.95,1.88,0],.052,pale,9);k.cord([[0,1.94,0],[.05,1.3,.06],[.2,.8,.28],[.62,.05,.6],[.9,.03,.3]],.012,hemp,22,5);
  k.turn([[0,0],[.13,.01],[.17,.12],[.18,.30],[.165,.30],[.15,.13],[0,.06]],[.19,.10,.05],[.95,.03,.95],[],18);
  for(const [x,z,s,a] of [[2.3,1.9,1,.25],[4.15,2.35,2,.22]]){const g=hewnVessel({seed:'pasture trough '+s,half:[.88,.33],height:.42,depth:.27,chips:20,leaks:[[.2,.33,.1],[-.88,.02,.08]]});g.rotateY(-a);g.translate(x,ground(well[0]+x,well[1]+z)-ground(...well)-.02,z);parts.push(g)}
  for(let i=0;i<14;i++){const a=i*2.4;k.add(blockStone(k.rng),shade(stone,k.rng.range(.7,1.05)),[3.2+1.9*Math.cos(a),.0,2.1+.95*Math.sin(a)],[0,a,0],[.17,.07,.13])}
  const a=drape(k.done(),ground,well),out=mergeGeometries([a,...parts]);a.dispose();parts.forEach(q=>q.dispose());return out;
}
function campThings(){
  const k=kit('herdsman camp'),{rng}=k;
  // Cold hearth, black pot, milk pails, cheeses draining in baskets on a slab.
  for(let i=0;i<9;i++){const a=i/9*6.283;k.add(blockStone(rng),shade(stone,rng.range(.45,.9)),[.42*Math.cos(a),.05,.42*Math.sin(a)],[0,a,0],[.10,.08,.12])}
  k.turn([[0,.05],[.24,.04],[.36,.0]],[.23,.215,.20],[0,0,0],[],16);for(let i=0;i<9;i++)k.rod([rng.range(-.2,.2),.05,rng.range(-.2,.2)],[rng.range(-.3,.3),.08,rng.range(-.3,.3)],.017,soot,5);
  k.turn([[0,0],[.09,.01],[.145,.08],[.14,.16],[.10,.22],[.13,.26],[.12,.265],[.09,.22]],soot,[.78,0,.2],[],22);
  k.box(.95,.10,.5,shade(lime,.95),[-1.25,.32,.35],[0,.15,0]);for(const s of [-1,1])k.box(.2,.28,.36,shade(stone,.9),[-1.25+s*.32,.13,.35]);
  for(const [x,z] of [[-1.5,.3],[-1.2,.45],[-.95,.28]]){k.basket(.085,.09,reed,[x,.37,z]);k.turn([[0,.09],[.07,.088],[.078,.05]],[.72,.66,.52],[x,.375,z],[],14)}
  for(const [x,z,s] of [[-.3,1.05,1],[.05,1.25,.85]]){k.turn([[0,0],[.12,.005],[.15,.10],[.165,.27],[.15,.27],[.135,.10],[0,.05]].map(p=>p.map(v=>v*s)),wood,[x,0,z],[],18);k.turn([[0,.20*s],[.148*s,.20*s]],[.74,.71,.62],[x,0,z],[],16)}
  // Bed of brush with a fleece and a cloak, staff with a crook, pan pipes.
  for(let i=0;i<230;i++){const x=.9+rng.range(0,1.7),z=-.95+rng.range(-.42,.42);k.rod([x,.03+rng.range(0,.12),z],[x+rng.range(.2,.5),.05+rng.range(0,.13),z+rng.range(-.16,.16)],.010,shade([.27,.20,.10],rng.range(.6,1.3)),3,.004)}
  const f=new T.PlaneGeometry(1.25,.72,18,12).rotateX(-Math.PI/2),p=f.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setX(i,x*(1+.10*Math.sin(9*z)));p.setY(i,.19+.03*Math.sin(23*x+4*z)*Math.cos(19*z)+.02*rng.random()-.08*Math.max(0,Math.abs(z)-.26)*4)}f.computeVertexNormals();k.add(f,shade(fleece,.72),[1.75,0,-.95],[0,.1,0]);
  k.cord([[.85,.025,-1.62],[1.5,.03,-1.55],[2.15,.028,-1.50],[2.36,.03,-1.54],[2.44,.03,-1.65],[2.36,.03,-1.75]],.015,shade(pale,.8),26,7);
  for(let i=0;i<7;i++)k.rod([1.32+.019*i,.235,-.7],[1.32+.019*i,.235,-.7+.19-.014*i],.0085,shade(reed,1.15),7);k.rod([1.31,.246,-.66],[1.45,.246,-.66],.005,hemp,4);
  return k.done();
}

export function* growPasture({engine,ground,collisionWorld}){
  const group=new T.Group();group.name='east-pasture';
  const small=look('small-kit',{roughness:.88,side:T.DoubleSide}),soil=look('pasture-earth',{roughness:.97,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),{thorns,weeds,dung:drops,stones}=growth(),stand=(q,o={})=>at(q.x,ground(q.x,q.z)+(o.lift??0),q.z,q.yaw??0,o);
  yield;
  // Thorn cushions in three forms with three distances.
  const leaf=climberMaterial('myrtle');leaf.name='pasture-thorn-fol-0';leaf.roughness=.92;
  yield;
  for(let form=0;form<3;form++){
    const some=thorns.filter(t=>t.form===form),shape=climberShape('myrtle','cushion',form),seats=some.map(t=>stand(t,{sx:t.scale,sz:t.scale*.9,sy:t.scale*t.h})),tints=some.map(t=>new T.Color(t.tone,t.tone,t.tone).multiply(new T.Color(...(t.dry<.34?[1.30,.86,.50]:t.dry<.68?[.86,.76,.52]:[.62,.66,.48])))),name='pasture:thorn-'+form;
    group.add(scatter(name,shape.near,leaf,seats,{tier:'near',spread:5,reach:13,cast:true,colors:tints}),scatter(name+'-mid',shape.far,leaf,seats,{tier:'far',spread:5,cast:true,reach:13,max:130,colors:tints}),scatter(name+'-hill',shape.hill,leaf,seats,{tier:'far',reach:115,max:420,colors:tints}));
  }
  yield;
  for(const [kind,make] of [['thistle',thistle],['asphodel',asphodel],['mullein',mullein]]){const g=make();group.add(scatter('pasture:'+kind,g,small,weeds.filter(w=>w.kind===kind).map(w=>stand(w,{sx:w.scale,sy:w.scale,sz:w.scale})),{max:48,cast:false}))}
  yield;
  {const rng=new RNG('pasture rock'),rock=blockStone(rng),g=painted(rock,[1,1,1]);group.add(scatter('pasture:stones',g,look('pasture-poros-stone',{roughness:.95}),stones.map(s=>stand(s,{lift:s.s*.12,sx:s.s*1.3,sy:s.s*.8,sz:s.s})),{max:55,colors:stones.map(s=>new T.Color(.40*s.tone,.375*s.tone,.32*s.tone))}))}
  yield;
  {const r=new RNG('droppings'),parts=[];for(let i=0;i<13;i++){const [a,b]=r.disk();parts.push(new T.OctahedronGeometry(.0085).scale(1,.85,1.25).rotateY(a*9).translate(a*.14,.007,b*.12))}const g=painted(mergeGeometries(parts),dung);parts.forEach(p=>p.dispose());
    group.add(scatter('pasture:droppings',g,small,drops.map(([x,z,yaw,s])=>at(x,ground(x,z)+.03,z,yaw,{sx:s,sy:s,sz:s})),{max:15}))}

  // Worn ground.
  const rng=new RNG('pasture ground'),lay=(p,w,o)=>strip(p,w,ground,{point:world,...o}),worn=(a,b)=>t=>{const k=1-b*Math.abs(Math.abs(t)-.45);return a.map(c=>c*k)},parts=[];
  yield;
  for(const {pts,w} of tracks)parts.push(lay(pts,w*1.35,{across:w>1?10:5,step:w>1?.8:.7,color:worn(w>1?[.33,.25,.165]:[.30,.225,.15],.2),dip:w>1?()=>0:t=>-.02*(1-t*t),soft:.6,ends:5}));
  yield;
  const muck=()=>shade(dung,rng.range(1.1,1.9)),[fx,fz]=fold.at,[wx,wz]=well;
  parts.push(lay([[fx-fold.a-.6,fz],[fx+fold.a+.6,fz]],fold.b*2+1.6,{across:26,step:.7,color:muck,lift:.034,soft:.30,ends:2.4}),
    lay([[fx+fold.a-1.5,fz-3],[fx+fold.a+7,fz-6]],8,{across:14,step:.8,color:()=>shade([.20,.145,.09],rng.range(.85,1.2)),lift:.038,soft:.8,ends:3}),
    lay([[wx-3.4,wz+.9],[wx+7.4,wz+3]],7.4,{across:18,step:.6,color:()=>shade([.17,.12,.078],rng.range(.8,1.2)),lift:.038,soft:.75,ends:2.6}),
    // Chaff blown down the wind, which comes from the north at this season.
    lay([[threshing.at[0]-.8,threshing.at[1]+3],[threshing.at[0]-3,threshing.at[1]+17]],10,{across:16,step:.7,color:()=>shade([.60,.48,.27],rng.range(.9,1.1)),lift:.036,soft:.95,ends:6}),
    lay([[threshing.at[0]-9.5,threshing.at[1]],[threshing.at[0]+9.5,threshing.at[1]]],18.5,{across:26,step:.8,color:()=>shade([.40,.31,.18],rng.range(.88,1.12)),lift:.03,soft:.8,ends:4}));
  yield;
  const worked=new T.Mesh(mergeGeometries(parts),soil);parts.forEach(p=>p.dispose());worked.name='pasture:worn-ground';worked.receiveShadow=true;worked.renderOrder=1;worked.userData.streetDetailMaxDist=80;group.add(worked);

  const set=(name,g,[x,z],yaw=0,max=170,lift=0,material=small)=>{const m=new T.Mesh(g,material);m.name='pasture:'+name;m.position.set(x,ground(x,z)+lift,z);m.rotation.y=yaw;m.castShadow=m.userData.castShadow=m.receiveShadow=true;m.userData.streetDetailMaxDist=max;group.add(m);return m};
  yield;
  const solid=(x,z,radius,h,tag)=>collisionWorld?.addCylinder({cx:x,cz:z,radius,minY:ground(x,z)-1,maxY:ground(x,z)+h,tag,blocksCamera:false});
  yield;
  // The fold: a ring of thorn fence with a hurdle for a gate, a brush roof inside.
  const ring=[],P=4000,edge=i=>{const a=i/P*6.28318;return [fx+fold.a*Math.cos(a),fz+fold.b*Math.sin(a)*(1+.06*Math.sin(2*a))]};let run=0,last=edge(0),mark=last;const nodes=[last];
  yield;
  for(let i=1;i<=P;i++){const p=edge(i);run+=Math.hypot(p[0]-last[0],p[1]-last[1]);last=p;if(run>=PIECE*.97){nodes.push(p);run=0;mark=p}}
  let gate;
  nodes.forEach((p,i)=>{
    const q=nodes[(i+1)%nodes.length],x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,yaw=Math.atan2(p[1]-q[1],q[0]-p[0]),y0=ground(...p),y1=ground(...q),L=Math.hypot(q[0]-p[0],q[1]-p[1]);
    if(!gate&&x>fx+5&&z<fz-2&&z>fz-6){gate=[p,q];return}
    ring.push(at(x,(y0+y1)/2,z,yaw+(i%2?Math.PI:0),{roll:Math.atan2(y1-y0,L)*(i%2?-1:1),sx:L/PIECE*1.04,sy:.92+.12*Math.sin(i*2.1)}));
    collisionWorld?.addOBB({cx:x,cz:z,halfW:L/2+.04,halfD:.24,rotY:yaw,minY:Math.min(y0,y1)-.5,maxY:Math.max(y0,y1)+1.2,tag:'sheepfold-fence',blocksCamera:false});
  });
  yield;
  const a=kit('thorn fence'),b=kit('thorn fence far');brushFence(a);brushFence(b,{far:true});
  group.add(scatter('pasture:thorn-fence',a.done(),small,ring,{tier:'near',spread:4,reach:12,cast:true}),scatter('pasture:thorn-fence-mid',b.done(),small,ring,{tier:'far',spread:4,cast:true,reach:12,max:330}));
  yield;
  // Whole thorn bushes, cut and dry, stuffed between the stakes.
  {const r=new RNG('fold thorns'),forms=[[],[],[]],tint=[[],[],[]];nodes.forEach((p,i)=>{const q=nodes[(i+1)%nodes.length];if(gate&&p===gate[0])return;for(const t of [.10,.36,.62,.88])for(const up of [0,1]){if(up&&r.chance(.25))continue;const f=r.int(0,2),x=p[0]+(q[0]-p[0])*t+r.range(-.08,.08),z=p[1]+(q[1]-p[1])*t+r.range(-.08,.08),s=r.range(.62,.95)*(up?.8:1),k=r.range(.75,1.2);forms[f].push(at(x,ground(x,z)+(up?r.range(.42,.62):-.02),z,r.range(0,6.283),{sx:s,sy:s*r.range(1.0,1.35),sz:s*.8,roll:r.range(-.5,.5)}));tint[f].push(new T.Color(.98*k,.62*k,.40*k))}});
    forms.forEach((m,f)=>{const shape=climberShape('myrtle','cushion',f);group.add(scatter('pasture:fold-thorn-'+f,shape.near,leaf,m,{tier:'near',spread:4,reach:12,cast:true,colors:tint[f]}),scatter('pasture:fold-thorn-mid-'+f,shape.far,leaf,m,{tier:'far',spread:4,cast:true,reach:12,max:140,colors:tint[f]}),scatter('pasture:fold-thorn-hill-'+f,shape.hill,leaf,m,{tier:'far',reach:125,max:420,colors:tint[f]}))})}
  if(gate){const [p]=gate,h=kit('fold gate');hurdle(h,{h:1.0});for(const x of [-1.02])h.rod([x,-.4,0],[x,1.35,0],.05,bark,8);const g=h.done();g.translate(1.02,0,0);set('fold-gate',g,p,-1.0,140)}
  yield;
  {const k=kit('fold shelter');leanTo(k,6.4,2.6,{high:1.95,low:1.25,cover:[.30,.215,.11]});for(let i=0;i<120;i++){const x=k.rng.range(-3,3),z=k.rng.range(-1.1,1.1);k.rod([x,.05,z],[x+k.rng.range(-.3,.3),.06+k.rng.range(0,.05),z+k.rng.range(-.3,.3)],.006,shade(straw,k.rng.range(.6,1.1)),3)}
    set('fold-shelter',drape(k.done(),ground,[fx-2.2,fz+3.9],Math.PI),[fx-2.2,fz+3.9],Math.PI,230,.02);yield;for(const x of [-3.2,0,3.2])for(const s of [-1,1])solid(fx-2.2+x,fz+3.9+s*1.3,.09,2,'sheepfold-post')}
  set('well',wellThings(ground),well,0,190,.02);solid(...well,.62,.8,'pasture-well');for(const [x,z] of [[2.3,1.9],[4.15,2.35]])collisionWorld?.addOBB({cx:wx+x,cz:wz+z,halfW:.9,halfD:.35,rotY:-.24,minY:ground(wx,wz)-1,maxY:ground(wx,wz)+.45,tag:'pasture-trough',blocksCamera:false});
  yield;
  const water=new T.MeshStandardMaterial({color:0x2c312a,roughness:.08});water.name='trough-liquid';declareFinish(water,{kind:'plain',water:'trough'});
  yield;
  for(const [x,z,q] of [[2.3,1.9,.25],[4.15,2.35,.22]])set('trough-water',new T.PlaneGeometry(1.48,.36).rotateX(-Math.PI/2),[wx+x,wz+z],-q,60,.365,water);
  set('camp',drape(campThings(),ground,camp,.4),camp,.4,60,.02);
  yield;
  // Threshing floor, straw stacks and the scatter of straw.
  const [tx,tz]=threshing.at,floor=new T.Mesh(floorSheet(ground),look('threshing-earth',{roughness:.94}));floor.name='pasture:threshing-floor';floor.receiveShadow=true;floor.userData.streetDetailMaxDist=160;group.add(floor);
  yield;
  set('threshing-things',drape(floorThings(),ground,threshing.at),threshing.at,0,130,.01);solid(tx,tz,.09,1.3,'threshing-post');
  yield;
  for(const [x,z,r,h,i] of [[tx+10.4,tz-5.2,1.85,3.1,0],[tx+11.9,tz-1.0,1.5,2.35,1]]){for(const far of [false,true]){yield;const k=kit('straw stack '+i);strawStack(k,r,h,far);group.add(scatter('pasture:straw-stack-'+i+(far?'-mid':''),k.done(),small,[at(x,ground(x,z),z,i*2)],far?{tier:'far',reach:45,max:700}:{tier:'near',reach:45,cast:true}))}solid(x,z,r,h,'straw-stack')}
  yield;
  {const g=painted(new T.BoxGeometry(.17,.004,.006),[1,1,1]),r=new RNG('loose straw'),list=[],tint=[];for(let i=0;i<4200;i++){if(i%600===599)yield;const d=i%4===3?r.range(6,13):6.2*Math.sqrt(r.random()),q=r.range(0,6.283),x=i%9===0?tx+11+3*(r.random()-.5)*2:tx+d*Math.cos(q),z=i%9===0?tz-3+4*(r.random()-.5)*2:tz+d*Math.sin(q),s=r.range(.5,1.5),k=r.range(.65,1.2);list.push(at(x,ground(x,z)+(d<6.2?.068:.045),z,r.range(0,6.283),{sx:s,roll:r.range(-.06,.06)}));tint.push(new T.Color(.56*k,.42*k,.19*k))}
    group.add(scatter('pasture:loose-straw',g,small,list,{max:24,colors:tint}))}
  yield;
  engine.addWorld(group,{outsideTemple:true});
  return {group,ring:ring.length,gate};
}
