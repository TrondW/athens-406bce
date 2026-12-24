import {BufferAttribute,DataTexture,LinearFilter,LinearMipMapLinearFilter,SRGBColorSpace} from 'three/webgpu';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';

// The fir scan has four UV islands. One compact fan per island replaces
// the continuous streaks of needles on close trees. Rasterise the twig
// and its tangent-space relief together once, independent of the DOM.
export function cypressSprays(){
  const side=256,n=2*side;
  const diffuse=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4);
  const rng=new RNG('Cupressus sempervirens');
  // A green gutter prevents transparent black from darkening the mip chain.
  for(let i=0;i<diffuse.length;i+=4){
    diffuse[i]=81; diffuse[i+1]=101; diffuse[i+2]=65;
    normal[i]=normal[i+1]=128; normal[i+2]=normal[i+3]=255;
  }
  for(let island=0;island<4;island++){
    const left=side*(island%2),top=side*(island>>1);
    function stroke(x,y,u,v,radius,tone){
      const dx=u-x,dy=v-y,length=Math.hypot(dx,dy);
      const steps=Math.max(1,Math.ceil(length*1.3));
      for(let k=0;k<=steps;k++){
        const t=k/steps,w=radius*(1-.61*t),a=x+dx*t,b=y+dy*t;
        const r=Math.ceil(w+.5);
        for(let j=Math.max(3,Math.floor(b)-r);j<=Math.min(side-4,Math.floor(b)+r);j++){
          for(let i=Math.max(3,Math.floor(a)-r);i<=Math.min(side-4,Math.floor(a)+r);i++){
            const px=i-a,py=j-b,d=px*px+py*py;
            if(d>(w+.5)**2)continue;
            const index=((top+j)*n+left+i)*4;
            const alpha=Math.round(255*Math.min(1,w+.5-Math.sqrt(d)));
            if(alpha<diffuse[index+3])continue;
            const ridge=(px*dy-py*dx)/(length*(w+.5));
            const light=Math.min(2.35,tone*(.88+.28*t+.19*ridge));
            diffuse[index]=85*light;
            diffuse[index+1]=108*light;
            diffuse[index+2]=69*light;
            diffuse[index+3]=alpha;
            normal[index]=128+97*ridge*dy/length;
            normal[index+1]=128+97*ridge*dx/length;
            normal[index+2]=Math.sqrt(255**2-(194*ridge)**2);
          }
        }
      }
    }
    const lean=rng.range(-20,20);
    for(let i=-3;i<=3;i++){
      const baseX=128+lean*.12*Math.abs(i),baseY=240-12*Math.abs(i);
      const dx=i*rng.range(21,26)+lean,dy=-baseY+19+Math.abs(i)*rng.range(18,34);
      const tone=rng.range(.74,1.05);
      if(i!==0)stroke(128,241,baseX,baseY,4,.68);
      stroke(baseX,baseY,baseX+dx,baseY+dy,5.6,tone);
      for(let j=0;j<20;j++){
        const sign=j%2?1:-1,t=.02+.047*j;
        const x=baseX+dx*t,y=baseY+dy*t;
        const length=(1-.68*t**3)*rng.range(.7,1.14);
        const u=length*(dx*.17+sign*rng.range(11,32)),v=length*rng.range(-42,-19);
        const light=tone*rng.range(.85,1.22)*(.86+.39*t);
        stroke(x,y,x+u,y+v,3.2,light);
        for(let k=1;k<=5;k++){
          const a=x+u*k*.16,b=y+v*k*.16;
          const s=k%2?1:-1;
          stroke(a,b,a+u*.27+s*length*6,b+v*.25-.7*s,1.68,light*rng.range(.91,1.19));
        }
      }
    }
  }
  function atlas(data,name){
    const texture=new DataTexture(data,n,n);
    texture.name='Cypress '+name;
    texture.generateMipmaps=true;
    texture.magFilter=LinearFilter;
    texture.minFilter=LinearMipMapLinearFilter;
    texture.needsUpdate=true;
    return texture;
  }
  const map=atlas(diffuse,'fans');
  map.colorSpace=SRGBColorSpace;
  return {map,normalMap:atlas(normal,'scales')};
}

// The scan packs its lowest shoots into the bole, producing a second
// point at the bottom of the crown. Raise the low whorl clear of the
// root flare. Its older boughs spread farther than the upright leader.
function lowerWhorl(y){
  const t=Math.max(0,Math.min(1,(3.5-y)/2.8));
  return t*t*(3-2*t);
}

// Widen the exposed wood about the measured stem axis. The flared
// roots already have their full width and stay on the original grade.
export function cypressStem(geometry){
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    if(y<=.24||y>=3.5)continue;
    const thickening=.46*lowerWhorl(y)*Math.min(1,(y-.24)/.30);
    const x=p.getX(i),z=p.getZ(i);
    p.setXYZ(i,x+(x-.085)*thickening,y,z+(z-.045)*thickening);
  }
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}

// The scan stretches a hand's breadth of bark over the whole bole, which then
// looks turned from plastic. Wrap it anew: grey-brown bark in long, thin,
// slightly spiral fibres, twice as fine across the stem as along it.
export function cypressBark(geometry){
  const g=geometry.index?geometry.toNonIndexed():geometry,p=g.attributes.position,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i+=3){
    const u=[0,1,2].map(k=>{
      const y=p.getY(i+k),t=Math.max(0,Math.min(1,y/6.8));
      return Math.atan2(p.getZ(i+k)-.045*(1-t)-.06*t,p.getX(i+k)-.085*(1-t))/(2*Math.PI)+.035*y;
    });
    for(let k=1;k<3;k++)u[k]-=Math.round(u[k]-u[0]);
    for(let k=0;k<3;k++){uv[2*(i+k)]=3*u[k];uv[2*(i+k)+1]=.52*p.getY(i+k)}
  }
  g.setAttribute('uv',new BufferAttribute(uv,2));
  // Share the corners again: the tiers and the far forms read an index.
  return mergeVertices(g);
}

