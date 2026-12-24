// Soft goods of the house: covers thrown over couches, cushions, hangings,
// rugs, cloaks on their pegs, folded clothes. One mesh for a whole house, one
// sheet of patterns for the city (pipeline/weaves.py says what is attested).
// Every edge has the thickness of the cloth; folds follow from how it hangs.
import {BufferGeometry,Float32BufferAttribute,Matrix4,Mesh,Vector3} from 'three';
import {weaves} from '../data/textiles/household-weaves.js';
import {weaveMaterial} from '../materials/weave.js';
import {mulberry32} from '../core/rng.js';

export const covers={fine:['cover-ducks','cover-rays','cover-stars','cover-chequers','cover-beasts'],
  plain:['cover-plain','cover-brown','cover-rays','cover-plain','cover-chequers','cover-brown','cover-stars']};
export const pillows=['pillow-rays','pillow-blue','pillow-gold','pillow-linen'];
export const hangings=['hanging-griffins','hanging-ivy','hanging-lions','hanging-cocks','hanging-dolphins','hanging-palmettes'];
export const cloaks=['cloak-red','cloak-yellow','cloak-blue','cloak-white','cloak-brown'];
const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},tau=Math.PI*2;

export class WovenGoods{
  constructor(){this.p=[];this.uv=[];this.cloth=[];this.rgb=[];this.index=[];this.m=new Matrix4();this.v=new Vector3()}
  get empty(){return !this.index.length}
  put(q,design,s,t,{sway=0,shade=1,tint=[1,1,1]}={}){
    const {at,size,rib}=weaves[design],v=this.v.set(...q).applyMatrix4(this.m);
    this.p.push(v.x,v.y,v.z);this.uv.push(at[0]+at[2]*Math.min(.997,Math.max(.003,s)),at[1]+at[3]*Math.min(.997,Math.max(.003,1-t)));
    this.cloth.push(s*size[0],t*size[1],rib,sway);this.rgb.push(shade*tint[0],shade*tint[1],shade*tint[2]);
    return this.p.length/3-1;
  }
  // A sheet of nu by nv fields. at(u,v) is its place; tex(u,v) the place in the
  // pattern (both 0..1). `thick` turns the edges back by that much.
  sheet(design,nu,nv,at,{tex=(u,v)=>[u,v],thick=0,sway,shade,tint,flip=false,edges=[1,1,1,1]}={}){
    // A few steps off (room-detail.js): half the folds' points, no thickness.
    if(this.light){nu=Math.max(1,Math.round(nu*.5));nv=Math.max(1,Math.round(nv*.4));thick=0}
    const P=[],I=[];
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,q=at(u,v);P.push(q);I.push(this.put(q,design,...tex(u,v),{sway:sway?.(u,v),shade:shade?.(u,v),tint}))}
    const face=(a,b,c,d)=>flip?this.index.push(a,c,b,b,c,d):this.index.push(a,b,c,c,b,d);
    const w=nu+1;for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*w+i;face(I[k],I[k+w],I[k+1],I[k+w+1])}
    if(!thick)return P;
    const n=(i,j)=>{const a=P[j*w+Math.max(0,i-1)],b=P[j*w+Math.min(nu,i+1)],c=P[Math.max(0,j-1)*w+i],d=P[Math.min(nv,j+1)*w+i];
      const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-c[0],d[1]-c[1],d[2]-c[2]],r=[f[1]*e[2]-f[2]*e[1],f[2]*e[0]-f[0]*e[2],f[0]*e[1]-f[1]*e[0]],l=Math.hypot(...r)*(flip?-1:1)||1;return r.map(x=>x/l)};
    const back=(i,j)=>{const q=P[j*w+i],r=n(i,j),u=i/nu,v=j/nv;return this.put([q[0]-r[0]*thick,q[1]-r[1]*thick,q[2]-r[2]*thick],design,...tex(u,v),{sway:sway?.(u,v),shade:.62*(shade?.(u,v)??1),tint})};
    const run=(list,turn)=>{let last;for(const [i,j] of list){const a=I[j*w+i],b=back(i,j);if(last)turn?face(last[0],a,last[1],b):face(last[0],last[1],a,b);last=[a,b]}};
    const us=Array.from({length:nu+1},(_,i)=>i),vs=Array.from({length:nv+1},(_,j)=>j);
    if(edges[0])run(us.map(i=>[i,0]),true);if(edges[1])run(us.map(i=>[i,nv]),false);
    if(edges[2])run(vs.map(j=>[0,j]),false);if(edges[3])run(vs.map(j=>[nu,j]),true);
    return P;
  }
  // Warp ends knotted in bundles below an edge. at(s): place of the edge.
  fringe(n,at,length,r,{sway=0,dir=[0,-1,0]}={}){
    const c='cloak-white';
    for(let i=0;i<n;i++){
      if(r()<.05)continue;
      if(this.light&&i%4){r();r();r();continue}
      const q=at((i+.5)/n),l=length*(.86+.28*r()),lean=(r()-.5)*.018,out=(r()-.5)*.010;
      for(const [ax,az] of this.light?[[1,0]]:[[1,0],[0,1]]){let last;
        for(const [t,w] of this.light?[[0,.012],[1,.012]]:[[0,.0022],[.24,.0062],[.38,.0030],[1,.0068]]){
          const x=q[0]+lean*t+dir[0]*l*t,y=q[1]+dir[1]*l*t,z=q[2]+out*t+dir[2]*l*t;
          const a=[this.put([x-ax*w,y,z-az*w],c,.45,.45+.05*t,{sway,shade:.80+.2*t}),this.put([x+ax*w,y,z+az*w],c,.47,.45+.05*t,{sway,shade:.80+.2*t})];
          if(last)this.index.push(last[0],a[0],last[1],last[1],a[0],a[1]);last=a}}
    }
  }

  // Mattress and cushion: two cases sewn together, full in the middle, drawn
  // in along the sides, so that the corners stand out like ears.
  stuffed(design,{x=0,y=0,z=0,w,h,d,turn=0,tilt=0,full=2.6,dent=.2,seed=1,nu=14,nv=12}){
    const r=mulberry32(seed*7919+13),a0=r()*tau,a1=r()*tau,dx=(r()-.5)*.3,dz=(r()-.5)*.3,c=Math.cos(turn),s=Math.sin(turn),ct=Math.cos(tilt),st=Math.sin(tilt);
    const e=t=>Math.sin((2*t-1)*Math.PI/2)*.72+(2*t-1)*.28,soft=full<4?1:.35,edge=full<4?.42:.20;
    for(const side of [1,-1])this.sheet(design,side>0?nu:Math.ceil(nu/2),side>0?nv:Math.ceil(nv/2),(a,b)=>{
      const u=e(a),v=e(b),pl=Math.max(0,(1-Math.abs(u)**full)*(1-Math.abs(v)**full))**.40,rim=Math.exp(-(((1-Math.max(Math.abs(u),Math.abs(v)))/.26)**2)),th=Math.atan2(v,u);
      const X=u*w/2*(1-.085*soft*(1-v*v)*Math.abs(u)**3),Z=v*d/2*(1-.095*soft*(1-u*u)*Math.abs(v)**3);
      const pucker=.0065*soft*Math.sin(th*13+a0+2*Math.sin(th*2+a1))*rim*(1-rim*.4);
      const Y=side>0?h*(edge+(1-edge)*pl*(1-dent*Math.exp(-3.2*((u-dx)**2+(v-dz)**2))))+pucker+.006*Math.sin(u*5+a0)*Math.sin(v*4+a1)*pl:h*edge*(1-pl);
      const Q=X*ct-Y*st,R=X*st+Y*ct;
      return [x+Q*c+Z*s,y+R,z-Q*s+Z*c];
    },{flip:side<0,shade:(a,b)=>{const u=e(a),v=e(b),q=1-Math.max(Math.abs(u),Math.abs(v));return side<0?.55:.80+.20*step(0,.30,q)}});
  }

  // A cover thrown over a couch 1.86 by .80 m whose bed is at .525: it lies on
  // the mattress, turns over the rail and hangs in folds that open downwards.
  coverlet(design,{x=.10,width=1.38,drop=.25,bed=.522,front=.408,half=.372,seed=1,on,fringe=true,nu=46,nv=24}={}){
    const r=mulberry32(seed*104729+7),ph=r()*tau,wv=4.6+1.6*r(),skew=(r()-.5)*.07,slip=(r()-.5)*.03,len=[2*half+.008,.052,drop],all=len[0]+len[1]+len[2],H=weaves[design].size[1],v0=1-all/H;
    const creases=Array.from({length:6},()=>({x:(r()-.5)*1.15,z:(r()-.5)*.55,a:r()*Math.PI,l:.10+.20*r(),w:.012+.012*r(),h:.004+.006*r()}));
    const phase=X=>tau*(X*wv+.30*Math.sin(X*3.7+ph))+ph,open=X=>.5+.5*Math.sin(phase(X))+.22*Math.sin(phase(X)*1.83+1.1);
    const place=(u,v)=>{
      let X=(u-.5)*width,s=v*all;const near=step(.40,len[0],s),fall=Math.max(0,s-len[0]-len[1])/drop,o=open(X);
      let y,z;
      if(s<=len[0]){z=-half+s;y=bed+.012-.016*(z/half)**4-.010*Math.exp(-(((X+.35)/.28)**2+(z/.22)**2))+.010*near*o;
        // Where the bedding has a shape of its own the cover follows that.
        if(on){const h=on(x+X,z)+.014+.006*near*o,e=step(half*.72,half,z);y=Math.max(h,h+(bed-.004+.010*o-h)*e)}
        for(const c of creases){const a=X-c.x,b=z-c.z,k=Math.cos(c.a),q=Math.sin(c.a),m=a*k+b*q,n=b*k-a*q;y+=c.h*Math.exp(-((n/c.w)**2)-(m/c.l)**2)}
      }else{
        const t=Math.min(1,(s-len[0])/len[1]),a=t*Math.PI/2,R=front-half-.008+.010*o;
        z=half+.008+R*Math.sin(a)+fall*(.006+.030*o);y=bed-.004+.010*o-.034*(1-Math.cos(a))-fall*drop*(1-.03*o);
        X-=fall*.016*Math.cos(phase(X));y+=skew*X*fall*.6;
      }
      return [x+X+skew*(v-.5)*.8,y,z+slip*(s<=len[0]?1-near:0)];
    };
    // More rows where it bends.
    const vv=[0,.10,.20,.30,.40,.48,.55,.60,.645,.68,.70,.715,.73,.745,.76,.78,.80,.825,.85,.875,.90,.925,.95,.975,1],V=t=>{const k=Math.min(vv.length-2,Math.floor(t*(vv.length-1)+1e-6));return vv[k]+(vv[k+1]-vv[k])*(t*(vv.length-1)-k)};
    this.sheet(design,nu,nv,(u,t)=>place(u,V(t)),{tex:(u,t)=>[u,v0+(1-v0)*V(t)],thick:.006,edges:[0,1,1,1],
      shade:(u,t)=>{const s=V(t)*all,f=Math.max(0,s-len[0])/(len[1]+drop);return 1-.34*f*(1-Math.min(1,open((u-.5)*width)))}});
    if(fringe)this.fringe(Math.round(width/.034),s=>{const q=place(s,1);return [q[0],q[1]+.004,q[2]-.002]},.062,r);
  }

  // On a rod or pegs against a wall; y is the top. Back of the cloth at z.
  hanging(design,{y=2.0,z=.022,w=1.30,h=1.06,ties=8,deep=.020,seed=1,sway=.35,fringe=true,loops=true}={}){
    const r=mulberry32(seed*15485863+3),a=r()*tau,b=r()*tau,tilt=(r()-.5)*.012;
    const place=(s,t)=>{const tie=Math.cos(s*(ties-1)*tau),f=.55*tie*(1-.5*t)+.45*Math.sin(s*17+a+t*1.5)*t+.30*Math.sin(s*8.1+b+t)*t;
      return [(s-.5)*w*(1-.020*t),y-t*h-.024*(1-tie)*.5*(1-t)**5+tilt*(s-.5)*t*2+.006*f*t,z+deep*(1.05+f)]};
    this.sheet(design,60,20,place,{tex:(s,t)=>[s,t],thick:.005,sway:(s,t)=>sway*t*t,shade:(s,t)=>{const tie=Math.cos(s*(ties-1)*tau);return .84+.16*(.5+.5*(tie*(1-t)+Math.sin(s*17+a+t*1.5)*t))}});
    if(loops)for(let i=0;i<ties;i++){const s=i/(ties-1),[X]=place(s,0),e=.017,k=X+(i?i===ties-1?-e:0:e);
      this.sheet(design,1,6,(u,v)=>{const g=Math.PI*v;return [k+(u*2-1)*e,y+.030*Math.sin(g)-.004,z+deep*1.55-.020+.022*Math.cos(g)]},{tex:(u,v)=>[s*.98+.01+u*.008,.004],thick:0})}
    if(fringe)this.fringe(Math.round(w/.032),s=>place(s,1),.075,r,{sway});
  }

  // Rug or mat, never quite flat. The floor under it at y=0.
  rug(design,{w=1.5,d=.92,seed=1,thick=.009,fringe=false}={}){
    const r=mulberry32(seed*32452843+5),a=r()*tau,b=r()*tau,cx=r()<.5?0:1,cz=r()<.5?0:1,lift=design==='mat-rush'?.012:.022*r();
    const place=(u,v)=>{const c=Math.exp(-(((u-cx)/.13)**2+((v-cz)/.20)**2)),hump=Math.max(0,Math.sin(u*9+a+v*2)*Math.sin(v*5+b))**3;
      return [(u-.5)*w*(1-.012*Math.sin(v*4+a)**2)-.02*c*(cx-.5),thick+.002+lift*c+.010*hump,(v-.5)*d*(1-.018*Math.sin(u*5+b)**2)]};
    this.sheet(design,26,16,place,{thick,shade:(u,v)=>.94+.06*Math.sin(u*9+a+v*2)});
    if(fringe)for(const e of [0,1])this.fringe(26,s=>{const q=place(e,s);return [q[0],.007,q[2]]},.055,r,{dir:[e?1:-1,-.03,0]});
  }

  // A cloak caught on a peg by one point of its edge. That edge runs down on
  // both sides in a cascade of folds, and the rest falls straight from it.
  cloak(design,{x=0,y=1.70,z=.03,h=1.02,wide=.34,seed=1}={}){
    const r=mulberry32(seed*49979687+11),a=r()*tau,side=r()<.5?-1:1,F=[];
    let at=0;while(at<1){const w=.10+.15*r();F.push([at,w,.6+.4*r(),r()*tau]);at+=w}
    const pleat=u=>{for(const [o,w,k,q] of F)if(u<o+w){const t=(u-o)/w;return [k*Math.sin(Math.PI*t)**1.5,t,w,q]}return [0,0,.1,0]};
    const place=(u,v)=>{
      const s=2*u-1,A=Math.abs(s),[f,t,w,q]=pleat(u),free=1-Math.exp(-(v*9+A*3.2));
      const edge=.60*A**1.25,fall=h*(1-.52*A+.10*side*s)*v,grow=.55+.45*(1-Math.exp(-(v+A)*2.6));
      const X=s*wide/2*grow+free*w*wide*.42*Math.sin(tau*t)+.012*Math.sin(v*5+q)*v;
      return [x+X+.018*side*v,y-edge-fall-.03*f*free,z+.006+free*(.060*f+.010*Math.sin(v*4+q))+.030*(1-free)*(1-A)+.016*(1-A)];
    };
    this.sheet(design,72,16,place,{tex:(u,v)=>[u,v],thick:.004,sway:(u,v)=>.12*v*v,shade:(u,v)=>.58+.42*Math.min(1,pleat(u)[0]*1.35+.15)});
  }

  // Clothes laid together: layers with a round fold in front.
  folded(list,{x=0,y=0,z=0,w=.46,d=.36,seed=1}={}){
    const r=mulberry32(seed*86028121+17),profile=[[-.49,.04],[-.44,.80],[-.2,1],[.1,.94],[.36,1.0],[.47,.86],[.515,.52],[.485,.16],[.38,0],[-.2,0],[-.49,.04]];
    let top=y;
    for(const [k,design] of list.entries()){
      const h=.030+.012*r(),W=w*(1-.06*k)*(.96+.08*r()),D=d*(1-.07*k),x0=x+(r()-.5)*.03,z0=z+(r()-.5)*.022,yaw=(r()-.5)*.09,a=r()*tau,c=Math.cos(yaw),s=Math.sin(yaw),y0=top;
      this.sheet(design,12,10,(u,v)=>{const q=profile[Math.round(v*10)],e=2*u-1,end=1-.35*Math.abs(e)**9,X=e*W/2,Z=q[0]*D*(1-.03*Math.abs(e)**5)+.005*Math.sin(u*13+a);
        return [x0+X*c+Z*s,y0+h*q[1]*end*(1+.12*Math.sin(u*9+a)*step(.5,1,q[1])),z0-X*s+Z*c]},{tex:(u,v)=>[u,.02+.55*v],shade:(u,v)=>.70+.30*step(0,.5,profile[Math.round(v*10)][1])});
      top+=h*.92;
    }
    return top;
  }

  geometry(){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(this.p,3));g.setAttribute('uv',new Float32BufferAttribute(this.uv,2));
    g.setAttribute('cloth',new Float32BufferAttribute(this.cloth,4));g.setAttribute('color',new Float32BufferAttribute(this.rgb,3));
    g.setIndex(this.index);g.computeVertexNormals();return g;
  }
  mesh(name,material=weaveMaterial()){
    const mesh=new Mesh(this.geometry(),material);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;mesh.userData.noMerge=true;mesh.userData.walkable=false;
    mesh.userData.interpretation='Pattern and place conjectural; motifs after vase paintings and the few cloths found.';
    return mesh;
  }
}
