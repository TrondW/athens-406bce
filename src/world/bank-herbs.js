// Modern form analogues only. Neither the species nor their exact stations
// on the two ancient banks are established (see docs/coordination/bank79.md).
import {BufferGeometry,Color,DataTexture,Float32BufferAttribute,LinearFilter,
  LinearMipmapLinearFilter,SRGBColorSpace} from 'three/webgpu';
import {RNG} from '../core/rng.js';
import {species} from '../plants/species.js';
import {sedgeLight} from './ilissos-margins.js';

function herb(){
  const pos=[],rgb=[],uv=[],tri=[];
  function point(x,y,z,color,u=.5,v=.5){
    pos.push(x,y,z);
    rgb.push(color.r,color.g,color.b);
    uv.push(u,v);
    return pos.length/3-1;
  }
  function finish(mapped=false){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(pos,3));
    g.setAttribute('color',new Float32BufferAttribute(rgb,3));
    if(mapped)g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    g.setIndex(tri);
    g.computeVertexNormals();
    return sedgeLight(g);
  }
  return {point,tri,finish};
}

// Two views of a Lythrum spike. Paint from the stalk out, keeping the
// brown lower calyces, fresh flowers and green apical buds at different ages.
export function spikeMap(){
  const plant=species.loosestrife,rng=new RNG('bank/whorls'),size=512,data=new Uint8Array(size*size*4);
  function oval(x,y,a,b,angle,hex){
    const c=Math.cos(angle),s=Math.sin(angle),r=Math.ceil(Math.max(a,b));
    for(let j=Math.floor(y)-r;j<=y+r;j++)for(let i=Math.floor(x)-r;i<=x+r;i++){
      const u=((i-x)*c+(j-y)*s)/a,v=((j-y)*c-(i-x)*s)/b;
      const d=u*u+v*v,k=4*(j*size+i);
      if(d>1){
        // Pad cut edges with the nearest tissue colour. A black gutter
        // darkens every narrow calyx once the mip levels blend.
        if(d<1.75&&!data[k+3]){
          data[k]=hex>>16;data[k+1]=hex>>8;data[k+2]=hex;
        }
        continue;
      }
      data[k]=hex>>16;data[k+1]=hex>>8;data[k+2]=hex;data[k+3]=255;
    }
  }
  // Opaque sample for untextured green tissue, with room for mip filtering.
  oval(256,256,45,45,0,0xffffff);
  // Fit the blade in the open strip between the two flowering heads.
  // The triangles meet at (256,332), then spread to x=214..298. Keep
  // padding at the narrow base so its socket survives mip filtering.
  for(let y=321;y<512;y++)for(let x=208;x<304;x++){
    const t=Math.max(0,(y-332)/170),u=(x-255.5)/42;
    const d=Math.abs(u-.073*t*t+.019*Math.sin(t*7));
    const w=.387*Math.max(0,Math.sin(Math.PI*(t+.09)/1.09))**.81;
    const ridge=Math.exp(-((d*35)**2)),vein=Math.sin(Math.PI*(9*t-1.7*d-d*d));
    const value=224+21*u+26*ridge+14*Math.exp(-17*vein*vein)-32*d*d;
    const k=4*(size*y+x);
    data[k]=Math.min(255,value+5*ridge);
    data[k+1]=Math.min(255,value);
    data[k+2]=Math.min(255,value-11*ridge);
    data[k+3]=d<Math.max(1-3.4*t,w)&&t<=1?255:40;
  }
  for(const axis of [96,416]){
    for(let y=0;y<488;y++)oval(axis,y,6-y/135,1,0,plant.stem);
    for(let j=0;j<15;j++){
      const y=23+43*j-.87*j*j,reach=47-2.65*j;
      for(const side of [-1,1]){
        const x=axis+side*reach*rng.range(.58,1);
        const rise=rng.range(14,29);
        oval((axis+x)/2,y+rise/2,Math.hypot(x-axis,rise)*.59,5,Math.atan2(rise,x-axis),plant.bract);
        oval(x,y+rise,7,14,-side*.42,j<2?plant.spent:j>=12?plant.shoot:plant.calyx);
        if(j>11||j<1||rng.chance(.15))continue;
        const cy=y+rise+7,phase=rng.range(0,Math.PI),r=rng.range(10,14);
        for(let p=0;p<6;p++){
          const a=phase+p*Math.PI/3;
          oval(x+r*Math.cos(a),cy+r*Math.sin(a),r*1.13,r*.53,a,
            rng.pick(plant.flower));
        }
        oval(x,cy,6,6,0,plant.throat);
        oval(x+2,cy+1,3,3,0,plant.pollen);
      }
    }
  }
  // Mip filtering used to erase the first 14 mm of the flower before
  // the petals went. Extend faint tissue around each axis. Both levels
  // stay under the .32 cutout, preserving the full-size apertures.
  function support(left,right,bottom,top,opacity,colour){
    for(let y=bottom;y<top;y++)for(let x=left;x<right;x++){
      const k=(y*size+x)*4;
      if(data[k+3]>=opacity)continue;
      if(!data[k]&&!data[k+1]&&!data[k+2]){
        data[k]=colour>>16;data[k+1]=colour>>8;data[k+2]=colour;
      }
      data[k+3]=opacity;
    }
  }
  for(const axis of [96,416]){
    support(axis-64,axis+64,0,64,64,plant.stem);
    support(axis-64,axis+64,64,488,64,plant.calyx);
  }
  // The leaf tapers very early at its node. Cover the two central
  // half-texels on each side of it even in the 4 × 4 atlas.
  support(200,312,128,320,75,0xdcdcdc);
  support(128,384,320,512,75,0xbebebe);
  const map=new DataTexture(data,size,size);
  map.colorSpace=SRGBColorSpace;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}

