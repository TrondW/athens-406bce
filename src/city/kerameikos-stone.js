// Kerameikos masonry, 406 BCE. See A. M. Theocharaki, Hesperia 80
// (2011), pp. 109–112, figs. 15 and 20. A few reused poros blocks
// remain in the older footing. The later limestone has trimmed corners,
// thin wedges and lightly dressed faces. The joint layout is conjectural.
import {BufferGeometry,Float32BufferAttribute,Uint8BufferAttribute,Mesh} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {heightAt} from '../world/athens_heightfield.js';

// The reported 1.70 m west of the Sacred Gate is a surviving height.
// Leave a little more height for the reconstructed bed of the mudbrick.
export const stoneBed = 1.92;
const inset = .035;

// In elevation, a trimmed corner is shared with a neighbour or filled
// by a separate wedge. Trace the same long edge in both adjacent stones.
export function courseBlocks(length,low,top,seed,square=false){
  const rand=mulberry32(seed), blocks=[];
  const rows=Math.max(1,Math.round((top-low)/.59));
  const bed=[low,...Array.from({length:rows-1},(_,i)=>
    low+(i+1)*(top-low)/rows+(rand()-.5)*.15),top];
  for(let r=0;r<rows;r++){
    const bottom=bed[r], upper=bed[r+1], h=upper-bottom;
    const flipped=rand()<.5;
    let left=[[0,bottom],[0,upper]], x=0;
    function block(outline,kind){
      if(flipped)outline=outline.map(([u,v])=>[length-u,v]).reverse();
      blocks.push({outline,kind,tone:.72+.28*rand(),depth:.015+.018*rand()});
    }
    while(x<length){
      const step=(x===0&&r%2 ? .59 : .94)+.64*rand();
      x=length-x-step<.78?length:x+step;
      const skew=x===length?0:(rand()-.5)*(square?.05:.28);
      const a=[x,bottom], b=[x+skew,upper];
      let edge=[a,b],next=edge;
      if(x<length&&!square&&rand()<.69){
        // Keep the diagonal within the neighbouring block's upper
        // half. The flattest cuts leave space for a thin shim.
        const wedge=rand()<.55;
        const t=wedge ? .69+.16*rand() : .49+.12*rand();
        const cut=[x+skew*t,bottom+t*h];
        const corner=[b[0]-.16-(wedge ? .21 : .085)*rand(),upper];
        edge=[a,cut,corner];
        if(wedge)block([cut,b,corner],'wedge');
        else next=edge;
      }
      block([left[0],...edge,...left.slice(1).reverse()],r===0&&rand()<.27?'poros':'limestone');
      left=next;
    }
  }
  return blocks;
}

// Independently shaded, indexed faces with a narrow rolled edge. The
// backing ribbon or plinth closes the joints and carries the top surface.
// A local (right,up) cross product points toward the visible side.
// `square` lays level courses with upright joints, as along the plain lengths of
// the city wall. The gates keep the cut corners and shims seen in the Kerameikos.
export function stoneFaces(seed,{square=false}={}){
  const pos=[],uv=[],colors=[],indices=[];
  const counts={limestone:0,wedge:0,poros:0};
  function run(length,low,top,project){
    const phase=seed*.375;
    const blocks=courseBlocks(length,low,top,seed++,square);
    // Broad undulations in the bedding taper out at the cap and footing.
    const lift=(u,v)=>(square?.016:.062)*Math.sin(phase+u*.51+v*3.5)*Math.sin(Math.PI*(v-low)/(top-low));
    for(const {outline,kind,tone,depth} of blocks){
      counts[kind]++;
      const n=outline.length;
      const cx=outline.reduce((sum,p)=>sum+p[0],0)/n;
      const cy=outline.reduce((sum,p)=>sum+p[1],0)/n;
      const poros=kind==='poros';
      const tint=poros?[1,.86,.67]:[.92,.97,1];
      function point(u,v,d,shade){
        const [x,y,z]=project(u,v+lift(u,v),d);
        pos.push(x,y,z);
        uv.push(.25*u,.35*v);
        const dry=Math.min(1,Math.max(0,(y-heightAt(x,z))/.58));
        const value=tone*shade*(.66+.34*dry);
        for(const channel of tint)colors.push(Math.round(255*value*channel));
      }
      const base=pos.length/3;
      // Separate the bevel normals from the planed face.
      for(let layer=0;layer<3;layer++){
        for(const [u,v] of outline){
          const bevel=layer===0 ? 0 : (kind==='wedge' ? .065 : .024);
          point(u+(cx-u)*bevel,v+(cy-v)*bevel,layer===0 ? -.002 : depth,layer===0 ? .33 : .96);
        }
      }
      // A triangular shim already has a single planed face. Reserve
      // the slight crown and extra vertex for the larger stones.
      if(n>3)point(cx,cy,depth+.002,1);
      for(let i=0;i<n;i++){
        const a=base+i,b=base+(i+1)%n;
        indices.push(a,b,b+n,a,b+n,a+n);
        if(n>3)indices.push(a+2*n,b+2*n,base+3*n);
      }
      if(n===3)indices.push(base+6,base+7,base+8);
    }
  }
  return {
    curtain(stations,half,{top=stoneBed,capEnds=false,low=-.43}={}){
      // Follow the underlying terrain samples without restarting vertical
      // joints at every survey station. Both sides use the same centre line.
      const a=stations[0],b=stations.at(-1),length=b.d-a.d;
      const tx=(b.x-a.x)/length,tz=(b.z-a.z)/length;
      // At the Sacred Gate, carry the bedding around the same mitred
      // corner as the plaster and stone core. Other runs stay square.
      const cut=st=>st.miter?st.miter[0]*tx+st.miter[1]*tz:0;
      for(const side of [1,-1])run(length,low,top,(u,v,d)=>{
        const s=side>0?u:length-u;
        const t=s*(stations.length-1)/length;
        const i=Math.min(stations.length-2,Math.floor(t));
        const from=stations[i],to=stations[i+1],f=t-i;
        const y=from.y+(to.y-from.y)*f;
        const across=side*(half-inset+d);
        const along=s+across*((1-f)*cut(from)+f*cut(to));
        return [a.x+tx*along-tz*across,y+v,a.z+tz*along+tx*across];
      });
      if(capEnds)for(const [end,sign] of [[a,-1],[b,1]]){
        if(end.miter)continue;
        run(2*half,-.43,top,(u,v,d)=>{
          const across=sign*(half-u);
          return [end.x+tx*sign*d-tz*across,end.y+v,end.z+tz*sign*d+tx*across];
        });
      }
    },
    plinth(center,halfW,halfD,low,top,toWorld,y){
      for(const side of [1,-1]){
        run(2*halfW,low,top,(u,v,d)=>{
          const [x,z]=toWorld(center+side*(u-halfW),side*(halfD-inset+d));
          return [x,y+v,z];
        });
        run(2*halfD,low,top,(u,v,d)=>{
          const [x,z]=toWorld(center+side*(halfW-inset+d),side*(halfD-u));
          return [x,y+v,z];
        });
      }
    },
    finish(name,material){
      const geometry=new BufferGeometry();
      geometry.setAttribute('position',new Float32BufferAttribute(pos,3));
      geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
      geometry.setAttribute('color',new Uint8BufferAttribute(colors,3,true));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const mesh=new Mesh(geometry,material);
      mesh.name='Kerameikos:limestone-'+name;
      mesh.userData.masonry=counts;
      mesh.userData.noMerge=true;
      mesh.castShadow=mesh.receiveShadow=true;
      return mesh;
    },
  };
}
export const coreWidth=width=>width-2*inset;
