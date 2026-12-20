import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {HERO_ENTERABLE_BUILDINGS,buildEnterableShell} from '../src/streaming/interior_streamer.js';
import {windowShutter,panelledLeaf,ringPull,hangingLamp,doorLining,doorStop} from '../src/streaming/door-fittings.js';
import {doorway} from '../src/streaming/workshop-layout.js';

const box=g=>new Box3().setFromBufferAttribute(g.attributes.position);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' differs from '+b);

test('domestic surrounds have timber frames outside a clear doorway and a level threshold',()=>{
  const mats=new Proxy({},{get:(m,name)=>m[name]??=new MeshBasicMaterial({name,side:DoubleSide})});
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const {group}=buildEnterableShell(spec,mats,{geometryOnly:true});
    const hd=spec.d/2,half=doorway.width/2;
    group.position.set(0,0,0);
    group.rotation.set(0,0,0);
    group.updateMatrixWorld(true);
    const trim=group.children.find(m=>m.material===mats.marbleTrim&&!m.castShadow);
    const stone=group.children.find(m=>m.material===mats.limestone);
    const timber=group.children.find(m=>m.material===mats.darkTimber);
    const {position:p,normal:n}=timber.geometry.attributes;
    let jamb=0,sill=0,lintel=0;
    // A continuous post has no horizontal joints partway up. Include
    // the middle vertex of each bevel triangle when checking the arris.
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i)-hd,x=Math.abs(p.getX(i)),y=p.getY(i);
      if(z<=.01||Math.abs(n.getZ(i))<.06||Math.abs(n.getZ(i))>.995)continue;
      if(x>=half-.001&&x<=half+.33&&y>.33&&y<doorway.height-.36)jamb++;
      if(y>doorway.height+.02&&y<doorway.height+.46&&x<half+.7)lintel++;
      if(y>1.7&&y<2.03&&x>half+1)sill++;
    }
    // The hand-baked receiver at the south end keeps its charted grid.
    if(spec.id!=='choragos-house-south')
      assert.ok(jamb>0&&lintel>0&&sill>0,spec.id+' '+[jamb,lintel,sill]);
    for(const x of [-half+.07,0,half-.07]){
      const down=new Raycaster(new Vector3(x,.26,hd),new Vector3(0,-1,0),0,.4);
      close(down.intersectObject(stone)[0].point.y,.024);
      for(const y of [.09,.36,1.32,doorway.height-.01]){
        const through=new Raycaster(new Vector3(x,y,hd+.6),new Vector3(0,0,-1),0,1.1);
        assert.equal(through.intersectObjects([stone,trim]).length,0,spec.id+' '+[x,y]);
        for(const {point} of through.intersectObject(timber)){
          assert.ok(Math.abs(x)>=half-doorway.hinge-.031&&Math.abs(point.z-hd+.017)<.030,
            'only the timber lining may project into the door at '+[spec.id,x,y]);
        }
      }
    }
  }
});

test('window shutters bear on paired pins and clear the sill, jamb and lintel brackets',()=>{
  for(const [w,h] of [[1.06,1.14],[.94,.92],[1.44,.90],[.88,.74],[1.18,1],[.74,.66],[1.02,1.04]]){
    for(const side of [-1,1])for(const swing of [0,.18,.32,.52,.74,.86,Math.PI/2,Math.PI]){
      const {wood,pins,hinges}=windowShutter(w,h,side,swing);
      for(const b of [...wood,...hinges].map(box)){
        assert.ok(b.min.z>.01&&b.min.y>-h/2&&b.max.y<h/2-.11);
        if(swing===Math.PI)assert.ok(side===1?b.min.x>0:b.max.x<0);
      }
      for(let i=0;i<2;i++){
        const stem=box(pins[2*i]),pin=box(pins[2*i+1]);
        assert.ok(stem.min.z<.01&&stem.intersectsBox(pin));
        assert.ok(pin.intersectsBox(box(hinges[5*i+1])));
        assert.ok(box(hinges[5*i+2]).intersectsBox(box(hinges[5*i])));
      }
    }
  }
});

