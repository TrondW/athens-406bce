// Kerameikos Z2, c. 420/410–400 BCE. This is a fitted hypothesis, not a
// digitisation of Knigge, Beilage 4. See docs/KERAMEIKOS_Z.md and east-z2.
import {Group,Mesh,MeshStandardNodeMaterial,BufferGeometry,DoubleSide,Float32BufferAttribute} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MeshBuilder,boxC,triOut} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {mulberry32} from '../core/rng.js';
import {buildSocle} from './house-socle.js';
import {clayCourses} from './house-tiles.js';
import {yardHerb} from './yard-herbs.js';
import {pithosGeometry} from './storage-jars.js';

// Long outside wall parallel to the local city curtain. Negative local z
// faces the alley by the river. Leave the forecourt open on the same side.
const rotY=-Math.atan2(130,157), c=Math.cos(rotY), s=Math.sin(rotY);
// Register against the gate wall, retaining the surveyed bank order.
const origin=[-730.078,-703.217];
export const zPoint=(u,v)=>[origin[0]+u*c+v*s,origin[1]-u*s+v*c];
const entrance=5.72;
// Inferred foot traffic along the dry bank. Leave the channel open.
// The two branches feed the threshold and a neighbouring stair landing.
const turn=[5.81,-3.52],fork=[16.85,16.99];
const track=(width,pts)=>({width,pts:pts.map(p=>zPoint(...p))});
export const zApproaches=[
  track(1.38,[[-7.14,-10.18],[-2.87,-9.52],[3.13,-6.63],[4.94,-5.29],
    turn,[14.28,-2.7],[17.11,-1.04],[17.58,7.01],fork,[14.61,22.84],[11.52,25.15]]),
  track(1.08,[fork,[21.58,22.24]]),
  track(1.08,[turn,[entrance,-1],[5.61,.62]]),
  track(1.5,[turn,[6.74,-8.02],[8.03,-13.34],[9.19,-18.17],[9.5,-22.35]]),
];
const wings=[
  // [west, east, front, back, turn of court-facing facade, doors from facade centre]
  [-8,-3.55,-7.8,6.2,1,[-4.9,-1.6]],
  [-3.55,3.3,-4.7,-.35,0,[-1.72,1.87]],
  [9.1,13.7,-1.2,6.2,-1,[-1.7,1.3]],
  [-8,13.7,6.2,10.65,2,[-4.15,-.52,3.3]]
];
const walls=[[3.3,entrance-1,-1.2,-.78],[entrance+1,9.1,-1.2,-.78]];
const vessels=[[-2.94,5.62,1,true],[-2.18,5.75,.78,false],
  [8.52,.34,.8,true],[8.58,1.02,.56,true]];
const footprint=([l,r,f,b])=>{
  const [cx,cz]=zPoint((l+r)/2,(f+b)/2);
  return {cx,cz,halfW:(r-l)/2,halfD:(b-f)/2,rotY};
};
const reserve=footprint([-8,13.7,-7.8,10.65]);
export function reservesZ(x,z,yaw,halfW,halfL){
  const dx=x-reserve.cx,dz=z-reserve.cz;
  if(Math.max(Math.abs(dx),Math.abs(dz))>16+halfW+halfL)return false;
  const a=Math.cos(yaw),b=Math.sin(yaw);
  const dot=Math.abs(c*a+s*b),cross=Math.abs(s*a-c*b);
  const w=reserve.halfW+.65,d=reserve.halfD+.65;
  return Math.abs(dx*c-dz*s)<w+halfW*dot+halfL*cross&&
    Math.abs(dx*s+dz*c)<d+halfW*cross+halfL*dot&&
    Math.abs(dx*a-dz*b)<halfW+w*dot+d*cross&&
    Math.abs(dx*b+dz*a)<halfL+w*cross+d*dot;
}

// Use the same stepped eaves and wall rectangles for render and collision.
// The earth of the court and the approach retains the walker's live grade.
function plan(ground){
  const height=(x,z)=>ground(...zPoint(x,z));
  return [...wings,...walls].map(rect=>{
    const [l,r,f,b]=rect,base=footprint(rect);
    const corners=[height(l,f),height(r,f),height(l,b),height(r,b)];
    const top=rect.length===4 ? height(9.1,-.78)+2.26 : Math.max(...corners)+2.83;
    return {rect,top,base:{id:'east-z2',...base,minY:Math.min(...corners)-.4,maxY:top+(rect.length===4?.4:.93)}};
  });
}
export function zBases(ground){
  const bases=plan(ground).map(p=>p.base);
  for(const [x,z,size] of vessels){
    const [cx,cz]=zPoint(x,z),y=ground(cx,cz);
    bases.push({id:'east-z2',cx,cz,rotY,halfW:.33*size,halfD:.33*size,minY:y-.1,maxY:y+.94*size});
  }
  return bases;
}

