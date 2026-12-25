// The final western climb and its junction with the Peripatos are fitted to
// the reconstructed slope. The positions of these stone treads are inferred.
import {BufferGeometry,Float32BufferAttribute} from 'three/webgpu';
import {heightAt} from '../world/athens_heightfield.js';
import {slopeSurface} from './peripatos-stone.js';

const mix=(a,b,t)=>a+t*(b-a);
function transverse([x,z],[u,v]){
  const d=Math.hypot(u-x,v-z);
  return [(z-v)/d,(u-x)/d];
}
// Average the DEM across a narrow footprint rather than following each
// change of cell slope. Allow for the visible cliff mesh below the gravel.
function roadHeight(floor,x,z){
  const d=.82;
  const h=v=>heightAt(x-d,v)+heightAt(x,v)+heightAt(x+d,v);
  return Math.max((h(z-d)+h(z)+h(z+d))/9,floor(x,z)-.055);
}

// The Way above the level stretch beside the Eleusinion: a curve in short
// legs up to the bend, then the two straight legs to the gate.
const climb=road=>road.pts.slice(road.pts.findIndex(([x,z])=>x>-235&&z>-195));
// Mitre each bend, so that a line at a fixed offset never folds or breaks.
function mitres(axis){
  return axis.map((v,i)=>{
    const a=i?transverse(axis[i-1],v):transverse(v,axis[i+1]);
    const b=i<axis.length-1?transverse(v,axis[i+1]):a;
    const d=1+a[0]*b[0]+a[1]*b[1];
    return [v,[(a[0]+b[0])/d,(a[1]+b[1])/d]];
  });
}
// The curve, the leg to the hairpin and the leg to the gate. `at` gives the
// ground position `s` metres along at a transverse offset of `w`.
export function climbLegs(road){
  const pts=climb(road);
  return [pts.slice(0,-2),pts.slice(-3,-1),pts.slice(-2)].map(line=>{
    const knots=mitres(line),stops=[0];
    for(let i=1;i<line.length;i++)stops.push(stops.at(-1)+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));
    return {full:stops.at(-1),at(s,w){
      let k=1;while(k<stops.length-1&&s>stops[k])k++;
      const t=(s-stops[k-1])/(stops[k]-stops[k-1]),[c,m]=knots[k-1],[e,n]=knots[k];
      return [mix(c[0]+m[0]*w,e[0]+n[0]*w,t),mix(c[1]+m[1]*w,e[1]+n[1]*w,t)];
    }};
  });
}

// Keep the rest of both roads and their UVs. A single chord between the
// kerbs buried the uphill shoulder and left a half-metre lip at the crossing.
// Subdivide the approach in both directions. Mitre the inside of the bend
// to avoid folding the two wide gravel surfaces back through each other.
export function westernClimb(geo,road){
  const way=road.id==='panathenaic_way';
  if(!way&&road.id!=='peripatos')return geo;
  const {position:p,uv}=geo.attributes;
  const axis=way?[[0,0],...climb(road)]:road.pts.slice(-6);
  let join=p.count-3,head=2;
  const limit=way?-195:12;
  while(join>2&&(way?p.getZ(join)>limit:p.getZ(join)<limit))join-=5;
  axis[0]=[p.getX(join),p.getZ(join)];
  // The ring's first and last stations are the same point. Fit both
  // arms around a single mitre so neither end hangs off the other.
  if(!way){
    while(head<join&&p.getZ(head)>-75)head+=5;
    axis.push([p.getX(head),p.getZ(head)]);
  }
  const from=uv.getY(join),floor=slopeSurface();
  const grade=way?(x,z)=>roadHeight(floor,x,z):(x,z)=>Math.max(heightAt(x,z),floor(x,z));
  const knots=mitres(axis);
  // Original ribbon rows contain five vertices and eight triangles.
  // Join the subdivided part to its last unchanged cross section.
  const pos=Array.from(p.array.subarray((head-2)*3,(join+3)*3));
  const tex=Array.from(uv.array.subarray((head-2)*2,(join+3)*2));
  const idx=Array.from(geo.index.array.subarray((head-2)/5*24,(join-2)/5*24),i=>i-head+2);
  const half=road.width/2,n=way?8:4,last=uv.getY(p.count-3);
  const length=(c,e)=>Math.hypot(c[0]-e[0],c[1]-e[1]);
  const full=knots.slice(1).reduce((s,[u],i)=>s+length(knots[i][0],u),0);
  const endV=way?last:last+uv.getY(head);
  let dist=0;
  for(let k=1;k<knots.length;k++){
    const [c,m]=knots[k-1],[e,w]=knots[k],span=length(c,e),rows=Math.ceil(span/(k===1&&way?1.12:.76));
    for(let j=0;j<=rows;j++){
      if(k>1&&!j)continue;
      const t=j/rows,s=dist+t*span,v=mix(from,endV,s/full),startIndex=pos.length/3;
      const fade=Math.min(1,s/5,way?1:(full-s)/5);
      for(let i=-n-1;i<=n+1;i++){
        const skirt=Math.abs(i)>n;
        const side=Math.sign(i),offset=skirt?side*(half+Math.min(.78,road.width*.16)):half*i/n;
        const x=mix(c[0]+m[0]*offset,e[0]+w[0]*offset,t);
        const z=mix(c[1]+m[1]*offset,e[1]+w[1]*offset,t);
        const u=skirt?(i<0?0:1):.5+.44*i/n;
        const bed=grade(x,z);
        const thickness=way ? .095*Math.min(1,(full-s)/1.3) : .044;
        let y=skirt?Math.min(bed,floor(x,z))-.51:bed+thickness;
        if(fade<1){
          const near=s<5,q=near?join:head,off=near?m:w;
          const h=skirt?p.getY(q+2*side):mix(p.getY(q),p.getY(q+side),Math.abs(i)/n);
          const dx=p.getX(q)+off[0]*offset,dz=p.getZ(q)+off[1]*offset;
          y=mix(h+bed-grade(dx,dz),y,fade);
        }
        pos.push(x,y,z);
        tex.push(u,v);
        if(!s||i===n+1)continue;
        const r=startIndex+i+n+1,h=r-(2*n+3);
        idx.push(h,h+1,r,h+1,r+1,r);
      }
    }
    dist+=span;
  }
  geo.setIndex(idx);
  geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new Float32BufferAttribute(tex,2));
  geo.deleteAttribute('normal');
  geo.computeVertexNormals();
  return geo;
}

