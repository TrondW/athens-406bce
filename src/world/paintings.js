// Painted boards, painted walls and signs. The pictures are drawn by
// pipeline/mural and lie in compressed sheets (assets/paintings). A sheet is
// fetched as the walker comes near one of its pictures and given back when he
// is far off. One small sheet holds every picture at low size: that is what one
// sees from afar and until the great sheet has come.
import {BufferAttribute,BufferGeometry,Color,DataTexture,Group,Mesh,MeshStandardMaterial,Quaternion,SRGBColorSpace,Euler,Sphere,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import list from '../data/paintings.js';
import {compressed} from '../sculpt/gallery.js';
import {declareFinish} from '../materials/finish.js';
import {kit,kitMaterial} from './sanctuary-surface.js';

export const BUDGET=72e6;                 // bytes on the card for all pictures together
const skins=new Map(),hung=new Set(),places=new WeakMap();
let little=null;                         // the small sheet of all pictures
export const picture=name=>list.pictures[name]??null;
export const pictureNames=()=>Object.keys(list.pictures);

// What the brush leaves, too fine for the sheets and seen within a few metres:
// streaks where the colour lies thinner over the light ground, a low edge to
// the paint, and wax that shines unevenly. "board" is the place on the panel in metres.
const brush=/* glsl */`
varying vec2 vBoard;
float bhHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y);}
float bhNoise(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(bhHash(i),bhHash(i+vec2(1,0)),f.x),mix(bhHash(i+vec2(0,1)),bhHash(i+vec2(1,1)),f.x),f.y);}
float bhHair(vec2 p){return bhNoise(p*vec2(17.,260.))*.62+bhNoise(p*vec2(34.,760.)+9.)*.38;}
// Crackle of the chalk ground, cells of about a centimetre, longer up the grain. w: width of a pixel in cells.
float bhCrack(vec2 p,float w){
  vec2 q=p*vec2(105.,66.);q+=(vec2(bhNoise(q*.6),bhNoise(q*.6+7.))-.5)*1.5;vec2 i=floor(q),f=fract(q);float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float d=length(g+vec2(bhHash(i+g),bhHash(i+g+31.7))-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}
  return (1.-smoothstep(0.,.035+w,b-a))*min(1.,.06/(.03+w));
}
float bhStroke(vec2 p){return mix(bhHair(mat2(.14,-.99,.99,.14)*p),bhHair(mat2(.62,-.785,.785,.62)*p+5.),smoothstep(.45,.75,bhNoise(p*5.)));}
`;
function paint(m){
  m.customProgramCacheKey=()=>'athens-painting';
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 board;varying vec2 vBoard;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBoard=board;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+brush)
      .replace('#include <map_fragment>',`#include <map_fragment>
      const vec3 bhGround=vec3(.80,.69,.49);
      float bhNear=1.-smoothstep(1.6,5.,length(vViewPosition)),bhLay=0.,bhS=.5;
      if(bhNear>.01){
        bhS=bhStroke(vBoard);vec3 d=diffuseColor.rgb-bhGround;bhLay=clamp(length(d)*1.6,0.,1.);
        // The black of the outline lies thick, and dark colours let little of the ground through.
        diffuseColor.rgb=max(bhGround+d*(1.+(bhS-.54)*mix(.05,.19,smoothstep(.06,.42,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))))*bhNear*smoothstep(.012,.05,max(diffuseColor.r,diffuseColor.b))),0.);
        diffuseColor.rgb*=1.+(bhNoise(vBoard*vec2(900.,60.))-.5)*.05*bhNear;
        float bhIn=1.-smoothstep(.7,1.3,length(vViewPosition));
        if(bhIn>.01)diffuseColor.rgb*=1.-.34*bhIn*smoothstep(.42,.66,bhNoise(vBoard*2.6+3.))*bhCrack(vBoard,length(fwidth(vBoard))*85.);
      }`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-.10*bhLay+(bhS-.5)*.30*bhNear,.3,1.);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(bhNear>.01){
        float h=(bhLay*.00016+bhS*.00010)*bhNear;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
        normal=normalize(abs(det)*normal-sign(det)*(dFdx(h)*r1+dFdy(h)*r2));
      }`);
  };
  return m;
}
function skin(sheet){
  if(skins.has(sheet))return skins.get(sheet);
  const {colour,bytes}=list.sheets[sheet],c=new Color(colour).convertLinearToSRGB();
  const plain=new DataTexture(new Uint8Array([c.r*255,c.g*255,c.b*255,255]),1,1);plain.colorSpace=SRGBColorSpace;plain.needsUpdate=true;
  // Wax and egg leave a little sheen.
  const material=declareFinish(new MeshStandardMaterial({name:'Painting · '+sheet,map:plain,roughness:.62,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-6}),{kind:'mapped'});
  // The finish would draw a copy of this material and never see the picture arrive.
  paint(material).userData.keepShader=true;
  const s={sheet,bytes,plain,material,state:'away',near:Infinity};skins.set(sheet,s);return s;
}

// A mesh shows its own sheet when that is here, else its place on the small one.
const show=(mesh,s)=>{const u=places.get(mesh);if(u)mesh.geometry.setAttribute('uv',little&&s.state!=='here'?u.small:u.full)};
const turnTo=s=>{s.material.map=s.state==='here'?s.texture:little??s.plain;for(const h of hung)if(h.skin===s){const m=h.mesh.deref();if(m)show(m,s)}};

// One picture: {name, at:[x,y,z] the middle of its lower edge, turn, lean, w, h}.
// Without a size it takes its own. The pictures of one call share a mesh for each sheet.
export function paintings(items,{name='paintings',reach=60}={}){
  const g=new Group(),bySheet=new Map(),p=new Vector3(),q=new Quaternion(),e=new Euler();g.name=name;
  for(const it of items){
    const pic=picture(it.name);if(!pic)throw Error('No picture '+it.name);
    const h=it.h??(it.w?it.w*pic.h/pic.w:pic.h),w=it.w??h*pic.w/pic.h;q.setFromEuler(e.set(it.lean??0,it.turn??0,it.roll??0,'YXZ'));
    for(const [sheet,u0,v0,u1,v1,a,b] of pic.parts){
      if(!bySheet.has(sheet))bySheet.set(sheet,{pos:[],nor:[],uv:[],low:[],board:[],idx:[]});
      const m=bySheet.get(sheet),n=m.pos.length/3,f=it.flip?-1:1;p.set(0,0,1).applyQuaternion(q);const nor=p.toArray(),[U0,V0,U1,V1]=pic.small??[0,0,1,1],U=x=>U0+(U1-U0)*x;
      for(const [x,y,u,v] of [[a,0,u0,v1],[b,0,u1,v1],[b,1,u1,v0],[a,1,u0,v0]]){p.set(f*(x-.5)*w,y*h,0).applyQuaternion(q);m.pos.push(p.x+it.at[0],p.y+it.at[1],p.z+it.at[2]);m.nor.push(...nor);m.uv.push(u,v);m.low.push(U(x),y?V0:V1);m.board.push(x*w+(items.indexOf(it)*3.7)%41,y*h)}
      m.idx.push(...(f>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]).map(i=>i+n));
    }
  }
  for(const [sheet,m] of bySheet){
    const b=new BufferGeometry();for(const [k,s,a] of [['position',3,m.pos],['normal',3,m.nor],['uv',2,m.uv],['board',2,m.board]])b.setAttribute(k,new BufferAttribute(new Float32Array(a),s));
    b.setIndex(m.idx);b.computeBoundingSphere();b.computeBoundingBox();
    const s=skin(sheet),mesh=new Mesh(b,s.material);places.set(mesh,{full:b.attributes.uv,small:new BufferAttribute(new Float32Array(m.low),2)});show(mesh,s);mesh.name=name+':'+sheet;mesh.receiveShadow=true;mesh.castShadow=mesh.userData.castShadow=false;mesh.userData.noMerge=true;mesh.userData.streetDetailMaxDist=reach*3;
    hung.add({mesh:new WeakRef(mesh),skin:s,reach});g.add(mesh);
  }
  return g;
}

// Pictures side by side on a wall that runs from a to b, [x,z], as one reads it
// from left to right. y is the height of their middles.
export function row(names,a,b,y,{off=.03,scale=1,...rest}={}){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),d=[(b[0]-a[0])/L,(b[1]-a[1])/L],turn=Math.atan2(-d[1],d[0]),size=names.map(n=>{const q=picture(n);if(!q)throw Error('No picture '+n);return [q.w*scale,q.h*scale]});
  const gap=(L-size.reduce((s,q)=>s+q[0],0))/(names.length+1);let u=gap;
  return names.map((name,i)=>{const [w,h]=size[i],m=u+w/2;u+=w+gap;return {name,w,h,turn,at:[a[0]+d[0]*m-d[1]*off,y-h/2,a[1]+d[1]*m+d[0]*off],...rest}});
}

// Light wooden frames with bronze nails, and the boards behind them.
const oak=[.20,.125,.066],nail=[.30,.19,.07];
export function frames(items,{wide=.045,deep=.028,back=.02,colour=oak,cord=false,far=130,name='frames'}={}){
  const all=[],q=new Quaternion(),e=new Euler();
  items.forEach((it,n)=>{
    const pic=picture(it.name),h=it.h??(it.w?it.w*pic.h/pic.w:pic.h),w=it.w??h*pic.w/pic.h,k=kit('frame/'+name+n),t=wide*(it.frame??1);
    k.as('wood',()=>{
      // The back lies well behind the picture: seen from afar the two would else flicker through each other.
      k.box(w+t,h+t,.006,colour.map(v=>v*.7),[0,h/2,-back-.003]);
      for(const s of [-1,1]){const d=deep+back-.010;k.box(w+2*t,t,d,colour,[0,h/2+s*(h/2+t/2-.004),deep-.012-d/2]);k.box(t,h-.006,d-.002,colour,[s*(w/2+t/2-.004),h/2,deep-.013-d/2])}
    });
    const m=Math.max(2,Math.round(w/.55));
    for(let i=0;i<m;i++)for(const s of [-1,1])k.ball(Math.min(.008,t*.24),nail,[-w/2+w*(i+.5)/m,h/2+s*(h/2+t/2-.004),deep-.011],[1,1,.6],[],1);
    // Small boards hang by a cord from a peg.
    if(it.cord??cord){const y=h+t+w*.30;k.as('cloth',()=>k.cord([[-w*.32,h+t*.6,.004],[-w*.12,h+w*.2,.006],[0,y,.010],[w*.12,h+w*.2,.006],[w*.32,h+t*.6,.004]],.0028,[.42,.31,.17],14,4));k.rod([0,y-.004,-.02],[0,y+.004,.032],.006,nail,6)}
    const g=k.done();q.setFromEuler(e.set(it.lean??0,it.turn??0,it.roll??0,'YXZ'));g.applyQuaternion(q);g.translate(...it.at);all.push(g);
  });
  const mesh=new Mesh(mergeGeometries(all),kitMaterial());all.forEach(g=>g.dispose());
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;mesh.userData.streetDetailMaxDist=far;return mesh;
}

export function mountPaintings(engine){
  const ball=new Sphere(),stats={sheets:0,bytes:0,most:0,asked:0};let tick=0,busy=0;
  const away=s=>{if(s.state!=='here')return;s.state='away';turnTo(s);s.texture.dispose();s.texture=null;stats.bytes-=s.bytes;stats.sheets--};
  async function fetchSheet(s){
    s.state='coming';busy++;stats.asked++;
    try{s.texture=await compressed('../paintings/'+s.sheet+'.ktx2',true);s.state='here';turnTo(s);stats.bytes+=s.bytes;stats.sheets++;stats.most=Math.max(stats.most,stats.bytes)}
    catch(e){s.state='lost';console.warn('painting',s.sheet,e.message)}
    finally{busy--}
  }
  let asked=false;
  async function fetchSmall(){
    asked=true;
    try{little=await compressed('../paintings/small.ktx2',true);stats.bytes+=list.small.bytes;for(const s of skins.values())if(s.state!=='here')turnTo(s)}
    catch(e){console.warn('painting small',e.message)}
  }
  engine.onUpdate(()=>{
    if(tick++%12)return;
    for(const s of skins.values())s.near=Infinity;
    for(const h of hung){
      const mesh=h.mesh.deref();if(!mesh){hung.delete(h);continue}
      let root=mesh;while(root.parent)root=root.parent;if(root!==engine.scene)continue;
      ball.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld);
      // One is the edge of its reach: a small sign is called for later than a great wall.
      h.skin.near=Math.min(h.skin.near,Math.max(0,ball.distanceToPoint(engine.camera.position))/h.reach);
    }
    const all=[...skins.values()].sort((a,b)=>a.near-b.near);
    if(!asked&&all[0]?.near<5)fetchSmall();
    for(const s of all)if(s.near>1.5)away(s);
    for(const s of all){
      if(busy>1)break;
      if(s.near>1||s.state!=='away')continue;
      // Make room by giving back what is farther off than this one.
      for(const o of [...all].reverse()){if(stats.bytes+s.bytes<=BUDGET||o.near<=s.near*1.15)break;away(o)}
      if(stats.bytes+s.bytes>BUDGET)break;
      fetchSheet(s);
    }
  });
  return engine.paintings=stats;
}