export function buildZ(ground){
  const root=new Group(),level=ground(...origin),random=mulberry32(0x04065a);
  root.name='Kerameikos:Z2';
  root.userData.finds=['east-z2'];
  root.userData.archaeology={id:'east-z2',placement:'fitted',plan:'hypothesis'};
  root.position.set(origin[0],level,origin[1]);
  root.rotation.y=rotY;
  const height=(x,z)=>ground(...zPoint(x,z))-level;
  const plaster=new MeshBuilder(),stone=new MeshBuilder(),wood=new MeshBuilder();
  const tiles=new MeshBuilder(),hardware=new MeshBuilder();
  const batch=[plaster,stone,wood,tiles,hardware];
  const roofPoints=[],uv=[];
  function frame(x,z,yaw,fn){
    for(const m of batch)m.push().translate(x,0,z).rotateY(yaw);
    fn();
    for(const m of batch)m.pop();
  }
  // Stone bedding follows the grade in short lifts. The foundation runs
  // beneath the terrain, while the earthen upper faces stay continuous.
  function face(x,z,yaw,length,top,doors=[]){
    frame(x,z,yaw,()=>{
      const floor=u=>height(x+Math.cos(yaw)*u,z-Math.sin(yaw)*u);
      function solid(a,b){
        const n=Math.ceil((b-a)/2.2);
        for(let i=0;i<n;i++){
          const lo=a+(b-a)*i/n,hi=a+(b-a)*(i+1)/n;
          const y0=floor(lo),y1=floor(hi);
          const bottom=Math.min(y0,y1)-.23,seat=Math.max(y0,y1)+.31+random()*.08;
          // Positive z is always the exposed side in this wall frame.
          stone.push().translate(0,0,-.403);
          buildSocle({min:[lo,bottom,0],max:[hi,seat,.426]},random,
            (a,b,c,tint,edge)=>stone.triP(a.toArray(),b.toArray(),c.toArray(),[.16*tint,edge*.28,0,0]));
          stone.pop();
          // Work one continuous coat around the stone steps. A seam
          // every two metres would read as cast wall panels.
          const left=lo+(i===0?.023:0),right=hi-(i===n-1?.023:0);
          boxC(plaster,(lo+hi)/2,(seat+top)/2-.012,-.211,hi-lo+.007,top-seat+.024,.416,.023);
          plaster.quadP([left,seat-.015,0],[right,seat-.015,0],
            [right,top,0],[left,top,0]);
        }
      }
      let cursor=-length/2;
      for(const u of doors){
        const half=.535,foot=Math.max(floor(u-half),floor(u+half))+.095,head=foot+1.94;
        solid(cursor,u-half);
        cursor=u+half;
        boxC(stone,u,foot-.167,-.145,1.13,.334,.58,.025);
        for(const sign of [-1,1])
          boxC(wood,u+sign*.487,(foot+head)/2,-.16,.102,head-foot,.31,.008);
        boxC(wood,u,head+.082,-.18,1.46,.164,.447,.012);
        boxC(plaster,u,(head+.16+top)/2,-.202,1.085,top-head-.16,.404,.019);
        // Recessed planks back a real cut in the wall. The enclosed
        // rooms stay closed until there is evidence for their interiors.
        boxC(wood,u,(head+foot)/2,-.29,.89,head-foot,.04);
        for(let i=-2;i<=2;i++)
          boxC(wood,u+.176*i,(head+foot)/2,-.22,.174,head-foot,.103,.004);
        for(const h of [.32,1.6]){
          boxC(wood,u,foot+h,-.146,.88,.094,.051,.006);
          for(const sign of [-1,1])boxC(hardware,u+sign*.35,foot+h,-.115,.027,.027,.024,.006);
        }
        boxC(hardware,u+.29,foot+.96,-.138,.047,.14,.079,.009);
      }
      solid(cursor,length/2);
    });
  }

  // Gabled clay roofs with a complete bed, timber ends and raised, lapped
  // seam covers. Use the same metre chart as the other neighbourhood roofs.
  function roof(x,z,yaw,width,depth,top,endOverhang=.11){
    const w=width/2+endOverhang,d=depth/2+.25;
    const rise=.26*d,len=Math.hypot(d,rise),angle=Math.atan(.26),bed=top+.132;
    frame(x,z,yaw,()=>{
      for(const side of [-1,1]){
        const end=side*width/2;
        triOut(plaster, [end+side*.005,top-.021,-depth/2],[end+side*.005,top-.021,depth/2],
          [end+side*.005,top+rise+.045,0],[side,0,0]);
        boxC(wood,0,top-.04,side*(depth/2-.045),width,.14,.164,.009);
        tiles.push().translate(0,bed+rise/2,side*d/2).rotateX(side*angle);
        boxC(tiles,0,-.056,0,2*w,.106,len,.009);
        tiles.pop();
        const count=Math.ceil(width/.52);
        for(let j=0;j<count;j++){
          const u=width*((j+.5)/count-.5);
          wood.push().translate(u,bed+rise/2,side*d/2).rotateX(side*angle);
          boxC(wood,0,-.155,0,.092,.112,len,.009);
          wood.pop();
        }
        // A pair of counterclockwise triangles per top surface.
        for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
          const u=side*w*(2*a-1),v=side*d*(1-b);
          roofPoints.push(x+Math.cos(yaw)*u+Math.sin(yaw)*v,bed+rise*b,z-Math.sin(yaw)*u+Math.cos(yaw)*v);
          uv.push(2*w*a,len*b);
        }
      }
      const caps=Math.ceil(2*w/.55);
      for(let i=0;i<caps;i++)
        boxC(tiles,w*(2*(i+.5)/caps-1),bed+rise+.041,0,2*w/caps-.004,.137,.207,.043);
    });
  }

  const levels=plan(ground);
  for(const {rect:[l,r,f,b,quarter,doors],top} of levels.slice(0,wings.length)){
    const x=(l+r)/2,z=(f+b)/2,yaw=quarter*Math.PI/2;
    const width=quarter%2?b-f:r-l,depth=quarter%2?r-l:b-f;
    for(let i=0;i<4;i++){
      const turn=yaw+i*Math.PI/2,push=(i%2?width:depth)/2;
      face(x+Math.sin(turn)*push,z+Math.cos(turn)*push,turn,i%2?depth:width,top-level,i?[]:doors);
    }
    roof(x,z,yaw,width,depth,top-level);
  }

  // An open, lintelled entry, set back from the line of passing traffic.
  const head=levels.at(-1).top-level;
  for(const [l,r,f,b] of walls){
    face((l+r)/2,f,Math.PI,r-l,head);
    // Back of the enclosure wall, exposed to the court.
    const low=Math.min(height(l,b),height(r,b))-.19;
    boxC(plaster,(l+r)/2,(head+low)/2,b-.056,r-l,head-low,.123,.027);
  }
  for(const sign of [-1,1]){
    const x=entrance+sign*.98,y=height(x,-1.03)-.19;
    boxC(wood,x,(head+y)/2,-.99,.154,head-y,.435,.011);
    // Fold each door against the inside of the enclosure. The short
    // threshold is left unobstructed and follows the slope of the earth.
    const bottom=height(x+sign*.9,-.67)+.064;
    for(let i=0;i<5;i++){
      const u=x+sign*(.09+i*.18);
      boxC(wood,u,(head-.22+bottom)/2,-.707,.175,head-.22-bottom,.072,.006);
    }
    for(const bar of [bottom+.24,head-.45]){
      boxC(wood,x+sign*.45,bar,-.649,.865,.088,.056,.008);
      for(const d of [.09,.79])boxC(hardware,x+d*sign,bar,-.615,.034,.034,.018,.005);
    }
  }
  boxC(wood,entrance,head-.095,-.99,2.46,.19,.471,.015);
  roof(6.2,-.99,0,5.8,.424,head,.025);
  const pans=new BufferGeometry();
  pans.setAttribute('position',new Float32BufferAttribute(roofPoints,3));
  pans.setAttribute('uv',new Float32BufferAttribute(uv,2));
  pans.computeVertexNormals();
  const covers=clayCourses(pans,0x5a0240);
  function add(geometry,name,color,vertexColors=false){
    ensureStoneUV(geometry);
    const material=new MeshStandardNodeMaterial({name:'z2-'+name,color,vertexColors,roughness:.89});
    const mesh=new Mesh(geometry,material);
    mesh.name=root.name+':'+name;
    mesh.castShadow=mesh.receiveShadow=true;
    root.add(mesh);
    return mesh;
  }
  add(stone.geometry(),'fieldstone',0xb2a590);
  add(plaster.geometry(),'mudbrick-plaster',0xe3cba6);
  add(wood.geometry(),'timber',0x82593f);
  add(tiles.geometry(),'terracotta',0x99593c);
  add(pans,'terracotta-pans',0xb27150);
  add(covers,'terracotta-covers',0xbb7a59,true).userData.streetDetailMaxDist=104;
  add(hardware.geometry(),'bronze',0x614c37).userData.streetDetailMaxDist=44;
  // Household equipment and colonisation of the untrampled margins are
  // interpretive, not an inventory of Z1 or the later workshop.
  const jars=vessels.map(([x,z,size,cap])=>pithosGeometry(cap).scale(size,size,size)
    .rotateY(random()*Math.PI).translate(x,height(x,z)-.021,z));
  add(mergeGeometries(jars),'pottery',0xbd744c,true).userData.streetDetailMaxDist=74;
  const tufts=[];
  for(const [x,z] of [[-2.8,.12],[.35,.1],[8.7,5.82],[-3.16,2.65],[3.72,-1.65],[9.2,-1.77],[-8.4,-3]]){
    for(let i=0;i<5;i++){
      const a=x+random()*.48-.24,b=z+random()*.42-.21;
      const size=.36+random()*.48;
      tufts.push(yardHerb(i?'grass':'mallow').scale(size,size,size)
        .rotateY(random()*6.28).translate(a,height(a,b)-.012,b));
    }
  }
  const herbs=add(mergeGeometries(tufts),'grass',0xffffff,true);
  herbs.material.side=DoubleSide;
  herbs.userData.streetDetailMaxDist=54;
  return root;
}
