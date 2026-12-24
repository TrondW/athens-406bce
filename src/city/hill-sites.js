// The roadside precincts in Dörpfeld's trench, a paired hillside frontage
// on Koile road and two climbs. Local fits, not geodetic building corners.
// See docs/WESTERN_HILLS.md for dates, comparison plans and omitted phases.
import {declareFinish,declareWare} from '../materials/finish.js';
import {Group,Mesh,MeshStandardMaterial,Float32BufferAttribute} from 'three/webgpu';
import {MeshBuilder,boxC,cylinder} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {RectIndex} from '../core/rect-index.js';
import {mulberry32} from '../core/rng.js';
import {furnish,fittingSize} from './home-fittings.js';
import {paintHouse} from './room-paint.js';

function frame(x,z,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  function at(u,v){return [x+c*u+s*v,z-s*u+c*v]}
  at.yaw=angle;
  return at;
}
const span=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mid=([x,z],[u,v],t=.5)=>[x+(u-x)*t,z+(v-z)*t];
const yaw=([x,z],[u,v])=>Math.atan2(z-v,u-x);
const front=(at,x,z,a)=>frame(...at(x,z),at.yaw+a);
const find=name=>'hills-'+name;
const plateau=find('pnyx-west');
const large=find('kollytos-triangle'),small=find('kollytos-small'),row=find('koile-frontages');
const zeus=find('nymphs-platform'),east=find('pnyx-east-road'),pass=find('nymphs-road');

// v runs SSE along the modeled 3.8 m road. u increases toward the
// Areopagus. The later Iobakchoi hall is a locator only.
const lane=frame(-492,-11+2*27/28,Math.atan2(28,27));
const bank=frame(-695,230,Math.atan2(68.57,120));
const street=frame(...bank(-89,0),bank.yaw);
// Rows follow two adjacent contours facing the southwest descent.
// A terrace axis through this search area is plausible. The number of
// rooms, clear breaks and boundaries between dwellings remain unknown.
const upland=frame(-775,21,-.86);
const bays=[
  [-6.3,0,5.45,4.86,-1.32,2.65],[0,0,6.46,5.32,1.83,2.86],[6.5,0,5.96,5.48,.27,3.05],
  [-5.43,-13.6,6.36,5.8,-1.69,2.87],[1.51,-13.6,6.82,5.28,.96,3.17],[7.76,-13.6,5.17,5.26,1.22,2.78],
];
export const plateauBays=bays.map(([x,z,w,d,door,h])=>({
  findId:plateau,at:front(upland,x,z,0),w,d,door,opening:1.09,h,
}));
export const trianglePlan=[[3,2],[18.6,13.6],[3,28]].map(([u,v])=>lane(u,v));
export const smallPlan=[[-10,11],[-3.1,11],[-3.1,20.6],[-10,20.6]].map(([u,v])=>lane(u,v));
const c1=[-626.5,-228],c2=[-630.3,-230],pathD=[-642.3,-225];
export const horoi=[[-642.3,-228.39],[-642.3,-227]];
const nymphs=[[-623,-227],[-637,-216],[-663,-206],[-690,-195],[-717,-184],[-735,-175],[-753,-160.875]];
const eastRoad=[[-521,-53],[-532,-50],[-539,-41],[-550,-31],[-551,-12],[-553,2],[-550,19],[-557,33],[-568,41],[-584,44]];
export const hillApproaches=[
  {findId:pass,width:2.45,pts:nymphs},
  {findId:east,width:1.22,pts:eastRoad},
  {findId:zeus,width:1.32,pts:[[-623,-227],c1,c2,pathD,[-648,-223]]},
  {findId:large,width:1.55,pts:[lane(0,22.2),lane(3.1,22.2),lane(5.63,19.7)]},
  {findId:large,width:1.75,pts:[lane(0,30),lane(3.6,29.6),lane(14.5,19.5),lane(21.4,13.5)]},
  {findId:large,width:1.35,pts:[lane(0,.2),lane(3,.2),lane(21.4,13.5)]},
  {findId:small,width:1.2,pts:[lane(0,17.1),lane(-4.5,17.1),lane(-6.4,15.9)]},
  ...[6.14,-7.42].map(v=>({findId:plateau,width:1.68,pts:[
    upland(-12,v),upland(-4,v),upland(4,v),upland(12,v)]})),
  {findId:plateau,width:1.42,pts:[upland(-12,6.14),upland(-12,-7.42)]},
  ...[1.38,7.7].map(x=>({findId:row,width:1.36,pts:[street(x,0),street(x,3.58)]})),
];
const reserve=new RectIndex();
function area(at,x,z,r,t){reserve.add(...at(x,z),r+2,t+3,at.yaw)}
area(lane,10,15,9.8,14.5);
area(lane,-6.5,15.8,4,5.5);
area(street,6.3,8.5,7.7,5.2);
for(const b of plateauBays)area(b.at,0,0,b.w/2,b.d/2);
reserve.add(-642.3,-227.6,4.5,5,0);
export const hillPathReserves=[];
for(const {width,pts} of hillApproaches)for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i];
  const [cx,cz]=mid(a,b);
  hillPathReserves.push({cx,cz,rotY:yaw(a,b),halfW:span(a,b)/2+.52,halfD:width/2+.44});
  reserve.add(cx,cz,span(a,b)/2+2,width/2+2.7,yaw(a,b));
}
export function reservesHills(x,z,rotY,halfW,halfL){
  if(x< -830||x> -420||z< -277||z>327)return false;
  return reserve.overlaps(x,z,halfW,halfL,rotY);
}

