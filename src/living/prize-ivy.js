// An imagined dedication at the choral tripod. Ivy and the cloth band
// follow the Attic images of Dionysos at the Met (249068 and 254918).
// The crown, its colour and its position on the steps are interpretive.
import {BufferGeometry,Color,Float32BufferAttribute,Vector3} from 'three/webgpu';
import {species} from '../plants/species.js';

const {PI,sin,cos}=Math;
const point=(x,y,z)=>new Vector3(x,y,z);
const across=point(0,0,1), up=point(0,1,0);
const rise=point(.48,1,0).normalize(), front=point(-1,.48,0).normalize();
const greens=species.ivy.leaf;

// All distances are in the pedestal's local frame. The lower tread spans
// .85–.97 m on the -X face. Lean the loop back against the next riser.
export function prizeIvy(site){
  const p=[],rgb=[],index=[];
  const tone=new Color();
  function vertex(q,hex,light=1){
    p.push(q.x,q.y,q.z);
    tone.setHex(hex).multiplyScalar(light);
    rgb.push(tone.r,tone.g,tone.b);
    return p.length/3-1;
  }
  function strip(a,b,c,d){
    index.push(a,b,c,a,c,d);
  }
  const z=.155;
  const loop=a=>point(-.884,.394,z).addScaledVector(across,.119*cos(a)).addScaledVector(rise,.129*sin(a));
  // Two twigs cross over each other with an irregular pitch. Connect the
  // ends explicitly so the hoop also holds together from the side.
  for(const sign of [-1,1]){
    const start=p.length/3;
    for(let i=0;i<72;i++){
      const a=PI*i/36, phase=7*a+.24*sin(3*a);
      const radial=across.clone().multiplyScalar(cos(a)).addScaledVector(rise,sin(a));
      const center=loop(a).addScaledVector(front,.0038*sign*sin(phase))
        .addScaledVector(radial,.0038*sign*cos(phase));
      for(let j=0;j<5;j++){
        const u=j*2*PI/5;
        const q=center.clone().addScaledVector(radial,.004*cos(u)).addScaledVector(front,.004*sin(u));
        vertex(q,sign===1?0x685726:0x514124,.8+.18*sin(u));
        const x=start+i*5, next=start+(i+1)%72*5,k=(j+1)%5;
        strip(x+j,next+j,next+k,x+k);
      }
    }
  }

  // A foreshortened three-lobed blade. A raised pale vein separates the
  // two curved halves and each tip curls back towards the ring.
  function ivy(base,axis,side,normal,len,hex,fallen=false){
    const blade=(u,v,h,shade)=>{
      const q=base.clone().addScaledVector(axis,len*u).addScaledVector(side,len*v)
        .addScaledVector(normal,len*h);
      if(!fallen){
        // Flatten only leaves trapped between the wood and the stone.
        q.y=Math.max(.271,q.y);
        q.x=Math.min(q.x,-.852+.48*(q.y-.45));
      }
      return vertex(q,hex,shade);
    };
    const tip=blade(1,0,.026,.92);
    const root=blade(0,0,0,.50);
    const mid=blade(.39,0,.156,1.45);
    for(const s of [-1,1]){
      const edge=[root,blade(-.038,s*.142,.095,.61),blade(.006,s*.268,.076,.75),
        blade(.124,s*.347,.044,.94),blade(.298,s*.302,.078,.88),
        blade(.46,s*.382,.08,1.04),blade(.54,s*.37,.08,1.01),
        blade(.598,s*.216,.095,.89),blade(.76,s*.132,.105,.97),tip];
      for(let i=1;i<edge.length;i++){
        if(s===1)index.push(mid,edge[i-1],edge[i]);
        else index.push(mid,edge[i],edge[i-1]);
      }
    }
  }
  for(let i=0;i<72;i++){
    const a=i*PI/36;
    const wave=.63*sin(i*2.4)+.24*cos(i*3.29);
    const angle=a+PI/2+wave;
    const axis=across.clone().multiplyScalar(cos(angle)).addScaledVector(rise,sin(angle));
    const side=across.clone().multiplyScalar(-sin(angle)).addScaledVector(rise,cos(angle));
    side.applyAxisAngle(axis,.65*sin(2.83*i));
    axis.addScaledVector(front,.18+.27*cos(1.71*i)).normalize();
    ivy(loop(a),axis,side,front,.051+.015*sin(i*3.68),greens[i%greens.length]);
  }
  // Trimmings caught on the treads rather than scattered in the walkway.
  for(const [i,[d,h,t,a]] of [
    [.918,.27,-.23,.63],[.91,.27,-.285,1.26],[.887,.27,.432,2.09],
    [1.04,.12,-.09,-.26],[1.086,.12,-.08,2.45],[1.02,.12,.381,3.37]
  ].entries()){
    ivy(point(-d,h+.001,t),point(cos(a),0,sin(a)),point(-sin(a),0,cos(a)),up,
      .047,greens[(i+1)%greens.length],true);
  }

  // A compressed wrap at the foot, with three narrow folds over the two ends.
  const wrap=p.length/3;
  for(let i=0;i<=12;i++){
    const a=2*PI*i/12;
    for(let j=0;j<=8;j++){
      const t=j/4-1, r=.013+.003*sin(3*PI*t+a*.3)*sin(a*.5);
      vertex(point(-.943+r*cos(a),.2853+r*sin(a),z+t*.019+.005*sin(a)),
        0x92261b,.83-.2*cos(a)+.17*sin(3*PI*t));
      const k=wrap+9*i+j;
      if(i&&j)strip(k-10,k-9,k,k-1);
    }
  }

  // Distinct ends of one wool tie. The long end follows both tread edges,
  // the short end curls free. Wider selvages turn up along the fold.
  function band(rows){
    const start=p.length/3;
    rows.forEach(([d,y,t,w],r)=>{
      const stripe=r===rows.length-3 || r===rows.length-5;
      const [d0,h0]=rows[Math.max(0,r-1)], [d1,h1]=rows[Math.min(r+1,rows.length-1)];
      const normal=point(h1-h0,d1-d0,0).normalize();
      for(let j=0;j<7;j++){
        const u=j/3-1, lift=.0023*(1+cos(5.4*u+.44*r))+.002*u*u;
        const q=point(-d,y,z+t+u*w).addScaledVector(normal,lift);
        vertex(q,stripe?0xe7b766:0x9d2520,.8+.18*cos(4*u+.58*r)+(Math.abs(u)===1?.21:0));
        const k=start+7*r+j;
        if(r&&j)strip(k-8,k-7,k,k-1);
      }
    });
  }
  band([[.929,.284,0,.009],[.948,.28,.006,.019],[.957,.271,.01,.022],
    [.968,.271,.016,.025],[.973,.266,.017,.025],[.979,.247,.019,.025],
    [.99,.194,.024,.027],[1.003,.148,.043,.026],[1.016,.125,.054,.026],
    [1.04,.121,.069,.026],[1.056,.121,.073,.027],[1.063,.121,.074,.027],
    [1.071,.121,.074,.027],[1.079,.121,.075,.027],[1.101,.122,.073,.028]]);
  band([[.939,.288,-.003,.012],[.948,.277,-.023,.018],[.966,.273,-.044,.018],
    [.976,.264,-.052,.02],[.982,.229,-.062,.02],[.982,.21,-.072,.018],
    [.981,.201,-.076,.019],[.983,.195,-.08,.019],[.985,.19,-.084,.02],[.995,.18,-.092,.02]]);

  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));
  // This shares the suspended garland batch. Zero wind weight anchors it.
  g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(p.length/3*2),2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g.rotateY(site.yaw).translate(site.x,site.y,site.z).toNonIndexed();
}
