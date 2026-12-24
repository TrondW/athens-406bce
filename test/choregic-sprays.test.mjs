import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,MeshBasicMaterial,Vector3} from 'three/webgpu';
import {tripodSites} from '../src/city/athens_roads.js';
import {addChoregicSprays} from '../src/city/choregic-sprays.js';

test('secondary wreaths sit on paired side faces away from the dedicated prize and tablets',()=>{
  const sites=tripodSites((x,z)=>68+.04*x-.02*z);
  const root=new Group();
  addChoregicSprays(root,sites,new MeshBasicMaterial());
  const m=root.getObjectByName('tripods:side-wreaths');
  assert.ok(m.count>6&&m.count%2===0&&m.count<2*(sites.length-1));
  assert.ok(m.userData.filteredTrees&&m.geometry.index.count/3<1200);
  const pose=new Matrix4(),inv=new Matrix4(),p=new Vector3();
  const pos=m.geometry.attributes.position;
  for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,pose);
    p.setFromMatrixPosition(pose);
    const site=sites.find(({x,z})=>Math.hypot(x-p.x,z-p.z)<.71);
    assert.ok(site&&!site.prize&&!site.shrine);
    inv.makeRotationY(site.yaw).setPosition(site.x,site.y,site.z).invert();
    pose.premultiply(inv);
    const sign=i%2?1:-1;
    for(let k=0;k<pos.count;k++){
      p.fromBufferAttribute(pos,k).applyMatrix4(pose);
      assert.ok(Math.abs(p.z)<.54&&p.y>.81*site.k&&p.y<2.11*site.k);
      assert.ok(sign*p.x>.694*site.k&&sign*p.x<.7*site.k+.062);
    }
  }
});
