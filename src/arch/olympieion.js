// Peisistratid Olympieion, east towards local +Z. The two lowest steps
// and rough drums are attested. Surviving positions, weathering, the lines
// of the walls and the exposed fill are a proposal for the long hiatus.
import {grows} from '../plants/year.js';
import {declareFinish} from '../materials/finish.js';
import {DataTexture,Float32BufferAttribute,LinearFilter,LinearMipMapLinearFilter,Mesh,MeshDepthMaterial,MeshStandardMaterial,DoubleSide,RedFormat} from 'three/webgpu';
import {MeshBuilder,boxC,vnoise3} from './geom.js';
import {looseStone} from './loose-stone.js';
import {ensureStoneUV} from './temple-distance.js';
import {mulberry32} from '../core/rng.js';
import {getPbrSet} from '../materials/pbr_textures.js';
import {olympieionCourses,olympieionDeck as deck,courseHeight} from './olympieion-plan.js';

const shade=(v,warm=1)=>[v,v*warm,v*warm*warm,0];

// Conjectural patches of broken poros and old bedding. Leave the line of
// passage between the two rows open. Nothing here is an active work site.
// [x,z,bearing,scale], measured across and along the platform.
const spoil=[
  [-6.9,-38,.31,1.26],[6.1,-35,-.68,1.07],[13.8,-30,-.14,.88],
  [7.3,-24,.51,1.17],[-6,-21,1.19,1.26],[-13.3,-12,.1,.85],
  [-7.1,-4,-.13,1.05],[6.6,1,.03,1.32],[13.4,9,-.32,.92],
  [-5.7,15,.75,1.04],[6.8,24,-.11,1.21],[-12.2,22,-.24,1.07],
  [-12.62,31,.41,1.03],[-14.02,33.82,-.68,.83],[-6.04,39,.46,1.34],
  [7.2,45,-.28,.98],
].map(([x,z,a,size])=>({x,z,c:Math.cos(a),s:Math.sin(a),size}));

