// The bend between the southern hillside and the Agrai crossing. Keep the
// open route on the upper bank. Below it, group shingle along old wash lines,
// with sedges at the wet edge and straw on the dry shoulder.
import {BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry,
  InstancedMesh, Mesh, MeshStandardMaterial, Object3D} from 'three/webgpu';
import {ANCIENT_STREAMS,distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {approachTexture,originX,originZ,planSpan} from '../city/house-approaches.js';
import {RNG} from '../core/rng.js';

const river=ANCIENT_STREAMS.ilissos;
const bend=river.pts[3];
const tau=Math.PI*2;
const left=482,right=626;
const edge=(x,z)=>distToPolylineWithTangent(x,z,river.pts).dist-river.width*.5;
function station(x) {
  const [u,v]=river.pts[x<bend[0]?4:2];
  const slope=(v-bend[1])/(u-bend[0]), ratio=Math.hypot(1,slope);
  return {z:bend[1]+slope*(x-bend[0]),ratio,slope};
}

// Modulate the existing terrain field. The waterline follows the drawn
// ribbon rather than a plane at constant elevation. Leave both ends soft.
export function shadeShore(chart){
  const {width:n,data}=chart.image;
  const step=planSpan/n;
  for(let i=Math.floor((left-originX)/step);i<=(right-originX)/step;i++){
    const x=originX+(i+.5)*step;
    const {z,ratio}=station(x);
    const fade=Math.max(0,Math.min(1,(x-left)/14,(right-x)/14));
    for(let j=Math.floor((z-originZ-25)/step);j<=(z-originZ+25)/step;j++){
      const p=originZ+(j+.5)*step;
      const wet=edge(x,p);
      const t=x+p*.25;
      const drift=wet+.55*Math.sin(t*1.36)+.37*Math.sin(p*3.6+x);
      const tide=Math.exp(-.34*Math.max(0,drift));
      const wrack=Math.exp(-.64*(drift-3.1-.9*Math.sin(t*.45))**2);
      const bank=(p-z)/ratio;
      const path=p<z?Math.exp(-1.2*(bank+13+.8*Math.sin(t*.24))**2):0;
      const grass=p<z?Math.exp(-.0625*(bank+16)**2)*
        (.5+.2*Math.sin(x*1.3+p*.72)+.3*Math.sin(x*.43+p*.59)):0;
      const k=2*(j*n+i);
      data[k]=Math.max(data[k],Math.round(fade*(196*tide+42*wrack+109*grass+36*path)));
      data[k+1]=Math.max(data[k+1],Math.round(fade*(110*tide+50*wrack+94*path)));
    }
  }
  chart.needsUpdate=true;
}

export function shorePlan(soil){
  const cells=[];
  for(let start=left;start<right;start+=48){
    const rng=new RNG('ilissos/'+start);
    const stones=[],tufts=[],wood=[];
    const put=(pool,x,z,fields)=>{
      const y=soil(x,z);
      if(Number.isFinite(y)&&edge(x,z)>.19)pool.push({x,z,y,...fields});
    };
    for(const side of [-1,1]){
      function place(pool,x,offset,fields){
        const at=station(x);
        put(pool,x,at.z+side*(river.width*.5+offset)*at.ratio,fields);
      }
      for(let i=0;i<26;i++){
        const x=start+rng.random()*48;
        const strip=i%3===0?rng.range(2.1,4.7):rng.range(.18,1.8);
        const length=rng.range(.7,2.6), width=rng.range(.15,.62);
        const count=rng.int(9,22);
        for(let j=0;j<count;j++){
          const [u,v]=rng.disk();
          const size=(.022+.15*rng.random()**2)*(1-.5*Math.abs(u));
          const distance=strip+width*v+.24*u;
          place(stones,x+u*length,distance,{size,yaw:rng.random()*tau,
            color:rng.pick([0xa3967c,0x897961,0x6f685b,0xc1b394,0x706458,0x51473a]),
            wet:distance<.95,flat:rng.range(.34,.68)});
        }
      }
      for(let i=0;i<21;i++){
        const x=start+rng.random()*48;
        const dry=i>=10;
        const line=dry?(i%2?rng.range(4,6.6):rng.range(10.2,17.5)):rng.range(.47,2.2);
        const count=rng.int(3,8);
        for(let j=0;j<count;j++){
          const [u,v]=rng.disk(), size=rng.range(.5,1.2)*(1-.37*Math.abs(u));
          place(tufts,x+u*1.8,line+v*.65,{size:dry?size*.53:size,yaw:rng.random()*tau,
            color:dry?rng.pick([0xc6ac70,0xaa955b,0x9e955d]):rng.pick([0x798341,0x696c31,0x979552])});
        }
      }
      for(let i=0;i<5;i++){
        const x=start+rng.random()*48;
        place(wood,x,rng.range(1.2,4),{size:rng.range(.42,1.6),
          yaw:Math.atan(station(x).slope)+rng.gauss(0,.25)});
      }
    }
    // A few deposits left by higher water. Pebbles grade out from a
    // snag or a rooted clump into fines rather than filling the footway.
    const rngHigh=new RNG('ilissos/high/'+start);
    for(let i=0;i<20;i++){
      const x=start+(i+rngHigh.range(.13,.94))*2.4;
      const {slope,ratio,z}=station(x);
      const bank=i%2===0?10.61:15.2;
      const base=z-(bank+rngHigh.range(-.42,.85))*ratio;
      // Concentrate the old drift on the inside of the bend.
      const retained=Math.max(.05,1-Math.max(0,Math.abs(x-bend[0])-18)/34);
      const keep=new RNG('wrack/'+start+'/'+i).chance(retained);
      if(rngHigh.chance(.26)){
        const size=rngHigh.range(.49,1.13),yaw=Math.atan(slope)+rngHigh.gauss(0,.27);
        if(keep)put(wood,x,base,{size,yaw});
      }
      for(let j=0;j<23;j++){
        const [u,v]=rngHigh.disk();
        const dx=u*1.56,dz=dx*slope+v*.49;
        const grit={size:(.014+.105*rngHigh.random()**3)*(1-.51*Math.abs(u)),
          color:rngHigh.pick([0x81745e,0xbba88a,0xa28d73,0x776c60]),yaw:rngHigh.random()*tau,flat:rngHigh.range(.33,.68)};
        if(keep)put(stones,x+dx,base+dz,grit);
        if(j<5){
          const clump={size:rngHigh.range(.18,.61),
            color:rngHigh.pick([0xcdad63,0xbfa674,0x8f884d]),yaw:rngHigh.random()*tau};
          if(keep)put(tufts,x+dx*.68,base+dz*.73,clump);
        }
      }
    }
    cells.push({stones,tufts,wood});
  }
  return cells;
}

function coloredGeometry(pos,color,indices){
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('color',new Float32BufferAttribute(color,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

function sedge(){
  const rng=new RNG('ilissos/sedge'),pos=[],color=[],indices=[];
  for(let i=0;i<13;i++){
    const a=i*2.4, c=Math.cos(a),s=Math.sin(a),b=i/13;
    const width=rng.range(.008,.017),height=rng.range(.63,1.04)*(1-.45*b);
    const reach=rng.range(.52,.89)*b;
    let k=pos.length/3;
    for(const t of [0,.38,.76,1]){
      const r=b*.064+reach*t**1.5;
      const w=width*(1-t*t);
      const h=height*t*(1-b*t*t*.76)-.022;
      const tone=.36+.73*t;
      for(const dir of [-1,1]){
        pos.push(c*r-s*w*dir,h,s*r+c*w*dir);
        color.push(tone*(1+b*.24),tone,tone*(.74+t*.28));
        if(t===1)break;
      }
      if(t>0){
        indices.push(k-2,k-1,k);
        if(t<1)indices.push(k-1,k+1,k);
      }
      k+=2;
    }
  }
  return coloredGeometry(pos,color,indices);
}

// Crooked, bark-stripped stems. Each section follows the visible ground
// and every fork shares an origin with its parent branch.
function stranded(wood,soil){
  const pos=[],color=[],indices=[];
  function limb(x,z,yaw,len,width){
    const c=Math.cos(yaw),s=Math.sin(yaw),m=6;
    let fork;
    for(const t of [0,.37,.74,1]){
      const bend=Math.sin(6*t)*len*.043;
      const u=x+c*t*len-s*bend,v=z+s*t*len+c*bend;
      const r=width*(1-.67*t), y=soil(u,v)+r*.52;
      if(t===.37)fork=[u,v];
      const k=pos.length/3;
      for(let j=0;j<m;j++){
        const a=tau*j/m,d=Math.cos(a)*r;
        pos.push(u-s*d,y+r*Math.sin(a),v+c*d);
        const shade=.64+.29*Math.sin(a)+.11*(j%2);
        color.push(shade,shade,shade);
        if(t>0){
          const p=k+j,q=k+(j+1)%m;
          indices.push(p-m,p,q,q,q-m,p-m);
        }
      }
      if(t===0||t===1)for(let j=1;j<m-1;j++)indices.push(k,k+j,k+j+1);
    }
    return fork;
  }
  for(const {x,z,yaw,size} of wood){
    const fork=limb(x,z,yaw,size,.038*size);
    limb(...fork,yaw+.71,size*.31,.017*size);
  }
  return coloredGeometry(pos,color,indices);
}

export function buildIlissosShore(soil,chart=approachTexture()){
  const group=new Group();
  group.name='ilissos-shore';
  group.userData.streetDetailMaxDist=155;
  shadeShore(chart);
  const pebble=new IcosahedronGeometry(1,0);
  const reeds=sedge();
  const stone=new MeshStandardMaterial({roughness:.81});
  stone.name='ilissos-pebble';
  const leaf=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.92});
  leaf.userData.groundFlora=true;leaf.name='ilissos-sedge';
  const stem=new MeshStandardMaterial({color:0x937253,vertexColors:true,side:DoubleSide,roughness:.93});
  stem.name='ilissos-timber';
  const obj=new Object3D(),tint=new Color();
  function add(mesh,name){
    mesh.name='ilissos-'+name;
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  for(const {stones,tufts,wood} of shorePlan(soil)){
    for(const [pieces,geo,material] of [[stones,pebble,stone],[tufts,reeds,leaf]]){
      if(!pieces.length)continue;
      const batch=new InstancedMesh(geo,material,pieces.length);
      pieces.forEach(({x,y,z,yaw,size,color,wet,flat},i)=>{
        obj.position.set(x,flat?y:y-.01,z);
        obj.scale.set(size,size*(flat||1),size*(flat ? .68 : 1));
        obj.rotation.y=yaw;
        obj.updateMatrix();
        batch.setMatrixAt(i,obj.matrix);
        batch.setColorAt(i,tint.setHex(color).multiplyScalar(wet ? .63 : 1));
      });
      batch.computeBoundingSphere();
      add(batch,material===stone?'shingle':'sedges');
    }
    if(wood.length)add(new Mesh(stranded(wood,soil),stem),'driftwood');
  }
  return group;
}
