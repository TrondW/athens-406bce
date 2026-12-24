// Furnishings on existing timber windows. All depths start at the recess.
import {declareFinish} from '../materials/finish.js';
import * as T from 'three/webgpu';
import {MeshBuilder,boxC} from '../arch/geom.js';
import {RNG} from '../core/rng.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {classifyDeme} from './athens_master_plan.js';

const wood=[.215,.108,.051,0],cord=[.47,.28,.14,0];

// A woven border follows the fold rather than cutting straight across
// it. The two runs of the cloth share every point along the turn.
// Threads are fine, so the cloth is shaded as one soft surface.
function fabric(m,profile,point,lines,n=16){
  const rows=profile.map(([y,z],j)=>Array.from({length:n+1},(_,i)=>point(i/n-.5,y,z,j)));
  const normal=(j,i)=>{
    const a=rows[Math.max(0,j-1)][i],b=rows[Math.min(rows.length-1,j+1)][i],c=rows[j][Math.max(0,i-1)],d=rows[j][Math.min(n,i+1)];
    const u=b.map((t,k)=>t-a[k]),v=d.map((t,k)=>t-c[k]);
    return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  };
  const normals=rows.map((r,j)=>r.map((_,i)=>normal(j,i)));
  for(let j=1;j<rows.length;j++){
    const band=lines.includes(j),ids=[j-1,j].map(r=>rows[r].map((p,i)=>{
      const k=.89+.05*Math.sin(i*.9)+.03*Math.cos(i*2.1);
      return m.v(...p,...normals[r][i],band?[.37,.073,.039,0]:[k,k*.94,k*.82,0]);
    }));
    for(let i=0;i<n;i++)m.q(ids[0][i],ids[1][i],ids[1][i+1],ids[0][i+1]);
  }
}

// A drying rail is mortised into the front edge of the timber sill.
// Its cloth comes back up on the wall side, out of reach of the shutters.
function dryingRail(m){
  for(const side of [-1,1])
    boxC(m,side*.485,-.068,.348,.067,.068,.228,0,wood);
  boxC(m,0,-.068,.43,1.21,.06,.057,0,wood);
  const path=[[-.62,.372],[-.34,.38],[-.082,.389],[-.039,.408],[-.038,.447],
    [-.084,.469],[-.46,.483],[-.84,.494],[-.874,.495],[-.91,.496],[-.977,.496],[-1.06,.496]];
  fabric(m,path,(u,y,z)=>{
    const d=Math.max(0,-y-.085);
    const fold=Math.sin(u*24+y*.7)+.44*Math.sin(u*42-y);
    return [u*(.88+.05*d),y+d*(u*.086+fold*.011),z+.039*d*fold];
  },[8,10]);
}

// Short wooden arms socketed in the lintel carry a light projecting
// sunshade. Its valance falls beyond the widest swing of an open shutter.
function shade(m){
  for(const side of [-1,1]){
    const x=.531*side;
    m.push().translate(x,.094,.522).rotateX(.098);
    boxC(m,0,0,0,.058,.059,.66,0,wood);
    m.pop();
    boxC(m,x,.088,.231,.094,.135,.078,0,wood);
    boxC(m,x,.071,.829,.075,.088,.045,0,cord);
  }
  boxC(m,0,.073,.829,1.37,.053,.065,0,wood);
  boxC(m,0,.132,.237,1.26,.052,.083,0,wood);
  const path=[[.157,.224],[.151,.292],[.126,.49],[.107,.73],[.108,.831],
    [.087,.869],[-.139,.886],[-.167,.886],[-.202,.885],[-.248,.886],[-.294,.885]];
  fabric(m,path,(u,y,z,j)=>{
    const edge=Math.cos(Math.PI*u),fold=Math.cos(24*u);
    const sag=j<5?.027*Math.sin((z-.22)*5):.019;
    return [u*1.29,y-sag*edge+.006*fold+(j>5?.031*u:0),z+(j>5?.019*fold:0)];
  },[7,9]);
}