const temple=frame(...lane(7.6,17.8),0);
const cell=front(lane,-7,13.6,0);
const buildings=[
  ...plateauBays,
  {findId:large,at:temple,w:3.88,d:3.9,door:0,opening:1.28,h:3.16},
  {findId:small,at:cell,w:2,d:2.5,door:0,opening:.91,h:2.37},
  {findId:row,at:front(street,3,9.6,Math.PI),w:5.84,d:5.8,door:1.62,opening:1.18,h:2.92},
  {findId:row,at:front(street,9.5,10,Math.PI),w:6,d:6.6,door:1.8,opening:1.12,h:3.03},
];
const enclosures=[
  [large,trianglePlan[0],trianglePlan[1]],
  [large,trianglePlan[1],trianglePlan[2]],
  [large,trianglePlan[2],lane(3,23.45)],
  [large,lane(3,20.8),trianglePlan[0]],
  [small,smallPlan[0],smallPlan[1]],
  [small,smallPlan[1],lane(-3.1,16.15)],
  [small,lane(-3.1,18.05),smallPlan[2]],
  [small,smallPlan[2],smallPlan[3]],[small,smallPlan[3],smallPlan[0]],
];
const fixtures=[
  [small,lane(-7.55,17.82),.52,.52,lane.yaw,1.09],
  [large,lane(11.6,13.25),.86,.59,lane.yaw,.62],
  ...horoi.map(p=>[zeus,p,.9,.44,0,.62]),
];
const isHome=b=>b.findId===row||b.findId===plateau;
// The floor of beaten earth lies this far above the sill, over the bare rock.
const EARTH=.145;
// What stands in the eight rooms on the Pnyx and at the Koile road. Nothing
// was found that places furniture here. INTERPRETATION throughout: one room
// a household, as small rock-cut houses must have been lived in.
// L, R, B, F are the inner faces: left, right, rear and front.
const Q=Math.PI/2;
const rooms=[
  (L,R,B,F)=>[['kline',R-1.05,B+.42],['chest',R-.3,B+1.6,-Q],['hearth',L+1.1,B+1.1],['vessels',L,B+1.3,Q],['jars',L+.45,F-.5],['walllamp',R,B+2.2,-Q],['stool',.2,B+1.4]],
  (L,R,B,F)=>[['loom',L+.32,.2,Q],['basket',L+1.2,.5],['stool',L+1.3,-.4],['weights',L+1.1,-1.1],['kline',R-1.05,B+.42],['walllamp',L,-1.0,Q],['cushions',.5,-.2],['pithos',L+.5,F-.55]],
  (L,R,B,F)=>[['toolbench',R-.4,-.3,-Q],['stool',R-1.2,-.3],['hides',L+.9,B+.35],['shelf',R,B+.8,-Q],['kline',L+.45,.5,Q],['walllamp',R,-1.1,-Q],['brazier',.1,.1],['cloak',L,F-.55,Q]],
  (L,R,B,F)=>[['kline',L+1.05,B+.42],['kline',L+.45,.1,Q],['table',L+1.5,-.5],['hearth',R-1.1,-.6],['vessels',R,-.6,-Q],['pithos',R-.55,B+.6],['walllamp',L,-1.2,Q],['hangbasket',R-.6,.6],['toys',.2,.7]],
  (L,R,B,F)=>[['quern',L+.6,B+.7,Q],['mortar',L+.6,B+1.7],['pithos',L+1.7,B+.6],['jars',L+.45,F-.5],['kline',R-.45,-.1,-Q],['mat',R-1.6,-.1],['walllamp',R,-1.4,-Q],['chest',R-1.0,B+.35],['firewood',.3,B+.3]],
  (L,R,B,F)=>[['loom',0,B+.32],['basket',.9,B+.9],['stool',.1,B+1.2],['kline',L+.45,.2,Q],['walllamp',R,-.6,-Q],['hearth',R-.8,-.4],['cloak',R,.8,-Q]],
  // The rock ledge at the rear of the two Koile rooms serves as a bench.
  (L,R,B,F)=>[['mat',L+1.2,B+.65,Q,{lift:.6}],['jars',R-.6,B+.5,0,{lift:.6}],['kline',R-.45,.55,-Q],['table',R-1.3,.6],['hearth',L+.9,.4],['vessels',L,.5,Q],['walllamp',R,-.7,-Q],['chest',-.6,B+1.75],['cloak',L,F-.55,Q]],
  (L,R,B,F)=>[['amphorae',L+.8,B+.45,0,{lift:.6}],['basket',.2,B+.6,0,{lift:.6}],['jars',R-.7,B+.5,0,{lift:.6}],['loom',L+.32,.3,Q],['stool',L+1.2,.3],['basket',L+1.1,1.1],['cushions',.5,.3],['walllamp',L,-1.0,Q],['brazier',R-.6,-.2],['shelf',R,.9,-Q]],
];
const LEDGE=1.32;
const inner=({w,d,findId})=>[-w/2+.4,w/2-.4,-d/2+.44,d/2-.4,findId===row?LEDGE:0];
const goodsOf=(b,i)=>rooms[i](...inner(b));
// Walls beside the open door and the heavier goods, for the walker.
function homeParts(b,i,floorY,span){
  const {at,w,d,door,opening}=b,D=d/2,out=[],gap=Math.max(opening/2,.52);
  const put=(x,z,halfW,halfD,turn=0)=>{const [cx,cz]=at(x,z);out.push({cx,cz,halfW,halfD,rotY:at.yaw+turn,...span})};
  for(const side of [-1,1])put(side*(w/2-.19),0,.19,D);
  put(0,-D+.21,w/2,.21);
  for(const [x0,x1] of [[-w/2,door-gap],[door+gap,w/2]])put((x0+x1)/2,D-.19,(x1-x0)/2,.19);
  if(b.findId===row)put(0,-D+LEDGE/2,w/2,LEDGE/2);
  for(const [kind,x,z,turn=0,{lift=0}={}] of goodsOf(b,i)){const q=fittingSize[kind];if(q&&!lift)put(x,z,q[0],q[1],turn)}
  return out;
}
export const hillRooms=()=>buildings.filter(isHome).map(({at,w,d})=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(q=>at(...q)));
function level({at,w,d,findId},ground){
  const back=(findId===row||findId===plateau)?-.1:-d/2;
  return Math.max(...[-w/2,w/2].flatMap(x=>[back,d/2].map(z=>ground(...at(x,z)))))+.14;
}
function stepInfo(b,ground){
  const top=level(b,ground),foot=ground(...b.at(b.door,b.d/2+2.5))+.1;
  const n=Math.max(2,Math.ceil((top-foot)/.184));
  return {n,depth:2.5/n,rise:(top-foot)/n,top};
}
export function hillBases(ground){
  const out=[];
  const push=(findId,[cx,cz],halfW,halfD,rotY,maxY,props={})=>{
    const floor=ground(cx,cz);
    out.push({findId,cx,cz,halfW,halfD,rotY,minY:floor-3,maxY:Math.max(floor+.2,maxY),...props});
  };
  const homes=buildings.filter(isHome);
  for(const b of buildings){
    const {at,w,d,h,findId,door}=b;
    const floorY=level(b,ground),home=isHome(b);
    push(findId,at(0,0),w/2,d/2,at.yaw,floorY+h+1,{floorY,
      ...(home?{collisionParts:homeParts(b,homes.indexOf(b),floorY,{minY:floorY-3,maxY:floorY+h+1})}:{})});
    // The flight before the door is walked on, not into.
    if(home)push(findId,at(door,d/2+1.25),.78,1.25,at.yaw,floorY,{walkableSteps:true});
  }
  for(const [id,a,b] of enclosures){
    const h=Math.max(ground(...a),ground(...b));
    push(id,mid(a,b),span(a,b)/2+.08,.28,yaw(a,b),h+1.48);
  }
  for(const [id,p,w,d,r,h] of fixtures)push(id,p,w,d,r,ground(...p)+h);
  return out;
}

