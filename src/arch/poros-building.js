// Crosby, Hesperia 20 (1951) pp. 170–175, especially note 53.
// Local +Z points north, +X west. The exact angle, stepped elevations,
// widths of openings and upper construction are visual interpretations.
import {MeshBuilder,boxC} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';

export function porosPlan({W,L}){
  const end=L/2,edge=W/2,divider=11.6-end,bay=(end-divider)/5;
  const passage=2.65,wing=edge-passage;
  const rooms=[];
  for(const side of [1,-1])for(let i=0;i<(side>0?5:3);i++){
    rooms.push({side,i,x:side*(edge+passage)/2,z:divider+(i+.5)*bay,w:wing,d:bay});
  }
  // The northeast annex is shown as a separate mass, without a
  // speculative doorway into the corridor.
  const annex={x:-passage-4,z:end-bay,w:8,d:bay*2};
  const walls=[
    {x:0,z:-end+.23,w:W,d:.46},
    {x:-edge+.23,z:(-end+.46+divider)/2,w:.46,d:11.6-.46},
    {x:edge-.23,z:(-end+.46+divider)/2,w:.46,d:11.6-.46},
  ];
  for(const side of [-1,1]){
    walls.push({x:side*(passage+1.35)/2,z:end-.25,w:passage-1.35,d:.5});
    walls.push({x:side*(passage+1.12)/2,z:divider+.11,w:passage-1.12,d:.22});
  }
  return {end,edge,bay,divider,passage,rooms,annex,walls,solid:[...rooms,annex,...walls]};
}

