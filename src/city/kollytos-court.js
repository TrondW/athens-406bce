// One inferred household, not a numbered excavation. See
// docs/coordination/KOLLYTOS-COURT.md and docs/DOMESTIC_MATERIALS.md.
import {Float32BufferAttribute} from 'three/webgpu';
import {MeshBuilder} from '../arch/geom.js';
import {RNG} from '../core/rng.js';
import {clayFloorMaterial} from '../materials/mortar.js';
import {paint,paintedMesh} from './household-objects.js';
import {householdLifeModel} from './household-life.js';

export const courtId='lot--2152-3035';
export const courtFloor=.719;
export const quern=[-4.36,-1.42];
export const courtRoute=[[-3.05,-1.42],[0,-1.42],[0,-6.35],[-3.52,-6.35],[-3.52,-8.5]];

// Local rectangles [left, right, back, front, bottom, top]. The same
// two returns that carry the upper wing screen the court from passers-by.
const rear=[
  [-8,-4.32,-8.5,-4.15,.60,3.16],
  [-4.32,-.80,-5.60,-4.15,.60,3.16],
  [-2.72,.80,-8.5,-7.10,.60,3.16],
  [.80,8,-8.5,-4.15,.60,3.16],
  [-8,8,-8.5,-4.15,3.16,8],
];
export function courtPoint(p,u,v){
  const c=Math.cos(p.rotY),s=Math.sin(p.rotY);
  return [p.x+c*u*p.scaleX+s*v*p.scaleZ,p.z-s*u*p.scaleX+c*v*p.scaleZ];
}

export function courtBlocks(p){
  const [u,v]=quern;
  const blocks=[...rear,
    [-8,8,5.25,8.5,.6,5.2],[-8,-5.335,-4.30,5.40,.6,5.1],[5.335,8,-4.30,5.40,.6,5.1],
    [-3.522,-3.092,.335,.765,.68,3.34],
    [u-.55/p.scaleX,u+.55/p.scaleX,v-.55/p.scaleZ,v+.55/p.scaleZ,.70,1.11]
  ];
  for(const [x,z,d,w,h] of [[-3.52,-8.5,-1,1.40,2.24],[0,-4.15,1,1.55,2.35]]){
    for(const side of [-1,1]){
      const j=x+side*(w/2+.02);
      blocks.push([j-.055,j+.055,z+d*.08-.08,z+d*.08+.08,.725,.74+h]);
      const leaf=x+side*(w/2+.003);
      blocks.push([leaf-.058,leaf+.058,z-d*w*.25-w*.25,z-d*w*.25+w*.25,.725,.72+h]);
    }
    blocks.push([x-w/2-.22,x+w/2+.22,z+d*.11-.12,z+d*.11+.12,.69+h,3.16]);
  }
  return blocks.map(([l,r,b,f,y,t])=>{
    const [cx,cz]=courtPoint(p,(l+r)/2,(b+f)/2);
    return {cx,cz,halfW:(r-l)*p.scaleX/2,halfD:(f-b)*p.scaleZ/2,rotY:p.rotY,
      minY:p.y+y*p.scaleY,maxY:p.y+t*p.scaleY};
  });
}

export function fitRearWing(walls,socles,wood,box){
  for(const [l,r,b,f,y,t] of rear){
    walls.push(box(r-l,t-y,f-b,(l+r)/2,(t+y)/2,(b+f)/2));
  }
  // Low rubble beds on the four passage walls. Extend each bed slightly
  // beyond its plaster and keep the street sill free.
  for(const [l,r,b,f] of rear.slice(0,4)){
    socles.push(box(r-l+.034,.20,f-b-.012,(l+r)/2,.793,(b+f)/2));
    socles.at(-1).userData.houseCourses=[0];
  }
  // Narrow boards spanning the cross passage beneath the upper room.
  for(let j=0;j<17;j++){
    const u=-4.32+(j+.5)*5.12/17;
    wood.push(box(5.12/17-.005,.055,1.54,u,3.14,-6.35));
  }
}

export function openLeaves(wood,box,x,z,s,w,h){
  // Each half folds back against its own reveal. Allow the uneven joint
  // at the sill, place battens on the inside, and seat pivots in the stone.
  for(const side of [-1,1]){
    const u=x+side*(w/2+.003),height=h-.088,depth=w/2-.04;
    for(let j=0;j<4;j++)wood.push(box(.055,height,depth/4-.004,u,.742+height/2,z-s*(.022+(j+.5)*depth/4)));
    for(const f of [.26,.72]){
      const v=z-s*(.022+depth/2);
      wood.push(box(.03,.087,depth-.016,u-side*.04,.742+f*height,v));
    }
    wood.push(box(.061,h-.03,.065,u,.725+(h-.03)/2,z-s*.035));
  }
}