// One side of a drawn panel on a slender rod. The folds gather higher
// against the jamb on one side. The paired dyed threads follow the hem.
// The origin sits on the rod, so turning the whole mounting by half a
// turn about Y reverses the draw without reflecting instance matrices.
function drawnPanel(m){
  boxC(m,0,-.024,0,1.012,.039,.035,0,wood);
  const profile=[.028,.055,.11,.22,.40,.62,.80,.868,.893,.985].map(v=>[-v,0]);
  // Tight gathers at the rings. Below, neighbours run together into a few deep
  // folds of unequal width, and the cloth hangs plumb with a slack hem.
  fabric(m,profile,(u,y)=>{
    const f=u+.5,v=-y,down=Math.min(1,v/.55),open=down*down*(3-2*down);
    const w=f+.055*Math.sin(f*8.3+.7)+.025*Math.sin(f*19+2.1);
    const tight=Math.sin(w*62),broad=Math.sin(w*27+.5*Math.sin(v*3))+.35*Math.sin(w*13.4+1.1);
    const ridge=t=>Math.sign(t)*Math.abs(t)**.75;
    const wide=.60+.17*open;
    const x=-.468+wide*f+.012*open*Math.sin(w*27+1.4)+.010*v*Math.sin(f*5);
    return [x,y-.016*Math.sin(Math.PI*Math.min(1,Math.abs(Math.sin(f*Math.PI*7))))*(1-open)*(v<.05?1:0)-.007*v*broad,
      .003+(1-open)*.013*ridge(tight)+open*(.017+.010*v)*ridge(broad/1.35)];
  },[8],36);
  // Rings of horn hold it to the rod.
  for(let i=0;i<5;i++)boxC(m,-.462+.60*(i+.5)/5,-.026,0,.012,.056,.050,0,cord);
}

