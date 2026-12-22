import {mitres} from './peripatos-route.js';
import {BufferAttribute,BufferGeometry,Ray,Raycaster,Vector3} from 'three';
import {MeshBuilder,quadOut,triOut} from '../arch/geom.js';
import {mulberry32} from '../core/rng.js';
import {corePitch,wallRow,writeCorePoint} from '../world/athens_terrain_mesh.js';
import {heightAt} from '../world/athens_heightfield.js';

// The cliff pushes grid points sideways by up to 1.35 m. Build only the
// cells along the footpath, including the neighbour across a shifted edge.
export function slopeSurface(){
  const rows=new Map(),buffer=new Float32Array(3);
  const ray=new Ray(new Vector3(),new Vector3(0,-1,0)),p=new Vector3();
  function vertex(i,j){
    const key=1024*j+i;
    if(!rows.has(key)){
      writeCorePoint(buffer,0,i*corePitch,j*corePitch);
      rows.set(key,new Vector3().fromArray(buffer));
    }
    return rows.get(key);
  }
  return (x,z)=>{
    // Vertices beside the Acropolis wall stand up to 2.1 m from their grid point.
    const shift=wallRow(x,z)?2.2:1.35;
    const left=Math.floor((x-shift)/corePitch),right=Math.floor((x+shift)/corePitch);
    const back=Math.floor((z-shift)/corePitch),front=Math.floor((z+shift)/corePitch);
    ray.origin.set(x,210,z);
    let y=-Infinity;
    for(let i=left;i<=right;i++)for(let j=back;j<=front;j++){
      const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i,j+1),d=vertex(i+1,j+1);
      if(ray.intersectTriangle(a,c,b,true,p))y=Math.max(y,p.y);
      if(ray.intersectTriangle(b,c,d,true,p))y=Math.max(y,p.y);
    }
    return Number.isFinite(y)?y:heightAt(x,z);
  };
}

// Use the actual course endpoints for both the player and the camera.
// A long level blocker stands above the coping on descending sections.
export function stoneObstacle([x,y,z],[u,v,w],minY,halfD,tag){
  return {cx:(x+u)/2,cz:(z+w)/2,rotY:-Math.atan2(w-z,u-x),
    halfW:Math.hypot(u-x,w-z)/2+.002,halfD,minY,maxY:Math.max(y,v),tag};
}

const clamp01=t=>Math.max(0,Math.min(1,t));
// Return each high section into the stair cheeks. A wider break here
// leaves a low notch in the coping beside the first two treads.
function supported(x){
  return Math.max(0,Math.min(1,(x-3)/6,(49.06-x)/.5),Math.min(1,(x-51.36)/.5,(117-x)/8));
}

// A return recedes by 14–20 mm inside a 6 mm joint. Giving the whole
// bevel its side normal catches full sunlight on isolated pixels across
// the shaded bank. Roll the face normal gradually into the recess.
function softenArris(m,u,v){
  const n=m.N.a,p=m.P.a,start=(m.count-4)*3;
  // quadOut reverses the four corners on the opposite winding.
  const outerFirst=(p[start]-p[start+9])*u+(p[start+2]-p[start+11])*v>0;
  for(let i=0;i<4;i++){
    const j=start+i*3,k=(i<2)===outerFirst ? .105 : .245;
    const x=u+k*n[j],y=k*n[j+1],z=v+k*n[j+2];
    const l=1/Math.hypot(x,y,z);
    n[j]=x*l;n[j+1]=y*l;n[j+2]=z*l;
  }
}

