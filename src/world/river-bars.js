// Where a river meets the coarse basin the cut across the ribbon can
// stand half a metre above the valley. Fold a low bar of wet gravel
// over this edge, running out into a narrow wash on the dry ground.
import {standable} from './ground.js';
import {BufferGeometry,Float32BufferAttribute,Mesh,InstancedMesh,
  Object3D,Color} from 'three/webgpu';
import {RNG} from '../core/rng.js';

function ease(t){
  return t<0?0:t>1?1:t*t*(3-2*t);
}

function bar(mesh,start,soil){
  const {attributes:{position:p},index}=mesh.geometry;
  // The Ilissos is indexed with two vertices per section. The two
  // masonry reaches have already been expanded to separate triangles.
  const k=start?0:p.count-(index?2:6);
  const pair=index||start?[k,k+1]:[k+2,k+4];
  const next=index?pair.map(i=>i+(start?2:-2)):start?[2,4]:[k,k+1];
  const mid=(ids,f)=>(p[f](ids[0])+p[f](ids[1]))*.5;
  const x=mid(pair,'getX'),z=mid(pair,'getZ'),y=mid(pair,'getY');
  const tx=x-mid(next,'getX'),tz=z-mid(next,'getZ'),length=Math.hypot(tx,tz);
  const c=tx/length,s=tz/length,grade=(y-mid(next,'getY'))/length;
  const half=Math.hypot(p.getX(pair[0])-x,p.getZ(pair[0])-z);
  const positions=[],colors=[],uv=[],wet=[],triangles=[],stones=[],clumps=[];
  const random=new RNG('alluvial fan '+x+' '+z);
  const span=half+3.4,n=2*Math.ceil(span/.42);
  const along=[-3.7,-2.8,-2,-1.4,-.9,-.45,0,.52,1.2,2.1,3.2,4.6,6.4];
  for(const [j,t] of along.entries()){
    for(let i=0;i<=n;i++){
      const r=span*(2*i/n-1),edge=Math.abs(r)-half;
      const X=x+t*c-r*s,Z=z+t*s+r*c,ground=soil(X,Z);
      const q=.5+.31*Math.sin(r*1.46+x)+.19*Math.sin(z-r*3.83);
      const tongue=1.67+1.85*q;
      const crest=y+Math.min(t,0)*grade+.083+.136*q+.109*ease((edge+1)*.83);
      const bank=1-ease((edge-.48)/2.85);
      const base=ground-.124;
      const lip=Math.max(crest,ground+.18);
      const toe=Math.max(base,y+grade*t-.22);
      const above=ease(1+t/tongue),below=ease((t+3.7)/1.94);
      const cover=bank*(1-ease((t-.48)/(3.86+1.89*q)));
      const height=base+cover*((lip-base)*above+(toe-base)*below*(1-above));
      // Maintain a little shingle under the open cut at the side of
      // the bank, including where that lip reaches the valley floor.
      const apron=ease(1-Math.abs(t)/1.43)*(1-ease((edge-2.35)/.97));
      const h=Math.max(height,base+.253*apron);
      const damp=(1-ease((t+.71)/4.24))*bank*(1-.5*q);
      const tint=random.range(.79,1.06)*(1-.49*damp);
      const id=positions.length/3;
      positions.push(X,h,Z);
      colors.push(tint*1.068,tint*.96,tint*.79);
      uv.push((X*.91-Z*.39)*.56,(X*.39+Z*.91)*.56);
      wet.push(.88-.82*damp,.5);
      if(i&&j)triangles.push(id-n-2,id-n-1,id-1,id-1,id-n-1,id);
      if(!i||i===n||h<ground+.028||t<-.9)continue;
      const yaw=random.range(0,Math.PI*2);
      if(t>0&&Math.abs(r)>half*.66&&random.chance(.24))
        clumps.push({id,x:X,z:Z,y:h,yaw,size:random.range(.48,.85)});
      else if(random.chance(.54))
        stones.push({x:X,z:Z,y:h,yaw,size:random.range(.045,.26),damp});
    }
  }
  const g=new BufferGeometry();
  for(const [name,values,size] of [['position',positions,3],['color',colors,3],['uv',uv,2],['uv1',wet,2]])
    g.setAttribute(name,new Float32BufferAttribute(values,size));
  g.setIndex(triangles);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return {g,stones,clumps:clumps.filter(q=>g.attributes.normal.getY(q.id)>.978)};
}

export function addRiverBars(group,soil,{mat,stone,pebble},reeds){
  const pose=new Object3D(),tint=new Color();
  for(const [name,start] of [['ilissos',true],['ilissos',false],['eridanos-east',true],['eridanos-west',false]]){
    const {g,stones,clumps}=bar(group.getObjectByName('stream-'+name),start,soil);
    const mesh=new Mesh(g,mat);
    mesh.name='river-gravel-bar';
    standable(mesh).userData.tread='gravel';
    mesh.receiveShadow=true;
    group.add(mesh);
    for(const [items,rock] of [[stones,true],[clumps,false]]){
      if(!items.length)continue;
      const batch=new InstancedMesh(rock?pebble:reeds.geometry,rock?stone:reeds.material,items.length);
      batch.name=rock?'bar-cobbles':'bar-sedges';
      batch.userData.streetDetailMaxDist=115;
      batch.receiveShadow=true;
      for(const [i,{x,z,y,size,yaw,damp}] of items.entries()){
        pose.position.set(x,y-(rock?0:.013),z);
        pose.scale.set(size,rock?size*.57:size,rock?size*.82:size);
        pose.rotation.y=yaw;
        pose.updateMatrix();
        batch.setMatrixAt(i,pose.matrix);
        if(rock)batch.setColorAt(i,tint.setHex(0x96856e).multiplyScalar(1-.44*damp));
      }
      batch.computeBoundingSphere();
      group.add(batch);
    }
  }
}
