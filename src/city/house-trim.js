// The plaster and masonry stay intact for the baked wall light. Relief
// mounts on the existing faces, using their dimensions in house space.
import {declareFinish} from '../materials/finish.js';
import * as T from 'three/webgpu';
import {MeshBuilder,boxC} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {hashString,mulberry32} from '../core/rng.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {fantasy} from '../data/period.js';
import {doorLeaf} from './house-shutters.js';

const limestone=[.69,0,0,0],shadow=[.30,0,0,0],red=[.38,0,1,0];
function finish(m){
  const g=m.geometry(),{aux}=g.attributes;
  const color=new Float32Array(aux.count*3);
  for(let i=0;i<aux.count;i++){
    const k=aux.getX(i)+aux.getY(i)*.08;
    if(aux.getZ(i))color.set([k,k*.235,k*.115],3*i);
    else color.set([k,k*.86,k*.67],3*i);
  }
  g.setAttribute('color',new T.BufferAttribute(color,3));
  g.deleteAttribute('aux');
  ensureStoneUV(g);
  return g;
}

// A row of small, deep air slots under the projecting ridge. Back the
// real reveals with a shadow plane, well clear of the plaster beneath.
function airSlot(){
  const m=new MeshBuilder();
  m.quadP([-.098,0,.006],[.098,0,.006],[.098,.198,.006],[-.098,.198,.006],[.013,0,0,0]);
  for(const s of [-1,1])boxC(m,s*.11,.10,.031,.038,.20,.076,0,shadow);
  boxC(m,0,.213,.04,.272,.039,.11,0,red);
  boxC(m,0,-.014,.055,.274,.041,.14,0,limestone);
  return finish(m);
}

export function gableEnds({wall}){
  const {position:p,normal:n}=wall.attributes,ends=[];
  for(let i=0;i+2<p.count;i+=3){
    const nx=n.getX(i),nz=n.getZ(i),y=p.getY(i);
    if(Math.abs(n.getY(i))>.001||p.getY(i+1)!==y||p.getY(i+2)-y<.67)continue;
    // The two equal rakes meet above the midpoint of the wall.
    const x=p.getX(i+2),z=p.getZ(i+2);
    if(Math.abs(x-.5*(p.getX(i)+p.getX(i+1)))>.005||
      Math.abs(z-.5*(p.getZ(i)+p.getZ(i+1)))>.005||nx*x+nz*z<3.25)continue;
    // Exclude internal valleys where two wings meet.
    let outer=true;
    for(let j=0;j<p.count;j++){
      if((p.getX(j)-x)*nx+(p.getZ(j)-z)*nz>.15){outer=false;break}
    }
    if(outer)ends.push({x,z,y:y+.082,a:Math.atan2(nx,nz),rise:p.getY(i+2)-y});
  }
  return ends;
}

// A thin cavetto above the fascia throws a legible shadow, while the
// painted fillet sits back from the weathered edge. Local x spans [-1,1].
function lintel(){
  const m=new MeshBuilder();
  const profile=[[.06,-.012],[.06,.021],[.042,.021],[.03,.017],[.024,.009],
    [.023,.002],[-.010,.002],[-.013,.012],[-.024,.012],[-.024,-.012]];
  for(let i=0;i<profile.length-1;i++){
    const [a,b]=profile[i],[c,d]=profile[i+1];
    const gain=[.70,.92,.76,.60,.31,.56,.40,.63,.24][i];
    m.quadP([-1,c,d],[1,c,d],[1,a,b],[-1,a,b],[gain,0,i===5?1:0,0]);
  }
  for(const s of [-1,1]){
    m.push().scale(s,1,1);
    for(let i=0;i<profile.length-1;i++){
      const [a,b]=profile[i],[c,d]=profile[i+1];
      m.triP([1,.018,-.012],[1,a,b],[1,c,d],shadow);
    }
    m.pop();
  }
  return finish(m);
}

// Carved raking mouldings and an eight-petal boss for the pedimented
// peristyle villa only. Measured from the springing line of its tympanum.
function pediment(){
  const m=new MeshBuilder(),half=1.42,rise=.56;
  const pitch=Math.atan2(rise,half),length=Math.hypot(half,rise);
  m.triP([-half,0,.006],[half,0,.006],[0,rise,.006],[.27,0,1,0]);
  for(const side of [-1,1]){
    m.push().scale(side,1,1).translate(0,rise,0).rotateZ(-pitch);
    boxC(m,length*.5,-.035,.016,length+.017,.083,.095,.009,limestone);
    boxC(m,length*.5,-.077,.025,length-.065,.027,.056,.004,shadow);
    m.pop();
    // A projecting abacus above each stone jamb.
    boxC(m,side*1.10,-.299,-.188,.385,.074,.276,.01,limestone);
    boxC(m,side*1.10,-.366,-.20,.328,.061,.256,.005,shadow);
  }
  boxC(m,0,-.009,.006,2.906,.082,.133,.011,limestone);
  boxC(m,0,-.078,-.023,2.754,.052,.106,.006,shadow);
  boxC(m,0,-.110,-.030,2.748,.029,.093,.004,red);
  boxC(m,0,-.236,-.025,2.763,.037,.081,.005,limestone);
  for(let j=0;j<8;j++){
    m.push().translate(0,.232,.008).rotateZ(j*Math.PI/4);
    const a=[0,.012,0],b=[.04,.088,.02],c=[0,.165,0],d=[-.04,.088,.02],tip=[0,.094,.059];
    m.triP(a,b,tip,shadow);m.triP(b,c,tip,limestone);
    m.triP(c,d,tip,limestone);m.triP(d,a,tip,shadow);
    m.pop();
  }
  return finish(m);
}

