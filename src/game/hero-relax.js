// The skin over his shoulders lies even, wherever the arm goes. What the joints and the shapes of the flesh give
// (hero-hands.js) is right for the poses that were worked out; between them, and when the arm turns about itself, skin
// folded over itself there. So the skin of each shoulder, that of his body and that of his head which meets it, is taken as one
// net each time the arm has moved: it is drawn even as a wet cloth would be, and then gets back what it has of form at rest
// (muscles, bone), laid on the even net the way it lay before. Smoothing with the form given back is an old remedy of
// the film studios (delta mush, Mancewicz et al. 2014); here it runs only where an arm is lifted.
//
//   const even=relax(pose, {body, head, base, lip, rim}) → {before(anew), after(changed), patches}
// body, head: the two meshes    base(): {p, n}, his skin at rest, without the flesh    rim, lip: point pairs of the body's edge
//   fixed: points of the head that others move
// before() is called ahead of the flesh and after() behind it. Both work on the points at rest: what is written there is
// where a point must lie so that its joints carry it to its place. Shadow, tests and tools therefore see the same skin.
import * as T from 'three';

const len=(x,y,z)=>Math.sqrt(x*x+y*y+z*z),clamp=(x,a,b)=>x<a?a:x>b?b:x,smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const q=new T.Quaternion(),r=new T.Quaternion(),v=new T.Vector3(),w=new T.Vector3(),CELL=6e-4,DEEP=.006,STRETCH=2.05,PIT=[.191,1.335,-.015],SPREAD=.026;

