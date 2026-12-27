// The named people of the story: who they are, how they hold themselves, and
// the small life in a face. They stand in the crowd's own list, so a named
// person costs no more than a neighbour until the lens comes close.
//
// The interface is the one in the game contract: place, remove, look, clip,
// walk, follow, head, say. Movement began as src/game/story-cast.js.
// Every person but Sokrates is invented. Sources for dress and trade stand
// beside each entry; ages and characters follow the story.
import {beside} from '../game/beside.js';
import {Color,Group} from 'three';
import {makeLook} from './folk-wardrobe.js';
import {lykosLook} from './lykos.js';
import {GAIT,go,halt,slowing,mannerOf,gaitOfFace,change} from './folk-gait.js';
import {Swimmer,PACE} from './swimming.js';
import {AFLOAT} from './folk-clips.js';

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const NEAR=125,FAR=150,TAU=Math.PI*2;

// who: as in folk-wardrobe.js. Each has a face of their own in the table of heads
// (NAMED in pipeline/build_kin.py says what it is after). comb, chin, cloth: hair,
// beard and what covers the head, by the names in folk-wardrobe.js. broad: build.
// upright: radians the back leans; less than nothing is very straight.
// rest: the face when nothing happens [worry, knit, smile, lids].
// soil: [r,g,b, where + how much], where 1 is forearms and 2 all over.
export const CAST={
  // Nine years old and thin, in a boy's short undyed tunic, barefoot.
  mikon:{who:{seed:19,sex:'men',age:'child',dress:'tunic',cloth:0x8b9196,border:0x5f676d,pattern:16,shod:false,hair:0x4a2f1a,skin:[.440,.236,.150],tall:.70},
    broad:.90,comb:'bowl',rest:[.60,-.40,.34,0],lively:1.7,soil:[.30,.22,.14,2.22]},
  // She has waited at the ship sheds all night, wrapped in a dark mantle.
  'zea-woman':{who:{seed:143,sex:'women',age:'adult',cloth:0x4a3b33,border:0x46352a,pattern:0,hair:0x2a1c14,skin:[.485,.278,.190],tall:.955},
    broad:.92,cloth:{kind:'mantle',colour:0x4a372a},grey:.22,upright:.07,rest:[.60,-.10,.02,.12],lively:.6},
  // Clerk of the dockyard overseers. A writing board and a paunch.
  clerk:{who:{seed:512,sex:'men',age:'adult',dress:'himation',cloth:0xd9cfb4,border:0x2f425f,pattern:2,shod:true,hair:0x33241a,skin:[.480,.272,.183],tall:.95},
    broad:1.17,comb:'receding',chin:'short',grey:.28,upright:.05,rest:[.42,-.35,.12,.12],lively:.7},
  // A potter's widow with her sleeves pinned back and slip dried to the
  // elbow. The kerchief is that of working women on vases (sakkos, mitra).
  myrto:{who:{seed:376,sex:'women',age:'adult',cloth:0x9a5b3c,border:0xd8c69c,pattern:1,hair:0x3a2416,skin:[.520,.300,.205],tall:.975},
    broad:1.03,cloth:{kind:'kerchief',colour:0xd0bd94},rest:[.45,-.30,.20,.02],lively:.9,soil:[.50,.27,.15,1.85]},
  // Father of a cavalryman, one of the hippeis; very straight, in fine white wool.
  pamphilos:{who:{seed:808,sex:'men',age:'elder',dress:'himation',cloth:0xf0eadb,border:0x5b2333,pattern:3,shod:true,hair:0x4f463c,skin:[.470,.262,.172],tall:1.03},
    broad:.93,comb:'waves',chin:'long',grey:.86,upright:-.05,rest:[.32,-.15,.08,.11],lively:.5},
  // Ribbon-seller. Short, wide, quick, in a yellow sakkos.
  philinna:{who:{seed:91,sex:'women',age:'adult',cloth:0x47627a,border:0xc99a3e,pattern:3,hair:0x4a2c18,skin:[.545,.318,.222],tall:.90},
    broad:1.13,cloth:{kind:'bag',colour:0xc9922e},grey:.15,rest:[.50,-.45,.55,0],lively:1.5},
  // Stone-worker and owner of slaves; the Erechtheion accounts name men of
  // his kind (IG I3 476). Heavy, with a big beard.
  simias:{who:{seed:455,sex:'men',age:'adult',dress:'himation',cloth:0x642d35,border:0x2e1a1d,pattern:0,shod:true,hair:0x2a1c13,skin:[.385,.200,.124],tall:.985},
    broad:1.20,comb:'curls',chin:'full',grey:.35,upright:.04,rest:[.30,-.12,.08,.10],lively:.6,soil:[.62,.58,.50,2.18]},
  // Mason, thirty, in the exomis that leaves the right shoulder free.
  kerdon:{who:{seed:567,sex:'men',age:'adult',dress:'tunic',cloth:0xe3dccb,border:0x6b2620,pattern:0,bare:true,shod:false,hair:0x3b2718,skin:[.420,.222,.140],tall:.985},
    broad:1.0,comb:'locks',chin:'short',rest:[.34,-.25,.22,.03],lively:1,soil:[.66,.62,.54,2.30]},
};

