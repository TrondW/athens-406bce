// Curved sheets in a portrait or market display. Keep every pleat across
// the sheet and join rows along it only where the intervening vertices
// are within a few mm of the new edge. Both versions share positions,
// normals, pigment and animation data, including the instance attributes.
import {BufferAttribute,BufferGeometry} from 'three/webgpu';

const tiers=new WeakMap();

export function sheetTier(g,sheets,tolerance=.004){
  tiers.set(g.index,{sheets,tolerance});
}

// Each strand is an independent strip. The scalp before it and woven band
// after it use different topology and stay at their original resolution.
export function strandTier(g,start=0,endVertex=g.attributes.position.count){
  const index=g.index.array,uv=g.attributes.uv,sheets=[];
  for(let i=start;i<index.length&&index[i]<endVertex;){
    const first=index[i],stride=index[i+1]-first;
    if((stride!==2&&stride!==4)||uv.getY(first)!==0)return;
    let rows=1;
    while(rows<=8&&uv.getY(first+stride*rows)!==1)rows++;
    const next=i+6*(stride-1)*rows;
    if(rows>8||index[next-1]!==first+stride*(rows+1)-1||index[next-1]>=endVertex)return;
    sheets.push({start:i,cols:stride-1,rows,flip:true});
    i=next;
  }
  if(sheets.length)sheetTier(g,sheets);
}

// The six-sided tubes exported by weave.py run around the basket or
// rise between its rims. Preserve each closed tube's last-to-first join.
// An unrecognised revision of the asset still draws in full.
export function wickerTier(g){
  const index=g.index.array,sheets=[];
  if(index.length%36)return;
  let start=0;
  for(let i=0;i<index.length;i+=36){
    const from=index[i],to=index[i+1],base=index[start];
    if(from!==base+(i-start)/6||(to!==from+6&&to!==base))return;
    for(let j=0;j<6;j++){
      const k=i+j*6,next=(j+1)%6;
      if(index[k]!==from+j||index[k+1]!==to+j||index[k+2]!==to+next||
         index[k+3]!==from+j||index[k+4]!==to+next||index[k+5]!==from+next)return;
    }
    if(to===base||index[i+36]!==to){
      const rows=(i-start)/36+(to===base?0:1);
      if(rows>1)sheets.push({start,cols:6,rows,wrap:true,woven:true});
      start=i+36;
    }
  }
  if(sheets.length)sheetTier(g,sheets,.0019);
}

function compact(g,{sheets,tolerance}){
  const index=g.index.array,p=g.attributes.position.array,c=g.attributes.color?.array;
  const out=new index.constructor(index.length);
  let cursor=0,count=0;
  function copyTo(start){
    for(;cursor<start;cursor++)out[count++]=index[cursor];
  }
  // Also protect narrow embroidered stripes at the cuffs and hem.
  function fits(a,stride,span,dye,woven){
    const limit=tolerance*tolerance;
    for(let r=1;r<span;r++){
      const t=r/span;
      for(let j=a*3;j<(a+stride)*3;j+=3){
        const m=j+r*stride*3,b=j+span*stride*3;
        if(dye&&(c[j+2]!==c[m+2]||c[j+2]!==c[b+2]))return false;
        const dx=p[b]-p[j],dy=p[b+1]-p[j+1],dz=p[b+2]-p[j+2];
        const mx=p[m]-p[j],my=p[m+1]-p[j+1],mz=p[m+2]-p[j+2];
        // Twisting reeds put the intermediate ring at a different distance
        // along each side of the ribbon. Measure to its actual replacement
        // edge while retaining the regular parameterisation of fabrics.
        const u=woven?(mx*dx+my*dy+mz*dz)/(dx*dx+dy*dy+dz*dz):t;
        if(!(u>0&&u<1))return false;
        const x=mx-dx*u,y=my-dy*u,z=mz-dz*u;
        if(x*x+y*y+z*z>limit)return false;
      }
    }
    return true;
  }
  for(const {start,cols,rows,flip,dye,wrap,woven} of sheets){
    copyTo(start);
    const stride=wrap?cols:cols+1,base=index[start];
    for(let r=0;r<rows;){
      const first=base+r*stride;
      let span=Math.min(3,rows-r);
      while(span>1&&!fits(first,stride,span,dye,woven))span--;
      const step=stride*span;
      for(let j=0;j<cols;j++){
        const a=first+j,b=first+(j+1)%stride;
        out[count++]=a;
        if(woven){
          // Match the Blender strip's diagonal and winding at every join.
          out[count++]=a+step;
          out[count++]=b+step;
          out[count++]=a;
          out[count++]=b+step;
          out[count++]=b;
          continue;
        }
        out[count++]=flip?a+step:b;
        out[count++]=flip?b:a+step;
        out[count++]=b;
        out[count++]=(flip?a:b)+step;
        out[count++]=(flip?b:a)+step;
      }
      r+=span;
    }
    cursor=start+6*cols*rows;
  }
  copyTo(index.length);
  return new BufferAttribute(out.slice(0,count),1);
}

// Build the tighter index first while the original panel rows remain
// available. Unrecognised or already compacted sheets keep full detail.
export function streetSheet(g,tolerance){
  const tier=tiers.get(g.index);
  if(!tier)return null;
  if(!tier.middle){
    if(!tier.sheets)return null;
    tier.middle=compact(g,{sheets:tier.sheets,tolerance});
  }
  return withIndex(g,tier.middle);
}

export function reducedSheet(g){
  const tier=tiers.get(g.index);
  if(!tier)return null;
  if(!tier.index){
    tier.index=compact(g,tier);
    tier.sheets=null;
  }
  return withIndex(g,tier.index);
}

function withIndex(g,index){
  const far=new BufferGeometry();
  far.setIndex(index);
  for(const [name,attr] of Object.entries(g.attributes))far.setAttribute(name,attr);
  far.boundingBox=g.boundingBox;
  far.boundingSphere=g.boundingSphere;
  return far;
}