export function buildHillSites(ground){
  return assemble(ground);
}

const palette={
  'limestone':0xada899,'blue-limestone':0x8c8b84,'poros':0xc6b387,
  'earth-plaster':0xdcc8a2,'white-plaster':0xeee1c7,'timber':0x845837,
  'joint':0x5b5349,'terracotta':0xc47d57,'fired-clay':0xa46446,
};
const shade=t=>[t,0,0,0];
function block(m,x,y,z,w,h,d,k=1,b=.009){
  boxC(m,x,y,z,w,h,d,Math.min(b,w/5,h/5,d/5),shade(k));
}
function finish(root,findId,parts){
  const group=new Group();
  group.name=findId;
  group.userData.archaeology={id:findId,placement:'fitted'};
  for(const [name,m] of Object.entries(parts)){
    if(m.empty)continue;
    const g=m.geometry(),color=new Float32Array(g.attributes.aux.count*3);
    for(let i=0;i<color.length/3;i++){
      const k=g.attributes.aux.getX(i)||1;
      color.set([k,.98*k+.02,.92*k+.08],i*3);
    }
    g.setAttribute('color',new Float32BufferAttribute(color,3));
    g.deleteAttribute('aux');
    ensureStoneUV(g);
    const material=declareWare(new MeshStandardMaterial({name:'hill-'+name+(/limestone/.test(name)?'-fieldstone':''),color:palette[name],roughness:.89,vertexColors:true}),name);
    const mesh=new Mesh(g,material);
    mesh.name=findId+':'+name;
    mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=true;
    group.add(mesh);
  }
  root.add(group);
}