export function porosMeshes(plan,floor){
  const {end,edge,bay,divider,passage,rooms,annex,walls}=plan;
  const parts={};
  for(const k of ['poros','limestone','limewash','timber','tiles','earth','drain','bronze'])
    parts[k]=new MeshBuilder();
  const {poros,limestone,limewash,timber,tiles,earth,drain,bronze}=parts;
  const place=(m,x,y,z,a,fn)=>{
    m.push().translate(x,y,z).rotateY(a);
    fn(m);
    m.pop();
  };
  // Level room sills step between bays to follow the steeper model terrain.
  // Each course has a distinct stone rhythm, including through blocks.
  function base(x,z,w,d,h){
    boxC(limestone,x,h-.55,z,w-.075,1.68,d-.075);
    for(let row=0;row<3;row++){
      function run(xx,zz,length,alongZ){
        const n=Math.ceil(length/(row===1?.63:.87));
        for(let j=0;j<n;j++){
          const a=length*(j/n-.5),b=length*((j+1)/n-.5);
          const v=(a+b)/2;
          const m=(j+row)%4?limestone:poros;
          const r=.204+.015*Math.sin(3.4*j+x+row);
          boxC(m,xx+(alongZ?0:v),h-.23+row*.235,zz+(alongZ?v:0),
            alongZ?r:b-a-.005,.233,alongZ?b-a-.005:r,.008);
        }
      }
      for(const s of [-1,1]){
        run(x+s*(w/2-.075),z,d,true);
        run(x,z+s*(d/2-.075),w-.36,false);
      }
    }
  }
  function door(x,h,z,a,width=1.17){
    place(poros,x,h,z,a,m=>{
      boxC(m,0,-.031,.11,width+.4,.158,.44,.013);
      boxC(m,0,2.212,.061,width+.45,.182,.29,.009);
      for(const sign of [-1,1])boxC(m,sign*(width/2+.083),1.08,.075,.166,2.16,.265,.011);
    });
    place(timber,x,h,z,a,m=>{
      for(let j=0;j<6;j++)boxC(m,(j-2.5)*width/6,1.076,.066,width/6-.006,2.115,.087,.004);
      for(const y of [.39,1.76])boxC(m,0,y,.133,width-.04,.108,.051,.005);
    });
    place(bronze,x,h,z,a,m=>{
      for(const s of [-1,1])for(const y of [.39,1.76])boxC(m,s*(width/2-.114),y,.167,.063,.055,.038,.01);
      boxC(m,.34,1.02,.149,.087,.16,.078,.01);
    });
  }
  function pitch(x,z,w,d,y){
    const a=.233,rise=w/2*Math.tan(a),ridge=y+rise;
    for(const s of [-1,1]){
      const rz=z+s*d/2;
      limewash.triP([x-s*w/2,y,rz],[x+s*w/2,y,rz],[x,ridge,rz]);
      boxC(timber,x+s*(w/2-.068),y-.086,z,.18,.189,d+.13);
      const len=(w*.5+.305)/Math.cos(a);
      tiles.push().translate(x,ridge,z).rotateZ(-s*a);
      boxC(tiles,s*len*.5,.033,0,len,.095,d+.23);
      const runs=Math.ceil(d/.46),spacing=(d+.23)/runs;
      for(let j=0;j<=runs;j++){
        const p=j*spacing-(d+.23)/2;
        // Convex cover tiles laid down the fall of the roof.
        for(let k=0;k<4;k++){
          const u=(k/4-.5)*Math.PI,v=((k+1)/4-.5)*Math.PI;
          const pt=(t,r)=>[s*r,.081+.068*Math.cos(t),p+.078*Math.sin(t)];
          const lo=s<0?len:0,hi=s<0?0:len;
          tiles.quadP(pt(u,lo),pt(v,lo),pt(v,hi),pt(u,hi));
          const center=[s*len,.081,p];
          if(s>0)tiles.triP(center,pt(u,len),pt(v,len));
          else tiles.triP(center,pt(v,len),pt(u,len));
        }
      }
      tiles.pop();
    }
    boxC(tiles,x,ridge+.096,z,.22,.13,d+.38,.027);
  }
  for(const r of [...rooms,annex]){
    const {x,z,w,d,side}=r;
    const h=side?floor(side*passage,z)+.08:floor(x,z)+.18;
    const top=h+(side?3.15:3.36);
    base(x,z,w,d,h);
    boxC(limewash,x,(top+h+.33)/2,z,w,top-h-.33,d,.012);
    pitch(x,z,w,d,top);
    if(side)door(side*passage,floor(side*passage,z)+.06,z,-side*Math.PI/2);
    else door(x-.36,floor(x-.36,end)+.08,end,0);
  }
  for(const b of walls){
    const {x,z,w,d}=b;
    const n=Math.ceil(Math.max(w,d)/2.15);
    for(let j=0;j<n;j++){
      const dx=w>d?w/n:w,dz=w>d?d:d/n;
      const u=x+(w>d?(j+.5)*dx-w*.5:0),v=z+(w>d?0:(j+.5)*dz-d*.5);
      const h=Math.round(4*floor(u,v))/4,H=z>0?2.85:z>divider?1.59:2.33;
      boxC(limestone,u,h-.07,v,dx+.017,1,dz+.017,.009);
      boxC(limewash,u,h+(H+.42)*.5,v,dx,H-.42,dz);
      boxC(tiles,u,h+H+.066,v,dx+(w>d?0:.11),.15,dz+(d>w?0:.11),.012);
    }
  }
  const north=floor(0,end);
  boxC(timber,0,north+2.73,end-.25,3.05,.32,.59,.02);
  for(const s of [-1,1])boxC(poros,s*1.34,north+1.26,end-.25,.22,2.68,.59,.013);
  // Gravel court, open passage and late fifth-century gutter. The fall is
  // sampled in world coordinates so neither foot nor drain crosses a step.
  for(const [x0,x1,z0,z1] of [[-edge,edge,-end,divider],[-passage,passage,divider,end+.3]]){
    const nx=Math.ceil(x1-x0),nz=Math.ceil(z1-z0);
    const p=(i,j)=>{
      const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz;
      return [x,floor(x,z),z];
    };
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
      earth.quadP(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j));
  }
  const count=Math.round((end-divider)/.87);
  for(let j=0;j<count;j++){
    const z=divider+(end-divider)*j/count,l=(end-divider)/count-.006;
    const bend=(v,t)=>{
      const x=-1.79+.255*Math.sin(t);
      return [x,floor(x,v)+.098-.091*Math.cos(t),v];
    };
    for(let k=0;k<8;k++){
      const a=(k/8-.5)*Math.PI,b=a+Math.PI/8;
      drain.quadP(bend(z,a),bend(z+l,a),bend(z+l,b),bend(z,b));
    }
  }
  return Object.fromEntries(Object.entries(parts).map(([name,m])=>{
    const g=m.geometry();
    ensureStoneUV(g);
    return [name,g];
  }));
}