// Each stone crosses one interval between contours. This leaves the cart
// lane as gravel past the four flights and keeps the limestone treads level
// despite different inclinations on the two sides of the carriageway.
export function climbStones(road,audit){
  const floor=slopeSurface(),legs=climbLegs(road),lateral=[-3.93,-2.77,-1.74,-.66];
  const {run,geometry}=contourStairs(audit,lateral);
  function flight(k,low,high,rise){
    const {full,at:place}=legs[k-1];
    const at=(s,w,y)=>{const [x,z]=place(s,w);return [x,y,z]};
    const bed=(s,w)=>roadHeight(floor,...place(s,w))+.095;
    run(full,at,bed,low,high,rise);
  }
  // Leave the bend, both sides of the ring crossing, and the gateway
  // approach free of treads. Elevations refer to the terrain datum.
  flight(1,85.9,97.1,.175);
  flight(2,100.8,114.45,.175);
  flight(3,117.3,120.6,.175);
  return geometry();
}

// One course of dressed blocks per change of level, subdivided at
// the supplied lateral stations to follow the transverse grade.
export function contourStairs(audit,lateral,bond=false){
  const pos=[],tex=[],chart=[];
  function face(a,b,c,d){
    // Hold the shader's additional ashlar joints outside this dressed face.
    for(const [x,y,z,u,v,reach,down,depth,w] of [a,b,c,a,c,d]){
      chart.push(reach,down,depth,w);
      pos.push(x,y,z);
      tex.push(u,v);
    }
  }
  function run(full,at,bed,low,high,rise){
    if(lateral.some(w=>bed(0,w)>low||bed(full,w)<high))return;
    function reach(w,y){
      let a=0,b=full;
      for(let i=0;i<15;i++){
        const m=.5*(a+b);
        if(bed(m,w)<y)a=m;else b=m;
      }
      return .5*(a+b);
    }
    function contour(y,foot=false){
      const line=lateral.map(w=>reach(w,y));
      if(!bond)return line;
      // A flight over the whole street has straight fronts. They slant with the cross slope of
      // the street, taken over some metres of its length, and stand where the gravel first
      // reaches their height, so that none comes through a tread. The foot of the lowest one
      // stands where all of the gravel has reached it: further out one end would be a step too high.
      const n=lateral.length,mid=lateral.reduce((s,w)=>s+w,0)/n,wide=lateral.reduce((s,w)=>s+(w-mid)**2,0);
      const lean=[-2,-1,0,1,2].reduce((s,k)=>{
        const v=k?lateral.map(w=>reach(w,Math.min(high,Math.max(low,y+k*rise)))):line;
        return s+lateral.reduce((q,w,i)=>q+(w-mid)*v[i],0)/wide/5;
      },0);
      const set=Math[foot?'max':'min'](...line.map((v,i)=>v-lean*(lateral[i]-mid)));
      return lateral.map(w=>set+lean*(w-mid));
    }
    const second=contour(low+rise),least=.32;
    let front=contour(low,true).map((v,i)=>bond?Math.min(v,second[i]-least):v),course=0;
    for(let h=low+rise;h<high;h+=rise){
      // Keep every change of grade in both faces of the contour.
      // On alternate rows put the joints between those survey points.
      // The extra vertices on a continuous stone carry no bevel at all.
      const back=contour(h),y=h+.012;
      const stagger=bond&&course%2===1;
      const split=values=>{
        if(!stagger)return values;
        const row=[values[0]];
        for(let j=1;j<values.length;j++){
          const t=.5+.108*Math.sin(course*1.79+j*2.43);
          row.push(mix(values[j-1],values[j],t),values[j]);
        }
        return row;
      };
      const cuts=split(lateral),lipEdge=split(front),backEdge=split(back);
      course++;
      for(let i=0;i<cuts.length-1;i++){
        const w=cuts[i],e=cuts[i+1];
        const tone=audit.steps*3+(stagger?Math.ceil(i/2):i);
        // Meet at the side faces underneath the eased arrises. Leaving
        // even a 2 mm slot drops a walker on that line to the gravel.
        function ring(inset,drop,margin=0){
          const t=margin/(e-w);
          function p(s,a,f){
            // Ease into the first nosing where the approach is still rising.
            const toe=h===low+rise&&s===lipEdge ? .035 : 0;
            // Measure the bevel perpendicular to the nose. Across a
            // steep crossfall, a fixed setback along the road pinched
            // the bevel below the walkable width.
            const skew=Math.hypot(1,(s[i+1]-s[i])/(e-w));
            const bevel=margin ? Math.sign(f)*(inset-.001)*(skew-1) : 0;
            const run=mix(s[i],s[i+1],a)+f+bevel;
            const side=mix(w,e,a),lip=mix(lipEdge[i],lipEdge[i+1],a);
            return [...at(run,side,y-drop-toe),run,(tone+.12+a*.51)/1.74,
              run-lip,drop+toe,mix(backEdge[i],backEdge[i+1],a)-lip,side];
          }
          const left=stagger&&i&&i%2===0?0:t;
          const right=stagger&&i+2<cuts.length&&i%2===1?1:1-t;
          return [p(lipEdge,left,inset),p(lipEdge,right,inset),p(backEdge,right,-inset+.004),p(backEdge,left,-inset+.004)];
        }
        // Let the walker land on the bevel too. A 9 mm drop in 10 mm
        // fell below the floor sampler's normal cutoff and exposed the
        // gravel a whole riser beneath the front edge of each stone.
        const base=ring(.001,.34),rim=ring(.001,.006),top=ring(.011,0,.011);
        face(...top);
        for(let j=0;j<4;j++){
          const next=(j+1)%4;
          face(top[j],rim[j],rim[next],top[next]);
          face(rim[j],base[j],base[next],rim[next]);
        }
      }
      audit.steps++;audit.minRiser=Math.min(audit.minRiser,rise);
      audit.maxRiser=Math.max(audit.maxRiser,rise);
      for(let i=0;i<lateral.length;i++){
        audit.minTread=Math.min(audit.minTread,back[i]-front[i]);
        audit.maxTread=Math.max(audit.maxTread,back[i]-front[i]);
      }
      front=back;
    }
    audit.flights++;
  }
  function geometry(){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new Float32BufferAttribute(tex,2));
    g.setAttribute('stepProfile',new Float32BufferAttribute(chart,4));
    g.computeVertexNormals();
    return g;
  }
  return {run,geometry};
}