// Tools a movement carries. A person who owns them takes them up for it.
const WORK={chisel:['mallet','chisel'],write:['tablet','stylus'],lean:['staff'],standStaff:['staff'],guard:['spear'],wheel:['wheel']},TOOLS=new Set(Object.values(WORK).flat());
/** How each of them stands when nothing else is asked: 'idle' means this. */
const STANDS={mikon:'behind','zea-woman':'clasp',clerk:'standR',myrto:'hip',pamphilos:'lean',philinna:'hip',simias:'clasp',kerdon:'folded'};
/** Who can swim. A boy of the harbour can (life/days/deck.js: they dive for coins off the mole); the others wait where it gets deep. */
const SWIMS=new Set(['mikon']);
/** And how each walks: the dials of folk-gait.js. */
const WALKS={mikon:{weight:-.35,stride:.97,swing:1.10,lean:.015,loose:.45},'zea-woman':{weight:.35,stride:.92,swing:.70,lean:.02},clerk:{weight:.55,stride:.90,swing:.85,lean:-.035,loose:.20,wide:.020},
  myrto:{weight:.15,stride:1.03,swing:1.15,lean:.015,loose:.15},pamphilos:{weight:-.10,stride:1.08,swing:.80,lean:-.030,loose:-.45},philinna:{weight:-.10,stride:.88,swing:1.25,lean:.010,loose:.55,wide:.008},
  simias:{weight:.60,stride:1.04,swing:.80,lean:-.010,loose:.10,wide:.018},kerdon:{weight:.20,stride:1.06,swing:1.12,loose:.30}};
const OWNS={clerk:['tablet','stylus'],kerdon:['mallet','chisel'],pamphilos:['staff'],myrto:['wheel'],philinna:['ribbons']};