// Low, partly buried stones break the edge of each dark bank. A few
// paired fragments preserve the width of a former block. Roots spread
// through the gaps. Keep the largest rock below the height of one step.
function remnants(stone,plants){
  const rng=mulberry32(406121),chip=mulberry32(406200);
  const footprints=[];
  for(const {x,z,c,s,size} of spoil){
    const at=(u,v)=>[x+size*(u*c+v*s),z+size*(v*c-u*s)];
    const fragment=(u,v,w,d,h,turn)=>{
      const p=(a,b,y)=>{
        const [px,pz]=at(u+a*w+turn*d*b,v+b*d-turn*w*a);
        return [px,deck+y,pz];
      };
      const outline=[[-1,.41+.54*rng()],[.31+.52*rng(),1],[1,.39-.49*rng()],
        [.42+.59*rng(),-.81-.23*rng()],[-.49-.52*rng(),-.81-.34*rng()]];
      const base=outline.map(([a,b])=>p(a,b,-.025));
      const cut=Math.floor(5*rng());
      const shoulder=[],cap=outline.map(([a,b],j)=>{
        const spall=j===cut?.55+.15*rng():.78+.11*rng();
        const y=h*(j===cut?.54:.86+.14*rng());
        shoulder.push(p(a*.943,b*.943,y*(.48+.25*chip())));
        return p(a*spall,b*spall,y);
      });
      footprints.push({center:at(u,v),base,shoulder});
      const k=.87+.28*rng();
      for(let j=0;j<5;j++){
        const t=(j+1)%5;
        stone.quadP(base[j],base[t],shoulder[t],shoulder[j],shade(k*(.78+.17*rng()),.94));
        stone.quadP(shoulder[j],shoulder[t],cap[t],cap[j],shade(k*(.96+.11*chip()),.97));
        if(j>0&&j<4)stone.triP(cap[0],cap[j],cap[t],shade(k*(.94+.16*rng()),.98));
      }
    };
    fragment(.04,-.36,.31+.19*rng(),.54,.115+.071*rng(),.24*rng()-.12);
    if(rng()>.3)fragment(.12-.31*rng(),.59,.22+.18*rng(),.31,.08+.095*rng(),.83*rng()-.46);
    // A trail of smaller slivers runs from the broken corner. Sink
    // the outer edges into the fill and leave the split line raised.
    const drift=rng()-.5;
    for(let i=0;i<6;i++){
      const u=(i%3?1:-1)*(.53+.69*rng());
      const v=.58+drift+1.72*(rng()-.5),r=.038+.165*rng()**2;
      const [px,pz]=at(u,v),h=r*(.21+.27*rng());
      looseStone(stone,px,pz,()=>deck,r*size,h,shade(.81+.48*rng(),.96),chip);
    }
    for(let i=0;i<4;i++){
      const [px,pz]=at((i%2?1:-1)*(.42+.47*rng()),(rng()-.5)*2.76);
      if(!i){
        rosette(plants,px,pz,rng);
        // Two broad basal leaves flatten against the cooler grit under
        // each slab. Preserve the layout and seed sequence of the debris.
        for(const side of [-1,1]){
          leaf(plants,px,pz,side*c,side*s,.26*size,.115*size,.034,.31,[.16,.183,.052]);
        }
        continue;
      }
      // Dry, curving blades fade to straw at the tips. Darker leaves
      // stay close to the core where the gravel retains moisture.
      const height=(.23+.39*rng())*size;
      for(let j=0;j<7;j++){
        const a=j*2.4+i+px*.49+pz*.58,dx=Math.sin(a),dz=Math.cos(a),r=height*(.3+.62*rng());
        const h=height*(.35+.65*rng()),tone=.46+.53*rng();
        const low=j===2||j===5;
        leaf(plants,px,pz,dx,dz,r,low?.48*h:h,(low?.021:.01)+.008*rng(),
          (low?.19:.53)+.58*rng(),low?[.24*tone,.257*tone,.089*tone]:[.49*tone,.384*tone,.129*tone]);
      }
    }
  }
  return footprints;
}

// Pack a row without a sliver at the end. Break bond between courses.
function row(half,random,fn){
  let a=-half;
  while(a<half){
    let b=a+1.54+.94*random();
    if(half-b<.78)b=half;
    fn((a+b)/2,b-a);
    a=b;
  }
}

// Dress only the exposed surfaces. The bed immediately under the joints
// keeps heels out of cracks and masks daylight at the corners.
function perimeter(m,{W,L},rng){
  boxC(m,0,-1.17,0,W+1.08,2.34,L+1.08,0,shade(.62,.94));
  for(const sign of [-1,1])for(const front of [true,false]){
    const span=(front?W+1.08:L+1.08)/2;
    const face=(front?L+1.08:W+1.08)/2;
    m.push().rotateY(front?(sign===1?0:Math.PI):sign*Math.PI/2);
    // Only three facing courses project above the bank. The continuous
    // bed behind them runs down another 76 cm below grade.
    for(let i=0;i<3;i++){
      row(span,rng,(u,w)=>{
        const x=u-w/2+.007,r=u+w/2-.007,y=-i*.525-.008,b=y-.51;
        const d=face+.018+.025*rng(),tone=.69+.30*rng();
        const rim=[[x,b,face],[r,b,face],[r,y,face],[x,y,face]];
        const panel=[[x+.025,b+.02,d],[r-.018,b+.03,d],[r-.023,y-.02,d],[x+.017,y-.025,d]];
        m.quadP(...panel,shade(tone,.942));
        for(let j=0;j<4;j++){
          const k=(j+1)%4;
          m.quadP(rim[j],rim[k],panel[k],panel[j],shade(j===2?tone:.63,.96));
        }
      });
    }
    m.pop();
  }
  for(const [w,l,depth,y] of [[W,L,.56,.19],[W-1.12,L-1.12,2.24,deck]]){
    // Keep the walking bed under the joints, but omit its hidden bottom
    // face. Back faces just beneath the fill cause stripes in the wide
    // shadow map at low sun angles.
    boxC(m,0,y-.101,0,w-.06,.178,l-.06,0,shade(.57,.93),{bottom:false});
    for(const sign of [-1,1])for(const front of [true,false]){
      const span=(front?w:l-2*depth)/2;
      const edge=(front?l:w)/2;
      m.push().rotateY(front?(sign===1?0:Math.PI):sign*Math.PI/2);
      row(span,rng,(u,length)=>{
        const a=u-length/2+.004,b=u+length/2-.004;
        const d=edge-.016,h=y-.004*rng(),base=y-.19,back=edge-depth;
        const tone=.82+.20*rng();
        m.quadP([a,h,d],[b,h,d],[b,h,back],[a,h,back],shade(tone,.96));
        m.quadP([a,base,edge],[b,base,edge],[b,h-.016,edge],[a,h-.016,edge],shade(tone*.86,.95));
        m.quadP([a,h-.016,edge],[b,h-.016,edge],[b,h,d],[a,h,d],shade(tone));
        for(const x of [a,b]){
          const p=[[x,base,edge],[x,h-.016,edge],[x,h,back],[x,base,back]];
          m.quadP(...(x===b?p.reverse():p),shade(.63,.94));
        }
      });
      m.pop();
    }
  }
}