// Set level courses between each pair of turns. Clip the upper blocks
// to the sloping coping and tuck the bottom row into the hillside.
function dressedCourses(m,uv,sections,side,half,seed){
  const random=mulberry32(seed);
  const total=sections.at(-1).s;
  const high=Math.max(...sections.map(a=>a.crest));
  const foot=a=>side>0?a.base:Math.max(a.base,a.crest-1.26);
  const low=Math.min(...sections.map(foot));
  const outward=side*(half-.016);
  function profile(s){
    let i=1;
    while(i<sections.length-1&&sections[i].s<s)i++;
    const a=sections[i-1],b=sections[i],t=(s-a.s)/(b.s-a.s);
    const mix=(u,v)=>u+t*(v-u);
    const x=mix(a.x,b.x),z=mix(a.z,b.z);
    const u=mix(a.u,b.u),v=mix(a.v,b.v);
    return {x:x+outward*u,z:z+outward*v,top:mix(a.crest,b.crest)-.169,base:mix(foot(a),foot(b))};
  }
  for(let j=Math.floor(low/.43);j*.43<high;j++){
    const bottom=j*.43+.003,top=bottom+.424;
    for(let start=0;start<total;){
      const step=(!start&&j%2!==0 ? .54 : .98)+random()*.45;
      const end=total-start-step<.47?total:start+step;
      let left=start+.003,right=end-.003;
      start=end;
      const a=profile(left),b=profile(right);
      if(Math.min(a.base,b.base)>top||Math.max(a.top,b.top)<bottom+.04)continue;
      // Rake the very last stone where the joint meets the coping.
      const clip=(a,b)=>left+(right-left)*(bottom+.025-a.top)/(b.top-a.top);
      if(a.top<bottom+.025)left=clip(a,b);
      else if(b.top<bottom+.025)right=clip(a,b);
      if(right-left<.05)continue;
      const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
      const u=-side*dz/l,v=side*dx/l;
      const ring=(inset,depth)=>{
        const lo=bottom+inset;
        const row=(at)=>{
          const {x,z,top:limit}=profile(at);
          const hi=Math.max(lo+.002,Math.min(top,limit)-inset);
          return [[x+u*depth,lo,z+v*depth],[x+u*depth,hi,z+v*depth]];
        };
        const [w,n]=row(left+inset),[e,s]=row(right-inset);
        return [w,e,s,n];
      };
      const face=ring(.007+.007*random(),.01+.006*random()),seat=ring(0,-.004);
      const dir=[u,0,v];
      quadOut(m,...face,dir);
      for(let k=0;k<4;k++){
        const next=(k+1)%4;
        quadOut(m,face[next],face[k],seat[k],seat[next],dir);
        if(side>0)softenArris(m,u,v);
      }
      // Pick a sampler cell centre so the gutter shader never draws
      // a second dark joint across a dressed face.
      const tone=.575*(.5+Math.floor(19*random()));
      while(uv.length<m.count*2)uv.push(.5,tone);
    }
  }
}

