// The skirt of the chiton. Sixteen strings of points hang from the waist, held
// to their neighbours, pushed out by the thighs and slowed by the air. The
// recorded folds are carried along by them.
import {Bone,Matrix4,Quaternion,Vector3} from 'three';

const H=[],Q3=new Quaternion(),smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const K=16,ROWS=[.97,.885,.80,.712],TAU=Math.PI*2,clamp=(x,a,b)=>x<a?a:x>b?b:x;
export class Skirt{
  constructor(pose,points,{hem}){
    this.pose=pose;this.rows=[...ROWS,hem];const R=this.R=this.rows.length;this.n=K*R;
    // Where the cloth itself lies, by angle and height.
    const sum=Array.from({length:this.n},()=>[0,0,0]);
    for(let i=0;i<points.length;i+=3){
      const x=points[i],y=points[i+1],z=points[i+2];if(y>1.02||Math.abs(x)>.34)continue;
      const a=((Math.atan2(x,z)/TAU)%1+1)%1*K;let j=0;while(j<R-1&&y<(this.rows[j]+this.rows[j+1])/2)j++;
      for(const k of [Math.floor(a),Math.floor(a)+1]){const w=Math.max(0,1-Math.abs(a-k))*Math.max(.02,1-Math.abs(y-this.rows[j])/.05),s=sum[j*K+k%K];s[0]+=w*Math.hypot(x,z);s[1]+=w}
    }
    this.radius=sum.map(s=>s[1]?s[0]/s[1]:.18);
    this.rest=sum.map((s,i)=>{const a=(i%K)/K*TAU,r=this.radius[i];return new Vector3(Math.sin(a)*r,this.rows[Math.floor(i/K)],Math.cos(a)*r)});
    this.P=this.rest.map(p=>p.clone());this.O=this.rest.map(p=>p.clone());this.G=this.rest.map(()=>new Vector3());this.L=this.rest.map(p=>p.clone());
    this.down=this.rest.map((p,i)=>i<K?0:p.distanceTo(this.rest[i-K]));this.across=this.rest.map((p,i)=>p.distanceTo(this.rest[this.next(i)]));
    this.fresh=true;this.N=Array.from({length:this.n},()=>new Vector3());
  }
  next(i){return i%K===K-1?i-K+1:i+1}
  reset(){this.fresh=true}
  frame(P,i,out){
    // y runs up the string, z outwards.
    const up=i<K?ax.copy(P[i]).sub(P[i+K]):ax.copy(P[i-K]).sub(P[i]);
    if(i>=K&&i<this.n-K)up.normalize().add(bx.copy(P[i]).sub(P[i+K]).normalize());
    up.normalize();const prev=i%K?i-1:i+K-1,t=bx.copy(P[this.next(i)]).sub(P[prev]).normalize(),z=cx.crossVectors(t,up).normalize();t.crossVectors(up,z);
    return out.makeBasis(t,up,z).setPosition(P[i]);
  }
  bones(root){
    this.root=root;
    return this.rest.map((p,i)=>{const bone=new Bone();bone.name='skirt'+i;root.add(bone);const m=this.frame(this.rest,i,new Matrix4());m.decompose(bone.position,bone.quaternion,bone.scale);return {bone,inverse:m.clone().invert()}});
  }
  weights(points,joints,weights,base){
    const full=weights instanceof Uint16Array?65535:255,n=points.length/3,J=new Uint16Array(4*n),W=new Uint8Array(4*n),R=this.R;
    for(let i=0;i<n;i++){
      const x=points[3*i],y=points[3*i+1],z=points[3*i+2];
      const own=[0,1,2,3].map(k=>[joints[4*i+k],weights[4*i+k]/full]).sort((a,b)=>b[1]-a[1]);
      let list=own;
      if(y<1.045&&Math.abs(x)<.34){
        const a=((Math.atan2(x,z)/TAU)%1+1)%1*K,k=Math.floor(a)%K,f=a-Math.floor(a),k1=(k+1)%K;
        if(y>=this.rows[0]){const t=clamp((1.045-y)/(1.045-this.rows[0]),0,1),s=t*t*(3-2*t),o=own.slice(0,2),m=o[0][1]+o[1][1]||1;list=[...o.map(([b,w])=>[b,w/m*(1-s)]),[base+k,(1-f)*s],[base+k1,f*s]]}
        else{let j=0;while(j<R-2&&y<this.rows[j+1])j++;const t=clamp((this.rows[j]-y)/(this.rows[j]-this.rows[j+1]),0,1),p=base+j*K;list=[[p+k,(1-f)*(1-t)],[p+k1,f*(1-t)],[p+K+k,(1-f)*t],[p+K+k1,f*t]]}
      }
      let left=255;list.forEach(([b,w],k)=>{J[4*i+k]=b;const v=k===3?left:Math.min(left,Math.round(w*255));W[4*i+k]=v;left-=v});
      if(left>0)W[4*i]+=left;
    }
    return {joints:J,weights:W};
  }
  step(dt,m){
    const {pose,rest,P,O,G}=this,pel=pose.list[pose.at.Pelvis],s=m.scale;
    Q.copy(pel.Q).multiply(Q2.copy(pel.Q0).invert());
    const world=(v,out)=>{m.toWorld(v.x,v.z,out);out.y=m.y+v.y*s;return out};
    // Cloth in front of a thigh that comes up lies on it and goes with it; the
    // cloth behind stays where it hangs. Between the legs it goes half way.
    const lift=this.lift??=new Float32Array(this.n);
    for(let i=0;i<this.n;i++){lift[i]=0;(H[i]??=new Vector3()).copy(rest[i]).sub(pel.P0).applyQuaternion(Q).add(pel.P);const a=i%K/K*TAU;this.N[i].set(Math.sin(a),0,Math.cos(a)).applyQuaternion(Q)}
    for(const side of ['L','R']){
      const hip=pose.list[pose.at[side+'_Thigh']],knee=pose.list[pose.at[side+'_Calf']],sign=Math.sign(hip.P0.x);
      Q3.copy(hip.Q).multiply(Q2.copy(hip.Q0).invert());
      // Which way the knee went, seen from the pelvis.
      dx.copy(knee.P).sub(hip.P).applyQuaternion(Q2.copy(Q).invert()).sub(ex.copy(knee.P0).sub(hip.P0));
      const far=Math.hypot(dx.x,dx.z)/ex.length();if(far<.01)continue;const ux=dx.x/(far*ex.length()),uz=dx.z/(far*ex.length()),on=smooth(far,.0,.12);
      for(let i=K;i<this.n;i++){
        const a=i%K/K*TAU,mine=smooth(sign*rest[i].x,-.09,.07),w=mine*on*smooth(Math.sin(a)*ux+Math.cos(a)*uz,-.35,.45)*[0,.6,.92,1,1][Math.floor(i/K)];if(w<.001)continue;
        ex.copy(rest[i]).sub(hip.P0).applyQuaternion(Q3).add(hip.P);fx.copy(rest[i]).sub(pel.P0).applyQuaternion(Q).add(pel.P);
        H[i].addScaledVector(ex.sub(fx),w);
        fx.set(Math.sin(a),0,Math.cos(a));this.N[i].addScaledVector(ex.copy(fx).applyQuaternion(Q3).sub(fx.applyQuaternion(Q)),w);lift[i]=Math.max(lift[i],w*Math.min(1,far*1.6));
      }
    }
    for(let i=0;i<this.n;i++)world(H[i],G[i]);
    if(!this.fresh&&G[0].distanceToSquared(this.last)>9)this.fresh=true;
    (this.last??=new Vector3()).copy(G[0]);
    const cy=Math.cos(m.yaw),sy=Math.sin(m.yaw);
    for(const v of this.N){const x=v.x;v.x=x*cy+v.z*sy;v.z=v.z*cy-x*sy;v.normalize()}
    const legs=[];
    for(const side of ['L','R']){
      const h=world(pose.P(side+'_Thigh'),new Vector3()),k=world(pose.P(side+'_Calf'),new Vector3()),a=world(pose.P(side+'_Foot'),new Vector3());
      legs.push([h,k,.124*s,.080*s,true],[k,a,.066*s,.050*s,false]);
    }
    if(this.fresh){for(let i=0;i<this.n;i++){P[i].copy(G[i]);O[i].copy(G[i])}this.from=G.map(g=>g.clone());this.legs=legs;this.fresh=false}
    const n=Math.max(1,Math.min(8,Math.round(dt*120))),h=dt/n;
    if(dt>0){
      // Gravity is in the recorded shape already. Only its turn with the hips is new.
      bx.set(0,9.8,0).applyQuaternion(Q);const c=Math.cos(m.yaw),q=Math.sin(m.yaw),gx=bx.x*c+bx.z*q,gy=bx.y-9.8,gz=bx.z*c-bx.x*q;
      const vx=(G[0].x-this.from[0].x)/dt,vy=(G[0].y-this.from[0].y)/dt,vz=(G[0].z-this.from[0].z)/dt;
      for(let u=1;u<=n;u++){
        const t=u/n,L=legs.map((l,i)=>{const o=this.legs[i];return [ax.copy(o[0]).lerp(l[0],t).clone(),bx.copy(o[1]).lerp(l[1],t).clone(),l[2],l[3],l[4]]});
        for(let i=0;i<this.n;i++){
          const p=P[i],o=O[i],g=cx.copy(this.from[i]).lerp(G[i],t);
          if(i<K){o.copy(p);p.copy(g);continue}
          const j=Math.floor(i/K),damp=Math.exp(-7*h),X=p.x,Y=p.y,Z=p.z,drag=1.5*h*h*j/4;
          p.x+=vx*h+((p.x-o.x)-vx*h)*damp-vx*drag;p.y+=vy*h+((p.y-o.y)-vy*h)*damp-vy*drag;p.z+=vz*h+((p.z-o.z)-vz*h)*damp-vz*drag;
          p.x+=gx*h*h;p.y+=gy*h*h;p.z+=gz*h*h;
          const pull=1-Math.exp(-(26-5.2*j+90*lift[i])*h);p.lerp(g,pull);
          o.set(X,Y,Z);
        }
        for(let pass=0;pass<3;pass++){
          for(let i=K;i<this.n;i++){
            const a=P[i-K],p=P[i],want=this.down[i]*s,d=p.distanceTo(a)||1e-6;
            if(d>want*1.02||d<want*.82){const k=(d-want*(d>want?1.02:.82))/d,w=i-K<K?1:.6;ax.copy(p).sub(a).multiplyScalar(k);p.addScaledVector(ax,-w);if(w<1)a.addScaledVector(ax,.4)}
          }
          for(let i=K;i<this.n;i++){
            const b=P[this.next(i)],p=P[i],want=this.across[i]*s,d=p.distanceTo(b)||1e-6,most=1.22+.4*lift[i],k=(d>want*most?d-want*most:d<want*.6?d-want*.6:0)/d*.5;
            if(k){ax.copy(b).sub(p).multiplyScalar(k);p.add(ax);b.sub(ax)}
          }
          for(let i=K;i<this.n;i++)for(const l of L)l[4]?around(P[i],l,this.N[i]):out(P[i],l);
        }
      }
    }
    for(let i=0;i<this.n;i++)this.from[i].copy(G[i]);this.legs=legs;
    for(let i=0;i<this.n;i++)m.toLocal(P[i],this.L[i]);
  }
  write(frames){for(let i=0;i<this.n;i++){this.frame(this.L,i,M).decompose(frames[i].bone.position,frames[i].bone.quaternion,D)}}
}
// The cloth goes round the thigh and never through it. n points out of the
// skirt at this string; the point is kept on that side of the bone, so a knee
// that comes up fast lifts the cloth instead of slipping past it.
function around(p,[a,b,r0,r1],n){
  dx.copy(b).sub(a);const len=dx.length();dx.divideScalar(len);
  const s=ex.copy(p).sub(a).dot(dx),t=clamp(s/len,0,1),r=r0+(r1-r0)*t;if(s>len+r||s<-r)return;
  ex.addScaledVector(dx,-s);fx.copy(n).addScaledVector(dx,-n.dot(dx));const l=fx.length();
  if(l<.12)return;fx.divideScalar(l);
  const h=ex.dot(fx),side=ex.lengthSq()-h*h,over=s>len?s-len:0,R=r*r-over*over-side;if(R<=0)return;
  const need=Math.sqrt(R);if(h<need)p.addScaledVector(fx,Math.min(need-h,.05));
}
function out(p,[a,b,r0,r1]){
  dx.copy(b).sub(a);const t=clamp(ex.copy(p).sub(a).dot(dx)/dx.lengthSq(),0,1),r=r0+(r1-r0)*t;ex.copy(a).addScaledVector(dx,t);dx.copy(p).sub(ex);const d=dx.length();
  if(d<r&&d>1e-5)p.addScaledVector(dx,(r-d)/d);
}
const ax=new Vector3(),bx=new Vector3(),cx=new Vector3(),dx=new Vector3(),ex=new Vector3(),fx=new Vector3(),D=new Vector3(),M=new Matrix4(),Q=new Quaternion(),Q2=new Quaternion();