export function relax(pose,{body,head,base,lip=[],rim=[],helpers,fixed=new Set()}){
  const joint=n=>pose.list[pose.at[n]],chest=joint('Spine2'),G=[body.geometry,head?.geometry],where=new Map(),bones=[];
  /** Every joint that has a share in a patch, as twelve numbers: how it has moved since rest. */
  const boneAt=(mesh,i)=>{const b=mesh.skeleton.bones[i],n=b.name.replace(/^Bip01[_ ]?/,'').replaceAll(' ','_');if(!where.has(n)){where.set(n,bones.length);const h=helpers.bones.get(n);if(!h&&pose.at[n]===undefined)throw Error('hero-relax: '+n);const on=h?.parent.name.replace(/^Bip01[_ ]?/,'').replaceAll(' ','_');bones.push({n,h,big:n==='Head'?b:null,j:h?joint(on):joint(n),m:new Float64Array(12),l:new Float64Array(12).fill(9)})}return where.get(n)};
  const lay=b=>{
    // Q Q0⁻¹ (x − P0) + P, and for a helper its own turn about its own place in between.
    q.copy(b.j.Q0).invert();
    if(b.h){v.copy(b.h.position).multiplyScalar(b.j.S);r.copy(b.j.Q).multiply(b.h.quaternion).multiply(q);w.copy(v).applyQuaternion(b.j.Q).add(b.j.P);v.copy(b.at??=v.clone().applyQuaternion(b.j.Q0).add(b.j.P0))}
    else{r.copy(b.j.Q).multiply(q);w.copy(b.j.P);v.copy(b.j.P0)}
    const {x,y,z,w:s}=r,m=b.m;m[0]=1-2*(y*y+z*z);m[1]=2*(x*y-z*s);m[2]=2*(x*z+y*s);m[4]=2*(x*y+z*s);m[5]=1-2*(x*x+z*z);m[6]=2*(y*z-x*s);m[8]=2*(x*z-y*s);m[9]=2*(y*z+x*s);m[10]=1-2*(x*x+y*y);
    const k=b.big?.scale.x??1;if(k!==1)for(let i=0;i<12;i++)if(i%4<3)m[i]*=k; // his skull is larger than in the file (hero-body.js)
    m[3]=w.x-m[0]*v.x-m[1]*v.y-m[2]*v.z;m[7]=w.y-m[4]*v.x-m[5]*v.y-m[6]*v.z;m[11]=w.z-m[8]*v.x-m[9]*v.y-m[10]*v.z;
  };
  /** The joints of a point, the strongest first. */
  const hang=(g,mesh,j,I,W)=>{const l=[0,1,2,3].map(c=>[g.attributes.skinWeight.getComponent(j,c),g.attributes.skinIndex.getComponent(j,c)]).sort((a,b)=>b[0]-a[0]),sum=l.reduce((a,b)=>a+b[0],0);for(const [e,b] of l){W.push(e/sum);I.push(e>0?boneAt(mesh,b):0)}};
  const kept=new Map();let now=null,key='';
  /** The net of one shoulder, for the meshes that are drawn now. */
  function patch(side){
    const s=side==='L'?1:-1,J=joint(side+'_UpperArm').P0,E=joint(side+'_Forearm').P0,way=E.clone().sub(J).normalize(),mid=J.clone().addScaledVector(way,.035).add(v.set(0,-.030,-.004));
    const rest=[base().p,G[1]?.attributes.position.array],nor=[base().n,G[1]?.attributes.normal.array],near=(p,i)=>s*p[i]>.045&&Math.hypot(p[i]-mid.x,(p[i+1]-mid.y)*.92,p[i+2]-mid.z);
    const share=d=>1-smooth(d,.112,.168),R=.178,lost=new Set(lip),cells=new Map(),P=[],copies=[],tri=[],id=[new Map(),new Map()];
    const point=(k,i)=>{
      let n=id[k].get(i);if(n!==undefined)return n;const p=rest[k],x=p[3*i],y=p[3*i+1],z=p[3*i+2],a=Math.round(x/CELL),b=Math.round(y/CELL),c=Math.round(z/CELL);
      search:for(let A=-1;A<2;A++)for(let B=-1;B<2;B++)for(let D=-1;D<2;D++){const o=cells.get((a+A)+','+(b+B)+','+(c+D));if(o!==undefined&&Math.hypot(P[3*o]-x,P[3*o+1]-y,P[3*o+2]-z)<CELL){n=o;break search}}
      if(n===undefined){n=P.length/3;P.push(x,y,z);copies.push([]);cells.set(a+','+b+','+c,n)}id[k].set(i,n);copies[n].push([k,i]);return n;
    };
    G.forEach((g,k)=>{if(!g)return;const I=g.index.array,p=rest[k],{start,count}=g.drawRange,end=Math.min(I.length,start+count);
      for(let t=start;t<end;t+=3){const l=[I[t],I[t+1],I[t+2]];if(!k&&l.some(i=>lost.has(i)))continue;if(!l.every(i=>{const d=near(p,3*i);return d!==false&&d<R}))continue;const u=l.map(i=>point(k,i));if(u[0]!==u[1]&&u[1]!==u[2]&&u[2]!==u[0])tri.push(...u)}});
    const n=copies.length,links=Array.from({length:n},()=>new Set()),open=new Map(),on=new Float64Array(n);
    for(let t=0;t<tri.length;t+=3)for(let k=0;k<3;k++){const a=tri[t+k],b=tri[t+(k+1)%3];links[a].add(b);links[b].add(a);const e=a<b?a*n+b:b*n+a;open.set(e,(open.get(e)??0)+1)}
    for(let i=0;i<n;i++)on[i]=share(near(P,3*i));
    // The border of the net stays with its joints. Where head and body meet with points that are not the same ones (the
    // lighter meshes) the two edges are tied to each other instead.
    const edge=new Set();for(const [e,c] of open)if(c===1){edge.add(Math.floor(e/n));edge.add(e%n)}
    for(const i of edge){const k=copies[i][0][0];let tied=false;if(share(near(P,3*i))>0)for(const j of edge)if(j!==i&&copies[j][0][0]!==k&&Math.hypot(P[3*i]-P[3*j],P[3*i+1]-P[3*j+1],P[3*i+2]-P[3*j+2])<.017){links[i].add(j);links[j].add(i);tied=true}if(!tied)on[i]=0}
    // The neck has its own keeper (nape).
    for(let i=0;i<n;i++)if(copies[i].some(([k,j])=>k&&fixed.has(j)))on[i]=0;
    const from=new Uint32Array(n+1),to=[],pull=[];let long=0,m=0;
    for(let i=0;i<n;i++){let sum=0;const at=to.length;for(const j of links[i]){const l=Math.max(8e-4,Math.hypot(P[3*i]-P[3*j],P[3*i+1]-P[3*j+1],P[3*i+2]-P[3*j+2]));to.push(j);pull.push(1/l);sum+=1/l;if(on[i]>.5){long+=l;m++}}for(let k=at;k<to.length;k++)pull[k]/=sum;from[i+1]=to.length}
    long/=Math.max(1,m);
    const o={side,s,n,tri:Uint32Array.from(tri),from,to:Uint32Array.from(to),pull:Float64Array.from(pull),on,turns:clamp(Math.round((SPREAD/long)**2),3,24),P:Float64Array.from(P),arm:joint(side+'_UpperArm'),fore:joint(side+'_Forearm'),collar:joint(side+'_Clavicle'),x:new Float64Array(3*n),y:new Float64Array(3*n),t:new Float64Array(3*n),f:new Float64Array(3*n),d:new Float64Array(3*n),dn:new Float64Array(3*n),full:new Float64Array(n).fill(1),dense:new Float64Array(n),done:null,amount:0};
    // The pit of the arm is a deep fold while the arm hangs, and none when it is lifted: that form is not given back.
    o.pit=new Float64Array(n);for(let i=0;i<n;i++)o.pit[i]=1-smooth(Math.hypot(s*P[3*i]-PIT[0],P[3*i+1]-PIT[1],(P[3*i+2]-PIT[2])*.6),.012,.046);
    // The direction beside the normal in which each point's form is kept: to the neighbour that lies farthest off.
    o.beside=new Uint32Array(n);for(let i=0;i<n;i++){let most=0;for(let k=from[i];k<from[i+1];k++){const j=to[k],l=Math.hypot(P[3*i]-P[3*j],P[3*i+1]-P[3*j+1],P[3*i+2]-P[3*j+2]);if(l>most){most=l;o.beside[i]=j}}}
    // Its threads, and how long each may become.
    const ends=[],most=[];for(let i=0;i<n;i++)for(let k=from[i];k<from[i+1];k++){const j=to[k];if(j>i&&on[i]>0&&on[j]>0){ends.push(i,j);most.push(STRETCH*Math.max(.0022,Math.hypot(P[3*i]-P[3*j],P[3*i+1]-P[3*j+1],P[3*i+2]-P[3*j+2])))}}
    o.ends=Uint32Array.from(ends);o.most=Float64Array.from(most);
    // All places in the meshes that belong to a point, with their joints.
    // The lip, a strip of his body that runs on beneath the skin of the neck, lies close under its edge there.
    const mesh=[],at=[],net=[],bi=[],bw=[],under=new Map();rim.forEach((i,k)=>{const m=id[0].get(i);if(m!==undefined)under.set(m,lip[k])});
    let first=0;for(const low of [0,1]){if(low)first=at.length;for(let i=0;i<n;i++){if(!on[i])continue;for(const [k,j] of low?under.has(i)?[[0,under.get(i)]]:[]:copies[i]){mesh.push(k);at.push(j);net.push(i);const g=G[k],m_=k?head:body;hang(g,m_,j,bi,bw)}}}
    // Points of the border are only looked at: one place is enough.
    const si=[],sw=[],sm=[],sj=[];for(let i=0;i<n;i++){const [k,j]=copies[i][0],g=G[k],m_=k?head:body;sm.push(k);sj.push(j);hang(g,m_,j,si,sw)}
    o.uses=[...new Set([...si,...bi])];
    Object.assign(o,{still:false,count:at.length,first,mesh:Uint8Array.from(mesh),at:Uint32Array.from(at),net:Uint32Array.from(net),bi:Uint16Array.from(bi),bw:Float64Array.from(bw),si:Uint16Array.from(si),sw:Float64Array.from(sw),sm:Uint8Array.from(sm),sj:Uint32Array.from(sj),was:new Float32Array(6*at.length),out:new Float32Array(6*at.length)});
    // How it lies at rest: the even net, and each point's and each normal's place seen from it.
    o.x.set(o.P);even(o,1);frames(o,o.x);o.full.set(o.dense);for(let i=0;i<n;i++)into(o,i,o.P[3*i]-o.x[3*i],o.P[3*i+1]-o.x[3*i+1],o.P[3*i+2]-o.x[3*i+2],o.d);
    o.y.set(o.P);frames(o,o.y);for(let i=0;i<n;i++){const [k,j]=copies[i][0];into(o,i,nor[k][3*j],nor[k][3*j+1],nor[k][3*j+2],o.dn)}
    return o;
  }
  /** Draws the net even: each point goes some way to the middle of its neighbours, again and again. */
  function even(o,much){const {x,from,to,pull,on,n}=o;for(let turn=0;turn<o.turns;turn++)for(let i=0;i<n;i++){const g=on[i]*much;if(g<.004)continue;let a=0,b=0,c=0;for(let k=from[i],e=from[i+1];k<e;k++){const j=3*to[k],p=pull[k];a+=x[j]*p;b+=x[j+1]*p;c+=x[j+2]*p}const k=3*i;x[k]+=(a-x[k])*g;x[k+1]+=(b-x[k+1])*g;x[k+2]+=(c-x[k+2])*g}}
  /** At every point the normal of the net (o.f) and a direction beside it (o.t). */
  function frames(o,x){
    const {tri,f,t,n,beside}=o;f.fill(0);
    for(let k=0;k<tri.length;k+=3){const a=3*tri[k],b=3*tri[k+1],c=3*tri[k+2],ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2],vx=x[c]-x[a],vy=x[c+1]-x[a+1],vz=x[c+2]-x[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;f[a]+=nx;f[a+1]+=ny;f[a+2]+=nz;f[b]+=nx;f[b+1]+=ny;f[b+2]+=nz;f[c]+=nx;f[c+1]+=ny;f[c+2]+=nz}
    for(let i=0;i<3*n;i+=3){const h=len(f[i],f[i+1],f[i+2]),l=1/(h||1);o.dense[i/3]=h;f[i]*=l;f[i+1]*=l;f[i+2]*=l;const j=3*beside[i/3];let a=x[j]-x[i],b=x[j+1]-x[i+1],c=x[j+2]-x[i+2];const d=a*f[i]+b*f[i+1]+c*f[i+2];a-=d*f[i];b-=d*f[i+1];c-=d*f[i+2];const m=1/(len(a,b,c)||1);t[i]=a*m;t[i+1]=b*m;t[i+2]=c*m}
  }
  function into(o,i,a,b,c,out){const {f,t}=o,k=3*i,bx=f[k+1]*t[k+2]-f[k+2]*t[k+1],by=f[k+2]*t[k]-f[k]*t[k+2],bz=f[k]*t[k+1]-f[k+1]*t[k];out[k]=a*f[k]+b*f[k+1]+c*f[k+2];out[k+1]=a*t[k]+b*t[k+1]+c*t[k+2];out[k+2]=a*bx+b*by+c*bz}
  function from_(o,i,d,to_){const {f,t}=o,k=3*i,bx=f[k+1]*t[k+2]-f[k+2]*t[k+1],by=f[k+2]*t[k]-f[k]*t[k+2],bz=f[k]*t[k+1]-f[k+1]*t[k],a=d[k],b=d[k+1],c=d[k+2];to_[0]=a*f[k]+b*t[k]+c*bx;to_[1]=a*f[k+1]+b*t[k+1]+c*by;to_[2]=a*f[k+2]+b*t[k+2]+c*bz}
  const M=new Float64Array(12),V3=new Float64Array(3);
  const blend=(I,W,k)=>{
    let a=0,b=0,c=0,d=0,e=0,f=0,g=0,h=0,i=0,j=0,o=0,p=0;
    for(let n=4*k,z=n+4;n<z;n++){const w=W[n];if(w===0)break;const m=bones[I[n]].m;a+=m[0]*w;b+=m[1]*w;c+=m[2]*w;d+=m[3]*w;e+=m[4]*w;f+=m[5]*w;g+=m[6]*w;h+=m[7]*w;i+=m[8]*w;j+=m[9]*w;o+=m[10]*w;p+=m[11]*w}
    M[0]=a;M[1]=b;M[2]=c;M[3]=d;M[4]=e;M[5]=f;M[6]=g;M[7]=h;M[8]=i;M[9]=j;M[10]=o;M[11]=p;
  };
  function solve(o){
    const {n,x,y,f,at,net,out}=o,p=G.map(g=>g?.attributes.position.array);
    for(let i=0;i<n;i++){blend(o.si,o.sw,i);const a=p[o.sm[i]],j=3*o.sj[i],X=a[j],Y=a[j+1],Z=a[j+2];y[3*i]=x[3*i]=M[0]*X+M[1]*Y+M[2]*Z+M[3];y[3*i+1]=x[3*i+1]=M[4]*X+M[5]*Y+M[6]*Z+M[7];y[3*i+2]=x[3*i+2]=M[8]*X+M[9]*Y+M[10]*Z+M[11]}
    even(o,1);frames(o,x);
    for(let i=0;i<n;i++){const g=smooth(o.on[i],0,.35)*o.amount;if(!g)continue;from_(o,i,o.d,V3);
      // Where skin is pressed together there is less room for its form.
      const room=Math.min(1,o.dense[i]/o.full[i]*1.25)*(1-.9*o.pit[i]*o.amount);for(let k=0;k<3;k++)y[3*i+k]+=(x[3*i+k]+V3[k]*room-y[3*i+k])*g}
    for(let turn=0;turn<3;turn++)for(let e=0;e<o.most.length;e++){const a=3*o.ends[2*e],b=3*o.ends[2*e+1],X=y[b]-y[a],Y=y[b+1]-y[a+1],Z=y[b+2]-y[a+2],l=X*X+Y*Y+Z*Z,m=o.most[e];if(l>m*m){const g=.5*(1-m/Math.sqrt(l));y[a]+=X*g;y[a+1]+=Y*g;y[a+2]+=Z*g;y[b]-=X*g;y[b+1]-=Y*g;y[b+2]-=Z*g}}
    frames(o,y);
    for(let c=0;c<at.length;c++){
      const i=net[c],g=smooth(o.on[i],0,.35)*o.amount;blend(o.bi,o.bw,c);
      const A=M[5]*M[10]-M[6]*M[9],B=M[6]*M[8]-M[4]*M[10],C=M[4]*M[9]-M[5]*M[8],D=1/(M[0]*A+M[1]*B+M[2]*C),i1=(M[2]*M[9]-M[1]*M[10])*D,i2=(M[1]*M[6]-M[2]*M[5])*D,i4=(M[0]*M[10]-M[2]*M[8])*D,i5=(M[2]*M[4]-M[0]*M[6])*D,i7=(M[1]*M[8]-M[0]*M[9])*D,i8=(M[0]*M[5]-M[1]*M[4])*D,i0=A*D,i3=B*D,i6=C*D;let a=y[3*i]-M[3],b=y[3*i+1]-M[7],d=y[3*i+2]-M[11];
      if(c>=o.first){const w=o.was,u=6*c;for(const [k,e] of [[0,a-f[3*i]*DEEP],[4,b-f[3*i+1]*DEEP],[8,d-f[3*i+2]*DEEP]]){const h=M[k]*w[u]+M[k+1]*w[u+1]+M[k+2]*w[u+2],t=h+(e-h)*g;if(k===0)a=t;else if(k===4)b=t;else d=t}}
      out[6*c]=i0*a+i1*b+i2*d;out[6*c+1]=i3*a+i4*b+i5*d;out[6*c+2]=i6*a+i7*b+i8*d;
      from_(o,i,o.dn,V3);const fold=.9*o.pit[i]*o.amount;for(let k=0;k<3;k++)V3[k]+=(f[3*i+k]-V3[k])*fold;let X=i0*V3[0]+i1*V3[1]+i2*V3[2],Y=i3*V3[0]+i4*V3[1]+i5*V3[2],Z=i6*V3[0]+i7*V3[1]+i8*V3[2];const l=1/(len(X,Y,Z)||1),w=o.was,u=6*c;X=w[u+3]+(X*l-w[u+3])*g;Y=w[u+4]+(Y*l-w[u+4])*g;Z=w[u+5]+(Z*l-w[u+5])*g;const e=1/(len(X,Y,Z)||1);out[u+3]=X*e;out[u+4]=Y*e;out[u+5]=Z*e;
    }
  }
  const put=(o,a)=>{for(let c=0;c<o.count;c++){const g=G[o.mesh[c]].attributes,p=g.position.array,m=g.normal.array,j=3*o.at[c],u=6*c;p[j]=a[u];p[j+1]=a[u+1];p[j+2]=a[u+2];m[j]=a[u+3];m[j+1]=a[u+4];m[j+2]=a[u+5]}};
  const take=o=>{for(let c=0;c<o.count;c++){const g=G[o.mesh[c]].attributes,p=g.position.array,m=g.normal.array,j=3*o.at[c],u=6*c;o.was[u]=p[j];o.was[u+1]=p[j+1];o.was[u+2]=p[j+2];o.was[u+3]=m[j];o.was[u+4]=m[j+1];o.was[u+5]=m[j+2]}};
  const tell=()=>{for(const g of G)if(g)for(const a of [g.attributes.position,g.attributes.normal]){if(g===G[0]&&!a.updateRanges.length)a.addUpdateRange(0,3*most);a.needsUpdate=true}};let most=0;
  return {
    get patches(){return now},get joints(){return bones.map(b=>b.n)},
    /** Ahead of the flesh. drawn: how many points of the body are drawn. */
    before(anew,drawn){
      most=drawn;const k=G.map(g=>g?g.drawRange.start+':'+g.drawRange.count:'').join();
      if(k!==key||anew===2){if(now)for(const o of now)if(o.done){put(o,o.was);o.done=false}if(anew===2)kept.clear();key=k;if(!kept.has(k))kept.set(k,['L','R'].map(patch));now=kept.get(k);anew=true}
      for(const b of bones){lay(b);b.new=false;for(let i=0;i<12;i++)if(Math.abs(b.m[i]-b.l[i])>2e-5){b.new=true;b.l.set(b.m);break}}
      for(const o of now){o.still=!anew&&!o.uses.some(i=>bones[i].new);if(o.still)continue;if(o.done)put(o,o.was);
        // Hanging arms need none of it: how far the arm points away from where it hangs, seen from the collarbone.
        v.copy(o.fore.P).sub(o.arm.P).normalize().applyQuaternion(q.copy(o.collar.Q).multiply(r.copy(o.collar.Q0).invert()).invert());o.amount=smooth(Math.acos(clamp(v.x*o.s*.14-v.y*.985-v.z*.10,-1,1)),.38,.85);
        // Or how far the collarbone has gone, as when he looks over his shoulder.
        q.copy(chest.Q0).invert().multiply(o.collar.Q0);r.copy(chest.Q).invert().multiply(o.collar.Q);o.amount=Math.max(o.amount,smooth(q.angleTo(r),.12,.38))}
    },
    /** Behind the flesh. changed: it has written the points anew. */
    after(changed){
      let any=changed;for(const o of now){if(o.still){if(o.done&&changed)put(o,o.out);continue}const was=o.done;o.done=o.amount>0;if(o.done){take(o);solve(o);put(o,o.out)}if(o.done||was)any=true}
      if(any)tell();return any;
    }};
}
