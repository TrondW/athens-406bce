// Down from an edge higher than a step, and what a hard landing does to him.
//   Before it he looks down and his arms come away from him. At the edge his hips keep their height until they are past it, as over a
//   standing leg; the front foot goes out into clear air, the back one pushes off from its toes and is lifted over the corner of the stone.
//   From more than a metre his knees take it deeply, the trunk goes forward, a hand goes down to the ground, and it is half a second
//   before he walks on.
// The walker falls as before: only what is drawn is held up, and it has caught up long before the ground is there.
import {Vector3} from 'three';
import {axes} from './hero-pose.js';
import {smooth,FOOT} from './hero-gait.js';
import {go} from './hero-perform.js';
const {X,Z}=axes,V=()=>new Vector3(),HIGH=.62,G=16,_a=V(),_b=V(),_c=V(),_e=V(),_f=V(),_t=V(),SIDES=[['L',1],['R',-1]];
export class Drop{
  constructor(hero){
    this.hero=hero;this.off=null;this.sees=0;this.wide=0;this.hard=0;this.t=9;this.look=0;this.every=0;this.depth=0;
    const m=hero.motion;if(!m?.land||!hero.landed)return;
    // Up on the edge he sets no foot down where there is nothing but the ground far below: it reaches out level, and then he goes.
    const update=m.update.bind(m);m.update=(dt,s)=>{
      const y=s.grounded?s.y:this.was??s.y;if(!(this.depth>HIGH)||s.vault||y-s.y>.35||y<s.y-.02)return update(dt,s);
      const {ground}=s;return update(dt,{...s,ground:(x,z)=>{const g=ground(x,z);return y-g>HIGH-.08?y:g}});
    };
    const land=m.land.bind(m);m.land=height=>{
      land(height);const f=this.off?.from-(hero.walker.worldPos.y-hero.walker.eyeHeight),high=Math.max(height,Number.isFinite(f)?f:0);this.off=null;
      if(high<.75||hero.vault)return;
      // A slow spring that never swings over, in place of the quick one: deeper the higher it was.
      const d=smooth(high,.7,1.7);this.hard=d;this.t=0;m.bounce=62-20*d;m.squash=Math.max(m.squash,.03);m.squashSpeed=(.16+.26*d)*Math.E*Math.sqrt(m.bounce);
    };
  }
  /** Set down somewhere else: that is no fall. */
  forget(){this.off=null;this.was=undefined}
  /** How far down it goes a step or two on. */
  _ahead(w,m){
    const v=m.speed,p=w.worldPos,o=v>.25?Math.atan2(w.velocity.x,w.velocity.z):m.yaw,s=Math.sin(o),c=Math.cos(o),y=w._feetY,far=.45+.50*v,at=d=>w._groundYAt(p.x+s*d,p.z+c*d);
    if(y-at(far)<HIGH&&y-at(far*.5)<HIGH)return 0;
    // An edge, not a steep stair or a slope: it falls away between one hand's breadth and the next.
    let was=y;for(let d=.12;d<=far+.12;d+=.12){const g=at(d);if(was-g>HIGH-.08)return y-g;was=g}
    return 0;
  }
  draw(pose,dt,m){
    const h=this.hero,w=h.walker;if(!h.world||!(dt>0)||!w._groundYAt)return;const k=m.scale||1,busy=h.vault||h.swim?.on||h.horse?.ridden;this.t+=dt;
    // ---- it is seen, and looked at
    if(w._isGrounded&&!busy){if(++this.every>=(w.perch?2:5)){this.every=0;this.depth=this._ahead(w,m)}}else if(busy)this.depth=0;
    const ground=w._groundYAt(w.worldPos.x,w.worldPos.z);
    if(!w._isGrounded&&!busy&&!this.off&&!(w._velY>.3)&&this.was-w._feetY<.3&&w._feetY-ground>HIGH-.06){ // only from where he stood just now, not from the roof whose ladder he has come down since
      const s=Math.max(.05,Math.hypot(w.velocity.x,w.velocity.z)),lead=pose.P('L_Foot').z>pose.P('R_Foot').z?'L':'R';
      this.off={t:0,from:this.was,x:w.worldPos.x,z:w.worldPos.z,s:w.velocity.x/s,c:w.velocity.z/s,v:s,lead,rest:lead==='L'?'R':'L',high:w._feetY-ground,P:m.toWorld(pose.P((lead==='L'?'R':'L')+'_Foot').x,pose.P((lead==='L'?'R':'L')+'_Foot').z,{y:this.was+FOOT.ankle*k})};
    }
    if(w._isGrounded){this.was=w._feetY;if(this.off&&this.off.t>.05)this.off=null}
    if(busy)this.off=null;
    const o=this.off,falls=!w._isGrounded&&!busy&&w._feetY-ground>.35;
    const down=(o||this.depth>HIGH)&&!busy?1:0;this.look+=(down-this.look)*(1-Math.exp(-(down?9:5)*dt));
    this.wide+=((falls?1:this.depth>HIGH?.35:0)-this.wide)*(1-Math.exp(-(falls?13:7)*dt));
    if(this.look>.01){const n=.42*this.look*(m.gesture?.3:1);pose.bend('Neck',X,n*.45);pose.bend('Head',X,n*.55)}
    if(o){
      o.t+=dt;const p=w.worldPos;
      // As he drops past the edge the walls push the walker clear of the stone, a hand's breadth in one picture: that is drawn over a quarter of a second.
      if(o.px!==undefined){const x=p.x-o.px-w.velocity.x*dt,z=p.z-o.pz-w.velocity.z*dt;if(Math.hypot(x,z)>.03){o.ox-=x;o.oz-=z}}else o.ox=o.oz=0;
      o.px=p.x;o.pz=p.z;{const d=Math.exp(-9*dt);o.ox*=d;o.oz*=d;const c=Math.cos(m.yaw),n=Math.sin(m.yaw);if(Math.abs(o.ox)+Math.abs(o.oz)>1e-3)pose.move('Pelvis',_a.copy(pose.P('Pelvis')).add(_b.set((o.ox*c-o.oz*n)/k,0,(o.ox*n+o.oz*c)/k)))}
      const past=((p.x-o.x)*o.s+(p.z-o.z)*o.c)/k,all=Math.sqrt(2*Math.max(.2,o.high)/G);
      // The hips: over the standing leg until they are clear of the edge, then down after the walker.
      const clear=Math.min(.20,.24/Math.max(.6,o.v),.42*all),fell=Math.max(0,o.from-w._feetY),give=.05*smooth(o.t,0,clear);
      const lift=o.t<clear?Math.max(0,fell-give):Math.max(0,(o.held??=Math.max(0,fell-give))*(1-smooth(o.t,clear,clear+.62*(all-clear)))+0);
      if(lift>1e-3)pose.move('Pelvis',_a.copy(pose.P('Pelvis')).add(_b.set(0,Math.min(lift,fell)/k,0)));
      const edge=(o.from-w._feetY)/k; // the top of the stone, as high as it is above the ground he is counted on now
      // The front foot: ahead of him and down.
      {const n=o.lead,H=pose.P(n+'_Thigh'),on=go(o.t,0,.13);_a.set(H.x*1.15,H.y-.74-.05*smooth(o.t,.1,.4),H.z+.27-.10*smooth(o.t,.16,all));
        // Not into the stone: it is past the edge before it goes down.
        const ze=-past+.06+.13;if(_a.z<ze&&o.t<clear)_a.z=ze;_b.copy(pose.P(n+'_Foot')).lerp(_a,on);if(_b.z<ze+.02)_b.y=Math.max(_b.y,edge+.14);
        this._soft(o,n,H,_b,dt);this._leg(pose,n,_b);pose.bend(n+'_Foot',X,.30*on)}
      // The back foot: on its toes until the leg is stretched, then up over the corner and after him.
      {const n=o.rest,H=pose.P(n+'_Thigh'),was=m.toLocal(o.P,_c),toes=go(o.t,.0,clear*.9),free=go(o.t,clear*.55,clear*.55+.20);was.y+=.10*toes;was.z+=.05*toes;
        _a.set(H.x*1.1,H.y-.66,H.z-.16+.14*smooth(o.t,clear+.08,all));_b.copy(was).lerp(_a,free);_b.y+=.16*Math.sin(Math.PI*free);
        const ze=-past+.06;if(_b.z<ze+.12)_b.y=Math.max(_b.y,edge+.09+.10*toes);
        for(let i=0;i<2;i++){
          this._leg(pose,n,_b);if(!i)pose.bend(n+'_Foot',X,.55*toes*(1-.5*free));
          const T=pose.P(n+'_Toe0'),in_=edge+.035-T.y;if(T.z<ze+.05&&in_>0)_b.y+=in_;else break;
        }
        if(this._soft(o,n,pose.P(n+'_Thigh'),_b,dt))this._leg(pose,n,_b);}
    }
    // ---- arms out
    if(this.wide>.01&&!h.held&&!m.gesture)for(const [n,s] of SIDES){
      const u=this.wide*(1-go(m.jolt?.leap?.u??0,0,1)),S=pose.P(n+'_UpperArm'),far=(o?.lead??'L')===n?-.10:.16;_a.set(S.x+s*.36,S.y-.17+.10*u,S.z+far);
      _b.copy(pose.hold(n)).lerp(_a,u*.92);pose.reach(n,_b,{elbow:_e.set(s*.3,-.75,-.5),fingers:_f.set(s*.72,-.30,.45),thumb:_t.set(0,.35,.9),turn:u});
    }
    // ---- hard ground
    if(this.t<.75){
      if(this.t<.42*this.hard+.08)h.room=Math.min(h.room??9,m.speed>2.6?1.5:.05+.5*(1-this.hard));
      const u=this.hard*go(this.t,.02,.17)*(1-go(this.t,.30,.66));
      if(u>.02&&!h.held&&!m.gesture){
        const s=-1,S=pose.P('R_UpperArm');_a.set(S.x-.05,.16,S.z+.24);_b.copy(_a).sub(S);const l=_b.length();if(l>.55)_a.copy(S).addScaledVector(_b,.55/l);
        _b.copy(pose.hold('R')).lerp(_a,u);pose.reach('R',_b,{elbow:_e.set(s*.8,-.2,-.5),fingers:_f.set(.15,-.75,.62),thumb:_t.set(.95,.1,.05),turn:u});
        pose.bend('L_UpperArm',Z,.45*u);pose.bend('L_UpperArm',X,.35*u);
      }
    }
  }
/** Seen from the hip a foot goes no faster than a leg can swing, whatever the edge asks of it from one picture to the next. */
  _soft(o,n,H,P,dt){
    const l=(o.at??={})[n];if(!l){o.at[n]=V().copy(P).sub(H);return false}
    _t.copy(P).sub(H).sub(l);const d=_t.length(),most=7*dt;if(d>most)_t.multiplyScalar(most/d);l.add(_t);P.copy(H).add(l);return d>most;
  }
    _leg(pose,n,goal){
    const H=pose.P(n+'_Thigh');_a.copy(goal).sub(H);const l=_a.length(),most=.845;if(l>most)goal.copy(H).addScaledVector(_a,most/l);
    pose.limb(n+'_Thigh',n+'_Calf',n+'_Foot',goal.clone(),_e.set(n==='L'?.10:-.10,.25,1).clone());
  }
}
