import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,MeshBasicMaterial,Raycaster,Vector3,DoubleSide} from 'three';
import {groveOliveWood} from '../src/world/grove-olive.js';
import {secondaryBark} from '../src/world/tree-roots.js';
import {scanParts} from '../src/world/street-flora.js';

for(const species of ['attica-olives-searsia','attica-olives-island']){
  test(species+' has closed, outward-facing wood at both near detail levels',async()=>{
    const source=groveOliveWood(species);
    const secondary=await secondaryBark(source);
    assert.ok(source.index.count/3<6300);
    for(const geo of [source,secondary]){
      const {position:p,normal:n,uv,color}=geo.attributes;
      assert.equal(uv.count,p.count);
      assert.equal(color.count,p.count);
      // Identify geometric edges across duplicated UV seams. Every edge
      // needs a mate with opposite winding, including the branch ends.
      const keys=Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)].join(','));
      const idx=geo.index.array,edges=new Map();
      const a=new Vector3(),b=new Vector3(),c=new Vector3(),avg=new Vector3(),tmp=new Vector3();
      for(let i=0;i<idx.length;i+=3){
        const u=uv.getX(idx[i]),v=uv.getX(idx[i+1]),w=uv.getX(idx[i+2]);
        assert.ok(Math.max(u,v,w)-Math.min(u,v,w)>.001,'collapsed bark column at '+i/3);
        a.fromBufferAttribute(p,idx[i]);
        b.fromBufferAttribute(p,idx[i+1]);
        c.fromBufferAttribute(p,idx[i+2]);
        avg.set(0,0,0);
        for(let j=0;j<3;j++){
          const v=idx[i+j],x=keys[v],y=keys[idx[i+(j+1)%3]];
          const key=x<y?x+'>'+y:y+'>'+x;
          edges.set(key,(edges.get(key)||0)+(x<y?1:-1));
          avg.add(tmp.fromBufferAttribute(n,v));
        }
        assert.ok(b.sub(a).cross(c.sub(a)).dot(avg)>0,'inverted bark face '+i/3);
      }
      assert.ok([...edges.values()].every(v=>v===0),'open edge in an olive fork');
    }
  });

  test(species+' has every buttress and lateral seated inside supporting wood',()=>{
    const g=groveOliveWood(species),parts=[...scanParts(g)];
    assert.equal(parts.length,21);
    const mesh=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}));
    const ray=new Raycaster(),p=g.attributes.position;
    ray.ray.direction.set(.233,1,.537).normalize();
    // Each capped surface ends with the centres of its two caps.
    // A ray starting inside one or more branches must exit more often
    // than it enters. Check the entire heel, including its rim.
    for(const part of parts.slice(1)){
      const first=Math.min(...part),foot=Math.max(...part);
      const vertices=new Set([foot]);
      for(let j=0;j<g.index.count;j+=3){
        if(g.index.getX(j)===foot)vertices.add(g.index.getX(j+1));
      }
      for(const j of vertices){
        ray.ray.origin.fromBufferAttribute(p,j);
        const hits=ray.intersectObject(mesh).filter(hit=>hit.face.a<first);
        const depth=hits.reduce((sum,h)=>sum+Math.sign(h.face.normal.dot(ray.ray.direction)),0);
        assert.ok(depth>0,'exposed base at '+j);
      }
    }
  });
}

test('the bark of an olive is never drawn out into bands round the wood (B205)',()=>{
  for(const species of ['attica-olives-searsia','attica-olives-island']){
    const {index:I,attributes:{position:p,uv}}=groveOliveWood(species);let area=0,drawn=0;
    const P=i=>new Vector3().fromBufferAttribute(p,i),U=i=>[uv.getX(i)*1.39,uv.getY(i)/.71];
    for(let i=0;i<I.count;i+=3){
      const [a,b,c]=[0,1,2].map(k=>I.getX(i+k)),A=P(a),e=P(b).sub(A),f=P(c).sub(A);if(A.y<-.3)continue;
      const le=e.length(),d=f.dot(e)/le,h=Math.sqrt(Math.max(1e-12,f.lengthSq()-d*d)),[u,v,w]=[a,b,c].map(U),E=[v[0]-u[0],v[1]-u[1]],F=[w[0]-u[0],w[1]-u[1]];
      const j=[E[0]/le,(F[0]-E[0]*d/le)/h,E[1]/le,(F[1]-E[1]*d/le)/h],q=j.reduce((n,x)=>n+x*x,0),det=j[0]*j[3]-j[1]*j[2],r=Math.sqrt(Math.max(0,q*q/4-det*det));
      const large=Math.sqrt(q/2+r),small=Math.sqrt(Math.max(0,q/2-r));
      area+=le*h/2;if(large>5*small&&small<.45)drawn+=le*h/2;
    }
    assert.ok(drawn<.04*area,species+': '+(100*drawn/area).toFixed(1)+' % of the bark is drawn out');
  }
});