// Each of the eight corners is cut independently. Spalls are deepest
// along exposed upper arrises where no following course shields the stone.
function courseStone(m,x,z,y,w,d,rng,exposed){
  const u=w/2,v=d/2,c=()=>.014+rng()**3*.061;
  const footprint=[[-u+c(),v],[u-c(),v],[u,v-c()],[u,-v+c()],
    [u-c(),-v],[-u+c(),-v],[-u,-v+c()],[-u,v-c()]];
  const tone=.76+rng()*.24;
  const cap=footprint.map(([a,b])=>{
    const loss=.012+(exposed ? .066 : .016)*rng()**4;
    return [x+a*(1-loss/u),y+courseHeight,z+b*(1-loss/v)];
  });
  const neck=footprint.map(([a,b])=>[x+a,y+.494-rng()**4*(exposed ? .115 : .018),z+b]);
  const base=footprint.map(([a,b])=>[x+a*.981,y,z+b*.99]);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    m.quadP(base[i],base[j],neck[j],neck[i],shade(tone,.948));
    m.quadP(neck[i],neck[j],cap[j],cap[i],shade(.97*tone,.96));
    m.triP([x,y+courseHeight,z],cap[i],cap[j],shade(tone,.98));
  }
}

function drum(m,x,z,h,rng){
  const n=32,phase=rng()*Math.PI*2,y=deck-.015;
  // Leave a level dressing band. Spalls run into the outer shoulder and
  // expose uneven planes below it. Vary the spacing of the facets without
  // changing the seed sequence for the other drums.
  const edges=Array.from({length:n},(_,i)=>{
    const a=phase-(i+.21*Math.sin(i*2.31+phase))*2*Math.PI/n;
    const c=Math.cos(a),s=Math.sin(a),point=(r,t)=>[x+c*r,y+t,z+s*r];
    const fracture=rng()**4,loss=.009+.104*fracture;
    const stain=.5+.29*Math.sin(3*a+phase)+.21*Math.cos(7*a);
    const points=[point(1.153,0),point(1.19+.02*rng(),.069+.093*stain),
      point(1.168+.024*rng(),h-.031-loss*(1.36+.47*stain)),point(1.15-loss,h+.015),
      point(.914,h+.015),point(.889,h-.007)];
    return {points,stain,fracture,c,s};
  });
  const k=.83+.17*rng();
  // Smooth the curved flank only. Each broken face and the recessed
  // bed keep their own hard normal, including the diagonal of a spall.
  function flank(edge,level){
    const {c,s,points,stain}=edge;
    return m.v(...points[level],c,.016,s,shade(k*(level===1?.85-.19*stain:1.02-.065*stain),.945));
  }
  for(let i=0;i<n;i++){
    const left=edges[i],right=edges[(i+1)%n],a=left.points,b=right.points;
    m.quadP(a[0],b[0],b[1],a[1],shade(.53*k,.92));
    m.q(flank(left,1),flank(right,1),flank(right,2),flank(left,2));
    m.triP(a[2],b[2],b[3],shade(k*(.91+.17*right.fracture),.97));
    m.triP(a[2],b[3],a[3],shade(k*(.91+.17*left.fracture),.97));
    m.quadP(a[3],b[3],b[4],a[4],shade(k,.947));
    m.quadP(a[4],b[4],b[5],a[5],shade(k*.74,.947));
    m.triP([x,y+h-.007,z],a[5],b[5],shade(k*.9,.954));
  }
}

