// YSMA reconstructs the left hand resting on the shield. This pose
// releases the surviving fingers and sleeve of the Giustiniani substitute
// from the folds. SMK records a missing finger on the cast's left hand.
// The wrist angle, uncovered folds and shield contact are conjectural.
// https://open.smk.dk/artwork/image/kas255
// https://www.ysma.gr/en/monuments/parthenon/
import {MathUtils,Quaternion,Vector3} from 'three';

const smooth=MathUtils.smoothstep;

// Remove triangles bridging the knuckles to the cloth. A cut can
// touch the same fold twice. Cancel internal edges in opposite pairs
// before tracing each of the two newly exposed surfaces.
function contactLoops(index,arm,position){
  const open=new Map(),kept=new Uint16Array(index.length);
  let count=0;
  function edge(a,b){
    if(arm.has(a)!==arm.has(b))return;
    const reverse=open.get(b);
    if(reverse?.includes(a)){
      reverse.splice(reverse.indexOf(a),1);
      if(!reverse.length)open.delete(b);
      return;
    }
    if(!open.has(a))open.set(a,[]);
    open.get(a).push(b);
  }
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    const same=arm.has(a)===arm.has(b)&&arm.has(b)===arm.has(c);
    // Leave the elbow attached beneath the hanging mantle.
    if(same||Math.min(position[3*a],position[3*b],position[3*c])>1.11){
      kept[count++]=a;
      kept[count++]=b;
      kept[count++]=c;
    }else{
      edge(a,b);edge(b,c);edge(c,a);
    }
  }
  const loops=[];
  while(open.size){
    const start=open.keys().next().value,loop=[];
    let a=start;
    do{
      const next=open.get(a);
      if(!next)return null;
      loop.push(a);
      const b=next.pop();
      if(!next.length)open.delete(a);
      a=b;
    }while(a!==start);
    if(loop.length<3)return null;
    loops.push(loop);
  }
  return {kept,count,loops};
}

// Round the restored areas without smoothing the carved folds, fingers
// and nail ridges elsewhere. Average only the immediate ring of neighbours.
function softenSeams(position,index,weights){
  const neighbors=new Map(),v=new Vector3();
  for(const key of weights.keys())neighbors.set(key,new Set());
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    neighbors.get(a)?.add(b);
    neighbors.get(b)?.add(c);
    neighbors.get(c)?.add(a);
  }
  const next=new Map();
  for(let step=0;step<6;step++){
    for(const [i,ring] of neighbors){
      if(!ring.size)continue;
      const p=new Vector3().fromArray(position,3*i),mean=new Vector3();
      let span=0;
      for(const j of ring){
        mean.add(v.fromArray(position,3*j));
        span=Math.max(span,v.distanceTo(p));
      }
      mean.multiplyScalar(1/ring.size);
      next.set(i,p.lerp(mean,p.distanceTo(mean)>.54*span ? .61 : weights.get(i)));
    }
    for(const [i,p] of next)p.toArray(position,3*i);
  }
}

export function lowerLeftArm(source){
  const {position,finish,index}=source,arm=new Set(),region=[];
  for(let i=0;i<position.length/3;i++){
    const x=position[3*i],y=position[3*i+1],z=position[3*i+2];
    if(x<.33||x>1.76||y<5.79||y>6.42||z<.45)continue;
    region.push(i);
    // Three sections through the gap behind the fingers, wrist and cuff.
    const cut=x<.725 ? 1.169 : x<1.05 ? 1.169-.307*(x-.725) : 1.07-.802*(x-1.05);
    if(z>cut&&Math.abs(y-6.096)<.267-.085*(x-1.4))arm.add(i);
  }
  if(!arm.size)return source;
  const cut=contactLoops(index,arm,position);
  // Preserve an unfamiliar replacement cast if its contours differ.
  if(!cut?.loops.length||position.length/3+cut.loops.length>65535)return source;
  const pos=new Float32Array(position.length+3*cut.loops.length);
  const coat=new Float32Array(finish.length+2*cut.loops.length);
  pos.set(position);
  coat.set(finish);
  const pivot=new Vector3(1.42,6.093,.83),delta=new Vector3(.613,-.799,-.4);
  const turn=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),1.29)
    .premultiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),1));
  const weights=new Map(),q=new Quaternion(),v=new Vector3();
  for(const i of region){
    if(!arm.has(i)){
      coat[i*2]=0;
      continue;
    }
    const {x,y,z}=v.fromArray(position,3*i);
    const t=z-x,w=smooth(t,-.90,-.23);
    // Preserve the wrist volume as the forearm turns out of its sleeve.
    const swell=smooth(t,-.85,-.36)*(1-smooth(t,.15,.58))*.27;
    const offset=((x+z)*.5-1.106)*swell;
    v.x+=offset;
    v.y+=(y-6.1)*swell;
    v.z+=offset;
    v.sub(pivot).applyQuaternion(q.identity().slerp(turn,w)).add(pivot);
    v.addScaledVector(delta,w);
    // Clear the draped edge behind the forearm without displacing the
    // fingertips already seated on the relief.
    v.z+=.16*smooth(v.y,4.83,5.31)*(1-smooth(v.y,5.56,5.98));
    v.toArray(pos,3*i);
    coat[2*i]=Math.max(.15,smooth(w,0,.21));
    if(t<.082)weights.set(i,.26);
    else if(t>.46)weights.set(i,.095);
  }
  let n=cut.count;
  for(const [j,loop] of cut.loops.entries()){
    const centre=new Vector3(),id=position.length/3+j,ivory=arm.has(loop[0]);
    for(const [k,i] of loop.entries()){
      centre.add(v.fromArray(pos,3*i));
      cut.kept[n++]=i;
      cut.kept[n++]=loop[(k+1)%loop.length];
      cut.kept[n++]=id;
      weights.set(i,ivory ? .57 : .65);
    }
    centre.multiplyScalar(1/loop.length);
    if(ivory)centre.x-=.056;
    else centre.z-=.032;
    centre.toArray(pos,3*id);
    coat[2*id]=ivory?1:0;
    coat[2*id+1]=.54;
    weights.set(id,.58);
  }
  const faces=cut.kept.subarray(0,n);
  softenSeams(pos,faces,weights);
  return {position:pos,finish:coat,index:faces};
}
