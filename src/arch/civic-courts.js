// Interpretive enclosure details for the four simple walled courts.
// The wall thickness and skyline follow the existing plans. Every layer
// returns around the perimeter, leaving the centre entirely open to sky.
import {bearingToRotY} from '../geo/enu.js';
import {MeshBuilder,boxC} from './geom.js';
import {stoneGeometry} from './civic-stone.js';
import {mulberry32} from '../core/rng.js';

const thickness=1.10,belt=1.44,baseHeight=.91;
const gatewayWidth=W=>Math.min(2.4,W*.24);

// Match the site group's nine terrain probes, including the podium
// and margin. The enclosed paving remains open to an overhead camera.
export function courtGrade({enu:[mx,mz],bearingDeg,W,L,level},heightAt){
  const a=bearingToRotY(bearingDeg),c=Math.cos(a),s=Math.sin(a);
  let low=Infinity,high=-Infinity;
  for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
    const u=i*(W+2.5),v=j*(L+2.5);
    const h=heightAt(mx+c*u+s*v,mz-s*u+c*v);
    low=Math.min(low,h);
    high=Math.max(high,h);
  }
  return {c,s,low,floor:level??high+.42};
}

export function courtObstacles(site,H,heightAt,id){
  const {enu:[mx,mz],W,L,level}=site;
  const {c,s,low,floor}=courtGrade(site,heightAt),top=floor+H+.541;
  const half=(W-thickness+belt)/2,front=(L-thickness)/2,door=gatewayWidth(W)/2;
  const walls=[[0,-front,2*half,belt]];
  for(const sign of [-1,1]){
    walls.push([sign*(W-thickness)/2,0,belt,2*front],
      [sign*(half+door)/2,front,half-door,belt],
      [sign*(door+.113),L/2+.22,.226,.77]);
  }
  // The double leaves stand proud of the jambs' rebates. Keep the
  // landing outside the frame free to approach from either stair.
  if(!courtProfiles[id]?.open)walls.push([0,L/2+.33,2*door,.21]);
  else for(const sign of [-1,1])walls.push([sign*(door-.08),L/2-.22-door/2,.14,door]);
  // The Mint has one narrow return against the fountain house.
  const stairW=Math.min(5.6,Math.max(3.2,W*.34));
  const base=low-1.5,edge=L/2+.665;
  if(id==='mint')walls.push([-.265,0,W+.83,L+1.32,floor-.57]);
  else {
    // Leave a throat under the flight, including space for the capsule
    // behind the first exposed riser on the way up.
    const span=W/2+1.7,gap=stairW/2+.32;
    walls.push([0,-.6,2*span,L+2.2,floor-.55]);
    for(const sign of [-1,1])
      walls.push([sign*(span+gap)/2,L/2+1.1,span-gap,1.2,floor-.55]);
  }

  // Match the terrain probes under both edges and the centre of each tread.
  // The side caps descend with the steps, keeping the camera clear downhill.
  if(level===undefined)for(let i=0;i<60;i++){
    const z=edge+(i+.5)*.33,y=floor-i*.19;
    const ground=u=>heightAt(mx+c*u+s*z,mz-s*u+c*z);
    if(i&&y<=Math.min(ground(-stairW/2),ground(0),ground(stairW/2))-.12)break;
    for(const sign of [-1,1])
      walls.push([sign*(stairW/2+.32),z,.84,.33,y+.69]);
  }
  return {walls,base,top};
}

// A pitched clay cap with roll at the ridge and a drip on either eave.
// The two end sections follow the corner diagonals so the adjacent runs
// share a mitre through the full profile. Raised folds cover the pan joints.
function coping(m,span,h,rnd){
  const section=[[-.8,.205],[.8,.205],[.8,.263],[.775,.275],[.091,.449],
    [.07,.497],[.039,.531],[0,.541],[-.039,.531],[-.07,.497],[-.091,.449],
    [-.775,.275],[-.8,.263]];
  const count=Math.round(span/.59);
  function point(u,j,rise){
    const [r,y]=section[j];
    return [u*(span+2*r),h+y+(j<2?0:rise),r];
  }
  function strip(a,b,da,db,tone){
    for(let j=0;j<section.length;j++){
      const k=(j+1)%section.length;
      m.quadP(point(a,j,da),point(b,j,db),point(b,k,db),point(a,k,da),[0,0,tone,0]);
    }
  }
  let start=-.5;
  for(let i=1;i<=count;i++){
    const end=i/count-.5;
    const shade=.91+.14*rnd();
    if(i===count){
      strip(start,end,0,0,shade);
      break;
    }
    const lip=.041/span;
    strip(start,end-lip,0,0,shade);
    strip(end-lip,end,0,.033,shade*.91);
    strip(end,end+lip,.033,0,shade*1.05);
    start=end+lip;
  }
}

