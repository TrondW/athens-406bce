// Suspend work from the lintel or pin it to the trestle. These details
// share the table's draw, shadow, local axes and clearance on steep roads.
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';

export function vendorDisplay(trade){
  const rng=new RNG(trade),parts=[];
  const linen=0xe8c996,ink=0x3a241f,hemp=0xba874b;
  const [dx,width,dye,side]=trade==='potter'?[.43,1.37,0x24424b,-1]
    :trade==='produce'?[-.38,1.72,0x8c3627,1]:[.031,2.39,0xc18a3f,-1];
  function add(g,tone){
    const p=g.attributes.position,colour=new Float32Array(p.count*3),base=new T.Color(tone);
    for(let i=0;i<p.count;i++){
      const h=p.getY(i);
      const l=.93+.12*Math.sin(17*p.getX(i)-3*h)-.28*T.MathUtils.smoothstep(h,2.31,2.66);
      colour[3*i]=base.r*l;colour[3*i+1]=base.g*l;colour[3*i+2]=base.b*l;
    }
    g.setAttribute('color',new T.BufferAttribute(colour,3));
    parts.push(g);
  }
  // Put the facing over the outer edge board, leaving its top and back
  // free for the goods and the seller. The selvages turn with the folds.
  const length=trade==='baker'?.473:trade==='potter'?.532:.38;
  const hem=[0,.05,.14,.33,.58,.76,.81,.84,.917,.953,1];
  const columns=24;
  function panel(u,v){
    const ripple=Math.sin(23*u+v*2.4)+.41*Math.sin(43*u-v*2.1);
    return [dx+(u-.5)*width+.011*Math.sin(14*u)*v,
      .919-v*(length+.044*Math.sin(5*u)+.016*ripple),
      .604+.032*Math.min(1,v*3)+Math.min(1,v*3)*(.026*ripple+.006*Math.sin(64*u))];
  }
  for(let j=1;j<hem.length;j++){
    const stripe=j===6||j===9;
    const pos=[],uv=[],index=[];
    for(let i=0;i<=columns;i++){
      for(const v of [hem[j-1],hem[j]]){
        pos.push(...panel(i/columns,v));
        uv.push(i/columns,v);
      }
      const a=i*2;
      if(i>0)index.push(a-2,a-1,a,a,a-1,a+1);
    }
    const fabric=new T.BufferGeometry();
    fabric.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    fabric.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    fabric.setIndex(index);
    fabric.computeVertexNormals();
    add(fabric,stripe?linen:j===8?ink:dye);
  }
  for(const u of [.037,.5,.963]){
    const [x,y,z]=panel(u,.055);
    add(new T.CylinderGeometry(.016,.013,.039,8).rotateX(Math.PI/2).translate(x,y,z),hemp);
  }
  function twine(x,z,top,foot,r=.009){
    add(new T.CylinderGeometry(r,r,top-foot,5).translate(x,(top+foot)*.5,z),hemp);
  }
  // Bundles hang high enough to pass under. The varying spacing and
  // silhouette of the rail distinguish trades even from across the street.
  for(let i=0;i<4;i++){
    const x=side*(1.405-i*.276),z=1.09;
    const height=2.12+.053*Math.sin(2*i)+rng.range(-.051,.042);
    twine(x,z,2.644,height);
    if(trade==='potter'){
      const r=rng.range(.075,.11);
      const neck=height-.032;
      const points=[[0,-1.19],[.35,-1.18],[.36,-1],[.84,-.85],[1,-.38],[.93,.025],[.5,.32],
        [.42,.47],[.46,.7],[.56,.74],[.52,.82],[.30,.80],[.32,.39],[0,.18]];
      add(new T.LatheGeometry(points.map(([a,b])=>new T.Vector2(a*r,b*r)),12).translate(x,neck,z),i%2?0xac4e2c:ink);
      add(new T.TorusGeometry(r*.49,.012,5,12).rotateX(Math.PI/2).translate(x,neck+r*.54,z),hemp);
      add(new T.TorusGeometry(r*.52,.013,5,10).scale(.89,1.13,1).translate(x+r*.835,neck+.013,z),ink);
    }else{
      const wheat=trade==='baker';
      for(let j=0;j<9;j++){
        const a=j*2.399,heightOffset=rng.range(.034,.16),r=.074*Math.sqrt(j/9);
        const u=x+r*Math.sin(a),v=z+r*Math.cos(a),y=height-heightOffset;
        const branch=new T.LineCurve3(new T.Vector3(x,height+.012,z),new T.Vector3(u,y,v));
        add(new T.TubeGeometry(branch,1,.006,4),wheat?hemp:0x58622c);
        const tint=wheat?rng.pick([0xc98c36,0xe4b765,0xe4c990]):
          rng.pick([0x5d732f,0x8a873e,0x51602f,0x918b4b]);
        add(new T.SphereGeometry(.033,5,4).scale(wheat?.51:1,wheat?2.6:1.81,.65)
          .rotateX(.39*Math.cos(a)).rotateZ(-.52*Math.sin(a)).translate(u,y-.031,v),tint);
      }
    }
  }
  return mergeGeometries(parts);
}
