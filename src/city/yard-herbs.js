// Low perennials, little flowering shoots and tufts of green grass
// against residential stone. Each clump is one opaque, two-sided mesh.
import {BufferGeometry,Float32BufferAttribute} from 'three/webgpu';
import {hashString,mulberry32} from '../core/rng.js';

export function yardHerb(kind){
  const random=mulberry32(hashString('yard:'+kind));
  const positions=[],normals=[],colors=[],faces=[];
  const grass=kind==='grass',flower=kind==='mallow';
  // Use the normal of the whole spray so narrow ribbons hold a
  // gradient and don't alternate between black and white in the sun.
  function vertex(x,y,z,pigment,light){
    const up=.23+.39*y,len=Math.hypot(x,up,z);
    positions.push(x,y,z);
    normals.push(x/len,up/len,z/len);
    colors.push(...pigment.map(v=>v*light));
    return positions.length/3-1;
  }
  const blades=grass?47:11;
  for(let i=0;i<blades;i++){
    // A dense heart with four short, irregular offsets. Sink each
    // offset enough to meet the descending side of the terrain face.
    const shoot=grass&&i>=23?1+Math.floor((i-23)/6):0;
    const foot=shoot?.13+.035*Math.sin(shoot):0;
    const angle=2.4*shoot,x=Math.cos(angle)*foot,z=Math.sin(angle)*foot;
    const a=i*2.4+.4*random(),c=Math.cos(a),s=Math.sin(a);
    const t=shoot?.5+.5*random():i/(grass?23:blades);
    const r=(shoot?.195:.12+.27*t)*(.72+.28*random());
    const h=(.52-.26*t)*(.64+.47*random()),w=.009+.011*random();
    const color=[.103+.084*random(),.219+.094*random(),.037+.044*random()];
    const blade=(d,v,y,k)=>vertex(x+c*d-s*v,y,z+s*d+c*v,color,k);
    const b=blade(.048*t,-w,-.044-foot*.55,.19);
    blade(.048*t,w,-.044-foot*.55,.31);
    blade(.55*r,-.68*w,.72*h,.71);
    blade(.55*r,.91*w,.68*h,.94);
    blade(r,.069*(random()-.5),h*(1-.56*t*t),1.15);
    faces.push(b,b+1,b+2,b+2,b+1,b+3,b+2,b+3,b+4);
  }
  // A folded midrib carries the colour change out to the turned
  // tip. Leaves on the outside are broader, longer and droop.
  const count=grass?0:flower?12:17;
  for(let j=0;j<count;j++){
    const t=j/count,a=2.4*j+.43*random(),c=Math.cos(a),s=Math.sin(a);
    const length=(.14+.33*t)*(.82+.18*random());
    const width=(.038+.035*random()+.022*t)*(flower?1.21:1);
    const rise=(.47-.21*t)*(.75+.36*random()),twist=.62*(random()-.5);
    const color=[.061+.051*random(),.115+.091*random(),.025+.034*random()];
    const leaf=(d,v,y,k)=>vertex(c*d-s*v,y,s*d+c*v,color,k);
    const b=leaf(.021*length,0,-.048,.16);
    for(const hand of [-1,0,1])leaf(.41*length,width*hand*.70,
      rise*(.61+hand*twist*.34)-(hand?0:.019),hand===0?.35:hand===1?.78:.59);
    for(const hand of [-1,0,1])leaf(.78*length,width*hand,
      rise*(1+hand*twist*.85)-(hand?0:.021),hand===0?.75:hand===1?1.16:.96);
    leaf(length,width*twist,rise*(1.14-.62*t),1.34);
    faces.push(b,b+1,b+2,b,b+2,b+3,b+1,b+4,b+2,b+2,b+4,b+5,
      b+2,b+5,b+3,b+3,b+5,b+6,b+4,b+7,b+5,b+5,b+7,b+6);
  }
  // A few open cups in pale pink and lilac. The yellow eye lies
  // below the scalloped corolla, with burgundy veins near the throat.
  if(flower)for(let j=0;j<4;j++){
    const a=j*2.4,c=Math.cos(a),s=Math.sin(a),r=.09+.061*j;
    const x=r*c,z=r*s,h=.66-.047*j+.05*random(),stem=[.16,.24,.056];
    for(const angle of [a,a+Math.PI*.5]){
      const u=.0045*Math.sin(angle),v=.0045*Math.cos(angle);
      const k=vertex(-u,-.03,-v,stem,.4);
      vertex(u,-.03,v,stem,.49);
      vertex(x-u,h,z-v,stem,1);
      vertex(x+u,h,z+v,stem,.8);
      faces.push(k,k+1,k+2,k+2,k+1,k+3);
    }
    const centre=vertex(x,h,z,[.96,.59,.12],1);
    for(let k=0;k<5;k++){
      const petal=(offset,d,y,color)=>vertex(x+d*Math.cos(a+(k+offset)*Math.PI*.4),
        h+y+.41*d*Math.cos(offset*1.26),z+d*Math.sin(a+(k+offset)*Math.PI*.4),color,1);
      const vein=[.46,.108,.21],rim=[.87,.42+.22*random(),.63];
      const p=petal(-.5,.009,.004,vein);
      petal(.5,.009,.004,vein);
      petal(-.35,.035,.018,rim);
      petal(.35,.035,.018,rim);
      faces.push(centre,p,p+1,p,p+2,p+1,p+1,p+2,p+3);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new Float32BufferAttribute(normals,3));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  return g.setIndex(faces);
}
