// Composite of SMK KAS255 and KAS2918. Positions are local metres,
// with the feet of the cast set on top of the gold-edged plinth.
import { BufferGeometry, BufferAttribute } from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {pandoraRelief} from './pandora.js';
import {ivoryGorgoneion} from './athena-relief.js';
import {athenaRoundel} from './athena-roundel.js';
import {athenaSpear,athenaHelmetCrests,athenaSleeveCuffs,athenaEyes} from './athena-regalia.js';
import {refineIvory,shoulderLocks} from './athena-hair.js';
import {fitVictory,victorySeat} from './athena-victory.js';
import {lowerLeftArm} from './athena-pose.js';
import {headPieces,headReady,loadHead,withoutHead} from './athena-head.js';
import {sanctuary,plinthTop,pandoraPosition} from './naos.js';
export const castPosition=[0,plinthTop,sanctuary.centre];

// The Giustiniani cast has a diagonal sweep across the legs. Let some
// of the gold folds fall straighter over the supporting right leg, with
// a lower return over the ankle. The Varvakeion copy informs the stance,
// not an exact pattern for the lost drapery (Newton, JHS 2, 1881).
function settleDrapery(pos,finish){
  const ease=q=>q<=0?0:q>=1?1:q*q*(3-2*q);
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2];
    if(y<=.70||y>=5.85||x<=-1||x>=.78||z<=-.14)continue;
    const w=ease(1-2*finish[2*(i/3)])*ease((x+1)/.43)*ease((.78-x)/.54)*ease((z+.14)/.55)*
      ease((y-.70)/.79)*ease((5.85-y)/1.48);
    pos[i]-=.151*(y-2.82)*w;
    pos[i+1]-=.15*w*ease((3.4-y)/1.8);
    const fold=pos[i]+.045*Math.sin(1.64*y)+.03*y;
    pos[i+2]+=.024*w*Math.sin(13.5*fold+.39*Math.sin(10*fold));
  }
}

// Retain the scan's exact topology through the drapery pass. Only the
// subsequent release of the left hand cuts and closes existing faces.
export function drapedCast(bytes){
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(data.byteLength<12||data.getUint32(0)!==0x4b323535)throw Error('Missing Pallas cast');
  const n=data.getUint32(4,true),faces=data.getUint32(8,true);
  if(!n||n>65535||!faces||12+8*n+6*faces!==bytes.length)throw Error('Invalid cast size');
  const pos=new Float32Array(n*3),finish=new Float32Array(n*2);
  let offset=12;
  for(let i=0;i<n;i++,offset+=8){
    for(let a=0;a<3;a++)pos[3*i+a]=data.getInt16(offset+2*a,true)/3000;
    finish[2*i]=data.getUint8(offset+6)/255;
    finish[2*i+1]=data.getUint8(offset+7)/255;
  }
  const indices=new Uint16Array(bytes.buffer.slice(bytes.byteOffset+offset,bytes.byteOffset+bytes.length));
  if(indices.some(i=>i>=n))throw Error('Invalid cast index');
  settleDrapery(pos,finish);
  return {position:pos,finish,index:indices};
}

export function readCast(bytes){
  const released=lowerLeftArm(drapedCast(bytes));
  const posed=fitVictory(released);
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(posed.position,3));
  geometry.setAttribute('finish',new BufferAttribute(posed.finish,2));
  geometry.setIndex(new BufferAttribute(posed.index,1));
  geometry.computeVertexNormals();
  refineIvory(geometry);
  const ivory=ivoryGorgoneion(geometry);
  const pieces=[geometry];
  if(ivory)pieces.push(ivory);
  if(posed!==released)pieces.push(victorySeat());
  return pieces.length>1?mergeGeometries(pieces):geometry;
}

export async function loadCast(){
  try{
    const [response]=await Promise.all([fetch(new URL('../data/parthenon-cast.bin',import.meta.url)),loadHead()]);
    if(!response.ok)throw Error('HTTP '+response.status);
    return readCast(new Uint8Array(await response.arrayBuffer()));
  }catch(error){
    console.warn('Using the simplified Parthenon statue',error);
    return null;
  }
}