// Broken joints stop at each battered face. A dark narrow core fills
// the gaps, with both exterior faces composed of individual polygons.
function masonry(parts,random,a,b,bottom,top,stone='blue-limestone',depth=.47){
  const m=parts[stone],core=parts.joint,length=span(a,b),angle=yaw(a,b);
  const [cx,cz]=mid(a,b),h=top-bottom,courses=Math.max(2,Math.round(h/.32));
  for(const p of [m,core])p.push().translate(cx,bottom,cz).rotateY(angle);
  block(core,0,h/2-.018,0,length,h-.024,depth-.074,.87);
  for(let j=0;j<courses;j++){
    const y0=h*j/courses,y1=h*(j+1)/courses,count=Math.max(1,Math.round(length/.85+random()));
    let left=-length/2,skew=0;
    for(let i=1;i<=count;i++){
      const right=i===count?length/2:(i/count-.5)*length+(random()-.5)*.18;
      const offset=i===count?0:(random()-.5)*.25;
      const z=depth/2+random()*.011-.01*j/courses;
      const k=.78+random()*.32;
      for(const side of [-1,1]){
        const corners=[[left+.012,y0+.012],[right-.012,y0+.012],[right+offset-.012,y1-.012],[left+skew+.012,y1-.012]];
        if(side<0)corners.reverse();
        const face=corners.map(([x,y])=>[x,y,z*side]);
        const edge=corners.map(([x,y])=>[x+(x<(left+right)/2?-.012:.012),y+(y<(y0+y1)/2?-.011:.011),side*(z-.025)]);
        m.quadP(...face,shade(k));
        for(let t=0;t<4;t++){
          const n=(t+1)%4;
          m.quadP(face[t],edge[t],edge[n],face[n],shade(.91*k));
        }
      }
      if(j===courses-1)block(m,(left+right+skew+offset)/2,h-.017,0,
        right+offset-left-skew,.041,depth-.038,k);
      // The free end of a wall shows the heads of its stones, not the fill.
      for(const [end,at] of [[i===1,-1],[i===count,1]])if(end)block(m,at*(length/2-.004),(y0+y1)/2,0,.034,y1-y0-.026,depth-.03,.95*k,.006);
      left=right;skew=offset;
    }
  }
  core.pop();m.pop();
}

