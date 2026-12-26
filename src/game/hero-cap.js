// The felt cap on his belt: pressed flat as it has hung there for years, tied by its crown behind the right hip. It is laid on
// the skirt as a cloth is laid on a table, in every picture: three strips of it from the crown to the rim, each piece as long as
// it is, a finger off the cloth that is there now.
//
//   await buildCap(ctx, colour, hair, hides) → {mesh, loop, settle(tunic), lie(dt, swing, near), reset()}
// settle: over which tunic. swing: how far it swings to the side now, two angles of the pendulum in hero-gear.js
import * as T from 'three';
import {leather,watched,stout,noShoe,Leather,Shell,FELT,OVER} from './hero-leather.js';
import {Drape} from './hero-strap.js';

const V=T.Vector3,clamp=T.MathUtils.clamp,ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x),Y=new V(0,1,0);
// Three across, five down: how far beside the middle, how far under the knot.
const ACROSS=.070,DOWN=[.045,.083,.121,.157,.192],ROWS=DOWN.length,CROWN=3*ROWS,HALF=.0125,OFF=.0075,UNDER=.020;
const HANG=new V(.44,0,-.90).normalize(); // which way from the middle of him, at rest
const BELT=1.074;

export async function buildCap(ctx,colour,hair,hides){
  const {root,pose}=ctx,mesh=felted(colour,hair),loop=new T.Mesh(capLoop(),hides);loop.name='hero-cap-loop';mesh.add(loop);
  Object.assign(mesh.userData,{length:.13,casts:true,wet:[.60,-.2],at:new V(),out:[HANG.x,HANG.z],turn:Math.atan2(HANG.x,HANG.z)});mesh.customDepthMaterial=stout();root.add(mesh);
  const {bones}=mesh.skeleton,z=new Float64Array(CROWN),want=new Float64Array(CROWN),yy=new Float64Array(CROWN),at=new V(),out=new V(),across=new V(),up=new V();let drape=null,fresh=true,turn=0,X=null,W=null,H=null;
  return {mesh,loop,
    /** The skirt lies under it, also where the wind lifts it at its side faster than felt can follow. */
    hold(press){
      const net=press.net('chiton');if(!net)return;
      press.clear(net,at,across,up,_o.copy(out).negate(),[-.15,.15,-.26,.03],-.25,(x,y)=>{
        const d=clamp(-y,0,DOWN[ROWS-1]);let r=0;while(r<ROWS-1&&d>DOWN[r])r++;const f=r?(d-DOWN[r-1])/(DOWN[r]-DOWN[r-1]):d/DOWN[0],u=clamp(x/ACROSS,-1,1)+1,c=Math.min(1,Math.floor(u)),e=u-c,at_=r=>r<0?0:z[3*r+c]*(1-e)+z[3*r+c+1]*e;
        return UNDER-at_(r-1)*(1-f)-at_(r)*f-.55*Math.max(0,Math.abs(x)-.085)-.6*Math.max(0,-y-.195)-1.2*Math.max(0,y);
      });
    },
    settle(tunic){
      // The knot sits on the belt; how far out that is at rest is asked of the tunic.
      const g=tunic.geometry.attributes.position,side=new V(HANG.z,0,-HANG.x);let far=.1;for(let i=0;i<g.count;i++){_v.fromBufferAttribute(g,i);if(Math.abs(_v.y-BELT+.03)<.02&&Math.abs(_v.dot(side))<.03&&_v.dot(HANG)>far)far=_v.dot(HANG)}
      mesh.userData.at.copy(HANG).multiplyScalar(far+.004).setY(BELT);const k=mesh.userData.at;
      const near=p=>{const c=(p.x-k.x)*side.x+(p.z-k.z)*side.z,d=k.y-p.y,h=(p.x-k.x)*HANG.x+(p.z-k.z)*HANG.z;near.high=h;return Math.abs(c)>.135||d<.012||d>.245||h<-.13?-1:Math.floor((c+.135)/.0165)*64+Math.floor(d/.0195)};
      drape=new Drape(tunic,pose,near);X=new Float64Array(drape.n);W=new Float64Array(drape.n);H=new Float64Array(drape.n);fresh=true;
    },
    reset(){fresh=true},
    lie(dt,swing,near=0){
      const pel=pose.list[pose.at.Pelvis],k=mesh.userData.at,of=fresh?1:near?3:2;
      _q.copy(pel.Q).multiply(_r.copy(pel.Q0).invert());at.copy(k).sub(pel.P0).applyQuaternion(_q).add(pel.P);
      // It hangs down, whatever his hips do; but it does not leave the cloth: half of it is his.
      out.copy(HANG).applyQuaternion(_q);out.y*=.55;out.normalize();up.copy(Y).addScaledVector(out,-out.y).normalize();across.crossVectors(up,out);
      const side=clamp((swing[1]*out.z+swing[0]*out.x)*.9,-.20,.20);up.applyAxisAngle(out,-side);across.applyAxisAngle(out,-side);
      const P=drape.now(turn=(turn+1)%of,of),n=drape.n;let m=0;
      for(let i=0;i<n;i++){const x=P[3*i]-at.x,y=P[3*i+1]-at.y,w=P[3*i+2]-at.z;X[m]=x*across.x+y*across.y+w*across.z;W[m]=x*up.x+y*up.y+w*up.z;H[m++]=x*out.x+y*out.y+w*out.z}
      const from=(c,y)=>{let h=-.2;for(let i=0;i<m;i++){const a=Math.abs(X[i]-c),b=Math.abs(W[i]-y);if(a<.036&&b<.030)h=Math.max(h,H[i]-(a*a+b*b)*5)}return h+HALF+OFF};
      for(let j=0;j<3;j++){
        let y=0,h=0;
        for(let r=0;r<ROWS;r++){
          const q=3*r+j,long=DOWN[r]-(r?DOWN[r-1]:0),guess=y-long*.95;let to=from((j-1)*ACROSS*(r?1:.7),guess);
          // Felt bends softly, and no strip gets longer or shorter for it.
          to=r?clamp(to,h-.62*long,h+.80*long):clamp(to,-.004,.030);want[q]=to;z[q]=fresh?to:z[q]+(to-z[q])*(1-Math.exp(-(to>z[q]?70:9)*dt));const step=clamp(z[q]-h,-.9*long,.9*long);y-=Math.sqrt(long*long-step*step);yy[q]=y;h=z[q];
        }
      }
      // It is one felt: what is pushed out takes its neighbours along.
      for(let s=0;s<1;s++)for(let r=0;r<ROWS;r++){const a=3*r,mid=(z[a]+z[a+2])/2;z[a+1]=Math.max(z[a+1],mid-.010);z[a]=Math.max(z[a],z[a+1]-.026);z[a+2]=Math.max(z[a+2],z[a+1]-.026)}
      mesh.position.copy(at);mesh.quaternion.setFromRotationMatrix(_m.makeBasis(across,up,out));
      for(let r=0;r<ROWS;r++)for(let j=0;j<3;j++){
        const q=3*r+j,b=bones[q],a=r?q-3:-1,c=r<ROWS-1?q+3:q,ha=a<0?0:z[a],ya=a<0?0:yy[a];_u.set(0,ya-yy[c],ha-z[c]).normalize();_v.set(2*ACROSS,0,z[3*r+2]-z[3*r]).normalize();_o.crossVectors(_v,_u).normalize();_v.crossVectors(_u,_o);
        b.position.set((j-1)*ACROSS,yy[q],z[q]);b.quaternion.setFromRotationMatrix(_m.makeBasis(_v,_u,_o));
      }
      _v.set(0,-1,(z[1])/DOWN[0]).normalize();bones[CROWN].quaternion.setFromUnitVectors(_o.set(0,-1,0),_v);fresh=false;
    }};
}