// The pedestal figures share the finish and culling of the main sculpture.
// Merge in cast-local coordinates so both the doorway reflection and the
// visibility of the lit and unlit surfaces remain continuous at the dais.
// Cleanly excise the Giustiniani scan's legacy forward-displaced upper-forearm
// triangles (66 vertices with finish.x > 0.05 and y > 5.14 on +X) inside
// templeCast() ONLY (leaving readCast() and all hand/fingertip vertices y <= 5.14
// 100% untouched!). Patches the two resulting closed boundary loops:
//   - Mantle opening (26 gold vertices around (1.50, 6.08, 0.71)) with a smooth
//     4-ring draped gold peplos fold cap matching adjacent AO.
//   - Wrist opening (20 ivory vertices around (2.30, 5.07, 0.72)) with an ivory
//     cap enclosed invisibly inside the new anatomical forearm & wrist bangle.
function exciseLegacyLeftForearm(cast){
  const p=cast.attributes.position,f=cast.attributes.finish,idx=cast.index.array;
  const highArm=new Set();
  for(let i=0;i<p.count;i++){
    if(p.getX(i)>1.2&&p.getY(i)>5.14&&p.getY(i)<6.6&&f.getX(i)>0.05)highArm.add(i);
  }
  if(!highArm.size)return {baseCast:cast,patchGeo:null};

  const kept=[];
  const open=new Map();
  const addEdge=(a,b)=>{
    const rev=open.get(b);
    if(rev?.includes(a)){
      rev.splice(rev.indexOf(a),1);
      if(!rev.length)open.delete(b);
      return;
    }
    if(!open.has(a))open.set(a,[]);
    open.get(a).push(b);
  };
  for(let t=0;t<idx.length;t+=3){
    const a=idx[t],b=idx[t+1],c=idx[t+2];
    if(highArm.has(a)||highArm.has(b)||highArm.has(c)){
      if(!highArm.has(a)&&!highArm.has(b))addEdge(a,b);
      if(!highArm.has(b)&&!highArm.has(c))addEdge(b,c);
      if(!highArm.has(c)&&!highArm.has(a))addEdge(c,a);
    }else{
      kept.push(a,b,c);
    }
  }

  const baseCast=cast.clone();
  const bp=baseCast.attributes.position.clone();
  const bf=baseCast.attributes.finish.clone();
  baseCast.setAttribute('position',bp);
  baseCast.setAttribute('finish',bf);
  baseCast.setIndex(kept);

  // Smoothly flatten the Giustiniani scan's protruding golden cuff-bell rim around Loop 0
  // (including the leftmost lip at x=1.19, z=0.942) back onto the natural vertical peplos
  // drapery plane with sharp vertical Phidian folds!
  const ease=q=>q<=0?0:q>=1?1:q*q*(3-2*q);
  const zClean=x=>0.48+0.34*Math.exp(-Math.pow(Math.max(0,x-1.08)/0.21,1.5));
  const foldWave=(x,y)=>{
    const ph=38*(x-1.46-0.11*(y-6.08));
    // Crisp high-frequency Phidian drapery ridges + sharp V-troughs matching adjacent folds
    const s1=Math.sin(ph),s2=Math.sin(ph*1.75+1.15);
    return 0.62*s1+0.26*s2-0.18*Math.abs(Math.sin(ph*0.5));
  };
  let flattened=false;
  for(let i=0;i<bp.count;i++){
    if(highArm.has(i)||bf.getX(i)>0.05)continue;
    const x=bp.getX(i),y=bp.getY(i),z=bp.getZ(i);
    if(x<=1.04||x>=1.94||y<=5.54||y>=6.60||z<=0.42)continue;
    const wx=ease((x-1.04)/0.13)*ease((1.94-x)/0.16);
    const wy=ease((y-5.54)/0.24)*ease((6.60-y)/0.24);
    const w=wx*wy;
    if(w<=0)continue;
    const fVal=foldWave(x,y);
    const zTarget=zClean(x)+0.028*fVal;
    if(z>zTarget){
      bp.setXYZ(i,x,y,z*(1-w)+zTarget*w);
      bf.setY(i,Math.max(0.22,Math.min(0.95,bf.getY(i)*(1-0.75*w)+(0.58+0.32*fVal)*0.75*w)));
      flattened=true;
    }
  }
  if(flattened)baseCast.computeVertexNormals();

  // Trace closed boundary loops and build smooth draped gold / ivory caps
  const loops=[];
  while(open.size){
    const start=open.keys().next().value,loop=[];
    let a=start,guard=0;
    do{
      const next=open.get(a);
      if(!next)break;
      loop.push(a);
      const b=next.pop();
      if(!next.length)open.delete(a);
      a=b;
    }while(a!==start&&++guard<500);
    if(loop.length>=3)loops.push(loop);
  }

  const pos=[],nrm=[],fin=[],tri=[];
  const castNrm=baseCast.attributes.normal;
  // Target ring inside the golden wrist bangle matching armCurve(0.83) in athena-regalia.js
  const wristTarget={x:2.248,y:5.245,z:0.645,rx:0.152,rz:0.152};
  for(const lp of loops){
    const m=lp.length;
    let cx=0,cy=0,cz=0,siv=0,sao=0;
    for(const v of lp){
      cx+=bp.getX(v);cy+=bp.getY(v);cz+=bp.getZ(v);
      siv+=bf.getX(v);sao+=bf.getY(v);
    }
    cx/=m;cy/=m;cz/=m;siv/=m;sao/=m;
    const isGold=siv<0.5;

    if(isGold){
      // High-resolution 4x subdivided Coons-patch quad grid (28x24) bridging all 26 flattened
      // Loop 0 boundary vertices with zero center pole, zero cuff-bell bulge, and crisp carved
      // vertical Phidian drapery folds continuing seamlessly from upper to lower mantle!
      let startIdx=0,bestScore=-Infinity;
      for(let i=0;i<m;i++){
        const v=lp[i];
        const sc=bp.getY(v)-0.55*bp.getX(v);
        if(sc>bestScore){bestScore=sc;startIdx=i;}
      }
      const rot=i=>lp[(startIdx+i)%m];
      const nu=Math.floor(m/4)+1; // 7 coarse edges along Top & Bottom (when m=26)
      const nv=Math.floor((m-2*nu)/2); // 6 coarse edges along Left & Right (when m=26)
      if(2*(nu+nv)===m){
        const pt=v=>[bp.getX(v),bp.getY(v),bp.getZ(v),bf.getY(v)];
        const leftV=j=>rot(j);
        const botV=i=>rot(nv+i);
        const rightV=j=>rot(2*nv+nu-j);
        const topV=i=>rot((m-i)%m);

        // Piece-wise linear sampler along each of the 4 boundary polylines so subdivided
        // perimeter edges lie strictly on the exact Loop 0 edges (zero gaps, zero T-cracks!)
        const sampleEdge=(vFn,nSeg,u)=>{
          const fIdx=u*nSeg;
          const i0=Math.min(nSeg-1,Math.floor(fIdx));
          const a=fIdx-i0;
          const p0=pt(vFn(i0)),p1=pt(vFn(i0+1));
          return [
            p0[0]*(1-a)+p1[0]*a,
            p0[1]*(1-a)+p1[1]*a,
            p0[2]*(1-a)+p1[2]*a,
            p0[3]*(1-a)+p1[3]*a,
          ];
        };

        const sub=4;
        const NU=nu*sub,NV=nv*sub;
        const c00=pt(topV(0)),c10=pt(topV(nu)),c01=pt(botV(0)),c11=pt(botV(nu));
        const grid=[];
        for(let j=0;j<=NV;j++){
          const row=[];
          const t=j/NV;
          const L=sampleEdge(leftV,nv,t),R=sampleEdge(rightV,nv,t);
          for(let i=0;i<=NU;i++){
            const s=i/NU;
            if(j===0){row.push(sampleEdge(topV,nu,s));continue;}
            if(j===NV){row.push(sampleEdge(botV,nu,s));continue;}
            if(i===0){row.push(L);continue;}
            if(i===NU){row.push(R);continue;}
            const T=sampleEdge(topV,nu,s),B=sampleEdge(botV,nu,s);
            const cell=[0,0,0,0];
            for(let k=0;k<4;k++){
              const linV=T[k]*(1-t)+B[k]*t;
              const linU=L[k]*(1-s)+R[k]*s;
              const bilin=c00[k]*(1-s)*(1-t)+c10[k]*s*(1-t)+c01[k]*(1-s)*t+c11[k]*s*t;
              cell[k]=linV+linU-bilin;
            }
            // Pull interior cleanly onto the natural vertical peplos plane + crisp carved vertical folds!
            const env=Math.sin(s*Math.PI)*Math.sin(t*Math.PI);
            const fVal=foldWave(cell[0],cell[1]);
            const zTarget=zClean(cell[0])+0.032*fVal;
            cell[2]=cell[2]*(1-env)+zTarget*env;
            cell[3]=Math.max(0.20,Math.min(0.95,cell[3]*(1-0.75*env)+(0.58+0.34*fVal)*0.75*env));
            row.push(cell);
          }
          grid.push(row);
        }

        const base=pos.length/3;
        const gIdx=(i,j)=>base+j*(NU+1)+i;
        for(let j=0;j<=NV;j++){
          for(let i=0;i<=NU;i++){
            const c=grid[j][i];
            pos.push(c[0],c[1],c[2]);
            fin.push(0,c[3]);
            const il=Math.max(0,i-1),ir=Math.min(NU,i+1),ju=Math.max(0,j-1),jd=Math.min(NV,j+1);
            const l=grid[j][il],r=grid[j][ir],u=grid[ju][i],d=grid[jd][i];
            const duX=r[0]-l[0],duY=r[1]-l[1],duZ=r[2]-l[2];
            const dvX=d[0]-u[0],dvY=d[1]-u[1],dvZ=d[2]-u[2];
            let nx=dvY*duZ-dvZ*duY,ny=dvZ*duX-dvX*duZ,nz=dvX*duY-dvY*duX;
            const nl=Math.hypot(nx,ny,nz)||1;
            nrm.push(nx/nl,ny/nl,nz/nl);
          }
        }
        for(let j=0;j<NV;j++){
          for(let i=0;i<NU;i++){
            const a=gIdx(i,j),b=gIdx(i,j+1),c=gIdx(i+1,j+1),d=gIdx(i+1,j);
            tri.push(a,b,c);
            tri.push(a,c,d);
          }
        }
      }else{
        const base=pos.length/3;
        for(let i=0;i<m;i++){
          const v=lp[i];
          pos.push(bp.getX(v),bp.getY(v),bp.getZ(v));
          nrm.push(castNrm.getX(v),castNrm.getY(v),castNrm.getZ(v));
          fin.push(0,bf.getY(v));
        }
        const ctrIdx=pos.length/3;
        pos.push(cx,cy,cz);
        nrm.push(0.55,0.12,0.82);
        fin.push(0,sao);
        for(let i=0;i<m;i++)tri.push(base+i,base+(i+1)%m,ctrIdx);
      }
    }else{
      // Smooth 5-ring anatomical wrist-neck loft from exact Loop 1 hand-rim vertices
      // upward into the golden wrist bangle so hand -> wrist -> forearm is 100% seamless!
      const rings=6;
      const base=pos.length/3;
      // Tangent axis of the wrist entering the bangle (from hand center up to wristTarget)
      const dx=wristTarget.x-cx,dy=wristTarget.y-cy,dz=wristTarget.z-cz;
      const dl=Math.hypot(dx,dy,dz)||1;
      const tx=dx/dl,ty=dy/dl,tz=dz/dl;
      // Local orthonormal basis (uAxis ~ +X, vAxis ~ +Z) perpendicular to wrist axis
      let fx=0-tz*tx,fy=0-tz*ty,fz=1-tz*tz;
      const fl=Math.hypot(fx,fy,fz)||1;
      fx/=fl;fy/=fl;fz/=fl;
      const ux=ty*fz-tz*fy,uy=tz*fx-tx*fz,uz=tx*fy-ty*fx;

      // Precompute each rim vertex's radial angle in the wrist plane
      const rimTarget=lp.map(v=>{
        const rx=p.getX(v)-cx,ry=p.getY(v)-cy,rz=p.getZ(v)-cz;
        const pu=rx*ux+ry*uy+rz*uz,pf=rx*fx+ry*fy+rz*fz;
        const rl=Math.hypot(pu,pf)||1;
        const cu=pu/rl,cf=pf/rl;
        return {
          tx:wristTarget.x+ux*cu*wristTarget.rx+fx*cf*wristTarget.rz,
          ty:wristTarget.y+uy*cu*wristTarget.rx+fy*cf*wristTarget.rz,
          tz:wristTarget.z+uz*cu*wristTarget.rx+fz*cf*wristTarget.rz,
          nx:ux*cu+fx*cf,ny:uy*cu+fy*cf,nz:uz*cu+fz*cf,
        };
      });

      for(let r=0;r<rings;r++){
        const t=r/(rings-1);
        const s=t*t*(3-2*t); // smoothstep for tangent continuity at both ends
        for(let i=0;i<m;i++){
          const v=lp[i],rt=rimTarget[i];
          const x=p.getX(v)*(1-s)+rt.tx*s;
          const y=p.getY(v)*(1-s)+rt.ty*s;
          const z=p.getZ(v)*(1-s)+rt.tz*s;
          // Blend vertex normal from exact cast normal at s=0 to smooth cylindrical wrist normal at s=1
          let nx=castNrm.getX(v)*(1-s)+rt.nx*s;
          let ny=castNrm.getY(v)*(1-s)+rt.ny*s;
          let nz=castNrm.getZ(v)*(1-s)+rt.nz*s;
          const nl=Math.hypot(nx,ny,nz)||1;
          pos.push(x,y,z);
          nrm.push(nx/nl,ny/nl,nz/nl);
          const ao=f.getY(v)*(1-s)+0.86*s;
          fin.push(1,ao);
        }
      }
      // Close the top ring invisibly inside the golden wrist bangle
      const ctrIdx=pos.length/3;
      pos.push(wristTarget.x,wristTarget.y,wristTarget.z);
      nrm.push(tx,ty,tz);
      fin.push(1,0.75);

      for(let r=0;r<rings-1;r++){
        const r0=base+r*m,r1=base+(r+1)*m;
        for(let i=0;i<m;i++){
          const j=(i+1)%m;
          // Loop 1 winds CCW when viewed from +Y, so (r0+i, r0+j, r1+j) faces outward!
          tri.push(r0+i,r0+j,r1+j);
          tri.push(r0+i,r1+j,r1+i);
        }
      }
      const last=base+(rings-1)*m;
      for(let i=0;i<m;i++){
        const j=(i+1)%m;
        tri.push(last+i,last+j,ctrIdx);
      }
    }
  }

  let patchGeo=null;
  if(tri.length){
    patchGeo=new BufferGeometry();
    patchGeo.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));
    patchGeo.setAttribute('normal',new BufferAttribute(new Float32Array(nrm),3));
    patchGeo.setAttribute('finish',new BufferAttribute(new Float32Array(fin),2));
    patchGeo.setIndex(tri);
  }
  return {baseCast,patchGeo};
}