function building(parts,b,ground,random){
  const {at,w,d,h,door,opening,findId:id}=b;
  const floor=level(b,ground),home=id===row||id===plateau,smallTemple=id===small;
  const [x,z]=at(0,0),a=at.yaw;
  const masonryStone=home?'limestone':'blue-limestone';
  const base=parts[masonryStone],render=parts[home?'earth-plaster':'white-plaster'];
  const wood=parts.timber,stone=parts.poros,clay=parts.terracotta,cover=parts['fired-clay'];
  const step=home?stepInfo(b,ground):null;
  const plinth=home?.55:.37,doorH=smallTemple?1.84:2.04;
  const bottom=Math.min(...[-w/2,w/2].flatMap(u=>[-d/2,d/2].map(v=>ground(...at(u,v))-.24)));
  // Keep the exposed foundation narrow at the sides where the earth rises.
  const lo=-w/2,hi=w/2,D=d/2;
  for(const side of [-1,1]){
    const x=side*hi;
    masonry(parts,random,at(x-side*.19,-D+.1),at(x-side*.19,D-.1),bottom,floor+plinth,masonryStone,.38);
    // Toward the slope the socle climbs by courses, a thumb proud of the plaster and of the same stones.
    if(home)for(const [far,up] of [[2.5,0],[1.4,.5]])masonry(parts,random,at(x-side*.155,-D+.1),at(x-side*.155,-D+far),floor+plinth+up-.02,floor+plinth+up+.5,masonryStone,.4);
  }
  for(const [i,j] of [[lo,door-opening/2],[door+opening/2,hi]])
    masonry(parts,random,at(i,D-.19),at(j,D-.19),bottom,floor+plinth,masonryStone,.38);
  for(const m of Object.values(parts))m.push().translate(x,floor,z).rotateY(a);
  block(base,0,(bottom-floor)/2-.04,0,w-.13,floor-bottom+.035,d-.13,.84);
  // A bedrock plinth at the rear of the uphill rooms. The extent of
  // cutting and the surviving web at each return are conjectural.
  const plinthBack=home?1.61:plinth;
  block(base,0,(bottom-floor+plinthBack)/2,-D+.205,w,plinthBack+floor-bottom,.44,.97,.037);
  block(render,0,(h+plinthBack)/2,-D+.197,w,h-plinthBack+.04,.386);
  for(const side of [-1,1])block(render,side*(hi-.183),(h+plinth)/2,0,.366,h-plinth+.035,d-.73);
  for(const [i,j] of [[lo,door-opening/2],[door+opening/2,hi]])
    block(render,(i+j)/2,(h+plinth)/2,D-.19,j-i,h-plinth+.03,.38);
  block(render,door,(doorH+h)/2,D-.19,opening+.005,h-doorH+.012,.38);
  // A single stone sill and two framed leaves. The larger sanctuary's
  // 1.28 m cut and 30 cm sill follow Dörpfeld, 1895 p. 166.
  block(stone,door,-.15,D-.11,opening+.12,.3,.52,1.07,.02);
  block(base,door,(bottom-floor-.29)/2,D-.19,opening+.03,floor-bottom-.29,.38,.78);
  block(wood,door,doorH-.04,D-.17,opening+.36,.16,.404,.91);
  if(!home)block(parts.joint,door,doorH/2-.06,D-.19,opening,doorH-.12,.07);
  for(const k of [-1,1]){
    block(wood,door+k*(opening/2-.043),doorH/2-.06,D-.119,.086,doorH-.12,.208,.82);
    const leaf=opening/2-.09;
    // The houses stand open, their leaves folded back inside.
    if(home){
      wood.push().translate(door+k*(opening/2-.06),EARTH,D-.36).rotateY(k*1.42);
      for(let j=0;j<4;j++)block(wood,-k*(j+.5)*leaf/4,doorH/2-.13,0,leaf/4-.004,doorH-.29,.05,.85+random()*.25,.004);
      for(const y of [.28,doorH-.6])block(wood,-k*leaf/2,y,.036,leaf-.01,.096,.03,.81);
      wood.pop();continue;
    }
    for(let j=0;j<4;j++)block(wood,door+k*(j+.5)*leaf/4,doorH/2-.06,D-.093,leaf/4-.004,doorH-.146,.082,.85+random()*.25,.004);
    for(const y of [.28,doorH-.46])block(wood,door+k*leaf/2,y,D-.037,leaf-.01,.096,.043,.81);
  }
  if(step){
    for(let j=0;j<step.n;j++){
      const y=-j*step.rise,v=D+(j+.5)*step.depth;
      const foot=Math.min(...[-.78,.78].map(e=>ground(...at(door+e,v))))-floor-.35;
      block(base,door,(foot+y)/2,v,1.56,y-foot,step.depth+.009,.88+.17*random(),.018);
      if(step.n>=3){
        // Stepped flanking cheek walls (parotids) enclose multi-step hillside entrances.
        const cheekTop=y+(j===step.n-1?.14:.22);
        for(const side of [-1,1]){
          block(base,door+side*.86,(foot+cheekTop)/2,v,.16,cheekTop-foot,step.depth+.009,.85+.12*random(),.014);
        }
      }
    }
  }
  // Timber plates and rafters. The tiled roof has overlapping pan
  // courses and small cover runs over the longitudinal joints.
  const pitch=home?.247:.286,rise=hi*pitch,ridge=h+rise+.08;
  const n=Math.ceil((d+.46)/.43),width=(d+.46)/n;
  for(const side of [-1,1]){
    block(wood,side*(hi-.14),h-.052,0,.26,.18,d+.36,.84);
    const gable=[[-hi,h-.02,D*side],[hi,h-.02,D*side],[0,ridge,D*side]];
    if(side<0)gable.reverse();
    render.triP(...gable,shade(.95));
    if(home)render.triP(...[...gable].reverse().map(([x,y,z])=>[x,y,z-side*.02]),shade(.95));
    // Adjoining rooms leave as little as 0.18 m between returns.
    const overhang=id===plateau?.037:.23;
    const angle=-side*Math.atan(pitch),run=(hi+overhang)*Math.sqrt(1+pitch*pitch);
    for(const m of [wood,clay,cover])m.push().translate(0,ridge,0).rotateZ(angle);
    const courses=Math.ceil(run/.59),advance=run/courses;
    for(let j=0;j<n;j++){
      const v=width*(j-(n-1)/2);
      block(wood,side*run/2,-.075,v,run,.123,.103,.8);
      for(let k=0;k<courses;k++){
        const u=side*(k+.5)*advance;
        clay.push().translate(u,.026,v).rotateZ(side*.035);
        block(clay,0,0,0,advance+.032,.066,width-.003,.85+random()*.26);
        clay.pop();
        block(cover,u,.08,v-width*.5,advance-.005,.067,.097,.89+random()*.21,.021);
      }
    }
    for(const m of [wood,clay,cover])m.pop();
  }
  for(let j=0;j<n;j++)block(cover,0,ridge+.087,width*(j-(n-1)/2),.254,.154,width-.006,1,.052);
  for(const m of Object.values(parts))m.pop();
}

