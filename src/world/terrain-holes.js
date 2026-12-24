import {BufferAttribute} from 'three';

// Take convex pieces out of an indexed heightfield without moving its surface.
// Triangles that touch a piece are cut along its sides and the outer parts kept.
// Each kept triangle fills a group of six indices, as terrainTiles expects.
export function cutTerrain(geo,pieces){
  if(!pieces.length)return geo;
  const names=Object.keys(geo.attributes),source=geo.index.array,first=geo.attributes.position.count;
  const extra=Object.fromEntries(names.map(n=>[n,[]]));
  let index=new Uint32Array(source.length+6e4),used=0;
  const six=new Uint32Array(6),put=(a,b,c,d,e,f)=>{
    if(used+6>index.length){const more=new Uint32Array(index.length*2);more.set(index);index=more}
    index[used++]=a;index[used++]=b;index[used++]=c;index[used++]=d;index[used++]=e;index[used++]=f;
  };
  const sizes=Object.fromEntries(names.map(n=>[n,geo.attributes[n].itemSize]));
  const lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
  for(const p of pieces.flat())for(const k of [0,1]){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}
  const wind=pieces.map(p=>{
    const area=p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-u*z},0);
    return area>0?p:p.toReversed();
  });
  const pos=geo.attributes.position;
  const read=i=>names.map(n=>Array.from({length:sizes[n]},(_,k)=>geo.attributes[n].getComponent(i,k)));
  const at=names.indexOf('position'),X=v=>v[at][0],Z=v=>v[at][2];
  const mix=(a,b,t)=>a.map((c,i)=>c.map((v,k)=>v+(b[i][k]-v)*t));
  let added=0,touched=0;
  const emit=poly=>{
    for(let i=1;i<poly.length-1;i++){
      const t=[poly[0],poly[i],poly[i+1]];
      if(Math.abs((X(t[1])-X(t[0]))*(Z(t[2])-Z(t[0]))-(X(t[2])-X(t[0]))*(Z(t[1])-Z(t[0])))<1e-7)continue;
      const k=first+added;added+=3;
      for(const v of t)v.forEach((c,n)=>extra[names[n]].push(...c));
      put(k,k+1,k+2,k,k,k+2);
    }
  };
  // Split off what lies outside each side in turn. The rest is inside.
  const subtract=(poly,piece)=>{
    const out=[];let rest=poly;
    for(let i=0;i<piece.length&&rest.length>2;i++){
      const [a,c]=[piece[i],piece[(i+1)%piece.length]],d=v=>(c[0]-a[0])*(Z(v)-a[1])-(c[1]-a[1])*(X(v)-a[0]);
      const inner=[],outer=[];
      for(let j=0;j<rest.length;j++){
        const p=rest[j],q=rest[(j+1)%rest.length],u=d(p),v=d(q);
        (u>=0?inner:outer).push(p);
        if(u>=0!==v>=0){const m=mix(p,q,u/(u-v));inner.push(m);outer.push(m)}
      }
      if(outer.length>2)out.push(outer);
      rest=inner;
    }
    return rest.length>2?out:[poly];
  };
  // The sides of every piece as numbers: six corners against each, for each of a million triangles.
  const sides=wind.map(p=>{const o=new Float64Array(4*p.length);p.forEach(([x,z],k)=>{const c=p[(k+1)%p.length];o.set([x,z,c[0]-x,c[1]-z],4*k)});return o});
  // A plain table is read directly: getX is a call, and there are six for each pair.
  const plain=pos.isBufferAttribute&&!pos.normalized&&pos.itemSize===3?pos.array:null;
  const PX=new Float64Array(6),PZ=new Float64Array(6);
  const beyond=side=>{
    for(let k=0;k<side.length;k+=4){
      let v=0;for(;v<6;v++)if(!(side[k+2]*(PZ[v]-side[k+1])-side[k+3]*(PX[v]-side[k])<=0))break;
      if(v===6)return true;
    }
    return false;
  };
  for(let i=0;i<source.length;i+=6){
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(let v=0;v<6;v++){const k=six[v]=source[i+v],x=PX[v]=plain?plain[3*k]:pos.getX(k),z=PZ[v]=plain?plain[3*k+2]:pos.getZ(k);if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
    // Whole pairs beyond one side of every piece keep their shared vertices.
    if(x1<lo[0]||x0>hi[0]||z1<lo[1]||z0>hi[1]||sides.every(beyond)){put(six[0],six[1],six[2],six[3],six[4],six[5]);continue}
    touched++;
    for(const tri of [six.slice(0,3),six.slice(3)]){
      let polys=[Array.from(tri,read)];
      for(const piece of wind)polys=polys.flatMap(p=>subtract(p,piece));
      polys.forEach(emit);
    }
  }
  for(const n of names){
    const old=geo.attributes[n].array,array=new old.constructor(old.length+extra[n].length);
    array.set(old);array.set(extra[n],old.length);
    const next=new BufferAttribute(array,sizes[n]);
    if(geo.attributes[n].corePatch)next.corePatch=geo.attributes[n].corePatch;
    geo.setAttribute(n,next);
  }
  const many=first+added>65535;geo.setIndex(new BufferAttribute(many?index.slice(0,used):Uint16Array.from(index.subarray(0,used)),1));
  geo.userData.refinedTerrainVertices=(geo.userData.refinedTerrainVertices??0)+added;
  geo.userData.cutQuads=touched;
  return geo;
}