/** The felt: 4 mm thick, its rim cut and worn, a dent where he takes hold of it. */
function felted(colour,hair){
  const line=[[.002,-.026],[.018,-.029],[.036,-.042],[.054,-.070],[.067,-.108],[.0755,-.146],[.0805,-.172],[.0835,-.1855],[.0835,-.1893],[.0815,-.1912],[.0785,-.1902],[.0775,-.186],[.0755,-.172],[.0705,-.146],[.0620,-.108],[.0495,-.074],[.0325,-.048],[.0160,-.036],[.002,-.033]].map(([r,y])=>new T.Vector2(r,y));
  const g=new T.LatheGeometry(new T.CatmullRomCurve3(line.map(p=>new V(p.x,p.y,0))).getPoints(66).map(p=>new T.Vector2(Math.max(0,p.x),p.y)),52),p=g.attributes.position,uv=g.attributes.uv,C=[],E=[],c=new T.Color(),base=new T.Color(colour).multiply(new T.Color(.36,.27,.205)),worn=new T.Color(colour).multiply(new T.Color(.52,.41,.32)),soiled=new T.Color(0x30251c);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),r=Math.hypot(x,z),h=clamp((-y-.03)/.15,0,1),row=i%67,inside=row>38;
    const soft=1+.045*Math.sin(3*a+y*26)+.026*Math.sin(7*a-y*38)+.05*h*Math.sin(2*a+.7),dent=.0065*Math.exp(-((x-.012)**2+(y+.062)**2)/.0009)*z/(Math.abs(z)+.014)*(z>0?1.2:.35),crease=.0040*Math.sin((x*1.1+y)*88+Math.sin(x*60))*Math.exp(-((y+.120)**2)/.0016)+.0026*Math.sin(x*70-y*120)*Math.exp(-((y+.07)**2)/.0008);
    // The rim is not straight any more: it waves, and hangs lower at one side.
    const edge=h*h*h*(.0050*Math.sin(3*a+.6)+.0028*Math.sin(5*a+2)-.007*Math.cos(a));
    p.setXYZ(i,x*1.10*soft+.012*h*Math.sin(y*14),y+edge,z*.135*soft-dent+crease*z/(Math.abs(z)+.016)*Math.min(1,r/.05)+.0020*h*Math.sin(x*48+1));
    uv.setXY(i,a*.072*2.5,y*2.5);const rim=Math.exp(-(((row-33)/4.5)**2)),grip=Math.exp(-((x-.012)**2+(y+.055)**2)/.0008);c.copy(base).lerp(worn,rim*.55).lerp(soiled,.55*grip+.25*Math.max(0,Math.sin(a*2+y*30))*h);C.push(c.r,c.g,c.b,0);E.push(0,FELT,.10+.14*rim,inside?.34:1);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(C,4));g.setAttribute('strap',new T.Float32BufferAttribute(E,4));g.computeVertexNormals();const N=g.attributes.normal;if(N.getX(20)*p.getX(20)+N.getZ(20)*p.getZ(20)<0)for(let i=0;i<N.array.length;i++)N.array[i]*=-1;for(let j=0;j<67;j++){_v.set(N.getX(j)+N.getX(52*67+j),N.getY(j)+N.getY(52*67+j),N.getZ(j)+N.getZ(52*67+j)).normalize();for(const q of [j,52*67+j])N.setXYZ(q,_v.x,_v.y,_v.z)}
  // Three levels over the same points: every one, every second, every fourth.
  const rows=67,I=[],levels=[];for(const [a,b] of [[1,1],[2,2],[4,6]]){const at=I.length;for(let i=0;i<52;i+=a)for(let j=0;j<66;j+=b){const j2=Math.min(66,j+b),k=i*rows+j,l=(i+a)*rows+j,k2=i*rows+j2,l2=(i+a)*rows+j2;I.push(k,l,k2,l2,k2,l)}levels.push([at,I.length-at])}
  // The faces look the way the normals do.
  const A=new V().fromBufferAttribute(p,I[60]),B=new V().fromBufferAttribute(p,I[61]).sub(A),D=new V().fromBufferAttribute(p,I[62]).sub(A);if(B.cross(D).dot(_v.fromBufferAttribute(N,I[60]))<0)for(let i=0;i<I.length;i+=3)[I[i+1],I[i+2]]=[I[i+2],I[i+1]];
  g.setIndex(I);g.userData.levels=levels;
  // From one bone to the next without a corner; what is above the first row hangs on the thong.
  const J=[],W=[],rest=[];for(const y of DOWN)for(const x of [-1,0,1])rest.push([x*ACROSS,-y]);
  for(let i=0;i<p.count;i++){
    const u=clamp(p.getX(i)/ACROSS,-1,1)+1,d=-p.getY(i),c=Math.min(1,Math.floor(u)),f=ease(u-c);let r=0;while(r<ROWS-2&&d>DOWN[r+1])r++;const low=d<DOWN[0],k=ease(low?(d-.022)/(DOWN[0]-.022):(d-DOWN[r])/(DOWN[r+1]-DOWN[r]));
    if(low){J.push(CROWN,c,c+1,CROWN);W.push(1-k,(1-f)*k,f*k,0)}else{J.push(3*r+c,3*r+c+1,3*r+3+c,3*r+4+c);W.push((1-f)*(1-k),f*(1-k),(1-f)*k,f*k)}
  }
  g.setAttribute('skinIndex',new T.Uint8BufferAttribute(J,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(W,4));
  const mesh=watched(new T.SkinnedMesh(noShoe(g),leather(hair,{rough:1,grain:.8,over:OVER}))),bones=[...rest,[0,0]].map((_,k)=>{const b=new T.Bone();b.name='hero-felt-'+k;mesh.add(b);return b});mesh.name='hero-pilos';mesh.frustumCulled=false;
  mesh.bind(new T.Skeleton(bones,[...rest,[0,0]].map(([x,y])=>new T.Matrix4().makeTranslation(-x,-y,0))),new T.Matrix4());return mesh;
}
/** Two thongs through the crown, over the belt and round it, tied in front. */
function capLoop(){
  const G=new Leather(new Shell(),()=>[[0,1]]),P=l=>l.map(q=>new V(...q)),c={wide:.0042,thick:.0024,colour:0x4c2c18,weights:[[0,1]],n:20,levels:2};
  for(const s of [-1,1])G.thong(P([[s*.0030,.001,-.014],[s*.0032,.0035,-.0020],[s*.0034,.000,.0060],[s*.0030,-.006,.0085],[s*.0018,-.0135,.0080],[s*.0034,-.025,.0050],[s*.0050,-.036,.0015]]),c);
  G.solid(new T.SphereGeometry(1,8,6).scale(.0056,.0046,.0042),new T.Matrix4().makeTranslation(0,-.0130,.0092),{colour:0x4c2c18,weights:[[0,1]],most:1});
  G.thong(P([[.002,-.0135,.010],[.009,-.021,.0105],[.0125,-.037,.0095]]),{...c,n:8});G.thong(P([[-.002,-.0135,.010],[-.008,-.023,.0110],[-.0095,-.042,.0098]]),{...c,n:8});
  const g=G.done();g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');return g;
}
const _v=new V(),_u=new V(),_o=new V(),_q=new T.Quaternion(),_r=new T.Quaternion(),_m=new T.Matrix4();