export function retainingStone(ground,sections,obstacles,shelf){
  const survey=new Raycaster(new Vector3(),new Vector3(0,-1,0));

  const m=new MeshBuilder(),random=mulberry32(406257);
  const uv=[],drainage=[];
  // Keep the kerb shader's original longitudinal scale. Duplicate vertices
  // on changes of plane so bevels never smear across a retaining face.
  function strip(a,b,start,end,gutter=false){
    for(let k=0;k<a.length-1;k++){
      if(gutter&&k>0&&k<4)drainage.push(m.count);
      m.quadP(a[k],a[k+1],b[k+1],b[k]);
      const u=gutter?(k-1)/3:k/(a.length-1),v=gutter?k/3:(k+1)/(a.length-1);
      uv.push(u,start,v,start,v,end,u,end);
    }
  }
  function run({path,width,height,drain,approachEnd,bank,dressed=false,coping}){
    const half=width/2;
    let dist=0,previous;
    for(let i=1;i<path.length;i++){
      const [ax,az,au,av]=path[i-1],[bx,bz,bu,bv]=path[i];
      const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
      const count=Math.max(1,Math.round(length/1.16));
      function section(t){
        const x=ax+dx*t,z=az+dz*t,u=au+t*(bu-au),v=av+t*(bv-av);
        const level=w=>ground(x+u*w,z+v*w);
        const edge=[level(-half),level(0),level(half)];
        const grade=coping?Math.max(...edge,coping(i,t)):Math.max(...edge);
        let crest=grade+height+(random()-.5)*.029;
        if(bank&&supported(x)>0){
          survey.ray.origin.set(x-2.25*u,200,z-2.25*v);
          const surface=survey.intersectObject(shelf,false)[0].point.y;
          crest+=(Math.max(surface+.64,crest)-crest)*clamp01(supported(x)*1.5);
        }
        const foot=Math.min(...edge)-.82;
        const pt=(w,y)=>[x+u*w,y,z+v*w];
        const body=[pt(.016-half,foot),pt(.016-half,crest-.146),
          pt(half-.016,crest-.146),pt(half-.016,foot)];
        const gutter=[];
        if(drain){
          const lip=half+.46,inner=level(half),outer=level(lip);
          // Where the inner outcrop rises sharply, finish the runnel
          // inside the bank. The exposed rock drains across its own face.
          const rock=x>4&&x<118?clamp01((inner-outer-.08)/.19):0;
          const channel=Math.max(inner,outer)+.113-rock*(Math.max(inner-outer,0)+.46);
          const base=Math.min(inner,outer)-.77;
          gutter.push(pt(half-.03,base),pt(half-.03,channel),
            pt(half+.104,channel-.039),pt(half+.327,channel-.039),
            pt(lip,channel),pt(lip,base));
        }
        return {body,gutter,pt,crest,base:edge[2]-.18,x,z,u,v,along:(dist+length*t)*.5};
      }
      let a=previous??section(0);
      const sections=[{...a,s:0}];
      for(let j=1;j<=count;j++){
        const t=j===count?1:(j+.21*(random()-.5))/count,b=section(t);
        sections.push({...b,s:length*t});
        strip(a.body,b.body,a.along,b.along);
        if(drain)strip(a.gutter,b.gutter,a.along,b.along,true);
        const h=half+.012*random(),bevel=.016+.024*random(),lift=.008*random();
        // Keep the nominal face straight for sliding. Irregular lid
        // overhangs of up to 12 mm should not snag a passing shoulder.
        obstacles.push(stoneObstacle(a.pt(0,a.crest+lift),b.pt(0,b.crest+lift),
          Math.min(a.body[0][1],b.body[0][1]),half,
          i===approachEnd?'monument:asclepieion-approach':'peripatos:retaining'));
        const lid=({pt,crest},side)=>{
          const top=crest+lift;
          const cross=(w,y)=>{
            const p=pt(w,y),seam=side*.0018/length;
            p[0]+=dx*seam;p[2]+=dz*seam;
            return p;
          };
          return [cross(-h+.012,top-.164),cross(-h,top-.151),cross(-h,top-bevel),
            cross(bevel-h,top),cross(h-bevel,top),cross(h,top-bevel),
            cross(h,top-.151),cross(h-.012,top-.164)];
        };
        const start=lid(a,1),end=lid(b,-1);
        strip(start,end,a.along,b.along);
        for(const [q,p,side] of [[a,start,-1],[b,end,1]]){
          const dir=[side*dx,0,side*dz];
          quadOut(m,p[0],p[1],p[6],p[7],dir);
          quadOut(m,p[1],p[2],p[5],p[6],dir);
          quadOut(m,p[2],p[3],p[4],p[5],dir);
          if(side<0&&j===1&&i===1||side>0&&j===count&&i===path.length-1){
            quadOut(m,...q.body,dir);
            if(drain){
              const g=q.gutter;
              quadOut(m,g[0],g[2],g[3],g[5],dir);
              triOut(m,g[0],g[1],g[2],dir);
              triOut(m,g[3],g[4],g[5],dir);
            }
          }
          while(uv.length<m.count*2)uv.push(.5,q.along);
        }
        a=b;
      }
      if(dressed||(drain||bank)&&bx>3&&ax<118){
        const seed=Math.round(1497*ax+71*bz);
        dressedCourses(m,uv,sections,1,half,seed);
        if(bank)dressedCourses(m,uv,sections,-1,half,seed+73);
      }
      previous=a;
      dist+=length;
    }
  }
  for(const section of sections)run(section);
  const g=m.geometry();
  g.setAttribute('uv',new BufferAttribute(Float32Array.from(uv),2));
  const channel=new Uint8Array(m.count);
  for(const first of drainage)channel.fill(1,first,first+4);
  g.setAttribute('channel',new BufferAttribute(channel,1));
  g.deleteAttribute('aux');
  return g;
}

// Roughly metre-long blocks with a small projecting nose over each
// riser. The stone bed remains continuous underneath the recessed joints.
export function dressedTread(quad,start,end,near,far,half,lip,fall=0){
  const random=mulberry32(Math.round(start.x*17071+end.z*33013));
  const count=random()<.48?3:4,step=2*half/count;
  let edge=-half;
  for(let j=1;j<=count;j++){
    const left=edge+.002;
    edge=j===count?half:j*step-half+.19*(random()-.5);
    const right=edge-.002;
    const wear=Math.exp(-.53*(left+right)**2);
    const level=(lip ? .004 : 0)-.003*random()-.003*wear;
    const bevel=.006+.004*random()+.004*wear;
    function ring(inset,drop){
      const points=[];
      for(const [w,d] of [[left+inset,inset],[right-inset,inset],
        [right-inset,end.s-start.s-inset],[left+inset,end.s-start.s-inset]]){
        const t=d/(end.s-start.s);
        const mix=(x,y)=>x+(y-x)*t;
        const x=mix(start.x,end.x)+w*mix(start.rx,end.rx);
        const z=mix(start.z,end.z)+w*mix(start.rz,end.rz);
        points.push([[x,mix(near,far+w*fall)+level-drop,z],[(w+half)*.5,(start.s+d)*.5]]);
      }
      return points;
    }
    // A broad worn arris carries the foot over the projecting nose.
    // At 45 degrees the walker instead finds the underside of the lip.
    const top=ring(bevel+.001,0),rim=ring(.001,.51*bevel),base=ring(.001,.056);
    const face=(a,b,c,d)=>quad(a[0],b[0],c[0],d[0],a[1],b[1],c[1],d[1]);
    face(...top);
    for(let i=0;i<4;i++){
      const k=(i+1)%4;
      face(top[k],top[i],rim[i],rim[k]);
      face(rim[k],rim[i],base[i],base[k]);
    }
    if(lip)face(base[3],base[2],base[1],base[0]);
  }
}