// Scatter in the lee of stones, with a clear path through the middle.
// These low plants and chips are cosmetic, outside the walkable batch.
function weathering(rubble,straw,x,z,rng){
  const count=2+Math.floor(5*rng());
  for(let i=0;i<count;i++){
    const u=x+(rng()-.5)*.94,v=z+(rng()-.5)*.96,r=.018+.163*rng()**3;
    // Small chips break off in thin flakes. Larger ones have a broad
    // fracture plane and one ragged edge, not a regular pointed peak.
    const tone=.81+.56*rng(),a=6.28*rng(),rise=r*(.16+.31*rng());
    const c=Math.cos(a),s=Math.sin(a),width=.42+.46*rng();
    const p=(t,w,h)=>[u+r*(c*t-s*w*width),deck+h,v+r*(s*t+c*w*width)];
    const base=[p(-1,.55,-.009),p(.73,1,-.009),p(.87,-.36,-.009),p(-.59,-1,-.009)];
    const broken=p(-.35-rng()*.43,.38,rise);
    const tip=p(.48+rng()*.31,-.14,rise*.57);
    // The gravel photograph already resolves the fines. Geometry starts
    // with pieces large enough to break the silhouette at ankle height.
    if(r<.058)continue;
    const corner=p(-.29,-.77,rise*.81);
    rubble.quadP(base[0],base[1],tip,broken,shade(tone*.82,.94));
    rubble.triP(base[1],base[2],tip,shade(tone*.72,.89));
    rubble.quadP(base[2],base[3],corner,tip,shade(tone*.83,.93));
    rubble.quadP(base[3],base[0],broken,corner,shade(tone*.8,.95));
    rubble.triP(broken,tip,corner,shade(tone,.98));
  }
  if(rng()<.46)return;
  const height=.16+.31*rng();
  for(let i=0;i<5;i++){
    const a=i*2.4+x*.61-z*.73,c=Math.cos(a),s=Math.sin(a),t=.35+.65*rng(),r=height*(1-.75*t);
    const tone=.5+rng()*.46;
    leaf(straw,x,z,c,s,r,t*height,.013+.008*rng(),.49+.61*rng(),
      [.63*tone,.49*tone,.184*tone]);
  }
}

// Bend and taper each blade. The normal follows the clump and twists
// across the folded leaf. Darken the root where the blades overlap.
function leaf(m,x,z,c,s,reach,h,width,droop,tone){
  const start=m.count;
  function point(t,y,w,k){
    const r=reach*(.042+.25*t+.708*t*t),u=width*w;
    const light=k*(1+.21*w);
    m.v(x+c*r-s*u+.112*h*t,deck+y,z+s*r+c*u,
      c-.52*w*s,.38+.87*t,s+.52*w*c,tone.map(v=>v*light));
  }
  for(const side of [-1,1])point(0,-.013,.45*side,.23);
  for(const side of [-1,1])point(.34,.63*h,side,.7);
  for(const side of [-1,1])point(.69,.91*h,.61*side,.96);
  point(1,h*droop,0,1.26);
  for(let i=start;i<start+4;i+=2)m.q(i,i+1,i+3,i+2);
  m.t(start+4,start+5,start+6);
}