const spot=(i,j)=>{const v=Math.sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v)};
const noise2=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (spot(i,j)*(1-a)+spot(i+1,j)*a)*(1-b)+(spot(i,j+1)*(1-a)+spot(i+1,j+1)*a)*b};

// What the broom left: sherds and chips of stone along the walls, dry vine
// leaves curled under the arbour, straw by the quern. Few on the paths.
function courtLitter(ways,near){
  const m=new MeshBuilder(),rng=new RNG('kollytos/litter');
  const clear=(x,z)=>Math.min(...ways.map(w=>near(x,z,w)))>.42;
  for(let i=0;i<430;i++){
    const wall=i<230,side=rng.int(0,3),s=rng.range(-1,1),off=.06+.34*rng.random()**2;
    let x=rng.range(-4.9,4.9),z=rng.range(-3.9,5.0);
    if(wall)[x,z]=side===0?[-5.33+off,.55+4.6*s]:side===1?[5.33-off,.55+4.6*s]:side===2?[5.2*s,5.24-off]:[5.2*s,-4.13+off];
    if(!clear(x,z))continue;
    const yaw=rng.range(0,6.28),c=Math.cos(yaw),q=Math.sin(yaw),y=courtFloor+.003,kind=i%5;
    const at=(u,h,v)=>[x+c*u+q*v,y+h,z-q*u+c*v];
    const fan=(points,rgb)=>{
      const [a,b,d]=points,e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
      let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];const l=(n[1]<0?-1:1)*Math.hypot(...n);n=n.map(v=>v/l);
      const ids=points.map(p=>m.v(...p,...n,[...rgb,0]));
      for(let k=2;k<ids.length;k++)n[1]*l>0&&e[2]*f[0]-e[0]*f[2]>0?m.t(ids[0],ids[k-1],ids[k]):m.t(ids[0],ids[k],ids[k-1]);
    };
    if(kind<2){
      // A leaf in five lobes, its edges lifted as it dried.
      const r=rng.range(.030,.055),curl=rng.range(.008,.020),rgb=paint(rng.pick([0x8a6a35,0x74512a,0x9a7f42,0x6e6a35]),rng.range(.8,1.15));
      const ring=Array.from({length:10},(_,k)=>{const a=k/10*Math.PI*2,w=r*(k%2?.62:1);return at(Math.cos(a)*w,.003+curl*(k%2?.35:1)*rng.range(.5,1.2),Math.sin(a)*w)});
      for(let k=0;k<10;k++)fan([at(0,.002,0),ring[k],ring[(k+1)%10]],rgb.map(v=>v*(k%2?1:.9)));
    }else if(kind===2){
      const l=rng.range(.05,.16),w=.0026,rgb=paint(0xb99a58,rng.range(.8,1.1));
      fan([at(-l,.002,-w),at(l,.005,-w),at(l,.005,w),at(-l,.002,w)],rgb);
    }else{
      // Chips and sherds with a broken edge that stands up.
      const r=rng.range(.010,.030),h=r*rng.range(.22,.5),sides=rng.int(4,6),rgb=paint(rng.pick(kind===3?[0xa8603c,0x8f4d30,0x30261f]:[0xb9ab90,0x9c9080,0xc8bda6]),rng.range(.8,1.1));
      const low=Array.from({length:sides},(_,k)=>{const a=(k+rng.range(-.3,.3))/sides*Math.PI*2,w=r*rng.range(.7,1.25);return [Math.cos(a)*w,Math.sin(a)*w*.75]});
      fan(low.map(([u,v])=>at(u*.82,h*(1+u/r*.25),v*.82)),rgb);
      for(let k=0;k<sides;k++){const [a,b]=[low[k],low[(k+1)%sides]];fan([at(a[0],-.004,a[1]),at(b[0],-.004,b[1]),at(b[0]*.82,h*(1+b[0]/r*.25),b[1]*.82),at(a[0]*.82,h*(1+a[0]/r*.25),a[1]*.82)],rgb.map(v=>v*.72))}
    }
  }
  return paintedMesh(m,'neighborhoods:kollytos-litter');
}

