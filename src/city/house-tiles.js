// The house shells carry metre UVs from eave to ridge. Read the top
// plane of each pitched bay after the builder has rotated and joined its
// wings. Flat terraces, ridge crowns, chimneys and pots are left alone.
import {BufferAttribute,BufferGeometry,Vector3} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';

export function pitchedBays(roof){
  const {position,normal,uv}=roof.attributes;
  const point=i=>new Vector3().fromBufferAttribute(position,i);
  const bays=[];
  for(let i=0;i<position.count;i+=3){
    if(normal.getY(i)<.3||normal.getY(i)>.999)continue;
    const width=uv.getX(i+1),length=uv.getY(i+2);
    if(uv.getX(i)!==0||uv.getY(i)!==0||uv.getY(i+1)!==0||width<1.3||length<.35)continue;
    const origin=point(i),u=point(i+1).sub(origin).normalize();
    const v=point(i+2).sub(origin).addScaledVector(u,-uv.getX(i+2)).normalize();
    const n=u.clone().cross(v);
    const quad=i+5<position.count&&point(i+3).equals(origin)&&point(i+4).equals(point(i+2));
    bays.push({width,length,inset:width-uv.getX(i+2),origin,u,v,n,start:i,count:quad?6:3});
  }
  return bays;
}

// Raised fired-clay covers sit over the longitudinal pan seams. Each
// downhill lip overlaps the next pan. The pitch, profile and amount of
// shrinkage are interpretive, not a survey of a particular Athenian roof.
export function clayCourses(roof,seed){
  const positions=[],colors=[],texcoords=[],indices=[];
  const random=mulberry32(seed),mend=mulberry32(seed^0x51ed270b);
  const bays=pitchedBays(roof);
  if(!bays.length)return null;
  // Give the lower pan the exact intervals of its raised covers. Keep
  // the chart on the main roof when the narrow cap geometry streams out.
  const {uv}=roof.attributes,tiles=new BufferAttribute(new Float32Array(uv.count*3),3);
  const p=new Vector3();
  for(const {width,length,inset,origin,u,v,n,start,count} of bays){
    function point(x,y,h,k){
      p.copy(origin).addScaledVector(u,x).addScaledVector(v,y).addScaledVector(n,h);
      positions.push(p.x,p.y,p.z);
      texcoords.push(x,y);
      colors.push(k,k*.985,k*.97);
      return positions.length/3-1;
    }
    function face(a,b,c,d){indices.push(a,b,c,a,c,d);}
    const pans=Math.round(width/(.435+.072*random()));
    const rows=Math.max(1,Math.round(length/.57));
    const pitch=width/pans,step=length/rows;
    for(let i=start;i<start+count;i++)tiles.setXYZ(i,uv.getX(i)/pitch,uv.getY(i)/step,start+1);
    // Clip the uphill end on the slant of each hip, under the existing
    // diagonal covering. A gable has zero inset at its ridge.
    const limit=x=>inset<.001 ? length : length*Math.min(1,x/inset,(width-x)/inset);
    for(let j=1;j<pans;j++){
      const x=j*pitch+(random()-.5)*.012;
      const radius=.073+.014*random();
      const end=limit(x);
      // Rounded cover with a darker spring line where dust collects.
      const profile=[[-1,-.045,.42],[-.64,.69,.84],[0,1,1.06],[.64,.69,.87],[1,-.045,.47]];
      const section=(y,r,k)=>profile.map(([dx,dy,light])=>{
        const a=x+dx*r;
        return point(a,Math.min(y,limit(a)),dy*r,k*light);
      });
      const roll=(a,b)=>{
        for(let k=0;k<4;k++)face(a[k],a[k+1],b[k+1],b[k]);
      };
      const start=-.032-.018*random();
      let a=section(start,radius*.73,.39);
      const throat=point(x,start,0,.21);
      for(let k=0;k<4;k++)indices.push(a[k+1],a[k],throat);
      let b=section(start,radius,.93);
      roll(b,a);
      // A slight taper widens at each lap without doubling the full
      // hidden tile. Two narrow rings let the join catch lateral light.
      for(let k=1;k<rows;k++){
        const y=k*step;
        if(y>=end-.11)break;
        a=section(y-.021,radius*.84,.68);
        roll(b,a);
        b=section(y,radius,.98+.11*random());
        roll(a,b);
      }
      roll(b,section(length,radius*.81,.71));
    }
    // Pan edges turn down over the fascia. Run the shallow overlap
    // across the slope as one strip, broken up by the raised covers.
    for(let j=0;j<pans;j++){
      const x=j*pitch+.003,b=(j+1)*pitch-.003;
      const lip=-.048-.018*random(),tone=.71+.33*random();
      const strip=(y,z,k)=>{
        const cut=y*inset/length;
        return [point(Math.max(x,cut),y,z,k),point(Math.min(b,width-cut),y,z,k)];
      };
      const bottom=strip(lip,-.017,tone*.61),top=strip(lip,.024,tone);
      const back=strip(.104,-.002,tone*.83),under=strip(.015,-.026,tone*.42);
      face(bottom[0],bottom[1],top[1],top[0]);
      face(top[0],top[1],back[1],back[0]);
      face(under[0],under[1],bottom[1],bottom[0]);
    }
    for(let j=1;j<rows;j++){
      const y=j*step;
      const edge=(off,z,k)=>{
        const x=(y+off)*inset/length;
        return [point(x,y+off,z,k),point(width-x,y+off,z,k)];
      };
      const a=edge(-.005,-.002,.41),b=edge(.004,.016,.93),c=edge(.118,-.002,1);
      face(a[0],a[1],b[1],b[0]);
      face(b[0],b[1],c[1],c[0]);
    }
    // Years of repair: odd pans from another kiln, some slipped, some canted.
    // Their own random stream leaves the regular courses as they were.
    for(let i=0,many=Math.round(pans*rows*.055);i<many;i++){
      const col=Math.floor(mend()*pans),row=Math.floor(mend()*rows),slip=mend(),turn=(mend()-.5)*.16,k=.62+.78*mend();
      const cx=(col+.5)*pitch,y0=Math.max(-.02,row*step-(slip>.55?.05+.13*slip:.012)),y1=y0+Math.min(.56,step);
      const clear=(y1+.05)*inset/length+pitch*.5;
      if(cx<clear||cx>width-clear||y1>length-.05)continue;
      const w=pitch*.40,c=Math.cos(turn),s=Math.sin(turn),cy=(y0+y1)/2;
      const plate=[[-w,y0,.041,1],[w,y0,.041,1],[w,y1,.012,.86],[-w,y1,.012,.86],[-w,y0,.010,.38],[w,y0,.010,.38]]
        .map(([a,y,h,t])=>point(cx+a*c-(y-cy)*s,cy+a*s+(y-cy)*c,h,k*t));
      face(plate[0],plate[1],plate[2],plate[3]);face(plate[4],plate[5],plate[1],plate[0]);
    }
  }
  roof.setAttribute('clayPanel',tiles);
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(positions),3));
  g.setAttribute('uv',new BufferAttribute(new Float32Array(texcoords),2));
  g.setAttribute('color',new BufferAttribute(new Float32Array(colors),3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