export class Cast{
  constructor({town=()=>globalThis.__FOLK,ground=()=>0,sea=()=>-1e9,player=()=>({x:1e9,y:0,z:1e9}),facing=()=>0,free=()=>true,warm=null}={}){
    Object.assign(this,{town,ground,sea,player,facing,free,warm});this.people=new Map();this.extras=new Set();this.faces=new Map();this.t=0;
    this.played=null; // the one of them whom the hero plays himself (game/hero-scene.js): he is here for everybody, and not drawn
  }
  get folk(){return this.town()?.folk}
  get life(){return this.town()?.life}
  /** The faces come with the townspeople; only the tools' programs are linked ahead of a scene. */
  prepare(ids=Object.keys(CAST)){return Promise.all(ids.map(id=>this._face(id)))}
  _face(id){
    const folk=this.folk;if(!CAST[id]||!folk)return null;
    if(!this.faces.has(id)){
      const sex=CAST[id].who.sex,things=(OWNS[id]??[]).map(n=>folk.thing(n,sex)).filter(Boolean);
      this.faces.set(id,Promise.resolve(this.warm?.(things.flatMap(p=>p.levels??[]).filter(Boolean))));
    }
    return this.faces.get(id);
  }
  _look(id,who){
    const folk=this.folk,c=CAST[id];
    if(id==='lykos')return lykosLook(folk); // the hero himself, whatever the scene says of him
    if(!c)return makeLook(folk,{seed:7,...who});
    const own=folk.kin.index[id],look=makeLook(folk,{...c.who,cap:!!c.cloth,veiled:c.cloth?.kind,comb:c.comb,chin:c.chin??null,kin:own===undefined?undefined:[own,own,0]});
    look.broad=c.broad;look.stoop=c.upright??0;look.soil=[...(c.soil??[0,0,0,0])];if(c.cloth)look.row.splice(4,3,...new Color(c.cloth.colour).toArray());look.row[11]=c.grey??0;
    look.skull=look.age==='child'?1.20:1;
    return look;
  }
  // who: see folk-wardrobe.js, for people without an entry above.
  // ghost: drawn, but nobody bumps into them.
  place(id,{x,z,y=null,yaw=0,clip='idle',who={},things=[],ghost=false}){
    const old=this.people.get(id);
    if(old){Object.assign(old,{x,z,yaw,fixedY:y});if(old.p)Object.assign(old.p,{x,z,y:y??this.ground(x,z),yaw});this.clip(id,clip);return old}
    const s={id,x,z,yaw,fixedY:y,want:clip,who,things,ghost,p:null,path:null,watch:null};
    this.people.set(id,s);this._face(id);return s;
  }
  has(id){return this.people.has(id)}
  remove(id){const s=this.people.get(id);if(!s)return;this._drop(s);this.people.delete(id)}
  clear(){for(const id of [...this.people.keys()])this.remove(id)}
  // point: {x,y,z}, 'player', another id, or null.
  look(id,point){const s=this.people.get(id);if(s)s.watch=point}
  clip(id,name){
    const s=this.people.get(id);if(!s||s.want===name)return;s.want=name;s.since=this.t;if(name!=='talk')s.line=null;
    if(s.p)this._act(s.p,name);
  }
  // A gift belongs to the cast member after the giver opens his hand.
  // Share the prop geometry, never the giver's mesh or its visibility.
  receive(id,what,piece,offset=0,itemId=null){
    const s=this.people.get(id),p=s?.p;
    if(!p?.giftPalm||s.gift||s.want!=='hold'||!this.folk?.group)return false;
    const pivot=new Group(),item=piece.clone();
    pivot.name='gift-'+what;pivot.rotation.y=p.yaw;
    piece.getWorldQuaternion(item.quaternion);
    item.quaternion.premultiply(pivot.quaternion.clone().invert());
    piece.getWorldScale(item.scale);
    item.position.set(0,0,-offset*item.scale.z).applyQuaternion(item.quaternion);
    item.visible=true;pivot.add(item);
    pivot.position.copy(p.giftPalm);
    this.folk.group.add(pivot);
    const key=itemId??what;
    s.gift=p.gift={pivot,what,key,at:this.t,draw:0};
    (s.received??=new Map()).set(key,(s.received.get(key)??0)+1);
    return true;
  }
  putAway(id){const s=this.people.get(id);if(s)this._putAway(s)}
  _putAway(s){
    if(!s.gift)return;
    s.gift.pivot.removeFromParent();
    if(s.p){s.p.gift=null;s.p.giftPalm=null}
    s.gift=null;
  }
  /** Let the mouth speak a line. Without seconds, at a natural pace. */
  say(id,text,seconds=null){const s=this.people.get(id);if(s)s.line={text:text.toLowerCase().replace(/[^a-z ,.;?!-]/g,''),t:0,pace:seconds?text.length/seconds:15.5}}
  hush(id){const s=this.people.get(id);if(s)s.line=null}
  /** A passing feeling: {worry,knit,smile,lids}, each about 0 to 1. null: as usual. */
  feel(id,mood){const s=this.people.get(id);if(!s)return;s.mood=mood;if(s.p)change(s.p,this._manner(s,s.p.look))}
  /** His own way of walking, with what his face says and what he carries. */
  _manner(s,look){
    let seed=0;for(const c of s.id)seed=(seed*31+c.charCodeAt(0))%997;const [worry,knit,smile,lids]=CAST[s.id]?.rest??[],held=[...s.things,...(OWNS[s.id]??[]).filter(n=>!TOOLS.has(n))].find(n=>/^(head|hand)-/.test(n));
    return mannerOf(look,{seed,dials:WALKS[s.id],mood:gaitOfFace(s.mood??{worry,knit,smile,lids}),load:held?held.slice(0,4):null});
  }
  walk(id,points,{pace=1.15,then}={}){const s=this.people.get(id);if(s){s.path={points:points.slice(),pace,then}}}
  /** Go where the player goes: beside him where there is room, else a few steps behind in his footsteps. */
  follow(id,gap=2.4){const s=this.people.get(id);if(s&&!s.follow){s.follow={gap,trail:[],side:0,vx:0,vz:0,look:0,shut:0};s.path=null}}
  stay(id){const s=this.people.get(id);if(s?.follow){s.follow=null;s.path=null;if(s.p){s.x=s.p.x;s.z=s.p.z;s.end='idle';if(!(s.p.speed>0)){s.p.rate=1;this._act(s.p,'idle')}}}}
  _others(s){return [...this.people.values()].filter(o=>o!==s&&(o.p||o.follow)).map(o=>({x:o.p?.x??o.x,z:o.p?.z??o.z}))}
  /** Between the lens and his back? The lens hangs some three metres behind him. */
  _inLens(x,z,eye){
    const yaw=this.facing?.()??0,a=x-eye.x,b=z-eye.z,on=a*Math.sin(yaw)+b*Math.cos(yaw);
    return on>.15&&on<4.5&&Math.abs(a*Math.cos(yaw)-b*Math.sin(yaw))<.45+.12*on;
  }
  _clear(ax,az,bx,bz){
    const d=Math.hypot(bx-ax,bz-az);if(!this.free(bx,bz,.26))return false;
    for(let k=.4;k<d;k+=.4)if(!this.free(ax+(bx-ax)*k/d,az+(bz-az)*k/d,.18))return false;
    return true;
  }
  _follow(s,p,dt,eye){
    const f=s.follow,t=f.trail,last=t.at(-1);
    if(!last||Math.hypot(last[0]-eye.x,last[1]-eye.z)>.45)t.push([eye.x,eye.z]);
    const d=Math.hypot(p.x-eye.x,p.z-eye.z);
    // A step of his that lies behind the companion already is not walked back to.
    while(t.length>1&&(Math.hypot(t[0][0]-p.x,t[0][1]-p.z)<.5||(t[0][0]-p.x)*(t[1][0]-t[0][0])+(t[0][1]-p.z)*(t[1][1]-t[0][1])<0))t.shift();
    // Which way the player goes, without the shaking of single frames.
    const ease=1-Math.exp(-7*dt);
    if(f.x!==undefined&&dt>0){f.vx+=((eye.x-f.x)/dt-f.vx)*ease;f.vz+=((eye.z-f.z)/dt-f.vz)*ease}
    f.x=eye.x;f.z=eye.z;const speed=Math.hypot(f.vx,f.vz);
    if(speed>.45){
      const h=f.vx/speed,k=f.vz/speed,place=side=>[eye.x+k*side*1.2+h*.3,eye.z-h*side*1.2+k*.3];
      f.spot=null;
      if((f.look-=dt)<0){
        // Now and then: is there still room on his side, or on the other?
        f.look=.28;const near=f.side||(((p.x-eye.x)*k-(p.z-eye.z)*h)<0?-1:1);let side=0;const ahead=Math.max(1.4,.9*speed);
        if(d<5)for(const o of [near,-near]){
          const [x,z]=place(o);
          if(!this._inLens(x,z,eye)&&!this._others(s).some(q=>Math.hypot(q.x-x,q.z-z)<.7)&&this._clear(eye.x,eye.z,x,z)&&this._clear(p.x,p.z,x,z)&&this._clear(x,z,x+h*ahead,z+k*ahead)){side=o;break}
        }
        f.side=side;
      }
      if(f.side){
        const [x,z]=place(f.side),behind=(x-p.x)*h+(z-p.z)*k,on=Math.max(1.1,.75*speed);
        s.path={points:[[x+h*on,z+k*on]],pace:clamp(speed+1.25*behind,Math.min(.55,speed),7.2)};t.length=0;t.push([eye.x,eye.z]);return;
      }
    }else{
      // He stands. So does the companion, unless he hides him from the lens.
      f.shut=d<4.5&&this._inLens(p.x,p.z,eye)?f.shut+dt:0;
      if(!f.spot&&(f.side||f.shut>.35)){
        const [x,z]=beside({x:eye.x,z:eye.z,yaw:this.facing?.()??0,free:this.free,taken:this._others(s),gap:1.35})??[];
        // Where he is will do if it is near and out of the way.
        f.spot=x===undefined||f.shut<=.35&&d<2.1&&!this._inLens(p.x,p.z,eye)||!this._clear(p.x,p.z,x,z)?[p.x,p.z]:[x,z];f.side=0;f.shut=0;
      }
      if(f.spot&&f.shut>1.2)f.spot=null;
      if(f.spot&&d<4.5){
        const [x,z]=f.spot,e=Math.hypot(x-p.x,z-p.z);
        if(e>(s.path?.18:.5))s.path={points:[[x,z]],pace:clamp(.5+.9*e,.55,2.4)};else if(s.path){s.path=null;s.end='idle'}
        if(!s.path)s.watch='player';return;
      }
    }
    if(d>f.gap&&t.length){if(s.path?.points!==t)s.path={points:t};s.path.pace=Math.min(7.2,Math.max(speed,.9)+(d-f.gap)*1.5)}
    else if(s.path){s.path=null;s.end='idle'} // he comes to a stand by himself, see _halt
    if(!s.path)s.watch='player';
  }
  /** The player was carried somewhere else: whoever follows him is set down beside him. */
  _bring(s,eye){
    const [x,z]=beside({x:eye.x,z:eye.z,yaw:this.facing?.()??0,free:this.free,taken:this._others(s)})??[eye.x,eye.z],yaw=Math.atan2(eye.x-x,eye.z-z);
    Object.assign(s,{x,z,yaw,fixedY:null,path:null,turnTo:null});Object.assign(s.follow,{trail:[],x:undefined,vx:0,vz:0,side:0,spot:null,shut:0});
    if(s.p){Object.assign(s.p,{x,z,yaw,y:this.ground(x,z),rate:1,feet:null,speed:0,run:0});this._act(s.p,'idle');this._dive(s,s.p)}
  }
  // The height of the eyes above the feet, for cameras.
  head(id){
    const s=this.people.get(id),l=s?.p?.look,tall=l?.tall??CAST[id]?.who.tall??1,c=s?.want;
    return {x:s?.p?.x??s?.x,z:s?.p?.z??s?.z,y:(s?.p?.y??s?.fixedY??this.ground(s?.x,s?.z))+(/^sit/.test(c)?1.18:c==='squat'?.85:1.69)*tall,yaw:s?.p?.yaw??s?.yaw??0};
  }
  turn(id,x,z,k=1){
    const s=this.people.get(id);if(!s)return;const yaw=Math.atan2(x-(s.p?.x??s.x),z-(s.p?.z??s.z));
    if(k>=1){s.yaw=yaw;if(s.p)s.p.yaw=yaw}else s.turnTo=yaw;
  }