export function templeCast(cast,figures){
  if(!cast || !figures)return cast;
  const {baseCast,patchGeo}=exciseLegacyLeftForearm(cast);
  const pieces=pandoraRelief(figures);
  const shift=pandoraPosition.map((a,k)=>a-castPosition[k]);
  for(const [key,part] of Object.entries(pieces)){
    part.translate(...shift);
    const pos=part.attributes.position;
    const finish=new Float32Array(pos.count*2);
    for(let i=0;i<pos.count;i++){
      finish[i*2]=key==='ivory'?1:0;
      finish[i*2+1]=.62+.36*Math.min(1,Math.max(0,(pos.getZ(i)-shift[2])/.094));
    }
    part.setAttribute('finish',new BufferAttribute(finish,2));
  }
  // With her own head loaded the scan's head goes; without it (tests, a lost file) the older dress stays.
  const crowned=headReady(),body=crowned?withoutHead(baseCast):baseCast;
  const parts=[
    body,
    ...(patchGeo?[patchGeo]:[]),
    athenaRoundel(cast,figures),
    pieces.gold,
    pieces.ivory,
    athenaSpear(),
    athenaSleeveCuffs(),
    ...(crowned?headPieces(body):[shoulderLocks(),athenaHelmetCrests(),athenaEyes()]),
  ];
  const statue=mergeGeometries(parts);
  // Rows closing on a pole can emit two corners at the same point.
  // Drop only exact coincidences, after all normals and finishes are set.
  const index=statue.index.array,p=statue.attributes.position.array;
  const same=(a,b)=>p[3*a]===p[3*b]&&p[3*a+1]===p[3*b+1]&&p[3*a+2]===p[3*b+2];
  let end=body.index.count;
  for(let i=end;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    if(same(a,b)||same(b,c)||same(c,a))continue;
    index[end++]=a;
    index[end++]=b;
    index[end++]=c;
  }
  if(end<index.length)statue.setIndex(new BufferAttribute(index.subarray(0,end),1));
  return statue;
}