// Low leaves shelter against stone where the taller grasses have dried.
function rosette(m,x,z,rng){
  const size=.16+.23*rng(),phase=rng()*6.28;
  for(let j=0;j<4;j++){
    const a=phase+2.4*j,c=Math.cos(a),s=Math.sin(a),lift=.28+.62*j/3;
    const reach=(1-.63*lift)*size*(.73+.36*rng()),h=lift*size;
    const width=size*(.084+.062*rng()),dry=j<2&&rng()<.76;
    const tone=dry?[.49,.358,.121]:[.174,.209,.071];
    leaf(m,x,z,c,s,reach,h,width,.52+.48*rng(),tone);
  }
}

function add(g,m,mat,name,walkable=false){
  const geo=m.geometry(),aux=geo.getAttribute('aux');
  if(mat.vertexColors){
    const rgb=new Float32Array(aux.count*3);
    const stone=name==='incomplete-courses'||name==='abandoned-drums';
    for(let i=0;i<aux.count;i++){
      // Darken the foot and leave the cut upper shoulder sun-bleached.
      const foot=stone?Math.min(1,.61+Math.max(0,geo.attributes.position.getY(i)-deck)*2.1):1;
      rgb[3*i]=aux.getX(i)*foot;
      rgb[3*i+1]=aux.getY(i)*foot;
      rgb[3*i+2]=aux.getZ(i)*foot;
    }
    geo.setAttribute('color',new Float32BufferAttribute(rgb,3));
  }
  geo.deleteAttribute('aux');
  ensureStoneUV(geo);
  const mesh=new Mesh(geo,mat);
  mesh.name='olympieion:'+name;
  mesh.receiveShadow=true;
  mesh.castShadow=mesh.userData.castShadow=name!=='exposed-fill';
  if(walkable)Object.assign(mesh.userData,{walkable:true,noMerge:true});
  g.add(mesh);
  return geo;
}

// The normal bias on the distant shadow map is larger than the depth
// of the foot in the gravel. Record only ambient visibility at the bed,
// leaving directional shadows to the sun. Compress empty strips using
// the existing grid rows, without changing the walkable triangulation.
function fillContact({drums,courses},u,rows){
  const pitch=24,width=Math.ceil(2*u*pitch),samples=[],edges=[0];
  for(let j=1;j<rows.length;j++){
    const a=rows[j-1],b=rows[j];
    const near=drums.some(([,z])=>z>b-1.85&&z<a+1.85);
    const count=near?Math.ceil((a-b)*pitch):2;
    for(let i=0;i<count;i++)samples.push(a+(b-a)*(i+.5)/count);
    edges.push(samples.length);
  }
  const height=samples.length,mask=new Uint8Array(width*height).fill(255);
  for(const [cx,cz] of drums){
    const start=Math.max(0,Math.floor((cx+u-1.85)*width/(2*u)));
    const end=Math.min(width,Math.ceil((cx+u+1.85)*width/(2*u)));
    for(let j=0;j<height;j++){
      const z=samples[j]-cz;
      if(Math.abs(z)>1.85)continue;
      for(let i=start;i<end;i++){
        const x=2*u*(i+.5)/width-u-cx;
        const gap=Math.max(0,Math.hypot(x,z)-1.166);
        const occlusion=.7*Math.exp(-gap/.085)+.12*Math.exp(-gap/.22);
        mask[j*width+i]=Math.round(255*(1-occlusion));
      }
    }
  }
  // The foundation stands flush with the fill along both sides.
  // Preserve the narrow dark return where a worn edge interrupts
  // the sun shadow, including at the ends of the first course.
  const {offset,width:w,halfLength}=courses;
  for(let i=0;i<width;i++){
    const dx=Math.max(0,Math.abs(Math.abs(2*u*(i+.5)/width-u)-offset)-.49*w);
    if(dx>.83)continue;
    for(let j=0;j<height;j++){
      const dz=Math.max(0,Math.abs(samples[j])-halfLength);
      if(dz>.83)continue;
      const gap=Math.hypot(dx,dz),p=j*width+i;
      const contact=.63*Math.exp(-gap/.092)+.19*Math.exp(-gap/.245);
      mask[p]=Math.min(mask[p],Math.round(255*(1-contact)));
    }
  }
  // Keep these imprints on the same chart as the foot of the long
  // courses. Use a soft return into the soil around the broken edges.
  for(const {x,z,c,s,size} of spoil){
    const range=size*2.12;
    const lo=Math.max(0,Math.floor((x+u-range)*width/(2*u)));
    const hi=Math.min(width,Math.ceil((x+u+range)*width/(2*u)));
    for(let j=0;j<height;j++){
      const dz=samples[j]-z;
      if(Math.abs(dz)>range)continue;
      for(let i=lo;i<hi;i++){
        const dx=2*u*(i+.5)/width-u-x;
        const a=(c*dx-s*dz)/size,b=(s*dx+c*dz)/size;
        const edge=Math.max(0,Math.abs(b)-.84);
        const drift=Math.exp(-1.85*a*a-1.36*edge*edge);
        const bed=Math.exp(-8*a*a-7*edge*edge);
        const k=j*width+i;
        mask[k]=Math.min(mask[k],Math.round(255*(1-.29*drift-.43*bed)));
      }
    }
  }
  const texture=new DataTexture(mask,width,height,RedFormat);
  texture.name='Olympieion fill contact';
  texture.channel=1;
  texture.generateMipmaps=true;
  texture.minFilter=LinearMipMapLinearFilter;
  texture.magFilter=LinearFilter;
  texture.needsUpdate=true;
  return {texture,v:edges.map(j=>j/height)};
}

