// Low stone supports for earthen walls. Camp, Hesperia 68 (1999),
// fig. 26 and Young, Hesperia 20 (1951), pp. 196–197, 208.
// The bond varies from rough rubble to large fitted stones with stacks
// of small pinning stones. These dimensions describe plausible infill.
import {Vector3} from 'three/webgpu';

export function socleStones(width,height,random){
  const pieces=[];
  const rubble=random()<.36;
  const bays=Math.max(1,Math.round(width/(rubble?.49:.81)));
  let left=[0,0];
  for(let i=1;i<=bays;i++){
    const span=width/bays;
    const end=i===bays;
    const centre=end?width:span*(i+(random()-.5)*.29);
    const rake=end?0:.22*span*(random()-.5);
    const pin=!end&&!rubble&&random()<.67 ? span*(.18+.16*random()) : 0;
    const edge=[centre-rake,centre+rake];
    const right=edge.map(x=>x-pin);
    const pile=(a,b,count)=>{
      const at=(side,t)=>side[0]+(side[1]-side[0])*t;
      let low=0;
      for(let j=1;j<=count;j++){
        const high=j===count?1:(j+.26*(random()-.5))/count;
        pieces.push([[at(a,low),height*low],[at(b,low),height*low],
          [at(b,high),height*high],[at(a,high),height*high]]);
        low=high;
      }
    };
    pile(left,right,rubble&&random()<.72 ? 2 : 1);
    if(pin)pile(right,edge,random()<.48?2:3);
    left=edge;
  }
  return pieces;
}

// A flat bearing at the top, a common full-depth joint behind the face,
// and separately chipped corners on the exposed side. Box-local vertices
// stay inside the reservation. Only the high-detail LOD needs these cuts.
export function buildSocle({min,max},random,emit){
  const axis=max[0]-min[0]>max[2]-min[2]?0:2;
  const depth=2-axis,sign=min[depth]+max[depth]>0?1:-1;
  const outer=sign>0?max[depth]:min[depth];
  const thickness=max[depth]-min[depth];
  const point=([u,v],d)=>{
    const p=new Vector3();
    p.setComponent(axis,min[axis]+u);
    p.setComponent(depth,outer-sign*d);
    p.y=min[1]+v;
    return p;
  };
  const ring=socleStones(max[axis]-min[axis],max[1]-min[1],random);
  for(const q of ring){
    const tint=random();
    const back=q.map(v=>point(v,thickness)),seat=q.map(v=>point(v,.026));
    const centre=seat[0].clone().lerp(seat[2],.5);
    const inset=.002+.013*random();
    const front=[];
    for(let i=0;i<4;i++){
      const a=seat[i],b=seat[(i+1)%4];
      // Cut back each corner in proportion to the exposed edge.
      for(const t of [.07+.17*random(),.76+.17*random()]){
        const p=a.clone().lerp(b,t).lerp(centre,.025+.055*random());
        p.setComponent(depth,outer-sign*(inset+.004*random()));
        front.push(p);
      }
    }
    const pivot=centre.clone();
    pivot.setComponent(depth,outer-sign*(inset*.42));
    // Choose one winding per course. Keep it even on concave returns.
    const tri=(a,b,c,edge=1)=>sign===(axis===0?1:-1)
      ? emit(a,b,c,tint,edge) : emit(c,b,a,tint,edge);
    tri(back[0],back[2],back[1],0);
    tri(back[0],back[3],back[2],0);
    for(let i=0;i<4;i++){
      const j=(i+1)%4,u=front[i*2],v=front[i*2+1],w=front[2*j];
      tri(back[i],back[j],seat[j]);
      tri(back[i],seat[j],seat[i]);
      tri(seat[i],seat[j],v);
      tri(seat[i],v,u);
      tri(v,seat[j],w);
      tri(pivot,u,v,0);
      tri(pivot,v,w,0);
    }
  }
}