export function dressCourt(root,p){
  // Rolled earth, trodden pale from door to door, dark where water is spilled
  // and along the foot of the walls, where the drip falls and the broom leaves
  // its dust. The stains are ours; the floor is that of the plain Attic court
  // (Agora XIV, 180). Clip at the threshold: the raised stone is the last step.
  const m=new MeshBuilder(),coat=[],near=(x,z,line)=>{
    let d=Infinity;
    for(let t=1;t<line.length;t++){
      const [a,b]=line[t-1],[c,e]=line[t],q=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(e-b))/((c-a)**2+(e-b)**2)));
      d=Math.min(d,Math.hypot(x-a-q*(c-a),z-b-q*(e-b)));
    }
    return d;
  };
  // Beside the way through the house: to the quern, the altar and the tank.
  const ways=[courtRoute,[[0,-1.42],[0,5.2]],[[0,-2.6],[-1.7,-3.0],quern],[[0,-2.6],[2.2,-2.9],[3.7,-2.9]],[[0,1.2],[4.9,2.2]]];
  const wet=[[3.75,-3.45,1.15],[-1.75,-3.5,.62]],drain=[[3.6,-3.1],[2.9,-.6],[3.3,2.4],[2.4,5.1]];
  const tone=(k,c,a)=>k.map((v,i)=>v+(c[i]-v)*Math.max(0,Math.min(1,a))),ease=(a,b,v)=>{const q=Math.max(0,Math.min(1,(v-a)/(b-a)));return q*q*(3-2*q)};
  function panel(x0,x1,z0,z1,passage){
    const n=Math.ceil((x1-x0)/.15),k=Math.ceil((z1-z0)/.15),rows=[];
    for(let j=0;j<=k;j++){
      const row=[];
      for(let i=0;i<=n;i++){
        const x=x0+i*(x1-x0)/n,z=z0+j*(z1-z0)/k,cloud=noise2(x*.8+31,z*.8+7)*.65+noise2(x*2.7,z*2.7)*.35;
        // Broad differences first, for they are what one sees standing: a pale, hard-trodden way about a pace
        // wide, a margin of a good metre along the walls where dirt gathers and nobody treads.
        const path=1-ease(.24,.78,Math.min(...ways.map(w=>near(x,z,w)))+.34*(cloud-.5));
        const wall=passage?Math.min(x-x0,x1-x,z-z0):Math.min(x-x0,x1-x,z1-z,Math.abs(x)<.8&&z<-3?9:z-z0),edge=wall+.7*(cloud-.5);
        let c=tone([.176,.128,.082],[.222,.166,.110],ease(.3,.72,cloud));
        c=tone(c,[.098,.070,.045],.86*(1-ease(.25,1.45,edge)));
        c=tone(c,[.365,.296,.212],.90*path);
        // The rain runs off the roof half a metre out: a dark, washed-out line full of small stones.
        const drip=passage?0:(1-ease(.05,.19,Math.abs(wall-.62+.10*(cloud-.5))))*(1-.8*path);
        c=tone(c,[.060,.044,.030],.72*drip);
        c=tone(c,[.050,.036,.024],.70*(1-ease(.02,.26,wall+.24*(cloud-.5))));
        let damp=.8*(1-ease(.08,.42,near(x,z,drain)+.4*(cloud-.5)));
        for(const [u,v,r] of wet)damp=Math.max(damp,1-ease(.7*r,1.65*r,Math.hypot(x-u,z-v)+.9*(cloud-.5)));
        c=tone(c,[.046,.034,.025],.80*damp);
        // coat.x below nothing: how thick small stones lie pressed into the clay.
        coat.push(-Math.min(1,.45*(1-path)+.55*drip),.75*path*(1-damp)+.5*damp);
        row.push(m.v(x,courtFloor,z,0,1,0,[...c,0]));
        if(i&&j)m.q(rows[j-1][i-1],row[i-1],row[i],rows[j-1][i]);
      }
      rows.push(row);
    }
  }
  panel(-5.35,5.35,-4.15,5.26);
  panel(-4.34,.82,-8.5,-4.15,true);
  const finish=paintedMesh(m,'neighborhoods:kollytos-clay',clayFloorMaterial());
  finish.geometry.setAttribute('coat',new Float32BufferAttribute(coat,2));
  const litter=courtLitter(ways,near);
  litter.position.set(p.x,p.y,p.z);litter.rotation.y=p.rotY;litter.scale.set(p.scaleX,p.scaleY,p.scaleZ);
  litter.castShadow=false;litter.userData.streetDetailMaxDist=30;
  finish.position.set(p.x,p.y,p.z);
  finish.rotation.y=p.rotY;
  finish.scale.set(p.scaleX,p.scaleY,p.scaleZ);
  finish.userData.walkable=true;finish.userData.tread='clay';
  finish.castShadow=false;
  root.add(finish);
  // Keep portable objects at their actual model scale, under the cloth
  // awning and off the route between the rear entrance and the open court.
  const tools=householdLifeModel('bake'),[x,z]=courtPoint(p,...quern);
  tools.name='neighborhoods:kollytos-quern';
  tools.position.set(x,p.y+p.scaleY*courtFloor,z);
  tools.rotation.y=p.rotY+Math.PI/2;
  tools.userData.streetDetailMaxDist=35;
  root.add(tools);
  root.add(litter);
}
