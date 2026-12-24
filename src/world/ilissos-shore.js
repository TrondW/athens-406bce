// The bend between the southern hillside and the Agrai crossing. Keep the
// open route on the upper bank. Below it, group shingle along old wash lines,
// with sedges at the wet edge and straw on the dry shoulder.
import {declareFinish} from '../materials/finish.js';
import {BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group,
  InstancedMesh, Mesh, MeshStandardMaterial, Object3D} from 'three/webgpu';
import {ANCIENT_STREAMS,distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {agraiAbutment} from '../city/agrai.js';
import {approachTexture,originX,originZ,planSpan} from '../city/house-approaches.js';
import {ilissosBoulders} from './ilissos-boulders.js';
import {vitex,vitexMaterial} from './vitex.js';
export {vitex};
import {RNG} from '../core/rng.js';
import {sedgeLight} from './ilissos-margins.js';
import {shadeAgrai} from './agrai-verge.js';

const river=ANCIENT_STREAMS.ilissos;
const bend=river.pts[3];
const tau=Math.PI*2;
const left=482,right=626,upperBank=665;
const edge=(x,z)=>distToPolylineWithTangent(x,z,river.pts).dist-river.width*.5;
function station(x) {
  const [u,v]=river.pts[x<bend[0]?4:2];
  const slope=(v-bend[1])/(u-bend[0]), ratio=Math.hypot(1,slope);
  return {z:bend[1]+slope*(x-bend[0]),ratio,slope};
}

// Modulate the existing terrain field. The waterline follows the drawn
// ribbon rather than a plane at constant elevation. Leave both ends soft.
export function shadeShore(chart,cells=[]){
  const {width:n,data}=chart.image;
  const step=planSpan/n;
  for(let i=Math.floor((left-originX)/step);i<=(upperBank-originX)/step;i++){
    const x=originX+(i+.5)*step;
    const {z,ratio}=station(x);
    const fade=Math.max(0,Math.min(1,(x-left)/14,(upperBank-x)/14));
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
  // Sheltered silt lasts under the shrub canopy and the strands of
  // driftwood after the exposed gravel dries. The other channel holds
  // traffic wear. Leave that and all heavier contact marks intact.
  function brush(x,z,along,across,yaw,gain){
    const r=Math.max(along,across),c=Math.cos(yaw),s=Math.sin(yaw);
    const col=(x-originX)/step-.5,row=(z-originZ)/step-.5;
    for(let j=Math.max(1,Math.ceil(row-r/step));j<=Math.min(n-2,row+r/step);j++){
      for(let i=Math.max(1,Math.ceil(col-r/step));i<=Math.min(n-2,col+r/step);i++){
        const dx=(i-col)*step,dz=(j-row)*step;
        const d=((dx*c+dz*s)/along)**2+((dz*c-dx*s)/across)**2;
        const k=2*(j*n+i);
        if(d<1)data[k]=Math.max(data[k],Math.round(gain*(1-d)**2));
      }
    }
  }
  for(const {shrubs,wood} of cells){
    for(const {x,z,yaw,size} of shrubs)
      brush(x,z,.51+size*.56,.47+size*.45,yaw,182);
    for(const {x,z,yaw,size} of wood){
      const off=.37*size;
      brush(x+off*Math.cos(yaw),z+off*Math.sin(yaw),off+.41,.38,yaw,118);
    }
  }
  chart.needsUpdate=true;
}

export function shorePlan(soil){
  const cells=[];
  const rocks=[...ilissosBoulders(left-5,upperBank+3)];
  // The outer leaves arch over the bank. Leave room for their tips
  // as well as the root, keeping the clump on the same side of the bend.
  function clearStone(x,z,r){
    return !rocks.some(b=>(b.x-x)**2+(b.z-z)**2<(b.rad*1.4+r)**2);
  }
  for(let start=left;start<right;start+=48){
    const rng=new RNG('ilissos/'+start);
    const stones=[],tufts=[],wood=[];
    const put=(pool,x,z,fields)=>{
      if(edge(x,z)<=.19)return;
      if(pool===tufts&&!clearStone(x,z,.44*fields.size)){
        const at=station(x),side=z>at.z?1:-1;
        for(let i=1;i<=6;i++){
          const d=i*side*.33/at.ratio,u=x-d*at.slope,v=z+d;
          if(!clearStone(u,v,.44*fields.size)||agraiAbutment(u,v,fields.size))continue;
          x=u;z=v;
          break;
        }
        if(!clearStone(x,z,.44*fields.size))return;
      }
      const y=soil(x,z);
      if(Number.isFinite(y))pool.push({x,z,y,...fields});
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
            color:dry?rng.pick([0xb2a35c,0x99a355,0x7c9145]):rng.pick([0x66923e,0x56853d,0x86a74c])});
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
    // Phaedrus 230b places flowering chaste tree by the river. Keep its
    // low canopy out of the open path and vary the age of each pair.
    const shrubs=[],patch=new RNG('ilissos/vitex/'+start);
    for(const side of [-1,1])for(let j=0;j<2;j++){
      const x=start+j*24+patch.range(4,19),offset=patch.range(2.25,4.6);
      for(const age of [1,.62]){
        const u=x+(age===1?0:patch.range(1.46,2.64));
        const {z,ratio}=station(u);
        put(shrubs,u,z+side*(river.width*.5+offset+patch.range(-.55,.55))*ratio,
          {size:age*patch.range(1.21,1.88),yaw:patch.random()*tau,
            color:patch.pick([0xdadbd0,0xe2e0c7,0xe4ede3,0xc3c8b3])});
      }
    }
    if(start+48===right){
      // Carry the last bank batch up to the crossing. The lower plants
      // flank the approach, leaving both stair feet and the span open.
      const growth=new RNG('ilissos/agrai');
      function deposit(pool,x,side,offset,fields){
        const at=station(x),z=at.z+side*(river.width*.5+offset)*at.ratio;
        if(!agraiAbutment(x,z,fields.size))put(pool,x,z,fields);
      }
      // New growth crowds the sheltered bank. The spreading older
      // shrub across the water has a low sucker close to its base.
      for(const [x,side,offset,size] of [[624.3,-1,3.48,.96],[625.7,-1,3.17,.59],
        [635.4,1,2.76,1.32],[636.33,1,2.29,.77]]){
        deposit(shrubs,x,side,offset,{size,yaw:tau*growth.random(),color:side<0?0xe0ebdf:0xe6d7a7});
      }
      for(const [cx,side,strip] of [[625,-1,3.1],[629,-1,1.36],[633,1,.87],[637,1,2.48],
        [639,-1,1.4],[650,-1,1.85],[652,1,3.1],[657,1,.94]]){
        for(let i=0;i<10;i++){
          const [u,v]=growth.disk();
          const x=cx+1.19*u,offset=strip+.52*v+.2*u;
          deposit(stones,x,side,offset,{size:growth.range(.026,.105),flat:growth.range(.44,.68),
            wet:offset<1,yaw:tau*growth.random(),color:growth.pick([0x8b8067,0xb39c79,0x766d5e])});
          if(i<6)deposit(tufts,x+.23,side,offset+.36,{size:growth.range(.27,.71),
            yaw:tau*growth.random(),color:strip>2?0xb39966:0x737346});
        }
      }
    }
    // Leaves and coarse gravel snag against the lower fork. These
    // small stones use the same instanced shingle as the wash line.
    const roots=new RNG('ilissos/root/'+start);
    for(const {x,z,size,yaw} of shrubs)for(let j=0;j<3;j++){
      const r=roots.range(.075,.31)*size,a=yaw+roots.range(-.37,.37)+2.4*j;
      const u=x+r*Math.cos(a),v=z+r*Math.sin(a);
      if(!agraiAbutment(u,v,.1))put(stones,u,v,{size:roots.range(.034,.085),yaw:a,
        color:roots.pick([0x836f54,0x6f5948,0x8f7d68]),flat:roots.range(.35,.62)});
    }
    // Sedges catch at the base of the Vitex, including a few longer
    // blades on the sheltered side. Move the shortest dry shoots into
    // these patches while retaining the wet fringe and its open gaps.
    const fringe=new RNG('Vitex sedge/'+start);
    const small=tufts.filter(t=>t.size<.42&&edge(t.x,t.z)>3).sort((a,b)=>b.size-a.size);
    for(const {x,z,size,yaw} of shrubs){
      const count=fringe.int(3,5);
      for(let j=0;j<count;j++){
        const a=yaw+fringe.range(-.72,.72)+j*.58;
        const r=fringe.range(.17,.44)*size,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;
        if(!small.length||agraiAbutment(u,v,.74)||edge(u,v)<=.91||!clearStone(u,v,.21))continue;
        const y=soil(u,v);
        if(Number.isFinite(y))Object.assign(small.pop(),{x:u,y,z:v,size:fringe.range(.23,.47),yaw:a,
          color:fringe.pick([0x51813c,0x749743,0x84a551,0x9fa750])});
      }
    }
    cells.push({stones,tufts,wood,shrubs});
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

// Only the exposed crown of a pebble is visible. The lower octagon
// remains below grade even on the transverse slope near the bend.
function shingle(){
  const pos=[],indices=[];
  for(let i=0;i<8;i++){
    const a=i*tau/8;
    pos.push(Math.sin(a),-.55,Math.cos(a));
  }
  for(let j=0;j<4;j++){
    const a=j*tau/4+.1;
    pos.push(.61*Math.sin(a),.68+.12*Math.sin(a),.63*Math.cos(a));
    const i=j*2,k=8+j,t=8+(j+1)%4;
    indices.push(i,i+1,k,k,i+1,t,i+1,(i+2)%8,t);
  }
  indices.push(8,9,10,8,10,11);
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function sedge(cell){
  const rng=new RNG('ilissos/sedge/'+cell),pos=[],color=[],indices=[];
  for(let i=0;i<10;i++){
    const a=i*2.4+rng.range(-.27,.27), c=Math.cos(a),s=Math.sin(a),b=i/10;
    const width=rng.range(.013,.026),height=rng.range(.68,1.09)*(1-.45*b);
    const reach=rng.range(.45,.88)*b,twist=rng.range(-1.1,1.1),age=b*rng.random();
    let k=pos.length/3;
    // The three short central leaves need one bend. Let the longer
    // blades twist and fall back towards the gravel.
    for(const t of i<3?[0,.56,1]:[0,.38,.76,1]){
      const r=b*.064+reach*t**1.5;
      const w=width*(1-t*t)*.88;
      const h=height*t*(1+.29*(1-t)-b*t*t*.57)-.045;
      const tone=.36+.73*t;
      const sweep=Math.sin(3.8*i)*.11*t*t;
      for(const dir of [-1,1]){
        const bend=a+twist*t;
        pos.push(c*r-s*sweep-Math.sin(bend)*w*dir,h,s*r+c*sweep+Math.cos(bend)*w*dir);
        color.push(tone*(1+age*t*.88),tone*(1-age*t*.14),tone*(.72+t*.28));
        if(t===1)break;
      }
      if(t>0){
        indices.push(k-2,k-1,k);
        if(t<1)indices.push(k-1,k+1,k);
      }
      k+=2;
    }
  }
  // One slender culm with a narrow ripening spike. A pair of
  // intersecting faces carries its silhouette from either bank.
  const rise=rng.range(.93,1.16);
  for(const face of [0,Math.PI/2]){
    let k=pos.length/3;
    for(const [y,w,light] of [[-.054,.008,.31],[rise-.135,.009,.94],[rise-.088,.014,1.25],[rise,0,1.39]]){
      for(const side of w?[-1,1]:[0]){
        pos.push(.146*y*y+Math.cos(face)*side*w,y,.071*y+Math.sin(face)*side*w);
        color.push(light*(w<.01&&w?1:1.68),light,light*.59);
      }
      if(y>0){
        indices.push(k-2,k-1,k);
        if(w)indices.push(k-1,k+1,k);
      }
      k+=2;
    }
  }
  return sedgeLight(coloredGeometry(pos,color,indices));
}

// Crooked, bark-stripped stems. Each section follows the visible ground
// and every fork shares an origin with its parent branch.
function stranded(wood,soil){
  const pos=[],color=[],indices=[];
  function limb(x,z,yaw,len,width,bow,tone){
    const c=Math.cos(yaw),s=Math.sin(yaw),m=6;
    let fork;
    for(const t of [0,.37,.74,1]){
      const bend=Math.sin(6*t)*len*bow;
      const u=x+c*t*len-s*bend,v=z+s*t*len+c*bend;
      const r=width*(1-.67*t), y=soil(u,v)+r*.52;
      if(t===.37)fork=[u,v];
      const k=pos.length/3;
      for(let j=0;j<m;j++){
        const a=tau*j/m,d=Math.cos(a)*r;
        pos.push(u-s*d,y+r*Math.sin(a),v+c*d);
        const shade=tone*(.64+.29*Math.sin(a)+.11*(j%2));
        color.push(shade,shade,shade);
        if(t>0){
          const p=k+j,q=k+(j+1)%m;
          indices.push(p-m,p,q,q,q-m,p-m);
        }
      }
      if(t===0)for(let j=1;j<m-1;j++)indices.push(k,k+j,k+j+1);
      if(t===1)for(let j=1;j<m-1;j++)indices.push(k,k+j+1,k+j);
    }
    return fork;
  }
  for(const {x,z,yaw,size} of wood){
    const rng=new RNG('wrack/'+x+'/'+z),side=rng.chance(.5)?1:-1;
    const tone=rng.range(.76,1.14);
    const fork=limb(x,z,yaw,size,.038*size,rng.range(-.065,.065),tone);
    limb(...fork,yaw+side*rng.range(.48,1.16),size*rng.range(.19,.42),
      .017*size,rng.range(-.083,.083),tone);
  }
  return coloredGeometry(pos,color,indices);
}

export function buildIlissosShore(soil,chart=approachTexture()){
  const group=new Group();
  group.name='ilissos-shore';
  group.userData.streetDetailMaxDist=155;
  const cells=shorePlan(soil);
  shadeShore(chart,cells);
  shadeAgrai(chart);
  const pebble=shingle();
  const stone=new MeshStandardMaterial({roughness:.81});
  stone.name='ilissos-pebble';declareFinish(stone,{kind:'stone'});
  const leaf=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.92});
  leaf.userData.groundFlora=true;leaf.name='ilissos-sedge';
  const shrub=vitexMaterial(leaf);
  const stem=new MeshStandardMaterial({color:0x937253,vertexColors:true,side:DoubleSide,roughness:.93});
  stem.name='ilissos-timber';declareFinish(stem,{kind:'wood'});
  const obj=new Object3D(),tint=new Color();
  function add(mesh,name){
    mesh.name='ilissos-'+name;
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  let cell=0;
  for(const {stones,tufts,wood,shrubs} of cells){
    const reeds=sedge(cell);
    for(const [pieces,geo,material,name] of [[stones,pebble,stone,'shingle'],[tufts,reeds,leaf,'sedges'],
      [shrubs,vitex('vitex/'+cell++),shrub,'vitex']]){
      if(!pieces.length)continue;
      const batch=new InstancedMesh(geo,material,pieces.length);
      pieces.forEach(({x,y,z,yaw,size,color,wet,flat},i)=>{
        obj.position.set(x,flat?y:y-.01,z);
        // Cropped straw runs low and wide, older sedge in the same
        // clump stands high with its outside blades bent over the silt.
        // Gravel shelves carry short dry rushes. Thicker fans follow
        // the irregular wet line, with gaps where the bank is exposed.
        const growth=geo===reeds ? (.78+.46*size)*(.97+.16*Math.sin(.57*x+.42*z)+.13*Math.cos(3.8*y+x)) : 1;
        obj.scale.set(size,size*(flat||growth),size*(flat ? .68 : 1));
        if(pieces===shrubs){
          // The open bank has broad, wind-pruned shrubs. Across the
          // stream the same species grows upright towards the light.
          const open=z>station(x).z;
          const aspect=.5+.5*Math.sin(3.61*x+z);
          obj.scale.set(size*(open?1.14:.74)+.17*aspect*size,
            size*(open ? .53+.18*aspect : .99+.24*aspect),size*(.68+.23*aspect));
          obj.rotation.set(0,yaw,open?-.21+.11*aspect:.08-.21*aspect);
        }else obj.rotation.set(0,yaw,0);
        obj.updateMatrix();
        batch.setMatrixAt(i,obj.matrix);
        batch.setColorAt(i,tint.setHex(color).multiplyScalar(wet ? .63 : 1));
      });
      batch.computeBoundingSphere();
      add(batch,name);
    }
    if(wood.length)add(new Mesh(stranded(wood,soil),stem),'driftwood');
  }
  return group;
}