test('the lamp hangs from the lintel clear of both closed and inward swinging doors',()=>{
  const hd=5,h=2.58;
  const {boss,eye,bowl,chains,spouts,flames}=hangingLamp(h,hd);
  const lamp=[boss,eye,bowl,...chains,...spouts,...flames].reduce((b,g)=>b.union(box(g)),new Box3());
  assert.ok(lamp.min.y>2.1&&lamp.min.z>hd);
  assert.ok(box(boss).max.y>h+.02&&box(boss).max.z<hd+.40);
  assert.ok(box(boss).intersectsBox(box(eye)));
  for(let i=0;i<3;i++){
    const shaft=box(chains[i*4]);
    assert.ok(shaft.intersectsBox(box(eye)));
    assert.ok(shaft.intersectsBox(box(bowl)));
  }
  for(const side of [-1,1]){
    const w=doorway.leaf;
    const {frame,boards}=panelledLeaf(-side*w/2,w,2.5,true);
    for(const g of [...frame,...boards]){
      for(let i=0;i<=30;i++){
        const leaf=g.clone().rotateY(-side*i*.05)
          .translate(side*(doorway.width/2-doorway.hinge),.04,hd-doorway.inset);
        assert.ok(!lamp.intersectsBox(box(leaf)));
      }
    }
  }
});

test('the door boards and rails meet the stiles on both leaves',()=>{
  for(const house of [true,false]){
    for(const sign of [1,-1]){
      const w=doorway.leaf,h=2.50;
      const {frame,boards}=panelledLeaf(sign*w/2,w,h,house);
      const [left,right,...rails]=frame.map(box);
      for(const rail of rails){
        close(rail.min.x,left.max.x);
        close(rail.max.x,right.min.x);
      }
      const faces=boards.slice(0,house?4:3).map(box);
      let edge=left.max.x;
      for(const face of faces){
        close(edge,face.min.x);
        edge=face.max.x;
      }
      close(edge,right.min.x);
    }
  }
});

test('the cedar grain stays with each board through the swing and changes between houses',()=>{
  const mats=new Proxy({},{get:(m,name)=>m[name]??=new MeshBasicMaterial({name})});
  const cuts=new Set();
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const {leftDoor,rightDoor}=buildEnterableShell(spec,mats,{geometryOnly:true});
    for(const pivot of [leftDoor,rightDoor]){
      const timbers=pivot.children.filter(m=>m.userData.cutBoards);
      assert.deepEqual(timbers.map(m=>m.material.name),['darkTimber','cedar']);
      for(const mesh of timbers){
        const {uv}=mesh.geometry.attributes;
        const chart=uv.array.slice();
        for(let j=0;j<uv.count;j++)assert.ok(uv.getX(j)<-2&&uv.getY(j)>0&&uv.getY(j)<1);
        for(const angle of [0,.64,1.39]){
          pivot.rotation.y=angle*(pivot===leftDoor?1:-1);
          pivot.updateMatrixWorld(true);
          assert.deepEqual(uv.array,chart);
        }
        if(mesh.material===mats.cedar)cuts.add(uv.getX(0));
      }
    }
  }
  assert.equal(cuts.size,2*HERO_ENTERABLE_BUILDINGS.length);
  const {frame,boards}=panelledLeaf(doorway.leaf/2,doorway.leaf,2.5,true,42);
  for(const [i,g] of frame.concat(boards).entries()){
    const {position,uv}=g.attributes;
    const rail=i>=2&&i<frame.length;
    // Compare points on one broad face well away from its bevel.
    const front=[];
    for(let j=0;j<position.count;j++){
      if(g.attributes.normal.getZ(j)>.999)front.push(j);
    }
    const dist=j=>rail?position.getX(j):position.getY(j);
    front.sort((a,b)=>dist(a)-dist(b));
    const first=front[0],last=front.at(-1);
    assert.ok(uv.getY(last)-uv.getY(first)>.3*(dist(last)-dist(first)));
  }
});

