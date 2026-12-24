import {BufferGeometry,Color,Float32BufferAttribute,Vector3} from 'three/webgpu';
import {species} from '../plants/species.js';
import {mulberry32} from '../core/rng.js';

// The woodier growth shades the first few nodes. Young leaves at the
// tips of the same cane are thinner, smaller and a warmer yellow-green.
const {vine}=species,mature=vine.leaf.map(n=>new Color(n));
const newGrowth=new Color(vine.young),bark=new Color(vine.cane),greenStem=new Color(vine.shoot);
// The leaf in five points: the two halves of its base, the side lobes and the tip.
export const outline=[vine.outline[0],[-.55,.20],[-.36,.69],vine.outline.find(p=>p[1]===1),[.40,.70],[.55,.22]];

// Greatest blade, foot to tip.
export const LEAF=.129;
export function arborVine(w,d,x,y,z,h){
  const rand=mulberry32(Math.round(w*12517+d*9653+h*1583));
  const positions=[],colors=[],uvs=[],faces=[],shoots=[];
  function vertex(p,c,k,u,v){
    positions.push(p.x,p.y,p.z);
    colors.push(c.r*k,c.g*k,c.b*k);
    uvs.push(u,v);
    return positions.length/3-1;
  }
  function leaf(node,angle,tilt,t){
    const fresh=t**3;
    const size=LEAF*(.84+.16*rand())*(1-.39*fresh),shade=.83+.36*rand();
    const c=mature[Math.floor(rand()*mature.length)].clone().lerp(newGrowth,.08*rand()+.85*fresh);
    const across=new Vector3(Math.cos(angle),0,-Math.sin(angle));
    const along=new Vector3(Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt));
    const normal=new Vector3().crossVectors(along,across);
    const p=new Vector3(),curl=.057+.21*rand(),roll=.4*(rand()-.5);
    const point=(u,v,a,k)=>vertex(p.copy(node).addScaledVector(across,u*size)
      .addScaledVector(along,v*size).addScaledVector(normal,a*size),c,k*shade,.5+.66*u,v);
    const start=positions.length/3;
    for(const [u,v] of outline)point(u,v,u*roll-curl*v*v-.083*Math.abs(u),.72+.34*v+.13*rand());
    for(let j=2;j<outline.length;j++)faces.push(start,start+j-1,start+j);
  }

  // Join the successive rings so the twisting cane remains continuous
  // through a bend. Keep the growing tip and all leaf nodes on its path.
  function cane(points,radius,spacing,hanging=false,bare=0){
    const tangent=new Vector3(),start=positions.length/3;
    const u=new Vector3(1,0,0),v=new Vector3(),p=new Vector3(),tint=new Color();
    const lengths=[0];
    for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+points[i].distanceTo(points[i-1]));
    const length=lengths.at(-1);
    for(const [i,center] of points.entries()){
      tangent.subVectors(points[i+1]||center,points[i-1]||center).normalize();
      if(Math.abs(u.dot(tangent))>.95)u.set(0,1,0);
      v.crossVectors(tangent,u).normalize();
      u.crossVectors(v,tangent);
      const t=lengths[i]/length,r=radius*(1-.56*t);
      tint.copy(bark).lerp(greenStem,(hanging?.55:.25)+t*.31);
      for(let k=0;k<3;k++){
        const yaw=k*2*Math.PI/3;
        vertex(p.copy(center).addScaledVector(u,r*Math.cos(yaw)).addScaledVector(v,r*Math.sin(yaw)),
          tint,.74+k*.14,k/3,t);
        if(i){
          const a=start+(i-1)*3+k,b=start+(i-1)*3+(k+1)%3;
          faces.push(a,b,a+3,b,b+3,a+3);
        }
      }
    }
    shoots.push({points,lengths,length,bare,hanging,weight:(length-bare)/spacing});
  }

  const width=w*.5-.12,depth=d*.5-.12,top=h+.158;
  for(const side of [-1,1]){
    const at=(a,b,c)=>new Vector3(x+side*a,y+b,z+c);
    // Rise out of the mouth of the amphora, turn around the timber
    // upright, then train the woody leader along the side rail.
    const stem=[at(width-.23,.49,depth-.23),at(width-.23,.8,depth-.23)];
    const winding=.91+.34*rand();
    for(let j=0;j<=10;j++){
      const a=-2.36+winding*j*Math.PI/5;
      stem.push(at(width+.123*Math.cos(a),.95+(top-.95)*j/10,depth+.123*Math.sin(a)));
    }
    const edge=width-.017;
    stem.push(at(edge,top,depth));
    cane(stem,.026,.030,false,.44);
    const rail=[stem.at(-1)];
    for(let k=1;k<=6;k++)rail.push(at(edge+.062*Math.sin(k*2),top+.07*rand(),depth*(1-k/3)));
    cane(rail,.018,.024);
    for(const k of [1,3,5]){
      const shift=(rand()-.5)*.34;
      cane([rail[k],at(width*.74,top+.08*rand(),rail[k].z-z+shift),
        at(width*.34,top+.15*rand(),rail[k].z-z-.083),
        at(-.08,top+.07*rand(),rail[k].z-z+shift*.5)],.015,.026);
    }
    // Independent lengths and loose turns at the eaves break up the
    // silhouette from the lanes. Leave daylight between the pendants.
    const drops=[0,6,1+Math.floor(rand()*5)];
    for(const k of drops){
      const sign=k===0?1:k===6?-1:0,reach=(sign?.62:.38)+.63*rand();
      const root=rail[k],points=[root],drift=.22*(rand()-.5);
      for(let j=0;j<=5;j++){
        const t=j/5;
        points.push(at(width+.134+.053*Math.sin(8*t)+drift*t,top-.06-reach*t,
          root.z-z+.144*sign+.066*Math.sin(10*t+side)));
      }
      cane(points,.011,.020,true);
    }
  }

  // Budget by arc length across the entire arbor. Larger roof frames
  // retain all the draping shoots while spacing the leaves farther apart.
  const desired=shoots.reduce((sum,s)=>sum+s.weight,0);
  const density=Math.min(1,Math.floor((5600-faces.length/3)/(outline.length-2))/desired);
  let remainder=0;
  for(const {points,lengths,length,bare,hanging,weight} of shoots){
    remainder+=weight*density;
    const count=Math.floor(remainder);
    remainder-=count;
    let i=1;
    for(let j=0;j<count;j++){
      const t=(j+.11+.78*rand())/count,s=bare+t*(length-bare);
      while(lengths[i]<s)i++;
      const a=points[i-1],b=points[i];
      const node=a.clone().lerp(b,(s-lengths[i-1])/(lengths[i]-lengths[i-1]));
      const angle=Math.atan2(b.x-a.x,b.z-a.z)+(j%2?1:-1)*(.93+1.24*rand());
      leaf(node,angle,hanging?-.37-.86*rand():.82*rand()-.34,t);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new Float32BufferAttribute(uvs,2));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}
