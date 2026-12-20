// An interpretive wayside offering on the road to Phaleron. Level the
// top of the stone above the uphill corner and sink the first course
// into the bank. The plinth and the stair do not share a walking plane.
import {Group} from 'three/webgpu';
import {MeshBuilder,tube} from '../arch/geom.js';
import {itonianOffering as site} from '../world/field-reserves.js';
import {mulberry32} from '../core/rng.js';
import {paint,paintedMesh,vessel} from './household-objects.js';

function blocks(m){
  const rng=mulberry32(406817);
  function course(w,d,bottom,top,tint,loss){
    const cut=()=>.012+loss*rng()**2;
    const corners=[[-w+cut(),d],[w-cut(),d],[w,d-cut()],[w,-d+cut()],
      [w-cut(),-d],[-w+cut(),-d],[-w,-d+cut()],[-w,d-cut()]];
    const ring=(y,bevel)=>corners.map(([x,z])=>[x*(1-bevel/w),y,z*(1-bevel/d)]);
    const base=ring(bottom,.015),lower=ring(bottom+.021,0);
    const neck=corners.map(([x,z])=>[x,top-cut()*.71,z]),rim=ring(top,.019);
    for(let j=0;j<8;j++){
      const k=(j+1)%8;
      m.quadP(base[j],base[k],lower[k],lower[j],paint(tint,.47));
      m.quadP(lower[j],lower[k],neck[k],neck[j],paint(tint,.86+.13*rng()));
      m.quadP(neck[j],neck[k],rim[k],rim[j],paint(tint,1.05));
      m.triP([0,top,0],rim[j],rim[k],paint(tint,.96));
      if(bottom>0)m.triP([0,bottom,0],base[k],base[j],paint(tint,.51));
    }
  }
  course(site.halfW,site.halfD,-.5,.155,0xb3a692,.083);
  course(.605,.518,.152,.381,0xe1d1b1,.061);
  course(.528,.44,.379,.471,0xd5c5a9,.043);
  course(.413,.35,.47,1.045,0xfff7e7,.034);
  course(.468,.385,1.043,1.12,0xe2d5c2,.031);
  course(.526,.44,1.118,1.26,0xf5ede3,.065);
}

// A narrow wool fillet weighed down by the black-slipped cup. The front
// hangs free below the projecting lip. Thin alternating weft bands are
// woven across the bottom and a half dozen threads have come loose.
function wool(m){
  const rows=[[1.268,-.366],[1.27,.06],[1.269,.414],[1.254,.465],[1.17,.481],
    [.984,.454],[.859,.46],[.835,.466],[.81,.474],[.787,.481],[.744,.492]];
  function p(i,u){
    const [y,z]=rows[i],fall=Math.max(0,(i-3)/7);
    const curve=Math.sin(11*u+.62*fall);
    return [-.34+.274*u+.067*fall,y+.002*curve-fall*.04*u,z+.026*fall*curve];
  }
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<7;j++){
    const u=j/7,v=(j+1)/7;
    m.quadP(p(i,u),p(i+1,u),p(i+1,v),p(i,v),
      paint(i===6||i===8?0xe0be87:0x9c4232,.87+.13*Math.cos(10*u)));
  }
  for(let j=0;j<8;j++){
    const [x,y,z]=p(rows.length-1,j/7);
    m.triP([x-.007,y+.008,z],[x+.007,y+.008,z],
      [x-.012,y-.047-.019*Math.sin(j*4),z+.017],paint(0xae6845));
  }
}

function sprig(m){
  const stem=t=>[.26+.095*Math.cos(3*t),1.27+.047*Math.sin(6*t)**2,-.36+.8*t];
  tube(m,(t,p)=>{[p[0],p[1],p[2]]=stem(t)},.009,9,4,{aux:paint(0x67512e)});
  for(let i=0;i<15;i++){
    const [x,y,z]=stem(.064*i),s=i%2?1:-1;
    const length=.1+.061*Math.sin(i*4)**2,lift=.04+.09*Math.cos(i*2)**2;
    const foot=[x,y,z],tip=[x+s*length,y+lift,z+.124];
    const mid=[x+.55*s*length,y+.73*lift,z+.06];
    for(const sign of [-1,1]){
      const edge=[mid[0]+.023*sign,mid[1]-.014,mid[2]-.021*s*sign];
      const tint=sign>0?0x899156:0x6b713c;
      m.triP(foot,edge,mid,paint(tint,.74));
      m.triP(mid,edge,tip,paint(tint));
    }
  }
}

export function waysideOffering(soil,limestone){
  const g=new Group(),stone=new MeshBuilder(),gifts=new MeshBuilder();
  g.name='itonian:wayside-offering';
  g.position.set(site.x,soil(site.x,site.z),site.z);
  g.rotation.y=site.rotY;
  blocks(stone);
  wool(gifts);
  sprig(gifts);
  gifts.push().translate(-.192,1.267,.026);
  vessel(gifts,[[.071,0,0x38231d],[.073,.019,0x713522],[.066,.037,0x33201b],
    [.145,.077,0x462b26],[.179,.119,0x38221f],[.178,.136,0xc77344],[.159,.137,0xb85e34],
    [.152,.126,0x37211c],[.092,.069,0x211817]],18);
  gifts.pop();
  const body=paintedMesh(stone,'itonian:offering-base',limestone);
  const detail=paintedMesh(gifts,'itonian:travellers-gifts');
  detail.userData.streetDetailMaxDist=86;
  g.add(body,detail);
  return g;
}