// The stair rises with the actual ground mesh. Its individual risers are
// illustrative. Keep the top close to the walking surface throughout.
function treads(stone,a,b,w,ground,random){
  const length=span(a,b),n=Math.ceil(length/.58);
  for(let i=0;i<n;i++){
    const p=mid(a,b,(i+.5)/n),q=mid(a,b,(i+1)/n);
    const y=Math.max(ground(...q),ground(...p))+.036;
    stone.push().translate(p[0],y-.24,p[1]).rotateY(yaw(a,b));
    block(stone,0,0,0,length/n+.009,.48,w*(.95+.08*random()),.88+.14*random(),.018);
    stone.pop();
  }
}

// Floors, painted walls and furniture of the open rooms, and the treads and
// floor a visitor walks on.
function furnishHomes(group,id,ground){
  const m=new MeshBuilder();
  buildings.filter(isHome).forEach((b,i)=>{
    if(b.findId!==id)return;
    const {at,w,d,door,opening}=b,D=d/2,y=level(b,ground),[x,z]=at(0,0),step=stepInfo(b,ground);
    m.push().translate(x,y,z).rotateY(at.yaw);
    block(m,0,EARTH-.05,.02,w-.7,.1,d-.76,1,.004);
    block(m,door,EARTH-.05,D-.36,opening-.1,.1,.2,.96,.004);
    // The hewn rock at the rear, left rough above the floor.
    {
      const nx=Math.ceil((w-.7)/.17),ny=9,rough=mulberry32(711+i),from=id===row?.6:0,z0=-D+(id===row?.45:.45);
      const p=Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,k)=>[-w/2+.35+(w-.7)*k/nx+(k%nx?.05*(rough()-.5):0),EARTH+from+(1.63-EARTH-from)*j/ny+(j%ny?.05*(rough()-.5):0),z0+.02+.085*rough()*(j<ny?1:.2)]));
      for(let j=0;j<ny;j++)for(let k=0;k<nx;k++)m.quadP(p[j][k],p[j][k+1],p[j+1][k+1],p[j+1][k],shade(1.12+.22*rough()));
    }
    if(id===row)block(m,0,.3,-D+LEDGE/2,w-.7,.6+EARTH,LEDGE,.8,.03);
    for(let j=0;j<step.n;j++)block(m,door,-j*step.rise-.02,D+(j+.5)*step.depth,1.5,.052,step.depth-.03,.86,.004);
    m.pop();
    const inside=furnish('hill-home-'+i,goodsOf(b,i),(u,v)=>EARTH,5207+31*i);
    // One room, lived in: plain colour over a darker foot, or limewash.
    const half=.2,colour=['red','white','ochre','blue','plain','red','ochre','white'][i],rank=[2,1,2,2,1,1,2,1][i],{h}=b,W=w/2-.4;
    const paint=paintHouse('hill-home-'+i,[
      ...[-1,1].map(k=>({a:[k*(w/2-.19),-D],b:[k*(w/2-.19),D],half,top:h,sides:[k]})),
      {a:[-w/2,D-.19],b:[w/2,D-.19],half,top:h,openings:[[door+w/2,opening+.1,2.08]],sides:[-1]}],()=>EARTH,
      // Only what lies between the walls: beyond their ends the paint would show on the street.
      (u,v)=>Math.abs(u)<w/2&&Math.abs(v)<D?{id:'room',rank,colour}:undefined,
      {gables:[1,-1].map(k=>({n:[0,-k],a:[k*W,k*(D-.03)],b:[-k*W,k*(D-.03)],foot:h-.02,gable:[[0,0],[2*W,0],[W,W*.247+.06]]}))});
    if(paint)inside.add(paint);
    for(const mesh of [...inside.children]){
      mesh.position.set(x,y,z);mesh.rotation.y=at.yaw;mesh.userData.streetDetailMaxDist=48;group.add(mesh);
    }
  });
  if(m.empty)return;
  const g=m.geometry(),aux=g.attributes.aux,color=new Float32Array(3*aux.count);
  for(let i=0;i<aux.count;i++)color.fill(aux.getX(i)||1,3*i,3*i+3);
  g.setAttribute('color',new Float32BufferAttribute(color,3));g.deleteAttribute('aux');ensureStoneUV(g);
  const mesh=new Mesh(g,declareFinish(new MeshStandardMaterial({name:'hill-beaten-earth',color:0xb08a5e,roughness:.95,vertexColors:true}),{kind:'earth'}));
  mesh.name=id+':beaten-earth';mesh.receiveShadow=true;
  Object.assign(mesh.userData,{walkable:true,noMerge:true,walkableMaxLift:4});
  group.add(mesh);
}

