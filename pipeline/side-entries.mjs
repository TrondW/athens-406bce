// A hypothesis for infill plots only. Reuse actual side gates first.
// On closed houses an extra door is a closed timber leaf on a blank
// side wall, approached on real terrain or from a stepped terrace.
const key=(x,z)=>x+','+z;
const half=.65;
const riseLimit=.206;
const step=.325;

function triangles(g,visit){
  if(!g)return;
  const p=g.attributes.position,idx=g.index;
  for(let i=0;i<(idx?.count??p.count);i+=3){
    const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
    visit(Math.min(p.getX(a),p.getX(b),p.getX(c)),Math.max(p.getX(a),p.getX(b),p.getX(c)),
      Math.min(p.getY(a),p.getY(b),p.getY(c)),Math.max(p.getY(a),p.getY(b),p.getY(c)),
      Math.min(p.getZ(a),p.getZ(b),p.getZ(c)),Math.max(p.getZ(a),p.getZ(b),p.getZ(c)));
  }
}

// Restrict the candidates to upright, exterior rectangular wall faces.
// Projecting shutters, window seats, beams and awnings consume their
// entire interval. A gate cannot overlap a window or bridge a wall joint.
export function sideFaces(arch,i){
  if([10,11].includes(i))return [];
  const out=[];
  for(const sign of [-1,1]){
    // The projecting floor of 7 overhangs a 7.4 m ground storey.
    const plane=i===7?sign*3.7:sign>0?arch.wall.boundingBox.max.x:arch.wall.boundingBox.min.x;
    if(sign>0&&[0,4,5].includes(i)){
      out.push({u:plane,v:.225,existing:true,clearance:.61,high:2.3});
      continue;
    }
    const forbidden=[],walls=[];
    triangles(arch.wall,(a,b,y,h,l,r)=>{
      if(Math.abs(a-plane)+Math.abs(b-plane)<.002&&y<=.74&&h>2.5&&r-l>=1.2)
        walls.push([l,r,h]);
    });
    for(const g of [arch.recess,arch.wood,arch.cloth,arch.socle,arch.roof]){
      triangles(g,(a,b,y,h,l,r)=>{
        if((sign>0?b>=plane-.02:a<=plane+.02)&&h>1.05&&y<2.96)forbidden.push([l,r]);
      });
    }
    for(const [l,r,h] of new Map(walls.map(t=>[t.join(),t])).values()){
      const n=Math.ceil((r-l)/.35);
      for(let j=1;j<n;j++){
        const v=l+j*(r-l)/n;
        let clearance=Math.min(v-l,r-v);
        for(const [a,b] of forbidden)clearance=Math.min(clearance,Math.max(a-v,v-b));
        if(clearance>.5)out.push({u:plane,v,existing:false,clearance,high:Math.min(h,2.96)-.72});
      }
    }
  }
  return out;
}

// Small spatial hash for exact obstruction tests beside each entrance.
// The envelope includes the proposed stair cheek and landing.
export function nearIndex(obstacles,pad=.1){
  const bins=new Map(),bin=x=>Math.floor(x/8);
  for(const b of obstacles){
    const radius=Math.hypot(b.halfW,b.halfD)+pad;
    for(let i=bin(b.cx-radius);i<=bin(b.cx+radius);i++)for(let j=bin(b.cz-radius);j<=bin(b.cz+radius);j++){
      const k=i*4096+j;
      if(!bins.has(k))bins.set(k,[]);
      bins.get(k).push(b);
    }
  }
  return (x,z)=>bins.get(bin(x)*4096+bin(z))??[];
}

export function proposeEntries(layout,grid,ground,missing){
  const {lots,archetypes,houseColliders,basementSpots,obstacles}=layout;
  const {cost,at,cells}=grid;
  const faces=archetypes.map(sideFaces),near=nearIndex(obstacles);
  const supports=new Set(basementSpots.map(b=>key(b.x,b.z)));
  const entries=[],reasons=new Map();
  for(const [i,{house:p,arch,spec}] of lots.entries()){
    const id=key(p.x,p.z);
    if(!missing.has(id))continue;
    const house=houseColliders[i];
    const floor=p.y+spec.doorLocalY*p.scaleY;
    const c=Math.cos(p.rotY),s=Math.sin(p.rotY);
    const shelf=supports.has(id);
    const halfW=shelf?(spec.W*p.scaleX+1.8)*.518:house.halfW;
    let best=Infinity,door,target,progress=0;
    for(const {u,v,existing,clearance,high} of faces[arch]){
      if(!existing&&(clearance*p.scaleZ<half+.055||high*p.scaleY<2.05))continue;
      progress=Math.max(progress,1);
      const sign=Math.sign(u),rotY=p.rotY+sign*Math.PI/2;
      const x=p.x+c*u*p.scaleX+s*v*p.scaleZ,z=p.z-s*u*p.scaleX+c*v*p.scaleZ;
      const sx=c*sign,sz=-s*sign;
      const edge=shelf?halfW-Math.abs(u*p.scaleX):0;
      for(let n=0;n<=6;n++){
        // Keep each riser low, including at both sides of the last step.
        const run=n*step,a=x+sx*(edge+run),b=z+sz*(edge+run);
        const levels=[-.56,0,.56].map(t=>floor-ground(a+sx*.09-sz*t,b+sz*.09+sx*t));
        const rise=Math.max(...levels)/(n+1);
        if(rise>riseLimit||rise<.02||Math.min(...levels)<rise*n-.005)continue;
        progress=Math.max(progress,2);
        // There must be reachable space for a walker immediately in
        // front of the landing, before attempting a continuous route.
        const finish=at(a+sx*.69,b+sz*.69);
        if(!cells[finish]||!Number.isFinite(cost[finish]))continue;
        progress=Math.max(progress,3);
        const score=cost[finish]+(existing?0:12)+n*1.25;
        if(score>=best)continue;
        let clear=true;
        for(let dist=.05;dist<edge+run+.31&&clear;dist+=.12)for(let t=-.66;t<=.67;t+=.11){
          const m=x+sx*dist-sz*t,k=z+sz*dist+sx*t;
          if(ground(m,k)>floor-.005){clear=false;break}
          for(const obj of near(m,k)){
            if(obj===house||shelf&&obj.cx===p.x&&obj.cz===p.z)continue;
            const dx=m-obj.cx,dz=k-obj.cz;
            const co=Math.cos(obj.rotY),si=Math.sin(obj.rotY);
            if(Math.abs(dx*co-dz*si)<obj.halfW+.095&&Math.abs(dx*si+dz*co)<obj.halfD+.095){
              clear=false;break;
            }
          }
        }
        if(!clear||grid.obstructs(a,b,sx,sz,run,finish))continue;
        best=score;
        target=finish;
        door={door:p.id+'/side',plotX:p.x,plotZ:p.z,x:a,z:b,rotY,width:2*half,front:false,
          faceX:x,faceZ:z,floor,edge,existing,n,rise};
      }
    }
    if(door){entries.push(door);grid.reserve(target)}
    else reasons.set(id,[
      'No uninterrupted wall panel suitable for a second entrance.',
      'No suitable side panel with a safe stair rise on this slope.',
      'Every eligible side panel also faces blocked or disconnected ground.',
      'A sill or flight conflicts with a structure, a working approach or rising ground.',
    ][progress]);
  }
  return {entries,reasons};
}
