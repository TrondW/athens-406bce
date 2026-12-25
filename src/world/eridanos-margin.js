// Ground just outside the dressed bank. Exclude the two covered reaches
// from both the contact field and the scatter, keeping the approaches
// over them clear of a dark line and of tufts growing across the road.
import {ANCIENT_STREAMS,ANCIENT_ROADS,distToPolylineWithTangent,queryNearestRoad} from '../city/athens_master_plan.js';
import {clearDoorsteps} from '../city/threshold-crafts.js';
import {originX,originZ,planSpan} from '../city/house-approaches.js';
import {touchesBurialPlot} from '../city/kerameikos-plots.js';
import {mulberry32} from '../core/rng.js';
import {walledChannel} from './eridanos-bed.js';

const {width,pts}=ANCIENT_STREAMS.eridanos;
const reach=width/2+.42+.48; // to the outer face of the masonry

export function* eridanosFootprints(){
  const random=mulberry32(335341);
  // Only where the stream runs between walls: the brook outside has banks on which things grow.
  for(const run of walledChannel([pts]))for(let i=1;i<run.length;i++){
    const [x,z]=run[i-1],[a,b]=run[i];
    const length=Math.hypot(a-x,b-z),n=Math.ceil(length/5.8);
    const rotY=-Math.atan2(b-z,a-x);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,cx=x+(a-x)*t,cz=z+(b-z)*t;
      if(cx<originX-6||cx>originX+planSpan+6)continue;
      // A full cut stops a door trail crossing an open channel. The
      // variable falloff softens soil at the foot without staining roads.
      yield {cx,cz,rotY,halfW:length/(2*n),halfD:reach-.08,
        exposure:.78+.11*random(),fade:.95+.56*random()};
    }
  }
}

export function eridanosMargins(bases,{data,width:n},soil){
  const random=mulberry32(509208),candidates=[],scale=n/planSpan;
  for(const {cx,cz,rotY,halfW} of eridanosFootprints()){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    for(const side of [-1,1]){
      // Broken drifts follow the masonry, alternating sheltered pockets
      // of broad leaves with exposed, mostly stony lengths of towpath.
      const wet=.5+.28*Math.sin(.27*cx-.16*cz+side)+.22*Math.cos(.16*cx+.37*cz);
      if(random()<.42-.31*wet)continue;
      const mid=(2*random()-1)*halfW;
      const vigor=.57+.52*random()+.47*wet,drift=.15+.77*random()**2;
      const count=6+Math.floor(13*random());
      for(let j=0;j<count;j++){
        const kind=random()<.76-.45*wet?'stone':random()<.52?'herb':'grass';
        const size=vigor*(kind==='stone'?.12+.31*random():.32+.47*random());
        const radius=size*(kind==='stone'?.3:kind==='herb'?.49:.55);
        const u=mid+(random()-random())*3.24;
        const v=side*(reach+radius+drift+(random()-random())*.8);
        const x=cx+c*u+s*v,z=cz-s*u+c*v;
        const col=Math.floor((x-originX)*scale),row=Math.floor((z-originZ)*scale);
        if(col<1||col>=n-1||row<1||row>=n-1)continue;
        const k=2*(col+n*row);
        if(data[k+1]>13||data[k]>232)continue;
        // Inside bends approach the back of the next course. Test
        // against the entire centreline and keep a narrow swept strip.
        if(distToPolylineWithTangent(x,z,pts).dist<reach+.055+radius)continue;
        if(queryNearestRoad(x,z).clearance<.96+radius||touchesBurialPlot(x,z,radius))continue;
        const angle=random()*Math.PI*2,light=.58+.38*random();
        // The short open reach between portals has a separate timber
        // footbridge, stair landings and an olive at the entry.
        if(x>-470&&x<-318)continue;
        candidates.push({x,z,radius,kind,scale:size,rotY:angle,light});
      }
    }
  }
  const nearby=bases.filter(b=>b.cz<-470);
  const open=clearDoorsteps(candidates,nearby,[],ANCIENT_ROADS);
  const plan={herb:[],stone:[],grass:[]},placed=[];
  open.sort((a,b)=>a.x-b.x);
  next: for(const p of open){
    for(let i=placed.length-1;i>=0&&p.x-placed[i].x<1.4;i--){
      const q=placed[i];
      if((p.x-q.x)**2+(p.z-q.z)**2<(p.radius+q.radius)**2)continue next;
    }
    p.y=soil(p.x,p.z);
    placed.push(p);
    plan[p.kind].push(p);
  }
  return plan;
}