// Narrow both shoulders between the upper shrine and the Odeion.
// Leave the central tread unchanged through the pinch point.
export function shelfOffset(x,span){
  const taper=Math.max(0,Math.min(1,(x-180)/12,(211-x)/9));
  return span-Math.sign(span)*taper*.45*Math.max(0,Math.abs(span)-.72);
}

// The upper Peripatos crosses the fall line at the foot of a steep
// limestone outcrop. Keep a usable central tread between the rising rock
// and the shoulder returning into the lower bank. The gravel beside the
// descending stairs follows the hill without banking.
export function shelfPath(ground,points,width,upper,verge=false){
  const path=mitres(points,0),stations=[];
  let distance=0;
  for(let i=1;i<path.length;i++){
    const [ax,az,au,av]=path[i-1],[bx,bz,bu,bv]=path[i];
    const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
    const count=Math.ceil(length/.72);
    for(let j=(i===1?0:1);j<=count;j++){
      const t=j/count,x=ax+t*dx,z=az+t*dz,u=au+t*(bu-au),v=av+t*(bv-av);
      const edge=w=>ground(x+w*u,z+w*v);
      const floor=w=>Math.max(edge(w),heightAt(x+w*u,z+w*v));
      const base=upper?Math.max(floor(-.56)-.035,floor(0),floor(.56)+.035):0;
      stations.push({x,z,u,v,edge,level:base+.096,distance:distance+t*length});
    }
    distance+=length;
  }
  // Ease the sharpest changes where the route crosses a sculpted triangle.
  // This only adds fill, so a crest cannot break through the gravel.
  if(upper)for(const seq of [stations,[...stations].reverse()]){
    let prev;
    for(const a of seq){
      if(prev)a.level=Math.max(a.level,prev.level-.32*Math.abs(a.distance-prev.distance));
      prev=a;
    }
  }
  const pos=[],uv=[],indices=[];
  const hWidth=width*.5;
  const widths=upper?[-3.38,-2.6,-1.5,-.77,-.53,0,.53,.96,1.82,2.6,3.38]:
    [-hWidth-.56,...Array.from({length:9},(_,j)=>hWidth*(j/4-1)),hWidth+.56];
  const n=widths.length;
  for(const [i,{x,z,u,v,edge,level,distance:d}] of stations.entries()){
    for(const [j,span] of widths.entries()){
      const carry=upper?supported(x):0;
      let w=upper?shelfOffset(x,span):span;
      if(j>=n-2)w-=carry*(j===n-2 ? .38 : 1.03);
      const skirt=j===0||j===n-1;
      const h=edge(w),fill=level-.067*w;
      const weight=Math.max(span>0?carry:0,clamp01((2.6-Math.abs(span))/1.64));
      let y=upper?h+.073+weight*Math.max(0,fill-h-.073):Math.max(h,heightAt(x+w*u,z+w*v))+.058;
      // The walker follows the finer survey, so the gravel covers that too.
      if(upper&&!carry&&j>2&&j<n-2)y=Math.max(y,heightAt(x+w*u,z+w*v)+.02);
      if(skirt)y=h-(verge ? .04 : .63);
      // End the gravel in the rock, instead of draping it up the escarpment.
      if(upper&&w<-.67)y=Math.min(y,fill+.012);
      // Break up and sink the blunt end of a trail where it fades
      // into open ground beyond the last riser.
      if(!upper){
        const tail=distance-d;
        y-=Math.max(0,1-tail/(1.7+.42*Math.cos(3.7*span+x)))*(.097+.024*Math.sin(7.1*span+z));
      }
      if(i===0||i===stations.length-1)y=Math.min(y,h-.22);
      // The transparent earth feather must follow the exact shelf triangles.
      // Sampling the raw DEM here can suspend it metres over the cliff.
      const band=Math.min(j,n-1-j);
      if(verge)y+=.009;
      pos.push(x+w*u,y,z+w*v);
      const fade=band===0?1:band===1 ? .32 : 0;
      uv.push(verge?fade:.5+span/(2*widths[n-1]),d*.1);
      if(!i||!j||(verge&&j>2&&j<n-2))continue;
      const k=i*n+j;
      indices.push(k-n-1,k-n,k-1,k-n,k,k-1);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(Float32Array.from(pos),3));
  g.setAttribute('uv',new BufferAttribute(Float32Array.from(uv),2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return verge?g.toNonIndexed():g;
}