// A hard 45° highlight on each 6–9 mm chamfer flickers against the
// shaded wall. Blend the normals toward the vertical faces after UV
// projection, keeping the flat tops, block joints and quarry tones.
function courtStone(builder,W,L,base=false){
  const geometry=stoneGeometry(builder),{position,normal,aux}=geometry.attributes;
  for(let i=0;i<normal.count;i++){
    const y=position.getY(i);
    if(base&&y>baseHeight+.001)continue;
    let nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
    if(aux.getY(i)&&ny)ny*=.25;
    else if(base&&y<.001&&ny<-.99){
      // Only the outside edge of the lowest course projects past the
      // step. Round it into the wall and keep the inner edge square.
      const x=position.getX(i),z=position.getZ(i);
      nx=Math.abs(x)>W/2?Math.sign(x):0;
      nz=Math.abs(z)>L/2?Math.sign(z):0;
      if(!nx&&!nz)continue;
      ny=-.24;
    }else continue;
    const length=Math.hypot(nx,ny,nz);
    normal.setXYZ(i,nx/length,ny/length,nz/length);
  }
  return geometry;
}

export function civicCourt(W,L,H){
  const wall=new MeshBuilder(),trim=new MeshBuilder(),clay=new MeshBuilder();
  const rnd=mulberry32(Math.round(W*1000+L*100+H*10));
  const opening=gatewayWidth(W),height=Math.min(3,H*.78);
  const doorTop=.157+height;
  for(let side=0;side<4;side++){
    const cross=side%2===1;
    const span=(cross?L:W)-thickness,centre=((cross?W:L)-thickness)/2;
    for(const m of [wall,trim,clay])m.push().rotateY(side*Math.PI/2).translate(0,0,centre);
    function row(m,y0,y1,depth,pitch,bevel){
      const half=(span+(cross?-depth:depth))*.5;
      function run(a,b){
        const blocks=pitch?Math.max(1,Math.round((b-a)/pitch)):1;
        let low=a;
        for(let k=1;k<=blocks;k++){
          const high=k===blocks?b:a+(b-a)*k/blocks+.21*(rnd()-.5);
          boxC(m,(low+high)/2,(y0+y1)/2,0,high-low,y1-y0,depth,bevel,[0,0,.95+.09*rnd(),0]);
          low=high;
        }
      }
      if(side===0&&y0<doorTop){
        run(-half,-opening/2);
        run(opening/2,half);
      }else run(-half,half);
    }
    row(wall,0,baseHeight,1.34,1.37,.008);
    row(trim,baseHeight,1.028,belt,1.72,.007);
    row(wall,1.028,doorTop,thickness,0,.003);
    row(wall,doorTop,H-.17,thickness,0,.003);
    row(trim,H-.17,H,1.32,1.64,.006);
    row(trim,H,H+.21,1.45,1.48,.009);
    coping(clay,span,H,rnd);
    for(const m of [wall,trim,clay])m.pop();
  }
  return {opening,height,parts:{
    wall:courtStone(wall,W,L,true),trim:courtStone(trim,W,L),clay:stoneGeometry(clay),
  }};
}

// Share court heights and finishes between the offline field, the
// rendered halls and the walls that meet the walking capsule.
export const courtProfiles={
  mint:{H:4.8,variant:'poros',courtyard:true},
  // The hero's yard is open by day (src/city/lost-sites.js, yardThings).
  aiakeion:{H:3.2,variant:'poros',courtyard:true,open:true},
  // Open by day: the altar and its ox are in src/world/summit-gifts.js.
  zeus_polieus:{H:3.4,variant:'poros',courtyard:true,open:true},
};
