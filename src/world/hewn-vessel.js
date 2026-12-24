// A trough or basin cut from one block, or a plastered tank: a rounded
// rectangle carried through a list of rings, from the foot outside, over the
// lip, to the floor inside. Edges are chipped, the lip is worn where buckets
// and muzzles rub, and the stone is dark where water stands or leaks.
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {RNG} from '../core/rng.js';

const S=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const grain=(x,y,z,k)=>Math.sin(5.1*x+2.3*z+k)*Math.sin(4.3*z-3.7*y+1.9*k)+.5*Math.sin(13*x-9*y+2*k)*Math.sin(11*z+7*y)+.25*Math.sin(31*x+23*z+17*y+k);

/**
 * half: [a,b] of the block at the lip; height; wall thickness; depth inside.
 * leaks: [[x,z,width]] stains running down outside from these points of the lip.
 */
export function hewnVessel({seed,half:[a,b],height,wall=.11,depth,batter=.03,round=.05,chips=14,wear=.022,rough=.010,colour=[.47,.42,.325],stain=[.155,.13,.085],inner=[.19,.20,.13],leaks=[],line=.75,n=104}){
  const r=new RNG('hewn/'+seed),k=r.range(0,6),floor=height-depth;
  const rings=[[-batter,-.16],[-batter*.8,.02],[-batter*.55,.12],...Array.from({length:Math.max(1,Math.round((height-.2)/.085))},(_,i,m=Math.max(1,Math.round((height-.2)/.085)))=>[-batter*.5*(1-(i+1)/(m+1)),.12+(height-.17)*(i+1)/(m+1)]),[0,height-.05],[.004,height-.018],[.016,height],
    [wall-.014,height],[wall,height-.018],[wall+.008,height-.06],[wall+.02,floor+depth*.45],[wall+.035,floor+.07],[wall+.075,floor+.012],[wall+.16,floor]]; // inset, y
  // The finest wave must be wider than two steps along the rim.
  const L=4*(a+b),fine=Math.min(2,Math.PI/(31*L/n)),nicks=Array.from({length:chips},()=>({s:r.range(0,L),w:r.range(.025,.085),d:r.range(.012,.045)}));
  const pos=[],col=[],ix=[];
  // Walk evenly round the plan, starting at +a,-b.
  const plan=(s,inset)=>{
    const A=a-inset,B=b-inset;let x,z,q=s;
    if(q<2*b){x=1;z=-1+q/b}else if((q-=2*b)<2*a){z=1;x=1-q/a}else if((q-=2*a)<2*b){x=-1;z=1-q/b}else{q-=2*b;z=-1;x=-1+q/a}
    x*=A;z*=B;const c=Math.min(round+inset*.35,A*.9,B*.9),u=Math.abs(x)-(A-c),v=Math.abs(z)-(B-c);
    if(u>0&&v>0){const m=c/Math.hypot(u,v)*Math.max(u,v)/c;x=Math.sign(x)*(A-c+u*m);z=Math.sign(z)*(B-c+v*m)}
    return [x,z];
  };
  rings.forEach(([inset,y],j)=>{
    const top=rings.length-9,lip=j>=top-1&&j<=top+4?1:0,outside=j<top+2;
    for(let i=0;i<n;i++){
      const s=i/n*L;let e=inset,Y=y,chip=0;
      for(const c of nicks){const d=Math.abs(((s-c.s+1.5*L)%L)-L/2);chip=Math.max(chip,S(c.w,c.w*.25,d)*c.d)}
      if(lip){if(outside)e+=chip;Y-=chip*(outside?.9:.35)}
      let [x,z]=plan(s,e);
      const g=grain(x*fine,Y*fine,z*fine,k);
      if(lip)Y-=wear*(1-(x/a)**2)*(.7+.3*Math.sin(3*x+k))+.003*g;
      const l=Math.hypot(x,z)||1,o=rough*g*(j&&j<rings.length-1?1:0)*(outside?1:-1);x+=x/l*o;z+=z/l*o;
      pos.push(x,Y,z);
      let m=.92+.10*g+(lip?.10:0)-3*chip*(lip?1:0),c=colour.map(v=>v*m);
      const mix=(d,t)=>{c=c.map((v,q)=>v+(d[q]*(.92+.1*g)-v)*t)};
      if(outside){
        mix(stain,.75*S(.10+.05*g,-.02,y));
        for(const [lx,lz,w] of leaks){const d=Math.abs(lx)>a*.95?Math.abs(z-lz):Math.abs(x-lx),same=Math.abs(lx)>a*.95?x*lx>0&&Math.abs(x)>a*.8:z*lz>0&&Math.abs(z)>b*.8;if(same)mix(stain,.88*S(w*(1.5-.8*y/height),w*.25,d+.02*g))}
      }else mix(inner,.9*S(floor+depth*line+.04+.02*g,floor+depth*line-.02,Y));
      col.push(...c);
      if(j){const p=j*n+i,q=j*n+(i+1)%n;ix.push(p-n,p,q-n,p,q,q-n)}
    }
  });
  const c=pos.length/3,last=(rings.length-1)*n;pos.push(0,floor,0);col.push(...inner);
  for(let i=0;i<n;i++)ix.push(last+i,c,last+(i+1)%n);
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('color',new Float32BufferAttribute(col,3));
  g.setIndex(ix);
  // The foot is the first ring: turn all faces if it looks inwards.
  const [p,q,t]=[ix[0],ix[1],ix[2]].map(i=>pos.slice(3*i,3*i+3)),u=q.map((v,i)=>v-p[i]),v=t.map((w,i)=>w-p[i]);
  if((u[1]*v[2]-u[2]*v[1])*p[0]+(u[0]*v[1]-u[1]*v[0])*p[2]<0){for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];g.setIndex(ix)}
  g.computeVertexNormals();
  const flat=g.toNonIndexed();g.dispose();return flat;
}
