import test from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,MeshBasicMaterial,Raycaster,Triangle,Vector2,Vector3} from 'three/webgpu';
import {HERO_ENTERABLE_BUILDINGS,buildEnterableShell} from '../src/streaming/interior_streamer.js';

for(const spec of HERO_ENTERABLE_BUILDINGS) {
  if(!['andron_courtyard','weaver_oikia','sculptor_atelier'].includes(spec.archetype))continue;
  test(spec.id+' has continuous roof slopes, supported eaves and a real court opening',()=>{
    const mats=new Proxy({},{get:(target,name)=>target[name]??=new MeshBasicMaterial({name,side:DoubleSide})});
    const {group}=buildEnterableShell(spec,mats,{geometryOnly:true});
    group.position.set(0,0,0);
    group.rotation.set(0,0,0);
    group.updateMatrixWorld();
    const roof=group.children.filter(m=>m.material===mats.terracottaRoof);
    const paving=group.children.find(m=>m.material===mats.flagstone);
    const rain=paving.geometry.attributes.roomRain;
    const bearing=group.children.filter(m=>m.material===mats.darkTimber||m.material===mats.terracottaRoof);
    assert.equal(roof.length,1);
    const {w,d,h}=spec;
    const pastas=spec.id==='house-of-nikias';
    const ray=new Raycaster();
    const down=new Vector3(0,-1,0);
    // Sample both hips and the whole underside, independent of the UVs.
    for(let x=-w/2-.64;x<w/2+.67;x+=.203)for(let z=-d/2-.647;z<d/2+.67;z+=.191){
      ray.set(new Vector3(x,h+1,z),down);
      const clear=Math.abs(x)<w*.225 && z>-d*.21 && z<(pastas?d/2-.298:d*.21);
      assert.equal(ray.intersectObjects(roof,false).length===0,clear,'roof at '+x+', '+z);
      const hit=ray.intersectObject(paving,false)[0];
      if(hit){
        const {face:{a,b,c},barycoord}=hit;
        const point=Triangle.getInterpolatedAttribute(rain,a,b,c,barycoord,new Vector2());
        const edge=Math.max(Math.abs(point.x),Math.abs(point.y))-.25;
        if(Math.abs(edge)>.00002)assert.equal(edge<0,clear,'rain at '+x+', '+z);
      }
    }
    // Shoot inward then upward as seen from below. Even between rafters,
    // no light can enter through the joint between the wall and roof.
    for(const side of [false,true])for(const sign of [-1,1]){
      const cross=side ? d/2 : w/2;
      const start=sign*((side?w:d)/2+1.1);
      for(let t=-cross+.073; t<cross; t+=.144)for(const y of [.014,.072,.136,.18]){
        const cap=pastas && !side && sign>0;
        // Begin beneath the eave after the fascia. Hit a wall plate,
        // gable or tile assembly within the wall thickness.
        const head=cap?start:start-sign*.702;
        const origin=side?new Vector3(head,h+y,t):new Vector3(t,h+y,head);
        const dir=side?new Vector3(-sign,0,0):new Vector3(0,0,-sign);
        ray.set(origin,dir);
        ray.far=cap?1.54:.84;
        assert.ok(ray.intersectObjects(bearing,false).length,'open joint on '+(side?'X':'Z')+sign+' at '+t+' height '+y);
      }
      for(let t=-cross+.01; t<cross; t+=.153)for(const slope of [.005,.12,.25,.42,.65]){
        const eye=h+.014-.42*slope;
        const origin=side?new Vector3(start,eye,t):new Vector3(t,eye,start);
        const dir=side?new Vector3(-sign,slope,0):new Vector3(0,slope,-sign);
        ray.set(origin,dir.normalize());
        ray.far=2;
        assert.ok(ray.intersectObjects(bearing,false).length,'gap on '+(side?'X':'Z')+sign+' at '+t+' slope '+slope);
      }
    }
  });
}