function assemble(ground){
  const root=new Group(),random=mulberry32(188904);
  root.name='Western Hills';
  for(const id of [large,small,row,zeus,east,pass,plateau]){
    const parts=Object.fromEntries(Object.keys(palette).map(k=>[k,new MeshBuilder()]));
    const stone=parts.limestone;
    for(const b of buildings)if(b.findId===id)building(parts,b,ground,random);
    for(const [name,a,b] of enclosures)if(name===id){
      const count=Math.ceil(span(a,b)/4.4);
      for(let k=0;k<count;k++){
        const p=mid(a,b,k/count),q=mid(a,b,(k+1)/count);
        masonry(parts,random,p,q,Math.min(ground(...p),ground(...q))-.32,
          ground(...mid(p,q))+(id===large?1.17:.93));
      }
    }
    for(const [name,p,w,d,r] of fixtures)if(name===id){
      const y=ground(...p),m=parts.poros;
      for(const b of [stone,m])b.push().translate(p[0],y,p[1]).rotateY(r);
      if(name===small){
        for(const [radius,bottom,top] of [[.52,-.33,.16],[.457,.16,.26],[.389,.26,.931],[.432,.93,1.04]])
          cylinder(m,radius,radius,bottom,top,24,{capTop:true,aux:shade(.94+random()*.09)});
      }else if(name===large){
        // Four sockets and a central recess. The function and date of
        // the table are uncertain. No sculptural restoration is added.
        block(stone,0,-.046,0,w*2,.54,d*2);
        block(m,0,.3,0,1.59,.21,1.05);
        for(const s of [-1,1]){
          block(m,0,.463,s*.432,1.57,.121,.166);
          block(m,s*.462,.463,0,.645,.121,.7);
        }
        for(const a of [-1,1])for(const b of [-1,1])
          block(parts.joint,p[0]+a*.57*Math.cos(r)+b*.27*Math.sin(r),y+.524,p[1]-a*.57*Math.sin(r)+b*.27*Math.cos(r),.112,.004,.112,.72,0);
      }else{
        block(stone,0,.042,0,w*2,1.045,d*2,.95,.083);
        block(stone,-.65,.039,.037,.78,.93,.86,.84,.07);
        block(stone,.77,-.024,.009,.48,.94,.71,.96,.08);
      }
      for(const b of [stone,m])b.pop();
    }
    if(id===zeus){
      treads(stone,c1,c2,1.46,ground,random);
      treads(stone,c2,pathD,1.29,ground,random);
    }
    if(id===east)for(const j of [2,3,5,7])treads(stone,eastRoad[j],eastRoad[j+1],1.18,ground,random);
    if(id===pass){
      // Worn, discontinuous outcrops on the saddle ascent, leaving
      // the central track and its earth cover uninterrupted.
      for(let j=1;j<5;j++){
        const a=nymphs[j],b=nymphs[j+1],angle=yaw(a,b);
        for(const side of [-1,1])for(let i=0;i<18;i++){
          if(random()<.45)continue;
          const p=mid(a,b,(i+.5)/18),d=side*(1.07+random()*.15);
          const x=p[0]+d*Math.sin(angle),z=p[1]+d*Math.cos(angle);
          stone.push().translate(x,ground(x,z)-.16,z).rotateY(angle).rotateZ(.16);
          block(stone,0,0,0,.55+random()*.68,.37,.28+random()*.23,.89+random()*.17,.052);
          stone.pop();
        }
      }
    }
    finish(root,id,parts);
    if(id===row||id===plateau)furnishHomes(root.children.at(-1),id,ground);
  }
  return root;
}