// In the historical scene two pegged timber shoulders replace the carved
// moulding. The details are conjectural. The jamb axes and front plane
// are those of the actual frame, measured from the back of the recess.
function postEnds(wide=false){
  const m=new MeshBuilder();
  for(const side of [-1,1]){
    const width=wide?.125:.078,height=wide?.14:.09;
    boxC(m,side,0,.003,width+.014,height+.014,.013,.004,[.16,0,0,0]);
    boxC(m,side,0,.007,width,height,.019,.004,[.49,0,0,0]);
    for(const dy of wide?[-.035,.035]:[0]){
      const r=wide?.014:.012;
      for(let j=0;j<8;j++){
        const point=(a,d)=>[side+r*Math.cos(a*Math.PI/4),dy+r*Math.sin(a*Math.PI/4),d];
        m.triP([side,dy,.024],point(j,.024),point(j+1,.024),[.26,0,0,0]);
        m.quadP(point(j,.015),point(j+1,.015),point(j+1,.024),point(j,.024),[.14,0,0,0]);
      }
    }
  }
  return finish(m);
}

export function addHouseTrim(root,archetypes,placements,doors){
  const slots=[],mouldings=[],villas=[];
  for(const [i,arch] of archetypes.entries()){
    const ends=gableEnds(arch);
    for(const p of placements[i]){
      const random=mulberry32(hashString('trim:'+p.x.toFixed(2)+','+p.z.toFixed(2)));
      const tint=.73+.34*random();
      for(const end of ends){
        if(random()<.29)continue;
        const count=end.rise>1.05&&random()<.63?3:random()<.5?2:1;
        for(let n=0;n<count;n++){
          const offset=.316*(n-.5*(count-1));
          slots.push({p,b:end,offset,tint});
        }
      }
      for(const b of doors[i]){
        const {kind}=doorLeaf(b);
        if(kind==='villa')villas.push(fantasy ? {p,b,tint,up:b.h+.33,out:.38}
          : {p,b,tint,up:b.h+.12,out:.29,span:b.w*.5+.066});
        if(kind==='house'&&b.a===0&&random()<.69)
          mouldings.push(fantasy ? {p,b,tint,up:b.h+.305,out:.285,span:b.w*.5+.313}
            : {p,b,tint,up:b.h+.06,out:.205,span:b.w*.5+.02});
      }
    }
  }
  const mat=declareFinish(new T.MeshStandardMaterial({name:'Household poros trim',vertexColors:true,roughness:.86}),{kind:'stone'});
  const pose=new T.Matrix4(),local=new T.Matrix4(),scale=new T.Vector3(),tone=new T.Color();
  const oak=declareFinish(new T.MeshStandardMaterial({name:'Household timber joints',color:0xba8863,vertexColors:true,roughness:.82}),{kind:'wood'});
  const fitted=fantasy ? [['lintels',lintel,mouldings,mat],['pediment',pediment,villas,mat]]
    : [['lintel-pegs',postEnds,mouldings,oak],['gate-pegs',()=>postEnds(true),villas,oak]];
  for(const [label,build,list,material] of [['air-slots',airSlot,slots,mat],...fitted]){
    if(!list.length)continue;
    const mesh=new T.InstancedMesh(build(),material,list.length);
    mesh.name='neighborhoods:'+label;
    mesh.receiveShadow=true;
    mesh.castShadow=mesh.userData.castShadow=false;
    mesh.userData.streetDetailMaxDist=62;
    for(const [i,{p,b,offset=0,tint,up=0,out=0,span=1}] of list.entries()){
      pose.makeRotationY(p.rotY).scale(scale.set(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
      const c=Math.cos(b.a),s=Math.sin(b.a);
      local.makeRotationY(b.a).scale(scale.set(span,1,1))
        .setPosition(b.x+c*offset+s*out,b.y+up,b.z-s*offset+c*out);
      mesh.setMatrixAt(i,pose.multiply(local));
      mesh.setColorAt(i,tone.setScalar(tint));
    }
    filterStaticInstances(mesh,.03,false,59);
    root.add(mesh);
  }
}
