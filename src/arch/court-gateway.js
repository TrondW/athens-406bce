// The small gateway into the west court of the Parthenon. Stevens found its
// cuttings, 8 m wide and nearly 7 m deep with its steps, and thought it Doric
// with three openings (Hesperia 5, 1936, pp. 475-479). All of its height and
// detail here is a reconstruction. Local +Z faces north, towards the way.
import {MeshBuilder,box} from './geom.js';

export function courtGatewayPlan({W,L}){
  const colH=3.85,D=.66,t=.52,x=W/2-t/2,z=L/2,mid=-.55;
  const openings=[{x:-2.42,w:1.12,h:2.55},{x:0,w:2.1,h:3.1},{x:2.42,w:1.12,h:2.55}];
  const walls=[-1,1].map(s=>({x:s*x,z:-.55,w:t,d:L-1.1}));
  let left=-W/2+t;
  const piers=[];
  for(const o of openings){piers.push({x:(left+o.x-o.w/2)/2,z:mid,w:o.x-o.w/2-left,d:t});left=o.x+o.w/2}
  piers.push({x:(left+W/2-t)/2,z:mid,w:W/2-t-left,d:t});
  const front=z-.36,columns=[-3.72,-1.42,1.42,3.72].map(u=>[u,front]).concat([-1.42,1.42].map(u=>[u,-z+.36]));
  return {W,L,colH,D,t,mid,openings,piers,walls:[...walls,...piers],columns,top:colH+1.13};
}

export function courtGatewayParts(p){
  const m=Object.fromEntries(['floor','footing','stone','blue','red','wood','bronze'].map(k=>[k,new MeshBuilder()]));
  const {W,L,colH,t,mid,openings,walls,columns}=p,X=W/2,Z=L/2;
  // Paving slabs on a poros footing, with one low step at either end.
  box(m.footing,[-X-.14,-1.7,-Z-.14],[X+.14,-.17,Z+.14],.01);
  const nx=6,nz=4;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
    box(m.floor,[-X+W*i/nx+.001,-.18,-Z+L*j/nz+.001],[-X+W*(i+1)/nx-.001,0,-Z+L*(j+1)/nz-.001],.004);
  for(const s of [-1,1])box(m.floor,[-X-.1,-.34,s>0?Z-.05:-Z-.36],[X+.1,-.155,s>0?Z+.36:-Z+.05],.008);
  // Side walls end in antae. A tall course stands at the foot.
  for(const s of [-1,1]){
    const [a]=walls.filter(w=>Math.sign(w.x)===s&&w.d>1),x0=a.x-t/2,x1=a.x+t/2,z0=a.z-a.d/2,z1=a.z+a.d/2;
    box(m.stone,[x0,0,z0],[x1,.92,z1],.008);
    for(let y=.92,row=0;y<colH-.01;y+=.4885,row++){
      const n=4,h=Math.min(.4885,colH-y);
      for(let k=0;k<=n;k++){
        const u=z0+(z1-z0)*Math.max(0,k-(row%2?.5:0))/n,v=z0+(z1-z0)*Math.min(n,k+1-(row%2?.5:0))/n;
        if(v-u>.05)box(m.stone,[x0+.01,y,u],[x1-.01,y+h,v],.006);
      }
    }
    for(const z of [z0,z1-.6]){
      box(m.stone,[x0-.03,0,z-.02],[x1+.03,colH-.22,z+.62],.01);
      box(m.stone,[x0-.07,colH-.22,z-.05],[x1+.07,colH,z+.65],.02);
    }
  }
  // The door wall, its lintels and the leaves standing open.
  const wallZ=[mid-t/2,mid+t/2];
  for(const q of p.piers)box(m.stone,[q.x-q.w/2,0,wallZ[0]],[q.x+q.w/2,colH,wallZ[1]],.006);
  for(const o of openings){
    box(m.stone,[o.x-o.w/2,o.h,wallZ[0]],[o.x+o.w/2,colH,wallZ[1]],.004);
    box(m.stone,[o.x-o.w/2-.20,o.h,wallZ[1]-.02],[o.x+o.w/2+.20,o.h+.24,wallZ[1]+.07],.012);
    box(m.stone,[o.x-o.w/2-.26,o.h+.24,wallZ[1]-.02],[o.x+o.w/2+.26,o.h+.33,wallZ[1]+.15],.02);
    for(const s of [-1,1]){
      box(m.stone,[o.x+s*(o.w/2+.09)-.09,0,wallZ[1]-.02],[o.x+s*(o.w/2+.09)+.09,o.h,wallZ[1]+.055],.01);
      const e=o.x+s*(o.w/2-.05),w=o.w/2-.04,back=wallZ[0]-.02;
      box(m.wood,[e-.035,.03,back-w],[e+.035,o.h-.03,back],.008);
      for(const y of [.25,o.h/2,o.h-.35]){
        box(m.wood,[e-.055,y,back-w+.02],[e+.055,y+.14,back-.02],.008);
        for(let k=0;k<4;k++){const c=back-w+.1+(w-.2)*k/3;box(m.bronze,[e-.072,y+.05,c-.02],[e+.072,y+.09,c+.02],.008)}
      }
    }
  }
  // Architrave, triglyph frieze and cornice run round all four sides.
  const ring=(mb,half,depth,y0,y1,b=.01)=>{
    const [a,c]=[X+half,Z+half];
    box(mb,[-a,y0,c-depth],[a,y1,c],b);box(mb,[-a,y0,-c],[a,y1,-c+depth],b);
    box(mb,[-a,y0,-c+depth],[-a+depth,y1,c-depth],b);box(mb,[a-depth,y0,-c+depth],[a,y1,c-depth],b);
  };
  ring(m.stone,-.02,.62,colH,colH+.42);
  ring(m.red,.02,.66,colH+.42,colH+.475,.006);
  ring(m.stone,-.02,.60,colH+.475,colH+.945);
  ring(m.stone,.33,.95,colH+.945,colH+1.13,.02);
  const triglyph=(x,z,side)=>{
    for(const u of [-.105,0,.105]){
      const [a,b]=side?[[x-.025,z+u-.042],[x+.025,z+u+.042]]:[[x+u-.042,z-.025],[x+u+.042,z+.025]];
      box(m.blue,[a[0],colH+.475,a[1]],[b[0],colH+.915,b[1]],.012);
    }
  };
  for(let k=0;k<=8;k++)for(const s of [-1,1])triglyph(-X+.16+(W-.32)*k/8,s*(Z-.01),false);
  for(let k=0;k<=6;k++)for(const s of [-1,1])triglyph(s*(X-.01),-Z+.16+(L-.32)*k/6,true);
  // Ceiling beams.
  for(let k=0;k<6;k++){const z=-Z+.55+(L-1.1)*k/5;box(m.wood,[-X+.5,colH+.20,z-.09],[X-.5,colH+.44,z+.09],.01)}
  box(m.wood,[-X+.5,colH+.44,-Z+.5],[X-.5,colH+.48,Z-.5],0);
  return {m,columns};
}
