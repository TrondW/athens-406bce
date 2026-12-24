// Ground along the inner foot of the Acropolis wall. The grid of the terrain has cells of 4.7 m, wider than the wall
// is thick, so between the last point under the masonry and the next one inside the drawn ground sagged into a ditch
// up to three metres deep, while the visitor walked over it on the true level. A narrow band of finer cells closes it.
import {BufferAttribute} from 'three';
import {circuitFace} from '../data/summit-survey.js';
import {mitres} from '../city/peripatos-route.js';
import {slopeSurface} from '../city/peripatos-stone.js';
import {heightAt} from './athens_heightfield.js';

const rows=[2.7,4.4,6.2,8.6],pitch=1.6;   // metres inside the outer face; the wall is 3 m thick

/** Quads of the band: [[x,y,z] x 4]. drawn(x,z): the ground as the coarse grid shows it. */
export function rimBand(drawn,ground=heightAt){
  const lines=rows.map(d=>mitres(circuitFace,d)),quads=[];
  for(let r=0;r<circuitFace.length-1;r++){
    const a=lines.map(l=>l[r]),b=lines.map(l=>l[r+1]),n=Math.max(2,Math.round(Math.hypot(b[0][0]-a[0][0],b[0][1]-a[0][1])/pitch));
    const at=(i,j)=>{
      const t=i/n,x=a[j][0]+(b[j][0]-a[j][0])*t,z=a[j][1]+(b[j][1]-a[j][1])*t;
      // The first row lies in the wall and takes the level in front of it.
      const u=a[1][0]+(b[1][0]-a[1][0])*t,v=a[1][1]+(b[1][1]-a[1][1])*t,y=j?ground(x,z):ground(u,v),old=drawn(x,z);
      return {p:[x,j===rows.length-1?Math.min(y,old)-.05:y+.015,z],sag:y-old};
    };
    const net=Array.from({length:n+1},(_,i)=>rows.map((_,j)=>at(i,j)));
    for(let i=0;i<n;i++){
      const near=net.slice(Math.max(0,i-1),i+3).flat();
      if(!near.some(q=>q.sag>.10))continue;
      for(let j=0;j<rows.length-1;j++)quads.push([net[i][j],net[i+1][j],net[i+1][j+1],net[i][j+1]].map(q=>q.p));
    }
  }
  return quads;
}

export function layRim(geo,half=1200){
  const quads=rimBand(slopeSurface()),first=geo.attributes.position.count,n=4*quads.length;if(!n)return geo;
  const position=new Float32Array(3*n),normal=new Float32Array(3*n),uv=new Float32Array(2*n),index=Array.from(geo.index.array);
  for(const [q,quad] of quads.entries()){
    for(const [i,p] of quad.entries()){
      const k=4*q+i,[x,,z]=p,e=.8,dx=(heightAt(x+e,z)-heightAt(x-e,z))/(2*e),dz=(heightAt(x,z+e)-heightAt(x,z-e))/(2*e);
      // Under the wall the ground breaks off; its light is that of the level court.
      const flat=i===0||i===1||Math.hypot(dx,dz)>.8,l=flat?1:Math.hypot(dx,1,dz);
      position.set(p,3*k);normal.set(flat?[0,1,0]:[-dx/l,1/l,-dz/l],3*k);uv.set([(x+half)/(2*half),(z+half)/(2*half)],2*k);
    }
    const [a,b,c]=quad,up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0,k=first+4*q;
    index.push(...(up?[k,k+1,k+3,k+3,k+1,k+2]:[k,k+3,k+1,k+1,k+3,k+2]));
  }
  const more={position,normal,uv};
  for(const [name,old] of Object.entries(geo.attributes)){
    const array=new old.array.constructor(old.array.length+n*old.itemSize);
    array.set(old.array);if(more[name])array.set(more[name],old.array.length);
    const next=new BufferAttribute(array,old.itemSize);if(old.corePatch)next.corePatch=old.corePatch;if(old.southLaid)next.southLaid=true;
    geo.setAttribute(name,next);
  }
  geo.setIndex(index);
  geo.userData.refinedTerrainVertices=(geo.userData.refinedTerrainVertices??0)+n;
  return geo;
}