const plain=[0xceb592,0xdbcca6,0xbf9368,0xbdb29b,0xc9b99b];
const dyed=[0xb5765e,0xcda75f,0x77989a,0xc09a77,0xd9c199];
function drawnPanels(empty){
  const panels=[],pose=new T.Matrix4(),local=new T.Matrix4(),scale=new T.Vector3();
  for(const [p,bays] of empty){
    // Space curtains through each household, with slightly more privacy
    // at eye height. Keep the two adjacent bays of an upper room distinct.
    const rng=new RNG(['flax',p.x,p.z].join(':'));
    let share=rng.random();
    const trading=['kydathenaion','skambonidai'].includes(classifyDeme(p.x,p.z));
    pose.makeRotationY(p.rotY).scale(scale.set(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
    for(const b of bays){
      share+=b.y<3?rng.range(.33,.54):rng.range(.22,.40);
      if(share<1)continue;
      share--;
      const a=b.a+(rng.chance(.5)?0:Math.PI);
      local.makeRotationY(a).scale(scale.set(b.w,b.h*rng.range(.72,.98),1))
        .setPosition(b.x+.069*Math.sin(b.a),b.y+b.h,b.z+.069*Math.cos(b.a));
      panels.push({matrix:local.premultiply(pose).clone(),colour:rng.pick(rng.chance(trading?.65:.24)?dyed:plain)});
    }
  }
  return panels;
}

function geometry(make){
  const m=new MeshBuilder();
  make(m);
  const g=m.geometry(),{aux,position:p,normal:n}=g.attributes;
  const colors=new T.BufferAttribute(new Float32Array(aux.count*3),3);
  const uv=new T.BufferAttribute(new Float32Array(aux.count*2),2);
  for(let i=0;i<aux.count;i++){
    colors.setXYZ(i,aux.getX(i),aux.getY(i),aux.getZ(i));
    uv.setXY(i,p.getX(i),Math.abs(n.getY(i))>.6?p.getZ(i):p.getY(i));
  }
  g.setAttribute('uv',uv);g.setAttribute('color',colors);g.deleteAttribute('aux');
  return g;
}

// Include upper galleries looking back into a courtyard as well as the
// street-facing bays. A window is two triangles with a marked recess UV.
export function upperBays({recess}){
  const {position:r,normal:n,uv}=recess.attributes,bays=[];
  for(let k=0;k+5<r.count;k+=6){
    if(uv.getX(k)<1.5)continue;
    const y=Math.min(r.getY(k),r.getY(k+2)),h=Math.abs(r.getY(k)-r.getY(k+2));
    const w=Math.hypot(r.getX(k)-r.getX(k+2),r.getZ(k)-r.getZ(k+2));
    if(y<1.9||w<.67||w>1.07||h<.56)continue;
    bays.push({k,x:(r.getX(k)+r.getX(k+2))/2,y,z:(r.getZ(k)+r.getZ(k+2))/2,
      w,h,a:Math.atan2(n.getX(k),n.getZ(k))});
  }
  return bays;
}

export function addWindowTextiles(root,archetypes,placements,empty,clear){
  const rails=[],shades=[];
  const pose=new T.Matrix4(),local=new T.Matrix4(),scale=new T.Vector3(),centre=new T.Vector3();
  const colours=[0xffefce,0xd59a56,0xe5ceb0,0xadbcce,0xf8eac7,0xbb6944];
  // Merchant galleries, split-level houses, bakery towers, courtyard
  // compounds, loggias and the open terraces all have clear projections.
  for(const i of [7,12,13,14,15,17]){
    const bays=upperBays(archetypes[i]);
    for(const p of placements[i]){
      const terrace=Math.hypot(p.x+514,p.z+304)<=83||Math.hypot(p.x+4,p.z-292)<=83;
      pose.makeRotationY(p.rotY).scale(scale.set(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
      for(const b of bays){
        const rng=new RNG(['awning',p.x.toFixed(2),p.z.toFixed(2),b.k].join(':'));
        const pick=rng.random();
        if(pick>(b.y>4?.43:.13)*(terrace?1:.36))continue;
        const rail=b.y>4.2&&pick<(terrace?.18:.058);
        // A rail can sit below a drawn panel. Keep it off sills that
        // already carry jars or a drying cloth, even on fitted streets.
        if(rail&&empty&&!empty.get(p)?.some(q=>Math.hypot(q.x-b.x,q.y-b.y,q.z-b.z)<.001))continue;
        const drop=rail?rng.range(.79,1.08):rng.range(.89,1.08);
        local.makeRotationY(b.a).scale(scale.set(b.w,drop,1))
          .setPosition(b.x,b.y+(rail?0:b.h),b.z);
        local.premultiply(pose);
        if(clear){
          centre.set(0,0,rail?.39:.55).applyMatrix4(local);
          scale.setFromMatrixScale(local);
          if(!clear(p,centre.x,centre.z,p.rotY+b.a,(rail?.62:.70)*scale.x,(rail?.20:.38)*scale.z,
            centre.y-(rail?1.13:.34)*scale.y,centre.y+.17*scale.y))continue;
        }
        (rail?rails:shades).push({matrix:local.clone(),colour:rng.pick(colours)});
      }
    }
  }
  const material=declareFinish(new T.MeshStandardMaterial({name:'Household woven linen',
    vertexColors:true,side:T.DoubleSide,roughness:.94}),{kind:'cloth'});
  const tint=new T.Color();
  for(const [name,list,build,casts] of [
    ['drying-rails',rails,dryingRail,true],['window-shades',shades,shade,true],
    ['drawn-panels',drawnPanels(empty??[]),drawnPanel,false],
  ]){
    if(!list.length)continue;
    const mesh=new T.InstancedMesh(geometry(build),material,list.length);
    mesh.name='neighborhoods:'+name;
    mesh.receiveShadow=true;
    mesh.castShadow=mesh.userData.castShadow=casts;
    mesh.userData.streetDetailMaxDist=82;
    for(const [j,{matrix,colour}] of list.entries()){
      mesh.setMatrixAt(j,matrix);
      mesh.setColorAt(j,tint.setHex(colour));
    }
    filterStaticInstances(mesh,.05,casts,81,casts);
    root.add(mesh);
  }
}
