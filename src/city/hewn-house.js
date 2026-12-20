// Home builders keep exact planes for siting fixtures, charting the wall
// light and collision. Dress the shared render meshes after those steps.
// Each block has six inset faces, twelve irregular arrises and eight
// closing facets. Template space is in metres.
import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three/webgpu';
import {buildSocle} from './house-socle.js';
import {mulberry32} from '../core/rng.js';

const read=(p,i)=>new Vector3().fromBufferAttribute(p,i);
const side=(corner,axis)=>corner>>axis&1;
const axes=[0,1,2];
const distant=new WeakMap();
export const distantHouseGeometry=g=>distant.get(g);

// A high flight exposes the back of each cheek to the next street.
// Replace the vertical edge shared by the two triangles with a cut
// whose ends run out exactly at the cap and sole. Keep the original
// shell for distant draws and the original chart on both shoulders.
export function hewnStairReturns(source,outside,start,seed,plain){
  const finish=result=>{
    distant.set(result,plain);
    result.addEventListener('dispose',()=>{distant.delete(result);plain.dispose()});
    return result;
  };
  if(!outside)return finish(source);
  const {position:p,normal:n,uv,cheekChart:chart}=source.attributes;
  const positions=[],texture=[],stone=[];
  const vertex=i=>[p.getX(i),p.getY(i),p.getZ(i),uv.getX(i),uv.getY(i),
    chart.getX(i),chart.getY(i),chart.getZ(i)];
  const tri=(...points)=>{
    for(const [x,y,z,u,v,a,b,c] of points){
      positions.push(x,y,z);texture.push(u,v);stone.push(a,b,c);
    }
  };
  const traced=new Set();
  for(let i=0;i<p.count;i+=3){
    const face=[vertex(i),vertex(i+1),vertex(i+2)];
    const k=face.findIndex(([x,y,z],j)=>{
      const next=face[(j+1)%3];
      return Math.abs(Math.abs(x)-outside)<1e-6&&Math.abs(z-start)<1e-6&&
        x===next[0]&&z===next[2]&&Math.abs(y-next[1])>1;
    });
    if(k===-1){tri(...face);continue}
    const a=face[k],b=face[(k+1)%3],c=face[(k+2)%3];
    const sign=Math.sign(a[0]),rear=n.getZ(i)<-.99;
    const low=Math.min(a[1],b[1]),high=Math.max(a[1],b[1]);
    // The vertical chart places each bed two risers below the last.
    // A small loss of material at that joint changes the visible outline.
    const levels=[low];
    for(let course=Math.floor((.023-low)/.37);course>=0;course--){
      const y=.023-course*.37;
      if(y>low+.08&&y<high-.08)levels.push(y);
      if(y+.18>low+.08&&y+.18<high-.08)levels.push(y+.18);
    }
    levels.push(high);
    const segments=levels.length-1;
    let last,back,side,ridge;
    for(let j=0;j<=segments;j++){
      const y=levels[j],t=(y-low)/(high-low);
      // Limit the rate of change on the short rear face. Even the
      // last narrow fan triangle must wind out toward the street.
      const phase=seed*.76+sign*1.95;
      const shape=j===0||j===segments?0:Math.sin(Math.PI*t);
      const joint=Math.abs(Math.round((.023-y)/.37)-(.023-y)/.37)<.1;
      const x=a[0]-sign*shape*(.018+.0025*Math.cos(24*t+phase)+(joint?.0016:0));
      const dz=shape*(.025+.004*Math.sin(21*t+phase)+(joint?.008:0));
      const front=[x,y,a[2],x,y,x,0,1],outer=[a[0],y,a[2]+dz,a[2]+dz,y,a[0],sign*dz,1];
      const here=rear?front:outer;
      if(j){
        if(a[1]<b[1])tri(last,here,c);else tri(here,last,c);
        if(rear){
          // Unroll the return for both texture projections. Join the
          // two shoulders only once, from the rear edge of the stair.
          const right=[...outer];right[3]=right[0]+sign*dz;
          const patch=(u,v,w)=>sign>0?tri(u,v,w):tri(u,w,v);
          // A single planar cut catches a continuous white stripe at
          // sunrise. Leave an uneven remnant of the old edge between
          // the cuts. Its stone chart still abuts the two long faces.
          const reach=(joint?.41:.255)+.053*Math.sin(j*2.55+phase);
          const crown=a[0]+(x-a[0])*reach,depth=dz*reach;
          const edge=[crown,y,a[2]+depth,crown+sign*depth,y,crown,sign*depth,1];
          if(j<segments){patch(back,front,edge);patch(ridge,edge,right)}
          if(j>1){patch(back,edge,ridge);patch(ridge,right,side)}
          back=front;side=right;ridge=edge;
        }
      }else{back=front;side=outer;ridge=front}
      last=here;
    }
    traced.add(sign*(rear?1:2));
  }
  if(traced.size!==4)throw Error('Incomplete stair return');
  const result=new BufferGeometry();
  result.setAttribute('position',new Float32BufferAttribute(positions,3));
  result.setAttribute('uv',new Float32BufferAttribute(texture,2));
  result.setAttribute('cheekChart',new Float32BufferAttribute(stone,3));
  result.computeVertexNormals();
  return finish(result);
}

