import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3,Line3} from 'three';
import {nikiasLoom} from '../src/streaming/nikias-loom.js';

const bounds=g=>new Box3().setFromBufferAttribute(g.attributes.position);
// Sample the end rings of a five-sided strand, ignoring the repeated seam.
function end(g,first){
  const p=g.attributes.position,center=new Vector3(),point=new Vector3();
  for(let i=first;i<first+5;i++)center.add(point.fromBufferAttribute(p,i));
  return center.multiplyScalar(.2);
}

test('the Nikias warp meets the unfinished edge, clears both rods and gathers four threads per weight',()=>{
  const {cloth,weights,ties,warp,stripes}=nikiasLoom(1.06);
  assert.equal(weights.length,12);
  assert.equal(ties.length,12);
  assert.equal(warp.length,48*3);
  const fabric=[cloth[0],stripes[0],cloth[1],stripes[1],cloth[2]];
  for(let i=0;i<fabric.length;i++){
    const {position,uv}=fabric[i].attributes;
    for(let v=0;v<position.count;v++){
      assert.ok(uv.getY(v)>.28,'painted warp must stay off the cloth');
      assert.ok(position.getY(v)>.8,'keep the lower frame open');
    }
    if(i){
      const previous=fabric[i-1].attributes.position;
      const columns=fabric[i].parameters.widthSegments+1;
      for(let j=0;j<columns;j++){
        const edge=new Vector3().fromBufferAttribute(previous,j);
        const next=new Vector3().fromBufferAttribute(position,position.count-columns+j);
        assert.ok(edge.distanceTo(next)<1e-6,'gap beside a dyed stripe');
      }
    }
  }
  const hem=cloth[0].attributes.position;
  for(let i=0;i<48;i++){
    const [upper,middle,lower]=warp.slice(i*3,i*3+3);
    const start=end(upper,6),a=end(upper,0),b=end(middle,0),foot=end(lower,0);
    let contact=false;
    for(let j=0;j<hem.count;j++)
      if(start.distanceTo(new Vector3().fromBufferAttribute(hem,j))<1e-6)contact=true;
    assert.ok(contact);
    assert.ok(a.distanceTo(end(middle,6))<1e-6);
    assert.ok(b.distanceTo(end(lower,6))<1e-6);
    for(const [height,z,radius] of [[.72,.04,.02],[.52,.07,.018]]){
      const axis=new Vector3(0,height,z);
      for(const [p,q] of [[start,a],[a,b],[b,foot]]){
        const line=new Line3(new Vector3(0,p.y,p.z),new Vector3(0,q.y,q.z));
        const closest=line.closestPointToPoint(axis,true,new Vector3());
        assert.ok(axis.distanceTo(closest)>radius+.0027,'strand passes through a rod');
      }
    }
    assert.ok(bounds(weights[Math.floor(i/4)]).containsPoint(foot));
  }
});