  _act(p,act){
    const clips=this.folk.sexes[p.look.sex].clips;if(!clips[act])act=/^sit/.test(act)?'sit':'idle';const own=STANDS[p.id.slice(6)];if(act==='idle'&&clips[own])act=own;
    if(p.act===act)return;p.was=p.act;p.wasTime=p.time;p.mix=1;p.act=p.base=act;p.time=.3+(p.id.length*1.7)%2;
    const sits=/^sit/.test(act);p.sit=sits?1:0;p.seat=sits;this._hold(p);
  }
  /** Tools only while the movement carries them; else they would lie at the feet. */
  _hold(p){
    const names=new Set([...p.own,...(OWNS[p.id.slice(6)]??[])]);
    p.things=[...p.look.things,...[...names].filter(n=>!TOOLS.has(n)||WORK[p.act]?.includes(n)).map(n=>this.folk.thing(n,p.look.sex)).filter(Boolean)];
  }
  _raise(s){
    const folk=this.folk,life=this.life;if(!folk||!life)return;
    this._face(s.id);
    const look=this._look(s.id,s.who),clips=folk.sexes[look.sex].clips,act=clips[s.want]&&s.want!=='idle'?s.want:clips[STANDS[s.id]]?STANDS[s.id]:'idle',sits=/^sit/.test(act);
    const p=s.p={id:'story:'+s.id,look,x:s.x,z:s.z,y:s.fixedY??this.ground(s.x,s.z),yaw:s.yaw,shown:this.played!==s.id,act,was:act,base:act,time:1+(s.id.length*3.1)%4,wasTime:0,mix:0,walk:0,phase:0,
      pitch:0,lean:0,twist:0,gaze:0,sit:sits?1:0,seat:sits,rest:0,wantGaze:0,wantPitch:0,eyes:0,watching:null,post:{talk:false,story:true},
      own:s.things,things:[],face:new Float32Array(8),nod:0,breath:0};
    this._hold(p);p.manner=this._manner(s,look);
    if(s.ghost){
      this.extras.add(p);
      if(!life.withStory){const all=life.everyone,extras=this.extras;life.withStory=true;life.everyone=eye=>{const list=all(eye);for(const e of extras)list.push(e);return list}}
    }else{
      // Whoever already stands on the spot makes room.
      for(const o of life.people)if(!o.walker&&!o.post?.story&&Math.hypot(o.x-p.x,o.z-p.z)<1.05)o.gone=true;
      life.people.push(p);
    }
    this._dive(s,p);
  }
  _drop(s){this._putAway(s);if(!s.p)return;s.p.gone=true;this.extras.delete(s.p);s.p=null}