export function loosestrife(){
  const {point,tri,finish}=herb(),rng=new RNG('bank/lythrum'),plant=species.loosestrife;
  for(const side of [-1,1]){
    const h=side<0?.93:.71,neck=h*.72;
    const stem=(y,x=0,z=0)=>[side*(.029+.113*y)+x,y,.052*y+z];
    // Four separate faces keep the creases of the square stem.
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
    for(let i=0;i<4;i++){
      const edge=(j,y,w,color)=>point(...stem(y,...corners[j%4].map(v=>v*w)),new Color(color));
      const a=edge(i,-.12,.004,plant.base),b=edge(i+1,-.12,.004,plant.base);
      const c=edge(i,neck,.003,plant.stem),d=edge(i+1,neck,.003,plant.stem);
      tri.push(a,c,b,c,d,b);
    }
    for(let j=0;j<10;j++){
      const t=j/10,y=neck*(.12+.95*t),angle=j*Math.PI/2+side*.59+rng.range(-.19,.19);
      for(const sign of [-1,1]){
        const c=sign*Math.cos(angle),s=sign*Math.sin(angle);
        const length=rng.range(.077,.094)*(1-.42*t*t);
        const pitch=rng.range(-.32,.17)+.84*t,roll=.17*Math.sin(j*1.3+side);
        const leaf=new Color(rng.pick(plant.leaf));
        const base=point(...stem(y),leaf.clone().multiplyScalar(.67),.5,332/512);
        // Keep the tip in the leaf plane, independent of stem lean. One
        // blade of each pair folds along the midrib. The opposite axil
        // carries a small rising shoot, sharing its node with the leaf.
        const [x,,z]=stem(y);
        function blade(l,bend,curl,young,fold){
          const reach=l*Math.cos(bend),rise=l*Math.sin(bend);
          const tint=leaf.clone().lerp(new Color(young?plant.shoot:plant.tip),young?.58:.29);
          const edge=(k,crease=0)=>{
            const w=.354*k*l;
            return point(x+c*reach-s*w,y+rise+w*curl+crease,z+s*reach+c*w,
              tint.clone().multiplyScalar(1+.12*k),.5+42*k/512,502/512);
          };
          const a=edge(-1),b=edge(1);
          if(fold){
            const mid=edge(0,l*.089);
            tri.push(base,b,mid,base,mid,a);
          }else tri.push(base,b,a);
        }
        const fold=sign===(j%2?side:-side);
        blade(length,pitch,roll,false,fold);
        if(!fold)blade(length*.64,Math.min(1.29,pitch+.68),-roll,true,false);
      }
    }
    for(let i=0;i<3;i++){
      const a=i*Math.PI/3+side*.45;
      const other=i===1?-side:side,u=(other>0?96:416)/512;
      const edge=(y,k,v)=>point(...stem(y,.044*k*Math.cos(a),.044*k*Math.sin(a)),
        new Color(0xffffff),u+k*96/512,v);
      const b=edge(neck-.009,-1,0),c=edge(neck-.009,1,0),d=edge(h,-1,1),e=edge(h,1,1);
      tri.push(b,c,d,d,c,e);
    }
  }
  return finish(true);
}