// Fold the base of each outer card into the branch below it. The scan
// stores the cut end at high V in each quadrant, with vertices repeated
// along the fold. The large continuous filler hull belongs behind the
// sprays. Its UVs cross several fans and should never reach the outline.
export function tuckCypressSpray({position,uv},spray,mx,mz){
  if(spray.length>100){
    for(const i of spray){
      const y=position.getY(i);
      position.setY(i,y+.76*lowerWhorl(y));
      position.setX(i,.41*position.getX(i));
      position.setZ(i,.41*position.getZ(i));
    }
    return;
  }
  if(!uv||spray.length!==10)return;
  let lo=1,hi=0,height=0;
  for(const i of spray){
    lo=Math.min(lo,uv.getY(i)); hi=Math.max(hi,uv.getY(i));
    height+=position.getY(i)/spray.length;
  }
  if(hi===lo)return;
  // Alternate the vigorous, upright leaders and shorter side shoots
  // along each bough. Rotate a little around the stem to split rows.
  const vigor=.5+.5*Math.sin(31*mx+17*mz+height*2.8);
  const turn=.13*Math.cos(13*mx-28*mz-height*4.3);
  const lower=lowerWhorl(height);
  const reach=lower*(.35+.067*vigor)/Math.max(.036+.056*(height-.8),Math.hypot(mx,mz));
  const lift=lower*(.76+.085*Math.sin(3*Math.atan2(mz,mx)));
  for(const i of spray){
    const u=(uv.getY(i)-lo)/(hi-lo);
    const x=position.getX(i),z=position.getZ(i);
    const spread=(.95-.18*u)*(1+.29*lower);
    const radial=1-.41*u-.12*vigor*(1-u)+reach*(1-.86*u);
    position.setXYZ(i,(x-mx)*spread+mx*radial-mz*turn*(1-u)+.057*lower,
      position.getY(i)-.028*u+(.14*vigor-.037)*(1-u)+lift,
      (z-mz)*spread+mz*radial+mx*turn*(1-u)+.031*lower);
  }
}

// Shared card bounds keep the atlas projection and geometry in register.
export function cypressFrame({min,max}){
  const cx=(min.x+max.x)/2,cz=(min.z+max.z)/2,cy=(min.y+max.y)/2;
  const width=(max.x-min.x+max.z-min.z)*.55,height=(max.y-min.y)*1.06;
  const views=Array.from({length:4},(_,k)=>{
    const angle=.12+k*Math.PI/4;
    return [Math.cos(angle),Math.sin(angle)];
  });
  return {cx,cy,cz,width,height,views};
}

// Build four continuous profiles from the same folded shoots that form
// the close canopy. Each shoot is only a few pixels across at the swap.
// Preserve its lean and distribution while baking out the fine folds.
// The outer padding keeps neighbouring trees out of the mip chain.
export function cypressProfiles(geometry,parts,fan){
  const {position,uv}=geometry.attributes;
  const {cx,cy,cz,width,height,views}=cypressFrame(geometry.boundingBox);
  const {data:leaf,width:n}=fan.image;
  const w=128,h=512;
  const data=new Uint8Array(w*h*16);
  for(let i=0;i<data.length;i+=4){
    data[i]=81;data[i+1]=101;data[i+2]=65;
  }
  const shoots=[];
  for(const part of parts)if(part.length===10)shoots.push(part);
  for(const [k,[dx,dz]] of views.entries()){
    const left=(k%2)*w,top=(k>>1)*h;
    for(const part of shoots){
      let lo=w,hi=0,a=h,b=0;
      // The two-by-two atlas reserves .012 UV on each side of a card.
      for(const i of part){
        const u=w*(.5+.952*((position.getX(i)-cx)*dx+(position.getZ(i)-cz)*dz)/width);
        const v=h*(.5-.952*(position.getY(i)-cy)/height);
        lo=Math.min(lo,u);hi=Math.max(hi,u);a=Math.min(a,v);b=Math.max(b,v);
      }
      const cellX=Math.floor(2*uv.getX(part[0])),cellY=Math.floor(2*uv.getY(part[0]));
      const lean=(lo+hi-w)*.17;
      for(let y=Math.ceil(a);y<b;y++){
        const t=(y-a)/(b-a);
        const sy=Math.floor((cellY+t)*n/2);
        const start=lo+lean*(.5-t),end=start+hi-lo;
        for(let x=Math.max(3,Math.ceil(start));x<Math.min(w-3,end);x++){
          const sx=Math.floor((cellX+(x-start)/(hi-lo))*n/2);
          const source=4*(sy*n+sx),pixel=4*((y+top)*2*w+left+x);
          if(leaf[source+3]<128)continue;
          data[pixel]=leaf[source];data[pixel+1]=leaf[source+1];data[pixel+2]=leaf[source+2];
          data[pixel+3]=255;
        }
      }
    }
  }
  const map=new DataTexture(data,2*w,2*h);
  map.name='Cypress profiles';
  map.colorSpace=SRGBColorSpace;
  map.generateMipmaps=true;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipMapLinearFilter;
  map.needsUpdate=true;
  return {map};
}