test('the swinging rails clear both jambs and only the open leaf reaches the stone stop',()=>{
  const mats=new Proxy({},{get:(m,name)=>m[name]??=new MeshBasicMaterial({name})});
  const {width,left,right}=doorway;
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const {leftDoor,rightDoor}=buildEnterableShell(spec,mats,{geometryOnly:true});
    const hd=spec.d/2,stop=box(doorStop(hd)).getCenter(new Vector3());
    for(const [side,pivot] of [[-1,leftDoor],[1,rightDoor]]){
      const {strips,sockets}=doorLining(side,hd);
      const reveal=box(strips[0]).min.z,limit=width/2-doorway.hinge-.03;
      for(const socket of sockets){
        const c=box(socket).getCenter(new Vector3());
        close(c.x,pivot.position.x);
        close(c.z,pivot.position.z);
      }
      let jamb=Infinity,seam=Infinity,liner=Infinity;
      const parts=pivot.children.filter(m=>m.isMesh&&m.material.name!=='handGrimeDecal');
      for(let j=0;j<=32;j++){
        const angle=(side<0?left:right)*j/32,cs=Math.cos(angle),sn=Math.sin(angle);
        let gap=Infinity;
        for(const part of parts){
          const p=part.geometry.attributes.position;
          for(let i=0;i<p.count;i++){
            const y=p.getY(i)+pivot.position.y;
            const x=p.getX(i)*cs+p.getZ(i)*sn+pivot.position.x;
            const z=p.getZ(i)*cs-p.getX(i)*sn+pivot.position.z;
            seam=Math.min(seam,side*x);
            jamb=Math.min(jamb,width/2-(y<=.10?.06:y<=.26?.03:0)-side*x);
            if(side*x>limit)liner=Math.min(liner,reveal-z);
            if(side<0&&y<.20){
              const u=(x-stop.x)*Math.cos(left)-(z-stop.z)*Math.sin(left);
              const v=(x-stop.x)*Math.sin(left)+(z-stop.z)*Math.cos(left);
              gap=Math.min(gap,Math.max(Math.abs(u)-.11,Math.abs(v)-.12));
            }
          }
        }
        assert.ok(gap>=0,spec.id+' touches the stop too early');
        if(side<0&&j===32)assert.ok(gap<.002,spec.id+' gap to the door stop '+gap);
      }
      assert.ok(jamb>0&&seam>0&&liner>0,JSON.stringify({id:spec.id,side,jamb,seam,liner}));
    }
  }
});

test('both bronze rings bear on a pierced eye supported by a flush plate',()=>{
  for(const spec of HERO_ENTERABLE_BUILDINGS)for(const face of [-1,1]){
    const {plate,stem,eye,ring,rivets}=ringPull(spec,.719,face);
    const b=box(plate),r=box(ring);
    assert.ok((face===1?b.min.z:-b.max.z)<.0275);
    for(const g of [...rivets,stem])assert.ok(b.intersectsBox(box(g)));
    assert.ok(box(stem).intersectsBox(box(eye)));
    const centre=box(eye).getCenter(new Vector3());
    const wire=ring.parameters.tube;
    const top=box(ring).getCenter(new Vector3()).y+ring.parameters.radius;
    close(top-wire,centre.y-eye.parameters.radius+eye.parameters.tube);
    close(Math.abs(centre.z),.093);
    assert.ok(r.min.y>1.23);
    assert.ok((face===1?r.min.z:-r.max.z)>.0575);
  }
});

test('WebGPU reads the three cedar maps in the same board coordinates across both leaf finishes', async()=>{
  const T=await import('three/webgpu');
  const {marbleMaterial}=await import('../src/materials/marble.js');
  const {document:doc,Image:img}=globalThis;
  const renderer=new T.WebGPURenderer({canvas:{width:960,height:540,style:{},addEventListener(){}}});
  renderer.backend.device={limits:{maxUniformBufferBindingSize:65536}};
  renderer.hasFeature=renderer.hasCompatibility=()=>false;
  try{
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.Image=class {};
    const {frame,boards}=panelledLeaf(doorway.leaf/2,doorway.leaf,2.5,true,42);
    for(const [geometry,tint] of [[frame[0],0x4b311d],[boards[0],0x765032]]){
      const beam=marbleMaterial({variant:'timber',tint});
      const leaf=marbleMaterial({variant:'timber',tint,cutBoards:true});
      assert.notEqual(leaf,beam);
      assert.equal(beam.userData.stoneTint,leaf.userData.stoneTint);
      const nodes=new Set([leaf.colorNode,leaf.normalNode,leaf.roughnessNode,leaf.aoNode]);
      for(const n of nodes)for(const child of n.getChildren())nodes.add(child);
      const maps=[...nodes].filter(n=>n.isTextureNode);
      assert.equal(maps.length,3);
      assert.equal(new Set(maps.map(n=>n.value)).size,3);
      for(const map of maps)assert.equal(map.uvNode.getAttributeName(),'uv');
      const b=new T.WGSLNodeBuilder(new T.Mesh(geometry,leaf),renderer);
      b.camera=new T.PerspectiveCamera();
      b.scene=new T.Scene();
      b.lightsNode=new T.LightsNode().setLights([new T.DirectionalLight(),new T.AmbientLight()]);
      b.build();
      assert.match(b.fragmentShader,/@fragment/);
      assert.doesNotMatch(b.fragmentShader,/\b(?:undefined|Infinity|NaN)\b/);
    }
  }finally{
    if(img===undefined)delete globalThis.Image;else globalThis.Image=img;
    if(doc===undefined)delete globalThis.document;else globalThis.document=doc;
  }
});
