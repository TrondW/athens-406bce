// One-off repairs for the film: animals at their proper size with a coat that
// looks like hair, and a vineyard in the week of the harvest.
import * as T from 'three';
import {kit,palette} from './house-front-kit.js';
import {goodsMaterial} from './house-fronts.js';

// The scanned horse stands about 1.1 m at the shoulder. Bones and the Parthenon
// frieze suggest about 1.35 m. The donkey is small by the same measure.
const grow={horse_standing:1.24,donkey_standing:1.16,goat_grazing:1.08};
const coats=[[1,.92,.80],[.50,.44,.40],[1.30,1.24,1.10],[.74,.62,.50],[.92,.80,.62],[1.12,1.08,1.02]];

function hair(texture,calm){
  const im=texture?.image;if(!im?.width)return texture;
  const w=im.width,h=im.height,c=new OffscreenCanvas(w,h),x=c.getContext('2d');
  x.filter=`saturate(${calm})`;x.drawImage(im,0,0,w,h);x.filter='none';
  // Short strokes, lighter and darker, along the map's own grain.
  let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<w*h/26;i++){
    const a=.05+.10*r();x.strokeStyle=r()<.5?`rgba(0,0,0,${a})`:`rgba(255,236,205,${a*.8})`;x.lineWidth=.6+r()*.8;
    const u=r()*w,v=r()*h,d=3+r()*7;x.beginPath();x.moveTo(u,v);x.lineTo(u+d*(r()-.5)*.8,v+d);x.stroke();
  }
  const t=new T.CanvasTexture(c);t.colorSpace=texture.colorSpace;t.flipY=texture.flipY;t.wrapS=texture.wrapS;t.wrapT=texture.wrapT;t.anisotropy=8;
  return t;
}

export function filmDetail(root,heightAt){
  const sized=new Set(),maps=new Map(),color=new T.Color();let roots=null;
  root.traverse(o=>{
    if(o.name==='Kerameikos:vine-roots')roots=o;
    const id=/^animals:([a-z_]+)/.exec(o.name)?.[1];
    if(!o.isInstancedMesh||!grow[id]&&!/^(dog|donkey|ox|sheep|goat)/.test(id??''))return;
    if(grow[id]&&!sized.has(o.geometry)){sized.add(o.geometry);o.geometry.scale(grow[id],grow[id],grow[id]);o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox()}
    if(o.boundingSphere)o.computeBoundingSphere();
    const m=o.material;if(/:part[1-9]/.test(o.name)&&!/hair/.test(m.name)||!m.map)return;
    const calm=id==='horse_standing'?.52:.72;
    if(!maps.has(m.map)){const t=hair(m.map,calm);maps.set(m.map,t);maps.set(t,t)}
    m.map=maps.get(m.map);m.roughness=.80;m.needsUpdate=true;
    if(id==='horse_standing'&&o.instanceColor)for(let i=0;i<o.count;i++){
      const a=o.instanceMatrix.array,k=Math.abs(Math.round(a[i*16+12]*3+a[i*16+14]*5))%coats.length;
      o.setColorAt(i,color.setRGB(...coats[k]));o.instanceColor.needsUpdate=true;
    }
  });
  const group=new T.Group();group.name='film:harvest';
  if(!roots)return group;
  const goods=goodsMaterial(),M=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),one=new T.Vector3();
  const bunch=(seed,c)=>{const k=kit('bunch/'+seed);
    k.rod([0,.03,0],[0,-.02,0],.004,palette.wood,5);
    for(let i=0;i<46;i++){const t=i/46,r=.047*(1-t)**.62*(t<.12?.7+2.5*t:1),a=i*2.4;k.ball(.0125,c.map(v=>v*k.rng.range(.7,1.35)),[Math.cos(a)*r,-.02-.155*t,Math.sin(a)*r],[1,1.1,1],[],1)}
    return k.done()};
  const crop=k=>{k.basket(.23,.30,palette.straw,[0,0,0]);for(let i=0;i<150;i++){const a=i*2.4,d=.20*Math.sqrt((i%75)/75);k.ball(.019,[[.055,.018,.060],[.085,.022,.050],[.17,.20,.06]][i%9?i%2:2],[Math.cos(a)*d,.285+.055*(1-(d/.2)**2)+(i<75?0:.018),Math.sin(a)*d],[1,1,1],[],1)}
    for(let i=0;i<4;i++)k.box(.09,.003,.08,palette.green,[.13*Math.cos(i*1.7),.345,.13*Math.sin(i*1.7)],[.3*i,i,.25])};
  const full=kit('crop');crop(full);
  const shapes=[bunch(0,[.050,.018,.062]),bunch(1,[.085,.020,.048]),bunch(2,[.20,.235,.070]),full.done()],lists=[[],[],[],[]];
  const a=roots.instanceMatrix.array,noise=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
  for(let i=0;i<roots.count;i++){
    const x=a[i*16+12],y=a[i*16+13],z=a[i*16+14];
    for(let j=0;j<6;j++){
      const t=noise(i,j)*2-1,off=(noise(i,j+20)-.5)*.34,s=.85+.5*noise(i,j+30);
      M.compose(new T.Vector3(x+t*.95-off*.3,y+.42+.34*noise(i,j+10),z-t*.34+off),q.setFromAxisAngle(up,noise(i,j+40)*6.3),one.setScalar(s));
      lists[noise(i,3)<.12?2:j%2].push(M.clone());
    }
    if(i%6===2){const bx=x+.5,bz=z+1.05;M.compose(new T.Vector3(bx,heightAt(bx,bz)-.01,bz),q.setFromAxisAngle(up,i),one.setScalar(.9+.2*noise(i,9)));lists[3].push(M.clone())}
  }
  shapes.forEach((g,i)=>{if(!lists[i].length)return;const m=new T.InstancedMesh(g,goods,lists[i].length);lists[i].forEach((x,j)=>m.setMatrixAt(j,x));m.name='film:harvest-'+i;m.castShadow=m.receiveShadow=true;group.add(m)});
  roots.parent.add(group);
  return group;
}