// Recognize only intact upright BoxGeometry runs, never an arbitrary
// rectangle on a gable, the side of a cylinder or a decorative carving.
function block(p,n,i){
  if(i+36>p.count||Math.max(Math.abs(n.getX(i)),Math.abs(n.getZ(i)))<.99999)return;
  const min=[],max=[];
  // A shutter assembly can have a quarter or half turn baked into the
  // local coordinates. Resolve its signed face order from the actual mesh.
  const order=[];
  for(let j=0;j<6;j++){
    const k=i+6*j;
    const a=axes.find(axis=>Math.abs(n.getComponent(k,axis))>.99999);
    if(a===undefined||((a===1)!==(j===2||j===3)))return;
    const high=n.getComponent(k,a)>0;
    const bounds=high?max:min;
    if(bounds[a]!==undefined)return;
    bounds[a]=p.getComponent(k,a);
    order.push(2*a+(high?0:1));
  }
  if(axes.some(a=>max[a]-min[a]<.034))return;
  for(let k=i;k<i+36;k++)for(const a of axes){
    const x=p.getComponent(k,a);
    if(Math.min(Math.abs(x-min[a]),Math.abs(x-max[a]))>1e-5)return;
  }
  return {min,max,order};
}

export function hewnHouseGeometry(source,{plaster=false,timber=false,seed=0,quality=1,far=false}={}){
  if(!source||source.index)return source;
  const {position:p,normal:n}=source.attributes;
  const extra=Object.entries(source.attributes).filter(([name])=>name!=='position'&&name!=='normal');
  const positions=[],normals=[],hewn=[],data=extra.map(()=>[]);
  const random=mulberry32(0xceb04d^seed);
  const coarse=far?new Float32Array(p.count*4):null;
  const g=new BufferGeometry();
  g.name=source.name;
  g.userData={...source.userData};
  // Side wings frequently overlap the main facade by a hand's breadth.
  // Those planes are plastered in one pass. Treat only a true projecting
  // corner as an exposed edge, including in the distance material.
  const wings=[],gables=[];
  if(plaster)for(let i=0;i<p.count;){
    const piece=block(p,n,i);
    if(piece)wings.push(piece);
    else if(Math.abs(n.getY(i))<.001&&Math.abs(p.getY(i)-p.getY(i+1))<.001&&
      p.getY(i+2)>p.getY(i)+.05)gables.push(i);
    i+=piece?36:3;
  }
  function joinAt(a,high,x,y0,y1,z){
    const b=2-a;
    return wings.some(({min,max})=>Math.abs((high?max[a]:min[a])-x)<.004&&
      Math.min(y1,max[1])-Math.max(y0,min[1])>.4&&
      (z.high?min[b]<=z.value+.005&&max[b]>z.value+.012:
        max[b]>=z.value-.005&&min[b]<z.value-.012));
  }
  const append=(q,normal,f,bevel)=>{
    positions.push(q.x,q.y,q.z);
    normals.push(normal.x,normal.y,normal.z);
    hewn.push(f.w,f.h,f.kind,bevel);
    // Orthogonal projection retains the source UVs on the broad faces.
    // Clamp on returns, so the new arrises never sample a nearby chart.
    const dx=q.x-f.o.x,dy=q.y-f.o.y,dz=q.z-f.o.z;
    const t=e=>Math.max(0,Math.min(1,dx*e.x+dy*e.y+dz*e.z));
    const u=t(f.u),v=t(f.v);
    for(let k=0;k<extra.length;k++){
      const a=extra[k][1];
      for(let j=0;j<a.itemSize;j++){
        const start=a.getComponent(f.i,j);
        data[k].push(start+(a.getComponent(f.i+2,j)-start)*u+(a.getComponent(f.i+1,j)-start)*v);
      }
    }
  };
  const ab=new Vector3(),ac=new Vector3(),normal=new Vector3();
  function facet(a,b,c,out,f){
    normal.crossVectors(ab.subVectors(b,a),ac.subVectors(c,a)).normalize();
    if(normal.dot(out)<0){
      normal.negate();
      [b,c]=[c,b];
    }
    append(a,normal,f,1);append(b,normal,f,1);append(c,normal,f,1);
  }
  function dress(i,min,max,kind,original,cap=false){
    const size=max.map((v,a)=>v-min[a]);
    const thin=Math.min(...size);
    // Lime is rounded by hand. An exposed corner loses more of the
    // outer coat. Rubble foundations have broader breaks than cut caps.
    const width=Math.min(thin*.20,quality*(plaster?.092:kind===1?.065:kind===2?.028:.037));
    const faces=[];
    // The wall can be built from different boxes above and below a
    // storey line. Plaster continues across it when their faces align.
    // Leave the edges of projecting upper rooms free to catch light.
    const stacked=high=>wings.some(w=>
      Math.abs((high?w.min[1]:w.max[1])-(high?max[1]:min[1]))<.012&&
      [0,2].some(a=>(
        Math.abs(min[a]-w.min[a])<.004||Math.abs(max[a]-w.max[a])<.004
      )&&Math.min(max[2-a],w.max[2-a])-Math.max(min[2-a],w.min[2-a])>.08));
    const flush=[plaster&&stacked(false),plaster&&(stacked(true)||
      gables.some(t=>Math.abs(p.getY(t)-max[1])<.012))];
    for(const [faceIndex,j] of original.order.entries()){
      const a=j>>1,o=i+6*faceIndex,dir=read(n,o);
      const origin=read(p,o),u=read(p,o+2).sub(origin),v=read(p,o+1).sub(origin);
      if(cap)for(const axis of axes){
        origin.setComponent(axis,Math.abs(p.getComponent(o,axis)-original.max[axis])<1e-5?max[axis]:min[axis]);
        u.setComponent(axis,Math.sign(u.getComponent(axis))*size[axis]);
        v.setComponent(axis,Math.sign(v.getComponent(axis))*size[axis]);
      }
      const w=u.length(),h=v.length();
      const f={o:origin,i:o,u:u.divideScalar(w*w),v:v.divideScalar(h*h),w,h,kind,dir,points:[]};
      faces[j]=f;
      // Inset the two sides independently. The unbroken rectangular
      // plaster panel remains valid for street occlusion.
      const cut=axes.map(b=>[0,1].map(()=>width*(.63+.65*random())*(plaster&&(b===1||a===1)?.42:1)));
      if(plaster&&a!==1){
        const b=2-a;
        // Keep a flush spring line beneath an unbacked gable. The top
        // face overlaps the two end setbacks in plan so that its closing
        // triangle still winds outwards.
        for(const high of [0,1]){
          if(flush[high])cut[1][high]=0;
          const value=high?max[b]:min[b];
          if(!joinAt(a,!(j&1),origin.getComponent(a),min[1],max[1],{value,high}))continue;
          cut[b][high]=.0015;
          f.kind+=Math.abs(origin.getComponent(b)-value)<.001?1:2;
        }
      }
      if(a===1&&flush[1-(j&1)])cut[0]=cut[2]=[width*1.36,width*1.36];
      if(coarse&&!cap)for(let k=o;k<o+6;k++)coarse.set([w,h,f.kind,0],4*k);
      for(let k=0;k<8;k++){
        if(side(k,a)===(j&1))continue;
        const point=new Vector3();
        for(const b of axes){
          const high=side(k,b);
          const inset=b===a?0:cut[b][high]*(plaster?1:.55+.88*random());
          point.setComponent(b,high?max[b]-inset:min[b]+inset);
        }
        f.points[k]=point;
      }
      for(let l=o;l<o+6;l++){
        let k=0;
        for(const b of axes)if(Math.abs(p.getComponent(l,b)-original.max[b])<1e-5)k|=1<<b;
        append(f.points[k],dir,f,0);
      }
    }
    const face=(k,a)=>faces[2*a+1-side(k,a)];
    for(let k=0;k<8;k++){
      const [x,y,z]=axes.map(a=>face(k,a));
      const out=x.dir.clone().add(y.dir).add(z.dir);
      facet(x.points[k],y.points[k],z.points[k],out,x);
      for(const axis of axes){
        if(side(k,axis))continue;
        const end=k|(1<<axis),fa=face(k,(axis+1)%3),fb=face(k,(axis+2)%3);
        const a=fa.points[k],b=fb.points[k],c=fb.points[end],d=fa.points[end];
        const across=fa.dir.clone().add(fb.dir),chart=fa.dir.y?fb:fa;
        if(size[axis]<.71||axis===1&&max[1]<.03||axis!==1&&flush[side(k,1)]){
          facet(a,b,c,across,chart);facet(c,d,a,across,chart);
          continue;
        }
        // A broken ridge between the two shoulders changes the
        // silhouette as well as the specular lobe. The ends are shared
        // exactly with the return and the corner facets.
        function lip(t,relief){
          const near=a.clone().lerp(d,t),away=b.clone().lerp(c,t);
          const ridge=near.lerp(away,.42+.16*random());
          for(const q of [(axis+1)%3,(axis+2)%3]){
            const peak=side(k,q)?max[q]:min[q];
            ridge.setComponent(q,ridge.getComponent(q)*(1-relief)+peak*relief);
          }
          return ridge;
        }
        const middle=lip(.32+.36*random(),plaster?.35+.52*random():-.13+.8*random());
        facet(a,middle,d,across,fa);facet(b,c,middle,across,fb);
        for(const end of [0,1]){
          const q=end?d:a,r=end?c:b;
          if(size[axis]<1.8){
            facet(q,r,middle,across,chart);
          }else{
            const tip=lip(end?.935:.065,.32+.34*random());
            facet(q,r,tip,across,chart);
            facet(q,tip,middle,across,fa);
            facet(r,middle,tip,across,fb);
          }
        }
      }
    }
  }

  const courses=new Set(source.userData.houseCourses);
  // Merged indices refer to the plain mesh only.
  delete g.userData.houseCourses;
  function laySocle(i,piece){
    const {min,max}=piece;
    const seedFace=piece.order.indexOf(max[0]-min[0]>max[2]-min[2]?4:0);
    const face=i+6*seedFace;
    const o=read(p,face),u=read(p,face+2).sub(o),v=read(p,face+1).sub(o);
    const w=u.length(),h=v.length();
    const f={o,i:face,u:u.divideScalar(w*w),v:v.divideScalar(h*h),w,h,kind:5};
    buildSocle(piece,random,(a,b,c,tint,edge)=>{
      normal.crossVectors(ab.subVectors(b,a),ac.subVectors(c,a)).normalize();
      // Values in [5,6) carry the tone of one physical stone.
      f.kind=5+tint;
      for(const point of [a,b,c])append(point,normal,f,edge);
    });
    if(coarse)for(let j=0;j<6;j++){
      const k=i+j*6,a=read(p,k);
      const slot=[a.distanceTo(read(p,k+2)),a.distanceTo(read(p,k+1)),1,0];
      for(let t=k;t<k+6;t++)coarse.set(slot,t*4);
    }
  }

  for(let i=0;i<p.count;){
    const piece=block(p,n,i);
    if(piece){
      const {min,max}=piece,[w,h,d]=max.map((v,a)=>v-min[a]);
      const kind=plaster?4:h>1.45*Math.max(w,d)?3:h<.31||h<.51&&Math.min(w,d)<.4?2:1;
      // A water table spanning several metres is a run of separate
      // blocks. Keep their seated undersides, vary the projection and
      // height of each crown, and meet the adjacent block at the ends.
      const upright=kind===3&&h>1.2&&h<5&&Math.max(w,d)<.64;
      const axis=upright?1:w>d?0:2,run=upright?h:Math.max(w,d);
      if(courses.has(i)&&run>.5){
        laySocle(i,piece);
      }else if(!timber&&(upright||kind===2&&run>2.58&&Math.min(w,d)<.5&&h<.24&&min[1]>.72)){
        const count=Math.max(2,Math.round(run/(upright?.615:1.05)));
        let start=min[axis];
        for(let j=1;j<=count;j++){
          const low=[...min],high=[...max];
          low[axis]=start;
          high[axis]=start=j===count?max[axis]:min[axis]+run*(j+.33*(random()-.5))/count;
          // Joint faces meet. Only the free edges of the individual
          // jamb stones recede, leaving the inner door reveal intact.
          for(const a of [0,2])if(a!==axis){
            const depth=quality*Math.min(.016,(high[a]-low[a])*.077);
            low[a]+=depth*random();
            high[a]-=depth*random();
          }
          if(!upright)high[1]-=Math.min(h*.14,.013)*quality*random();
          dress(i,low,high,kind,piece,true);
        }
        if(coarse)for(let j=0;j<6;j++){
          const face=i+j*6,a=read(p,face);
          const tag=[a.distanceTo(read(p,face+2)),a.distanceTo(read(p,face+1)),kind,0];
          for(let k=face;k<face+6;k++)coarse.set(tag,k*4);
        }
      }else dress(i,min,max,kind,piece);
      i+=36;
    }else{
      for(let k=i;k<i+3;k++){
        positions.push(p.getX(k),p.getY(k),p.getZ(k));
        normals.push(n.getX(k),n.getY(k),n.getZ(k));
        hewn.push(0,0,0,0);
        for(let t=0;t<extra.length;t++){
          const a=extra[t][1];
          for(let j=0;j<a.itemSize;j++)data[t].push(a.getComponent(k,j));
        }
      }
      i+=3;
    }
    if(i===source.userData.walkableTriangles*3)g.userData.walkableTriangles=positions.length/9;
  }
  g.setAttribute('position',new Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new Float32BufferAttribute(normals,3));
  g.setAttribute('hew',new Float32BufferAttribute(hewn,4));
  for(let k=0;k<extra.length;k++)g.setAttribute(extra[k][0],new Float32BufferAttribute(data[k],extra[k][1].itemSize));
  if(coarse){
    const distance=new BufferGeometry();
    for(const [name,attr] of Object.entries(source.attributes))distance.setAttribute(name,attr);
    distance.setAttribute('hew',new Float32BufferAttribute(coarse,4));
    distant.set(g,distance);
    g.addEventListener('dispose',()=>{distant.delete(g);distance.dispose()});
  }
  return g;
}
