// Interpretive rain outlets for the reconstructed plaster curtain.
// Use the actual wall stations, so every drip begins under a socket
// even on a steep run. The clay gutters join the existing coping batch.
import {BufferGeometry,Float32BufferAttribute,Uint8BufferAttribute} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {beamSpacing} from './kerameikos-walk.js';

export function runoff(stations,towers,half,top,seed){
  const rnd=mulberry32(seed);
  const first=stations[0],last=stations.at(-1),length=last.d-first.d;
  const tx=(last.x-first.x)/length,tz=(last.z-first.z)/length;
  const pos=[],uv=[],outlets=new Map();
  let next=first.d+4+rnd()*6;
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i],mid=(a.d+b.d)/2;
    if(mid<next)continue;
    // The earthen channel passes between the protruding deck joists.
    const at=first.d+beamSpacing*(Math.floor((mid-first.d)/beamSpacing)+.5);
    if(at-a.d<1.03||b.d-at<1.03||towers.some(t=>Math.abs(at-t.at)<t.half+1.25))continue;
    next=at+11+rnd()*7;
    const y=a.y+(b.y-a.y)*(at-a.d)/(b.d-a.d);
    outlets.set(a,{at,depth:.087+.043*rnd(),intensity:.25+.22*rnd(),lean:rnd()-.5});
    // A U-shaped tile with a thickened lip projects past the cornice.
    // The open cut sits below the underside of the drip course.
    const profile=[[-.204,0],[-.204,-.114],[-.145,-.199],[0,-.237],
      [.145,-.199],[.204,-.114],[.204,0],[.147,0],[.147,-.097],
      [.105,-.142],[0,-.169],[-.105,-.142],[-.147,-.097],[-.147,0]];
    const point=(k,d,s)=>{
      const [u,h]=profile[k],r=at-first.d+u*s;
      return [first.x+tx*r+tz*(half+d),y+top-.176+h*s-d*.105,first.z+tz*r-tx*(half+d)];
    };
    function quad(a,b,c,d){
      pos.push(...a,...b,...c,...a,...c,...d);
      uv.push(.09,.08,.21,.08,.21,.46,.09,.08,.21,.46,.09,.46);
    }
    for(let j=0;j<profile.length;j++){
      const k=(j+1)%profile.length;
      quad(point(j,-.065,1),point(j,.77,1.14),point(k,.77,1.14),point(k,-.065,1));
      if(j<6)quad(point(j,.77,1.14),point(13-j,.77,1.14),point(13-k,.77,1.14),point(k,.77,1.14));
    }
  }
  const tiles=new BufferGeometry();
  tiles.setAttribute('position',new Float32BufferAttribute(pos,3));
  tiles.setAttribute('uv',new Float32BufferAttribute(uv,2));
  tiles.computeVertexNormals();
  return {tiles,outlets};
}

// Vertex tints cost three bytes per vertex. A broad ochre splash at
// the foot and fine tapering trails at the cap share the same surface
// as the plaster to prevent depth fighting at oblique angles.
export function outerPlaster(a,b,outlet,normal,height,base,half,pos,norm,uv,tint){
  const span=b.d-a.d;
  // Keep a continuous band of tall quads for the street occluder.
  // At the eave, fan out from the same three points into finer streaks.
  const cut=.886;
  const mid=outlet?outlet.at-a.d:0;
  const coarse=outlet?[0,mid,span]:[0,span];
  const fine=outlet?[0,...[-.93,-.33,-.13,0,.16,.49,.92].map(x=>mid+x),span]:coarse;
  function sample(s,t){
    const edge=s===0||s===span;
    const trail=outlet&&!edge;
    const d=a.d+s;
    const drop=1-t;
    const drift=trail&&t>cut?drop*outlet.lean*.8:0;
    const u=(s+drift)/span;
    const x=a.x+(b.x-a.x)*u+normal[0]*half,z=a.z+(b.z-a.z)*u+normal[2]*half;
    const y=a.y+(b.y-a.y)*u+base+t*height;
    const haze=.5+.28*Math.sin(.33*x-.17*z+.21*y)+.21*Math.sin(.72*y+.54*z+.29*x);
    const splash=.20*(1-t)**9*(.44+haze);
    const shadow=.135*t**12;
    let streak=0;
    if(trail){
      const delta=d-outlet.at;
      const strength=Math.max(.13*t,1-drop/outlet.depth);
      const patch=Math.exp(-Math.abs(delta)*3.3);
      const line=Math.exp(-Math.abs(delta+.13)*18)+.73*Math.exp(-Math.abs(delta-.16)*24);
      streak=(.62*patch+.73*line)*outlet.intensity*strength;
    }
    const fade=splash+shadow+streak;
    const tone=.915+.081*haze;
    return [x,y,z,(d+drift)*.25,t*height*.35,tone-.87*fade,tone-fade,tone-.053*(1-haze)-1.09*fade];
  }

  function vertex([x,y,z,u,v,r,g,b]){
    pos.push(x,y,z);
    norm.push(...normal);
    uv.push(u,v);
    tint.push(Math.round(255*r),Math.round(255*g),Math.round(255*b));
  }
  function band(bottom,upper,step=1){
    for(let i=1;i<bottom.length;i++){
      const left=(i-1)*step,right=i*step;
      vertex(bottom[i]);vertex(bottom[i-1]);vertex(upper[left]);
      for(let k=left;k<right;k++){
        vertex(bottom[i]);vertex(upper[k]);vertex(upper[k+1]);
      }
    }
  }
  const foot=coarse.map(s=>sample(s,0)),body=coarse.map(s=>sample(s,.021));
  const cap=coarse.map(s=>sample(s,cut)),tip=fine.map(s=>sample(s,1));
  band(foot,body);
  band(body,cap);
  // Carry the last seam across unstained spans too. The two faces
  // adjoining a post then agree down to the same floating point vertex.
  const patch=fine.map(s=>sample(s,.949));
  band(cap,patch,outlet?4:1);
  band(patch,tip);
}

export function plasterTint(g,tint=[]){
  if(g.hasAttribute('color'))return;
  const bytes=new Uint8Array(3*g.attributes.position.count).fill(255);
  bytes.set(tint);
  g.setAttribute('color',new Uint8BufferAttribute(bytes,3,true));
}