// The fill used to tile every two metres across an uninterrupted 102 m
// field. Concentrate vertices at the foot of the walls. Warp the grain
// in plan and vary the fines along a worn path, beneath the stones and
// at the perimeter. Reuse the gravel maps already loaded by the roads.
function exposedFill(g,spec,u,v,footprints){
  const {map,normalMap,roughnessMap}=getPbrSet('gravel_floor');
  const mat=new MeshStandardMaterial({map,normalMap,roughnessMap,vertexColors:true,roughness:.97});
  mat.name='olympieion:earth';
  declareFinish(mat,{kind:'mapped',variant:'precinctFill'});
  mat.normalScale.setScalar(.34);
  const m=new MeshBuilder(),uv=[],uv1=[];
  const {offset,halfLength}=spec.courses;
  const side=[1.4,3,5,7,offset-1.34,offset-.72,offset,offset+.72,offset+1.34,12.5,14,16,u];
  const xs=[...side.map(x=>-x).reverse(),0,...side];
  const rows=Array.from({length:51},(_,j)=>v*(1-j/25));
  const contact=fillContact(spec,u,rows);
  mat.aoMap=contact.texture;
  for(let j=0;j<rows.length;j++)for(let i=0;i<xs.length;i++){
    const x=xs[i],z=rows[j];
    const dry=vnoise3(x*.16,41,z*.11),fleck=vnoise3(x*.56,6,z*.47);
    const rut=Math.exp(-((x-1.7*Math.sin(z*.093))**2)/3.8);
    const base=Math.min(u-Math.abs(x),v-Math.abs(z));
    let edge=Math.hypot(Math.max(0,Math.abs(Math.abs(x)-offset)-.61),Math.max(0,Math.abs(z)-halfLength));
    for(const [cx,cz] of spec.drums)edge=Math.min(edge,Math.max(0,Math.hypot(x-cx,z-cz)-1.18));
    // Warm gravel lies in the low spots. Pale dust settles in broader
    // sweeps across the path and on the exposed perimeter.
    const dust=vnoise3(x*.27+z*.12,9,z*.072);
    let bank=0;
    for(const p of spoil){
      const dx=x-p.x,dz=z-p.z;
      const a=(p.c*dx-p.s*dz)/p.size,b=(p.s*dx+p.c*dz)/p.size;
      bank=Math.max(bank,Math.exp(-.31*a*a-.093*b*b));
    }
    const grit=.36+.43*dry+.23*fleck+.21*dust+.37*rut-.18*Math.exp(-edge*1.9)
      +.14*Math.exp(-base)-.27*bank;
    const k=m.v(x,deck,z,0,1,0,[grit,grit*(.85+.18*dust),grit*(.72+.27*dust+.08*fleck),0]);
    uv.push(.47*x+.19*z+.34*dry,.47*z-.19*x+.26*fleck);
    uv1.push((x+u)/(2*u),contact.v[j]);
    if(i&&j)m.q(k-xs.length-1,k-xs.length,k,k-1);
  }
  const geo=add(g,m,mat,'exposed-fill',true);
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geo.setAttribute('uv1',new Float32BufferAttribute(uv1,2));

  // Wind-blown fines lodge against each foot. The first ring penetrates
  // the stone and the last drops below the walking plane. Narrow contact
  // occlusion alone cannot close a gap in the biased direct sun shadow.
  const apron=new MeshBuilder(),grain=[],rng=mulberry32(406113);
  function sediment(x,z,h,nx,nz,tint){
    const inv=1/Math.hypot(nx,1,nz);
    apron.v(x,deck+h,z,inv*nx,inv,inv*nz,shade(tint,.9));
    grain.push(.47*x+.19*z+.34*vnoise3(x*.16,41,z*.11),
               .47*z-.19*x+.26*vnoise3(x*.56,6,z*.47));
  }
  for(const [cx,cz] of spec.drums){
    const count=28,phase=rng()*Math.PI*2;
    const start=apron.count;
    for(let i=0;i<count;i++){
      const angle=phase+i*Math.PI*2/count;
      const a=Math.cos(angle),b=Math.sin(angle);
      const drift=.5+.25*Math.sin(angle*3+phase)+.25*Math.sin(angle*5);
      const height=.04+.026*drift+.012*rng();
      for(const [r,h,tint,slope] of [[1.135,height,.09,.48],
        [1.24+.05*drift,height*.47,.46+.14*rng(),.24],
        [1.36+.22*drift+.09*rng(),-.014,.87+.13*rng(),0]]){
        sediment(cx+a*r,cz+b*r,h,slope*a,slope*b,tint);
      }
      const k=start+3*i,next=start+3*((i+1)%count);
      for(let j=0;j<2;j++)apron.q(k+j,next+j,next+j+1,k+j+1);
    }
  }
  // Use the same draw for shallow ridges of fines in the lee of the
  // long walls. Both ends run into the bed instead of ending in a cut.
  const radius=spec.courses.width*.5;
  for(const wall of [-offset,offset])for(const face of [-1,1]){
    const count=48;
    for(let i=0;i<=count;i++){
      const z=face*halfLength*(2*i/count-1);
      const drift=.61*vnoise3(wall,face,z*.24)+.39*rng();
      const height=i&&i<count?.011+.069*drift:-.02;
      const k=apron.count;
      sediment(wall+face*(radius-.072),z,height,.31*face,0,.17);
      sediment(wall+face*(radius+.06+.085*drift),z,height*.51,.16*face,0,.47+.19*rng());
      sediment(wall+face*(radius+.29+.61*drift),z,-.018,0,0,.8+.18*rng());
      if(i)for(let j=k;j<k+2;j++)apron.q(j-3,j,j+1,j-2);
    }
  }
  // The five corners of each broken slab sit below the fill. At sunset
  // the biased cast shadow starts a little way beyond that intersection.
  // Pack dark grit against each actual edge and taper it into the fill.
  for(const {center:[cx,cz],base,shoulder} of footprints){
    const start=apron.count;
    for(let i=0;i<base.length;i++){
      const [x,y,z]=base[i],[a,b,c]=shoulder[i];
      const t=(deck-y)/(b-y),px=x+(a-x)*t,pz=z+(c-z)*t;
      const r=Math.hypot(px-cx,pz-cz),dx=(px-cx)/r,dz=(pz-cz)/r;
      const h=.017+.008*rng();
      for(const [d,lift,slope,tint] of [[-.024,h,.35,.021],
        [.044+.018*rng(),h*.6,.23,.194],[.129+.037*rng(),-.011,0,.89]]){
        sediment(px+d*dx,pz+d*dz,lift,dx*slope,dz*slope,tint);
      }
      const k=start+3*i,next=start+3*((i+1)%base.length);
      for(let j=0;j<2;j++)apron.q(k+j,k+j+1,next+j+1,next+j);
    }
  }
  const fines=mat.clone();
  fines.aoMap=null;
  const drift=add(g,apron,fines,'drum-sediment');
  drift.setAttribute('uv',new Float32BufferAttribute(grain,2));
}

