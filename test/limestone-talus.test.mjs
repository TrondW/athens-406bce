import test from 'node:test';
import assert from 'node:assert/strict';
import {IcosahedronGeometry,Vector3} from 'three/webgpu';
import {weatheredTalus} from '../src/world/limestone-talus.js';

test('limestone refinement preserves the planting envelope and changes only the exposed shoulders',()=>{
  const source=new IcosahedronGeometry(1,1).scale(.92,.58,.84);
  const rock=weatheredTalus(source);
  rock.computeBoundingBox();
  assert.ok(rock.boundingBox.equals(source.boundingBox));
  const p=rock.attributes.position,base=source.attributes.position;
  assert.ok(p.count<base.count);
  assert.equal(rock.index.count,4*base.count);
  const at=i=>new Vector3().fromBufferAttribute(p,rock.index.getX(i));
  let curved=0;
  for(let i=0;i<base.count;i+=3){
    const offset=i*4;
    const a=new Vector3().fromBufferAttribute(base,i);
    const b=new Vector3().fromBufferAttribute(base,i+1);
    const c=new Vector3().fromBufferAttribute(base,i+2);
    assert.ok(a.equals(at(offset))&&b.equals(at(offset+4))&&c.equals(at(offset+8)));
    for(const [left,right,idx] of [[a,b,1],[b,c,5],[c,a,2]]){
      const mid=left.clone().lerp(right,.5);
      const d=at(offset+idx).distanceTo(mid);
      if(mid.y<=0)assert.ok(d<1e-6);
      else{
        assert.ok(d<=.042001);
        if(d>.005)curved++;
      }
    }
  }
  assert.ok(curved>30);
});

test('the rock has continuous unit normals at all joined edges including the UV meridian',()=>{
  const rock=weatheredTalus(new IcosahedronGeometry(1,1).scale(.92,.58,.84));
  const {position,normal,uv}=rock.attributes;
  const points=new Map(),edges=new Map();
  const key=i=>new Vector3().fromBufferAttribute(position,rock.index.getX(i)).toArray().join();
  for(let i=0;i<rock.index.count;i++){
    const k=key(i),v=rock.index.getX(i);
    const n=new Vector3().fromBufferAttribute(normal,v);
    assert.ok(Math.abs(n.length()-1)<1e-6);
    assert.ok(Number.isFinite(uv.getX(v)+uv.getY(v)));
    if(points.has(k))assert.ok(points.get(k).equals(n));
    else points.set(k,n);
    const edge=[k,key(i%3===2?i-2:i+1)].sort().join('|');
    edges.set(edge,(edges.get(edge)??0)+1);
  }
  assert.ok(points.size<position.count);
  for(const count of edges.values())assert.equal(count,2);
  assert.equal(points.size-edges.size+rock.index.count/3,2);
});
