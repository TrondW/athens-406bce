// Peisistratid Olympieion, east towards local +Z. The two lowest steps
// and rough drums are attested. Surviving positions, weathering, the lines
// of the walls and the exposed fill are a proposal for the long hiatus.
import {DataTexture,Float32BufferAttribute,LinearFilter,LinearMipMapLinearFilter,Mesh,MeshStandardMaterial,DoubleSide,RedFormat} from 'three/webgpu';
import {MeshBuilder,boxC,vnoise3} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {mulberry32} from '../core/rng.js';
import {getPbrSet} from '../materials/pbr_textures.js';
import {olympieionCourses,olympieionDeck as deck,courseHeight} from './olympieion-plan.js';

const shade=(v,warm=1)=>[v,v*warm,v*warm*warm,0];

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
  // Preserve a dressing band around the bed. Break the outer edge with
  // short irregular chips rather than shading a mathematically perfect disk.
  const edges=Array.from({length:n},(_,i)=>{
    const a=phase-i*2*Math.PI/n;
    const point=(r,t)=>[x+Math.cos(a)*r,y+t,z+Math.sin(a)*r];
    const loss=.012+.095*rng()**5;
    return [point(1.153,0),point(1.19+.022*rng(),.07),
      point(1.168+.024*rng(),h-.036-loss),point(1.15-loss,h+.015),point(.914,h+.015),point(.889,h-.007)];
  });
  const k=.83+.17*rng();
  for(let i=0;i<n;i++){
    const a=edges[i],b=edges[(i+1)%n];
    for(let j=0;j<a.length-1;j++)
      m.quadP(a[j],b[j],b[j+1],a[j+1],shade(k*[.61,.97,.94,1,.74][j],.947));
    m.triP([x,y+h-.007,z],a[5],b[5],shade(k*.9,.954));
  }
}

// Scatter in the lee of stones, with a clear path through the middle.
// These low plants and chips are cosmetic, outside the walkable batch.
function weathering(rubble,straw,x,z,rng){
  const count=4+Math.floor(11*rng());
  for(let i=0;i<count;i++){
    const u=x+(rng()-.5)*.84,v=z+(rng()-.5)*.82,r=.016+.104*rng()**3;
    const color=shade(.53+.56*rng(),.93);
    const ring=Array.from({length:5},(_,j)=>{
      const a=1.256637*j+.32*rng();
      return [u+Math.sin(a)*r,deck-.012,v+Math.cos(a)*r*.76];
    });
    for(let j=0;j<5;j++)
      rubble.triP(ring[j],ring[(j+1)%5],[u+r*.21,deck+r*.64,v-r*.065],color);
  }
  if(rng()<.46)return;
  const height=.12+.26*rng();
  for(let i=0;i<18;i++){
    const a=i*2.4,c=Math.cos(a),s=Math.sin(a),t=.35+.65*rng(),r=height*(1-.75*t);
    const p=(reach,y,width)=>[x+c*reach-s*width,deck+y,z+s*reach+c*width];
    const A=p(r*.24,-.012,-.012),B=p(r*.24,-.012,.012);
    const C=p(r*.51,t*height*.58,.008),D=p(r*.51,t*height*.58,-.008);
    const tone=.5+rng()*.46;
    straw.quadP(A,B,C,D,[.56*tone,.52*tone,.19*tone,0]);
    straw.triP(D,C,p(r,t*height,0),[tone,.88*tone,.38*tone,0]);
  }
}

// Low leaves shelter against stone where the taller grasses have dried.
// Give each rosette a tight centre, folded leaves and a few brown tips.
function rosette(m,x,z,rng){
  const size=.11+.17*rng(),phase=rng()*6.28;
  for(let j=0;j<7;j++){
    const a=phase+2.4*j,c=Math.cos(a),s=Math.sin(a),lift=.22+.62*j/6;
    const reach=(1-.63*lift)*size*(.73+.36*rng()),h=lift*size;
    const width=size*(.075+.062*rng()),dry=j<2&&rng()<.76;
    const p=(d,y,w)=>[x+c*d-s*w,deck+y,z+s*d+c*w];
    const base=p(0,-.009,0),tip=p(reach,h*.7,0);
    const ridge=p(.63*reach,h,0),t=.66+.47*rng();
    const tone=dry?[.51,.35,.104]:[.19,.232,.073];
    for(const side of [-1,1]){
      const lip=p(.53*reach,.8*h,side*width);
      const color=k=>[t*tone[0]*k,t*tone[1]*k,t*tone[2]*k,0];
      const k=side<0?.79:1;
      const ring=side>0?[base,lip,tip]:[tip,lip,base];
      m.triP(ring[0],ring[1],ridge,color(k*(side>0?.61:1)));
      m.triP(ridge,ring[1],ring[2],color(k*(side>0?1:.61)));
    }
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
function drumContact(drums,u,rows){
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
  const texture=new DataTexture(mask,width,height,RedFormat);
  texture.name='Olympieion drum contact';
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
function exposedFill(g,spec,u,v){
  const {map,normalMap,roughnessMap}=getPbrSet('gravel_floor');
  const mat=new MeshStandardMaterial({map,normalMap,roughnessMap,vertexColors:true,roughness:.97});
  mat.name='olympieion:earth';
  mat.normalScale.setScalar(.34);
  const m=new MeshBuilder(),uv=[],uv1=[];
  const {offset,halfLength}=spec.courses;
  const side=[1.4,3,5,7,offset-1.34,offset-.72,offset,offset+.72,offset+1.34,12.5,14,16,u];
  const xs=[...side.map(x=>-x).reverse(),0,...side];
  const rows=Array.from({length:51},(_,j)=>v*(1-j/25));
  const contact=drumContact(spec.drums,u,rows);
  mat.aoMap=contact.texture;
  for(let j=0;j<rows.length;j++)for(let i=0;i<xs.length;i++){
    const x=xs[i],z=rows[j];
    const dry=vnoise3(x*.16,41,z*.11),fleck=vnoise3(x*.56,6,z*.47);
    const rut=Math.exp(-((x-1.7*Math.sin(z*.093))**2)/3.8);
    const base=Math.min(u-Math.abs(x),v-Math.abs(z));
    let edge=Math.hypot(Math.max(0,Math.abs(Math.abs(x)-offset)-.61),Math.max(0,Math.abs(z)-halfLength));
    for(const [cx,cz] of spec.drums)edge=Math.min(edge,Math.max(0,Math.hypot(x-cx,z-cz)-1.18));
    const grit=.58+.37*dry+.19*fleck+.26*rut-.18*Math.exp(-edge*1.9)+.15*Math.exp(-base);
    const k=m.v(x,deck,z,0,1,0,[grit,grit*(.9+.12*dry),grit*(.8+.21*fleck),0]);
    uv.push(.47*x+.19*z+.34*dry,.47*z-.19*x+.26*fleck);
    uv1.push((x+u)/(2*u),contact.v[j]);
    if(i&&j)m.q(k-xs.length-1,k-xs.length,k,k-1);
  }
  const geo=add(g,m,mat,'exposed-fill',true);
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geo.setAttribute('uv1',new Float32BufferAttribute(uv1,2));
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
  add(g,paving,poros,'archaic-foundations',true);
  exposedFill(g,spec,u,v);
  add(g,stone,poros,'incomplete-courses');
  add(g,drums,limestone,'abandoned-drums');
  const grass=new MeshStandardMaterial({side:DoubleSide,vertexColors:true,roughness:.94});
  grass.name='olympieion:dry-grass';
  grass.userData.groundFlora=true;
  add(g,straw,grass,'dry-grass');
}