export function addArchaicOlympieion(g,spec,poros,limestone){
  const rng=mulberry32(4060510),wear=mulberry32(406108),growth=mulberry32(406082);
  const paving=new MeshBuilder(),stone=new MeshBuilder(),drums=new MeshBuilder();
  const straw=new MeshBuilder();
  perimeter(paving,spec,rng);
  const u=spec.W/2-2.8,v=spec.L/2-2.8;
  for(const {x,start,end,tier,width,covered} of olympieionCourses(spec)){
    row((end-start)*.5,rng,(center,d)=>{
      const z=(start+end)*.5+center;
      courseStone(stone,x,z,deck+tier*courseHeight,width,d-.013,rng,!covered(z));
      if(!tier&&wear()>.25)weathering(stone,straw,x+(wear()>.5?1:-1)*.99,z,wear);
      if(!tier&&growth()<.29)rosette(straw,x+(growth()>.5?1:-1)*.81,z-.47,growth);
    });
  }
  for(const [x,z,h] of spec.drums){
    drum(drums,x,z,h,rng);
    for(const side of [-1,1]){
      const a=(side<0?Math.PI:0)+.51+growth()*.77;
      rosette(straw,x+1.384*Math.cos(a),z+1.384*Math.sin(a),growth);
    }
    for(let i=0;i<6;i++){
      const a=i*2.4+wear()*.74;
      const q=x+1.52*Math.cos(a);
      if(Math.abs(q)<u-.44)weathering(stone,straw,q,z+1.52*Math.sin(a),wear);
    }
  }
  const footprints=remnants(stone,straw);
  add(g,paving,poros,'archaic-foundations',true);
  exposedFill(g,spec,u,v,footprints);
  add(g,stone,poros,'incomplete-courses');
  // Back-face shadow maps alone sample the very last centimetre of
  // stone beside the gravel. The normal bias can skip it completely.
  // Also retain the light-facing shoulder, without changing the shared
  // material used elsewhere in Athens.
  const drumStone=limestone.clone();
  drumStone.shadowSide=DoubleSide;
  add(g,drums,drumStone,'abandoned-drums');
  // The wide aerial map can shadow a drum with its own flat cap at
  // grazing angles. Offset the shadow depth by a fraction of a texel,
  // scaling with light-space slope so the close map keeps tight contact.
  const drumMesh=g.getObjectByName('olympieion:abandoned-drums');
  drumMesh.userData.noMerge=true;
  drumMesh.customDepthMaterial=new MeshDepthMaterial({polygonOffset:true,polygonOffsetFactor:.68});
  const grass=new MeshStandardMaterial({side:DoubleSide,vertexColors:true,roughness:.94});
  grass.name='olympieion:dry-grass';grows(declareFinish(grass,{kind:'leaf'}),'grass');
  grass.userData.groundFlora=true;
  add(g,straw,grass,'dry-grass');
}