  update(dt){
    if(!this.life)return;
    dt=Math.min(dt,.1);this.t+=dt;const eye=this.player();
    // Farther in one step than any man runs: he was carried there.
    const hop=this.lastEye?Math.hypot(eye.x-this.lastEye[0],eye.z-this.lastEye[1]):0;this.lastEye=[eye.x,eye.z];
    for(const s of this.people.values()){
      // Before anything else, or he would be forgotten where he was left.
      if(s.follow&&!(Math.hypot((s.p?.x??s.x)-eye.x,(s.p?.z??s.z)-eye.z)<=(hop>6?4:26))&&(SWIMS.has(s.id)||this._deep(eye.x,eye.z)<.6))this._bring(s,eye);
      const d=Math.hypot(s.x-eye.x,s.z-eye.z);
      if(!s.p){if(d<NEAR)this._raise(s);if(!s.p)continue}
      else if(d>FAR&&!s.path){this._drop(s);continue}
      const p=s.p,wet=this._feel(s,p,dt);
      if(s.follow)this._follow(s,p,dt,eye);
      if(wet)this._swim(s,p,dt);
      else if(s.path)this._walk(s,p,dt);
      else if(p.speed>0)this._halt(s,p,dt);
      else if(s.turnTo!=null){const a=wrap(s.turnTo-p.yaw),v=this._veer(s,p,clamp(a*4.5,-2.4,2.4),11,dt);s.yaw=p.yaw;if(Math.abs(a)<.02&&Math.abs(v)<.12){s.turnTo=null;s.spin=0}}
      if(s.gift){
        // Free the hand when a chore takes over. Keep possession in
        // this encounter even after the object has left the hand.
        if(wet||p.seat||d>8||!/^(hold|idle|walk|listen|talk)$/.test(s.want))this._putAway(s);
        else{
          const u=Math.min(1,(this.t-s.gift.at)/.82);
          s.gift.draw=u*u*(3-2*u);
        }
      }
      this._gaze(s,p);
      if(s.ghost)this._still(p,dt);
      if(d<16)this._live(s,p,eye,dt);
    }
  }
  _gaze(s,p){
    const w=s.watch;if(!w)return;
    if(w==='player')p.watching='visitor';
    else if(typeof w==='string'){const o=this.people.get(w)?.p;if(o)p.watching=o}
    else p.watching={x:w.x,z:w.z,y:w.y-1.62,look:{tall:1}};
    p.eyes=1;
  }
  /** What a face does by itself: lids, eyes, breath, nods, speech. */
  _live(s,p,eye,dt){
    const c=CAST[s.id],t=this.t,f=p.face,L=s.live??={blink:1,dart:0,away:3+3*Math.random(),nod:2+3*Math.random(),dx:0,dy:0,shut:0,mouth:[0,0,0],feel:[0,0,0,0],burst:0},lively=c?.lively??1;
    // Eyes hold the other's, slip aside, and come back. Speakers look away more.
    const speaking=s.want==='talk'||!!s.line;let tx=0,ty=0;
    if((L.away-=dt)<0){L.out=.5+1.1*Math.random();L.away=(speaking?1.8:3.2)+3*Math.random()/lively;L.ox=(Math.random()-.5)*.62;L.oy=.06+.20*Math.random()*(Math.random()<.75?1:-.7)}
    if((L.dart-=dt)<0){L.dart=.25+1.1*Math.random();L.jx=(Math.random()-.5)*.075;L.jy=(Math.random()-.5)*.045}
    const o=p.watching;
    if(o){const q=o==='visitor'?eye:{x:o.x,z:o.z,y:o.y+1.62*(o.look?.tall??1)};
      tx=clamp(wrap(Math.atan2(q.x-p.x,q.z-p.z)-p.yaw)-p.gaze-p.twist,-.55,.55);ty=clamp(Math.atan2(p.y+1.64*p.look.tall-(q.y??p.y+1.6),Math.max(.6,Math.hypot(q.x-p.x,q.z-p.z)))-p.pitch,-.30,.34)}
    if((L.out-=dt)>0){tx+=L.ox;ty+=L.oy}
    const jump=1-Math.exp(-38*dt);L.dx+=(clamp(tx+(L.jx??0),-.62,.62)-L.dx)*jump;L.dy+=(clamp(ty+(L.jy??0),-.32,.42)-L.dy)*jump;f[6]=L.dx;f[7]=L.dy;
    // Lids rest on the iris, follow the eyes down, and close about 15 times a minute.
    if((L.blink-=dt)<0){L.blink=Math.random()<.14?.28:1.8+4.2*Math.random();L.shut=.0001}
    let shut=0;if(L.shut>0){L.shut+=dt;const u=L.shut/.19;shut=u<.38?u/.38:Math.max(0,1-(u-.38)/.62);if(u>=1)L.shut=0}
    const rest=c?.rest??[0,0,0,.08],m=s.mood,want=m?[m.worry??rest[0],m.knit??rest[1],m.smile??rest[2],m.lids??rest[3]]:rest,ease=1-Math.exp(-3.2*dt);
    for(let i=0;i<4;i++)L.feel[i]+=(want[i]-L.feel[i])*ease;
    f[0]=clamp(Math.max(shut,.02+L.feel[3]+.62*Math.max(0,L.dy)-.25*Math.max(0,-L.dy)),0,1);
    // The recording may hold the head down or aside. In talk the face comes round to the other.
    const h=this._head(p),to=o&&!s.path?1:0;L.turn=(L.turn??0)+(to-(L.turn??0))*(1-Math.exp(-3*dt));
    p.aim=-clamp(h[0],-.9,.9)*.85*L.turn;const raise=-clamp(h[1],-.7,.7)*.80*L.turn;
    // The mouth: letters of the line if it is known, else short runs of syllables.
    let open=0,wideMouth=0,round=0;const line=s.line;
    if(line){
      line.t+=dt*line.pace;const i=Math.floor(line.t),k=line.text[i];if(i>=line.text.length)s.line=null;
      if(k)switch(k){case'a':open=.62;break;case'e':open=.40;wideMouth=.22;break;case'i':case'y':open=.24;wideMouth=.34;break;case'o':open=.45;round=.55;break;case'u':case'w':open=.20;round=.75;break;
        case'm':case'b':case'p':open=-.05;break;case'f':case'v':open=.06;break;case' ':case',':case'.':case';':case'?':case'!':open=.02;break;default:open=.17;wideMouth=.05}
      if(/[,.;?!]/.test(k??'')&&line.held!==i){line.held=i;line.t-=.22*line.pace}
    }else if(s.want==='talk'&&t-(s.since??0)<7){
      const q=t*5.1;L.burst=Math.sin(t*1.3+s.id.length)>-.55?1:0;open=L.burst*(.10+.38*Math.abs(Math.sin(q*1.7))*(.6+.4*Math.sin(q*.63)));round=L.burst*.4*Math.max(0,Math.sin(q*.9+1));wideMouth=.14*Math.max(0,Math.sin(q*.7));
    }
    if(p.act==='breath')open=.20+.10*Math.sin(t*TAU/1.0);
    const quick=1-Math.exp(-19*dt);[open,wideMouth,round].forEach((v,i)=>{L.mouth[i]+=(v-L.mouth[i])*quick});
    f[1]=L.mouth[0];f[2]=L.feel[2]*.8+L.mouth[1];f[3]=L.mouth[2];
    const stress=speaking?.22*Math.max(0,Math.sin(t*2.3+2*Math.sin(t*.9)))*lively:0;f[4]=clamp(L.feel[0]+stress,-.2,1);f[5]=clamp(L.feel[1]+.06*Math.sin(t*.37),-.2,1);
    // A listener nods now and then; everyone breathes and shifts.
    if(s.want==='listen'||(!speaking&&o)){if((L.nod-=dt)<0){L.nod=3.5+5*Math.random()/lively;L.nodding=0;L.deep=.045+.05*Math.random()}}
    if(L.nodding!=null){L.nodding+=dt;const u=L.nodding/1.05;p.nod=u<1?L.deep*Math.sin(u*TAU*1.5)**2*(1-u*.55):0;if(u>=1)L.nodding=null}
    if(L.nodding==null)p.nod=speaking?.022*lively*Math.sin(t*3.1+Math.sin(t*1.7)):0;
    p.nod+=raise;
    p.breath=(s.path?0:.0045*Math.sin(t*TAU/3.7+s.id.length)+.010*Math.sin(t*TAU/11.3+s.id.length*2));
  }
  /** Which way the recorded movement points the head now: [yaw, pitch down]. */
  _head(p){
    const S=this.folk.sexes[p.look.sex],k=S.clips[p.act]??S.clips.idle,u=p.time/k.seconds,row=k.row+Math.floor((k.loop?u-Math.floor(u):clamp(u,0,.999))*k.frames),d=S.texture.image.data;
    let at=4*(row*S.texture.image.width+3*S.rig.index.Head)+2;const x=d[at],y=d[at+4],z=d[at+8];
    return [Math.atan2(x,z),-Math.asin(clamp(y,-1,1))];
  }
  // The townspeople's own clock does this for everyone else.
  _still(p,dt){
    const c=this.folk.sexes[p.look.sex].clips[p.act];p.time+=dt*(p.rate??1);
    if(p.mix>0&&!(p.run>0&&GAIT.test(p.act))){p.wasTime+=dt;p.mix=Math.max(0,p.mix-dt/.5)}
    if(!c.loop&&p.time>c.seconds-.55){p.was=p.act;p.wasTime=p.time;p.mix=1;p.time=.02}
    const o=p.watching;let a=0,b=0;
    if(o){const q=o==='visitor'?this.player():null,x=q?q.x:o.x,z=q?q.z:o.z,h=q?q.y:o.y+1.62*(o.look?.tall??1);
      a=clamp(wrap(Math.atan2(x-p.x,z-p.z)-p.yaw),-1.2,1.2);b=clamp(Math.atan2(p.y+1.62*p.look.tall-h,Math.max(.5,Math.hypot(x-p.x,z-p.z))),-.4,.5)}
    const k=1-Math.exp(-4*dt);p.wantGaze+=(a-p.wantGaze)*k;p.wantPitch+=(b-p.wantPitch)*k;p.twist=p.wantGaze*.26;p.gaze=p.wantGaze-p.twist;p.pitch=p.wantPitch;
  }
  _walk(s,p,dt){
    const {points,pace}=s.path,sex=this.folk.sexes[p.look.sex],run=s.things.includes('bag')&&sex.clips.runBag?'runBag':'run';s.end=null;
    // Past a mark he goes on to the next at once, without a frame of standing still.
    const off=()=>Math.hypot(points[0][0]-p.x,points[0][1]-p.z);
    while(points.length>(s.follow?0:1)&&off()<Math.max(.25,pace*.09))points.shift();
    // At the last one he stands on it: slow enough, and there, or past it.
    if(points.length&&!s.follow){
      const d=off(),fwd=(points[0][0]-p.x)*Math.sin(p.yaw)+(points[0][1]-p.z)*Math.cos(p.yaw);s.late=d<.3?(s.late??0)+dt:0;
      if(d<.03||d<.3&&fwd<.02||p.speed<.42&&d<.3&&fwd<p.speed*p.speed/3+.02||s.late>1.5)points.shift();
    }
    if(!points.length){
      const then=s.path.then;s.path=null;s.late=0;
      if(s.follow){s.end='idle';return this._halt(s,p,dt)}
      p.rate=1;s.spin=0;s.x=p.x;s.z=p.z;s.yaw=p.yaw;this._act(p,s.want==='walk'?'idle':s.want);if(p.act===run)this._act(p,'idle');return then?.();
    }
    const [x,z]=points[0],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    let turn=wrap(Math.atan2(dx,dz)-p.yaw);if(points.length===1&&!s.follow&&d<.4)turn=clamp(turn,-.5,.5)*d/.4;this._veer(s,p,clamp(turn*(4+pace),-2.6-pace,2.6+pace),30+15*pace,dt);
    // Slower into a turn, and before the end of the way he slows down. How fast
    // that goes, and whether he walks or runs, is the business of folk-gait.js.
    let rest=d;if(s.follow)rest=99;else for(let i=1;i<points.length;i++)rest+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
    p.rest=rest<1.6?rest:NaN;p.mine=false;
    this._go(s,p,dt,Math.min(d,go(p,rest<p.speed*p.speed/3+.02?0:slowing(rest,pace)*Math.max(.15,Math.cos(Math.min(1.4,Math.abs(turn)))),dt,sex,run)));
  }
  /** Turning has weight too: it begins and ends within a few frames, not in one. */
  _veer(s,p,rate,push,dt){const v=s.spin=(s.spin??0)+clamp(rate-(s.spin??0),-push*dt,push*dt);p.yaw=wrap(p.yaw+v*dt);return v}
  // ---- in the water ----
  /** Water over the ground there, metres. */
  _deep(x,z){return this.sea()-this.ground(x,z)}
  /** True while he swims, by the same depth as Lykos for his size. Few people ever come near water: they cost one subtraction. */
  _feel(s,p,dt){
    const d=this.sea()-(p.act==='swim'||p.act==='float'?this.ground(p.x,p.z):p.y);if(!(d>.03)&&!s.water)return false;
    if(!SWIMS.has(s.id)||s.fixedY!=null)return false;
    const w=s.water??=new Swimmer(p.look.tall),turned=w.feel(d);w.step(dt,{speed:p.speed??0,go:!!s.path});
    if(turned&&!w.on){
      // His feet find the ground: he goes on from the stroke into a step.
      p.rate=1;p.feet=null;p.push=p.run=p.rush=p.onto=0;p.runs=false;p.rest=NaN;
      if(s.path&&p.speed>.15&&this.folk.sexes[p.look.sex].clips.walk){p.was=p.act;p.wasTime=p.time;p.act='walk';p.base='idle';p.mix=1;p.time=.2;p.sit=0;p.seat=false;this._hold(p)}else{p.speed=0;this._act(p,s.want==='walk'?'idle':s.want)}
    }
    if(!w.on&&d<.03&&w.wet<=0&&w.w.x<.001)s.water=null;
    return w.on;
  }
  /** Set down in deep water he swims already. */
  _dive(s,p){if(this._feel(s,p,0)){p.y=this.sea()-AFLOAT*p.look.tall;p.act=p.was='float';p.mix=0;s.water.w.set(1)}}
  /** Where he goes he swims, quick and with his head up; where he waits he treads water. */
  _swim(s,p,dt){
    const w=s.water,tall=p.look.tall,points=s.path?.points,off=()=>Math.hypot(points[0][0]-p.x,points[0][1]-p.z);s.end=null;let want=0;
    if(points){
      while(points.length>(s.follow?0:1)&&off()<.35)points.shift();
      if(points.length&&!s.follow&&off()<.3)points.shift();
      if(!points.length){const then=s.path.then;s.path=null;if(!s.follow){s.x=p.x;s.z=p.z;s.yaw=p.yaw;then?.()}}
      else{
        const turn=wrap(Math.atan2(points[0][0]-p.x,points[0][1]-p.z)-p.yaw);this._veer(s,p,clamp(turn*3,-2.4,2.4),12,dt);
        want=Math.min(s.path.pace??1.15,PACE.strong*1.12)*Math.max(.25,Math.cos(Math.min(1.4,Math.abs(turn))));if(!s.follow||points.length===1)want=Math.min(want,Math.max(.3,1.3*off()));
      }
    }else{
      let turn=s.turnTo!=null?wrap(s.turnTo-p.yaw):0;const o=s.watch==='player'?this.player():null;if(o&&p.speed<.4)turn=wrap(Math.atan2(o.x-p.x,o.z-p.z)-p.yaw);if(Math.abs(turn)<.12){turn=0;s.turnTo=null}
      this._veer(s,p,clamp(turn*2,-1.2,1.2),8,dt);s.yaw=p.yaw;
    }
    p.speed+=((want||0)-p.speed)*(1-Math.exp(-(want>p.speed?2.6:1.5)*dt));p.run=0;p.stop=null;p.mine=false;p.rest=NaN;
    // The recorded stroke and the upright treading melt into each other as he speeds up or stops.
    const act=p.speed>(p.act==='swim'?.24:.36)?'swim':'float';if(p.act!==act&&!(p.mix>.3))this._act(p,act);
    p.rate=act==='swim'?Math.max(.8,1.9*p.speed/1.15):1; // short arms, more of them
    p.x+=Math.sin(p.yaw)*p.speed*dt;p.z+=Math.cos(p.yaw)*p.speed*dt;s.x=p.x;s.z=p.z;
    p.y+=(this.sea()+w.swell(p.x,p.z)-AFLOAT*tall-p.y)*(1-Math.exp(-5*dt));
  }
  _go(s,p,dt,way){
    // He who cannot swim goes in to the thigh, and waits there.
    if(way>0&&!SWIMS.has(s.id)&&s.fixedY==null){const d=this._deep(p.x+Math.sin(p.yaw)*.4,p.z+Math.cos(p.yaw)*.4);if(d>.45*p.look.tall&&d>this._deep(p.x,p.z)+.004)way=0}
    if(s.water)way=Math.min(way,s.water.walk(9)*dt);
    p.x+=Math.sin(p.yaw)*way;p.z+=Math.cos(p.yaw)*way;s.x=p.x;s.z=p.z;
    const y=this.ground(p.x,p.z),most=(s.water?1:Math.max(1.6,p.speed))*dt;p.y+=clamp(y-p.y,-most,most);
  }
  /** Nobody stops dead: a few more steps, each shorter than the last. */
  _halt(s,p,dt){
    if(s.spin)this._veer(s,p,0,30,dt);
    if(GAIT.test(p.act)){
      this._go(s,p,dt,go(p,0,dt,this.folk.sexes[p.look.sex],/^run/.test(p.was)?p.was:/^run/.test(p.act)?p.act:'run'));
      if(p.speed<.42){p.rate=1;s.yaw=p.yaw;this._act(p,s.end??(s.want==='walk'?'idle':s.want));s.end=null}
    }else{p.speed=halt(p,dt,2.2);this._go(s,p,dt,p.speed*dt)}
  }
  // Nobody may stand between the lens and the person speaking.
  clearView(a,b,keep=[],near=[]){
    this.showAll();const life=this.life;if(!life)return;
    const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz||1,mine=new Set(keep.map(id=>this.people.get(id)?.p));this.hidden=[];
    // From now until the next picture nobody walks in between.
    life.shoot?.(a,b,{keep:mine,out:this.hidden,aspect:Math.min(2.4,(globalThis.innerWidth??16)/(globalThis.innerHeight??9))});
    for(const p of life.people){
      if(mine.has(p))continue;const t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/l,0,1);
      if(Math.hypot(a.x+dx*t-p.x,a.z+dz*t-p.z)<(t<.15?1.0:.55)||near.some(n=>Math.hypot(n.x-p.x,n.z-p.z)<1.35)){p.shown=false;this.hidden.push(p)}
    }
  }
  showAll(){for(const p of this.hidden??[])p.shown=true;this.hidden=[];this.life?.cut?.()}
}