// The sharp turn within the climb needs a mitre along both kerb lines.
// Ease the offset into that mitre over 11 m so the inside run never folds.
// The gentler bends of the curve below need five.
// Give the extra stations the visible cliff elevation sampler. Away from the
// turn the road builder derives rx and rz from its ordinary centreline tangent.
export function westernMargins(dense,road){
  if(!road||!['panathenaic_way','peripatos'].includes(road.id))return dense;
  const way=road.id==='panathenaic_way',out=[],surface=slopeSurface();
  const line=way?road.pts.slice(road.pts.indexOf(climb(road)[0])-1):road.pts.slice(-3);
  const bends=line.slice(1,-1).map((b,i)=>{
    const before=transverse(line[i],b),after=transverse(b,line[i+2]);
    return {b,before,after,along:[line[i+2][0]-line[i][0],line[i+2][1]-line[i][1]],
      scale:1+before[0]*after[0]+before[1]*after[1],reach:i===line.length-3?11:5};
  });
  for(let i=0;i<dense.length;i++){
    const [x,z]=dense[i],[u,v]=dense[i+1]??dense[i];
    if(way ? z<-195 : x>-171||z>4||z<-80){
      out.push(dense[i]);
      continue;
    }
    const count=Math.max(1,Math.ceil(Math.hypot(x-u,z-v)/.96));
    for(let j=0;j<count;j++){
      const X=mix(x,u,j/count),Z=mix(z,v,j/count);
      const bend=way&&bends.find(({b,reach})=>Math.hypot(X-b[0],Z-b[1])<=reach);
      if(!bend){
        out.push([X,Z,surface]);continue;
      }
      const {b,before,after,along,scale,reach}=bend;
      const n=(X-b[0])*along[0]+(Z-b[1])*along[1]<0?before:after,t=Math.hypot(X-b[0],Z-b[1])/reach;
      out.push([X,Z,surface,...n.map((h,k)=>mix((before[k]+after[k])/scale,h,t))]);
    }
  }
  return out;
}
