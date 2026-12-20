// Interpretive finish of the gallery above the potters' quarter.
// Coordinates follow the existing wall stations. The handrail and
// structural beams share the same bay spacing as the board ends.
import {MeshBuilder} from '../arch/geom.js';
import {BufferAttribute} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';

export const beamSpacing=2.6;
const boardThickness=.058;
export const deckRebate=boardThickness-.008;

function finish(builder){
  const g=builder.geometry().toNonIndexed();
  const p=g.attributes.position,uv=new Float32Array(2*p.count);
  for(let i=0;i<p.count;i++){
    uv[2*i]=(p.getX(i)+p.getZ(i))*.35;
    uv[2*i+1]=p.getY(i)*.35;
  }
  g.setAttribute('uv',new BufferAttribute(uv,2));
  g.deleteAttribute('aux');
  return g;
}

export function galleryFinish(stations,halfT,top,towers){
  const timber=new MeshBuilder(),stone=new MeshBuilder(),tiles=new MeshBuilder();
  const rnd=mulberry32(405167),start=stations[0],end=stations.at(-1);
  const dx=end.x-start.x,dz=end.z-start.z,len=end.d-start.d;
  const yaw=-Math.atan2(dz,dx);
  for(const m of [timber,stone,tiles])m.translate(start.x,top,start.z).rotateY(yaw);

  function height(x){
    const t=Math.min(1,Math.max(0,x/len))*(stations.length-1);
    const i=Math.min(stations.length-2,Math.floor(t));
    return stations[i].y+(stations[i+1].y-stations[i].y)*(t-i);
  }

  // Four chamfered arrises and a slight rise at the rim. Sample the
  // grade at each corner so no daylight shows under the joins.
  function slab(m,a,b,u,v,h,d,bevel){
    const face=(inset,drop)=>[
      [a+inset,u+inset],[a+inset,v-inset],[b-inset,v-inset],[b-inset,u+inset],
    ].map(([x,z])=>[x,height(x)+h-drop,z]);
    const raised=face(bevel,0),edge=face(0,bevel),foot=face(0,d);
    m.quadP(...raised);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      m.quadP(raised[j],raised[i],edge[i],edge[j]);
      m.quadP(edge[j],edge[i],foot[i],foot[j]);
    }
  }
  function peg(x,z,h){
    const y=height(x)+h+.0035;
    const pt=i=>[x+.016*Math.sin(i*Math.PI/3),y-.006,z+.016*Math.cos(i*Math.PI/3)];
    for(let i=0;i<6;i++)timber.triP([x,y,z],pt(i),pt(i+1));
  }
  const hidden=(a,b)=>towers.some(t=>a+start.d>t.at-t.half&&b+start.d<t.at+t.half);
  const cuts=[-.013,.206,.451,.685,.883,1.12];
  for(let a=0;a<len;a+=beamSpacing){
    const b=Math.min(len,a+beamSpacing);
    if(hidden(a,b)||b-a<.06)continue;
    for(let j=1;j<cuts.length;j++){
      const u=halfT+cuts[j-1]+.004,v=halfT+cuts[j]-.004;
      const h=-.16+(rnd()-.5)*.007;
      slab(timber,a+.006,b-.006,u,v,h,boardThickness+.018,.006);
      // Short end boards by the towers need only the inner peg.
      if(j===cuts.length-1||b-a<.20)continue;
      for(const x of [a+.056,b-.056])peg(x,(u+v)*.5+.03*(rnd()-.5),h);
    }
  }
  // Dress only the exposed lip. Leave the central track uninterrupted.
  for(let a=0;a<len;){
    const b=Math.min(len,a+.71+.62*rnd());
    if(!hidden(a,b)&&b-a>.08)
      slab(stone,a+.004,b-.004,halfT-.36-.056*rnd(),halfT+.111+.01*rnd(),
        .437+.01*rnd(),.128,.009);
    a=b;
  }

  function saddle(station,width,offset,rise){
    const centre=station-start.d;
    // Separate pan sections, with a raised roll covering each joint.
    // The far ends turn over the face to shed rain away from the brick.
    function span(a,b,profile){
      const point=(x,i)=>[x,height(x)+rise+profile[i][1],offset+profile[i][0]];
      for(let i=0;i<profile.length;i++){
        const j=(i+1)%profile.length;
        tiles.quadP(point(a,i),point(a,j),point(b,j),point(b,i));
        if(i>0&&i<profile.length-1){
          tiles.triP(point(a,0),point(a,j),point(a,i));
          tiles.triP(point(b,0),point(b,i),point(b,j));
        }
      }
    }
    const run=width+.25;
    for(let i=0;i<4;i++){
      const a=centre+run*(i/4-.5),b=a+run/4;
      const peak=.285+.011*rnd(),eave=.083+.008*rnd();
      span(a+.004,b-.004,[[-.55,.005],[-.55,eave],[-.075,peak],[0,peak+.015],
        [.075,peak],[.55,eave],[.55,.005]]);
    }
    for(let i=0;i<=4;i++){
      const x=centre+run*(i/4-.5);
      span(x-.031,x+.031,[[-.559,.045],[-.559,.134],[-.05,.34],[.05,.34],[.559,.134],[.559,.045]]);
    }
  }
  return {saddle,finish:()=>({timber:finish(timber),stone:finish(stone),tiles:finish(tiles)})};
}