// Juncus inflexus. Round leafless culms reduced to triangular sections,
// with a stem-like bract continuing above the lateral fruiting spray.
export function hardRush(){
  const {point,tri,finish}=herb(),rng=new RNG('bank/juncus'),plant=species.rush;
  for(let i=0;i<8;i++){
    const angle=i*2.4,q=Math.sqrt(i/8),c=Math.cos(angle),s=Math.sin(angle);
    const h=rng.range(.73,1)*(1-.31*q),r=q*rng.range(.15,.36);
    const base=new Color(plant.sheath),green=new Color(rng.pick(plant.stem));
    const ring=(y,radius,w,color)=>Array.from({length:3},(_,j)=>{
      const a=angle+j*2*Math.PI/3;
      return point(c*radius+w*Math.cos(a),y,s*radius+w*Math.sin(a),color);
    });
    const flowering=i%3===0;
    const roots=ring(-.12,.084*q,.006,base);
    const tip=ring(h,r,.0033,green.clone().lerp(new Color(i===7?plant.straw:plant.young),.39));
    const joint=flowering?ring(.74*h,r*.71,.0052,green):tip;
    for(let j=0;j<3;j++){
      const k=(j+1)%3;
      tri.push(roots[j],joint[j],roots[k],joint[j],joint[k],roots[k]);
      if(flowering)tri.push(joint[j],tip[j],joint[k],tip[j],tip[k],joint[k]);
    }
    // Save the second section for fertile stems only. Use that budget
    // on thirteen narrow, two-sided culms emerging from the same eight
    // basal sheaths. A finite tip keeps the grey-green mass on retreat.
    for(let j=0;j<(flowering?1:2);j++){
      const a=angle+(j?-.81:.59),v=Math.sin(3.9*i+j);
      const reach=.079+.18*q+.077*v,height=h*(.71+.18*Math.cos(2.8*i+j*2));
      const x=reach*Math.cos(a),z=reach*Math.sin(a),dir=angle+(j?Math.PI:Math.PI/3);
      const tint=green.clone().lerp(new Color(v<-.73?plant.straw:plant.young),v<-.73?.78:.33);
      const edge=k=>point(x-.0027*k*Math.sin(dir),height,z+.0027*k*Math.cos(dir),tint);
      const b=edge(-1),d=edge(1);
      tri.push(roots[j],b,roots[j+1],b,d,roots[j+1]);
    }
    if(!flowering)continue;
    // Dark capsules on a branched lateral spray below the green bract.
    // Both fine forks are attached to the rim of the same culm.
    for(const offset of [-.56,.56]){
      const a=angle+offset,x=Math.cos(a),z=Math.sin(a);
      const reach=rng.range(.036,.068),rise=rng.range(.031,.07);
      const bud=(t,w,color)=>point(c*(r*.71+.0052)+x*reach*t-z*w,.74*h+rise*t,
        s*(r*.71+.0052)+z*reach*t+x*w,new Color(color));
      const b=bud(.64,-.007,plant.fruit[0]),d=bud(.73,.007,plant.fruit[1]);
      const e=bud(1,0,plant.fruit[2]),f=bud(.84,offset*.037,plant.fruit[0]);
      tri.push(joint[0],b,d,b,e,d);
      // Join the little side capsule along an outer edge of the spray.
      if(offset<0)tri.push(joint[0],f,b);
      else tri.push(joint[0],d,f);
    }
  }
  return finish();
}
