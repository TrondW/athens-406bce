import test from 'node:test';
import assert from 'node:assert/strict';
import {Line3,Vector3,SRGBColorSpace} from 'three/webgpu';
import {oliveAge,oliveStand} from '../src/world/olive-stand.js';

function coverage(map){
  const {data,width,height}=map.image;
  assert.ok(map.generateMipmaps&&map.colorSpace===SRGBColorSpace);
  let occupied=0;
  for(let i=3;i<data.length;i+=4)occupied+=data[i]>=100;
  return occupied/(width*height);
}

// At 720p and 65 degrees vertical, a broadside 50 cm spray spans just
// over two pixels at 133 m. Test even the next coarser mip for oblique
// and smaller instances before the switch to projected foliage.
function boxCoverage({map,alphaTest},block){
  const {data,width}=map.image;
  let occupied=0;
  for(let y=0;y<width;y+=block)for(let x=0;x<width;x+=block){
    let sum=0;
    for(let j=y;j<y+block;j++)for(let i=x;i<x+block;i++)sum+=data[4*(j*width+i)+3];
    if(sum/(block*block*255)>=alphaTest)occupied++;
  }
  return occupied/(width/block)**2;
}

for(const [frame,habit,radius] of [['searsia','drooping',3.65],['island','spreading',5.2]]){
  test('Attic '+habit+' crown stays inside its planting reserve and grows from the live wood',()=>{
    const placements=[{sx:.48,detailReach:82},{sx:.97},{sx:1.27}];
    const before=structuredClone(placements);
    const models=oliveStand('attica-olives-'+frame,[],placements);
    assert.deepEqual(placements,before);
    assert.equal(models.length,6);
    const dens=[];
    for(const [i,age] of ['young','bearing','veteran'].entries()){
      const wood=models[i*2],leaves=models[i*2+1];
      assert.equal(oliveAge(placements[i]),age);
      assert.equal(wood.geometry.userData.oliveAge,age);
      assert.deepEqual(wood.secondary,[placements[i]]);
      assert.deepEqual(wood.secondary,leaves.secondary);
      const g=leaves.geometry,{position:p,normal,uv,aCanopy}=g.attributes;
      assert.equal(g.userData.oliveHabit,habit);
      assert.ok(g.index.count/3<4500);
      assert.ok(p.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
      assert.equal(uv.count,p.count);
      assert.equal(aCanopy.count,p.count);
      const axes=wood.geometry.userData.oliveAxes;
      const a=new Vector3(),b=new Vector3(),closest=new Vector3(),segment=new Line3();
      const point=j=>a.fromBufferAttribute(p,j);
      for(let j=0;j<p.count;j++){
        assert.ok(Math.hypot(p.getX(j),p.getZ(j))<=radius);
        if(j%8!==0)continue;
        assert.ok(point(j+3).equals(b.fromBufferAttribute(p,j+4)));
        assert.ok(point(j+2).equals(b.fromBufferAttribute(p,j+5)));
        const root=point(j).lerp(b.fromBufferAttribute(p,j+1),.5);
        const axis=axes[Math.floor(j/(p.count/axes.length))];
        assert.ok(axis.some((v,k)=>k>0&&segment.set(axis[k-1],v)
          .closestPointToPoint(root,true,closest).distanceTo(root)<1e-5),'detached spray '+j);
      }
      const {map,normalMap}=leaves.material;
      assert.equal(map.image.width,normalMap.image.width);
      dens.push(coverage(map));
      for(const block of [64,128,256]){
        const visible=boxCoverage(leaves.material,block);
        assert.ok(visible>=.12&&visible<=.8,age+' '+block+' coverage '+visible);
      }
      assert.ok(coverage(leaves.farMap.map)>.14);
    }
    assert.ok(dens[0]> .12&&dens[1]>dens[0]&&dens[2]> .12);
  });
}

test('a module worker and the synchronous fallback produce byte-identical grove textures',async t=>{
  const {buildOliveStand}=await import('../src/world/olive-stand.js');
  const {Worker:Thread}=await import('node:worker_threads');
  const previous=globalThis.Worker;
  t.after(()=>{if(previous)globalThis.Worker=previous;else delete globalThis.Worker;});
  const frame='attica-olives-searsia',spots=[{sx:.5},{sx:1},{sx:1.27}];
  let terminated=false,replied=false;
  globalThis.Worker=class{
    constructor(url,options){
      assert.equal(options.type,'module');
      const wrapper=`
        import {parentPort} from 'node:worker_threads';
        globalThis.self={postMessage:(data,transfer)=>parentPort.postMessage(data,transfer)};
        await import(${JSON.stringify(url.href)});
        parentPort.on('message',data=>self.onmessage({data}));
      `;
      this.thread=new Thread(new URL('data:text/javascript,'+encodeURIComponent(wrapper)));
      this.thread.on('error',error=>this.onerror(error));
      this.thread.on('message',data=>{replied=true;this.onmessage({data});});
    }
    postMessage(input){this.thread.postMessage(input);}
    terminate(){this.thread.terminate();terminated=true;}
  };
  const remote=await buildOliveStand(frame,[],spots);
  assert.ok(terminated&&replied,'worker was bypassed');
  delete globalThis.Worker;
  const local=await buildOliveStand(frame,[],spots);
  for(const i of [1,3,5]){
    for(const key of ['map','normalMap']){
      assert.deepEqual(remote[i].material[key].image.data,local[i].material[key].image.data);
    }
    assert.deepEqual(remote[i].farMap.map.image.data,local[i].farMap.map.image.data);
  }
});
