// The night in the water, in pieces. The lens floats at the height of a
// swimmer's eyes off the bay of Phaleron, looking out to sea: a plank, a tub,
// for a while a second man, a lamp that comes and goes away again. Nobody is
// seen to die. The boat and the plank follow a remark in Xenophon that one of
// the generals was saved from a sinking ship (Hellenika 1.7.32). That Lykos
// was there is ours.
import {session} from '../core/session.js';
import * as THREE from 'three/webgpu';
import {h} from '../ui/experience.js';
import {kit,boxC,lathe} from '../world/port-kit.js';
import {SEA_LEVEL} from '../world/athens_heightfield.js';
import {people as names,water} from './story-text.js';
import {play,sea} from './story-sounds.js';
const shore=[-3640,3850],at=[-3668,3942];
// The lens looks south-west, along the path of a moon that has begun to sink.
const way=[-.60,.80],P=(a,b)=>[at[0]+a*way[1]+b*way[0],at[1]-a*way[0]+b*way[1]],turn=Math.atan2(way[0],way[1]);
const night={month:8,day:3,hour:.6},numbers=['One.','Two.','Three.','Four.','Five.','Six.','Seven.'];
export class Night{
  constructor(story,done){
    this.story=story;this.done=done;this.xp=story.xp;this.T=story.talk;this.i=-1;this.t=0;this.b=null;
    const xp=this.xp,T=this.T;
    this.dark=h('div.night-dark');xp.root.append(this.dark);
    T.el.classList.add('riding');T.el.hidden=false;T.thing.hidden=true;T.options.hidden=true;T.whoEl.textContent=T.lineEl.textContent='';T._foot();
    xp.travel([...shore,Math.PI,0]);xp.veil.hidden=true;xp.hourGoal=null;
    // An August night near the full moon, with thin high cloud: no heaps, no lumps.
    const e=xp.engine;this.date={month:e.dateSpec.month,day:e.dateSpec.day};Object.assign(e.dateSpec,{month:night.month,day:night.day});e.atticSky?.clouds?.ask?.({cover:-.9,storm:0,high:.75});xp.setTime(night.hour);
    this.root=new THREE.Group();this.root.name='story wreckage';
    const float=make=>{const g=new THREE.Group();for(const p of make()){const m=new THREE.Mesh(p.geometry,p.material);m.castShadow=false;g.add(m)}this.root.add(g);return g};
    this.plank=float(()=>kit(({timber})=>{boxC(timber,0,0,0,3.3,.09,.34,.02);boxC(timber,-.5,.07,0,.12,.06,.5,.01);boxC(timber,1.2,-.05,.22,1.5,.07,.2,.02)}));
    this.tub=float(()=>kit(({timber,fittings})=>{const r=.31;lathe(timber,[[.02,.03,.7],[r*.86,.03,.8],[r*.94,0,.9],[r,.48,1],[r*.95,.48,1.1],[r*.88,.07,.6],[.02,.07,.6]],24,{});for(const y of [.12,.38])lathe(fittings,[[r*.97,y,.8],[r+.016,y+.014,1],[r*.97,y+.03,.8]],24,{})}));
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,1,32,32,31);q.addColorStop(0,'#fff');q.addColorStop(.10,'#ffc873');q.addColorStop(.34,'#e07a2255');q.addColorStop(1,'#d9822c00');g.fillStyle=q;g.fillRect(0,0,64,64);
    this.map=new THREE.CanvasTexture(c);this.lamp=new THREE.Sprite(new THREE.SpriteMaterial({map:this.map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));this.root.add(this.lamp);
    // Its light on the water, drawn out toward the eye.
    this.path=new THREE.Sprite(this.lamp.material.clone());this.root.add(this.path);
    xp.engine.addWorld(this.root);
    // That night there was nothing on the water. The ships of the bay are not drawn.
    this.moored=[];xp.engine.scene.traverse(o=>{if(/^port:(merchant|trireme|boat)/.test(o.name)){this.moored.push([o,o.layers.mask]);o.layers.mask=0}});this.quiet=sea(xp.audio);this._piece();
  }
  _piece(){
    const p=water[++this.i];if(!p)return this.end();
    this.p=p;this.t=0;this.k=-1;this.b=null;this.words=0;this.T.lineEl.textContent=this.T.whoEl.textContent='';
    if(p.big&&!this.man){this.man=true;this.story.cast.place('big',{x:P(.55,1.75)[0],z:P(.55,1.75)[1],y:SEA_LEVEL-1.37,yaw:Math.PI+.25+turn,clip:'idle',who:names.big.who,ghost:true});this.story.cast.look('big',{x:at[0],y:SEA_LEVEL+.4,z:at[1]})}
    if(!p.big&&this.man){this.man=false;this.story.cast.remove('big')}
  }
  _line(){
    const b=this.p.beats[++this.k],T=this.T;if(!b)return this._piece();
    this.t=9;this.words=0;
    if(Array.isArray(b)){this.b={for:1.5+b[1].length*.062};T.whoEl.textContent=names[b[0]].name;T.lineEl.textContent=b[1];T.lineEl.classList.remove('stage')}
    else{this.b={for:b.pause};T.whoEl.textContent='';T.lineEl.textContent=b.say??'';T.lineEl.classList.toggle('stage',!!b.say)}
    T._again(T.box);
  }
  next(all){if(this.gone||this.born>performance.now()-400)return;if(all)return this.end();if(this.b)this._line();else this.t=99}
  update(dt){
    if(this.gone)return;const xp=this.xp,p=this.p;this.t+=dt;this.age=(this.age??0)+dt;const s=this.age,L=SEA_LEVEL;
    // Strokes, counted in the dark, before the sight returns.
    const lead=p.count?p.count*1.15+1:1.1;
    if(!this.b){
      if(p.count){const n=Math.min(p.count,Math.floor(this.t/1.15)+1);if(n!==this.n){this.n=n;this.T.lineEl.classList.add('stage');this.T.lineEl.textContent=numbers[n-1];this.T._again(this.T.box);play(xp.audio,'oar')}}
      if(this.t>lead&&(session.ready||this.age>9)){this.n=0;this._line()}
    }else if((this.words+=dt)>this.b.for)this._line();
    const blind=!this.b||p.still||p.count===7,o=blind?1:.34;this.shade=(this.shade??1)+(o-(this.shade??1))*(1-Math.exp(-(o?5:1.6)*dt));this.dark.style.opacity=this.shade.toFixed(3);
    // Up and down with the swell, never quite level.
    const still=xp.settings.motion==='off'?.15:1,up=still*(.085*Math.sin(s*.9)+.045*Math.sin(s*1.7+1)),roll=still*.05*Math.sin(s*.63);
    const yaw=still*(.05*Math.sin(s*.31)),eye=[at[0],L+.42+up,at[1]];
    const [fx,fz]=P(Math.sin(yaw)*10,10);xp._place(eye,[fx,L+1.5+up*.3+roll*2,fz],52);
    const p1=P(.15,1.15),p2=P(-1.15,2.7);this.plank.position.set(p1[0],L+.02+.05*Math.sin(s*.9+.5),p1[1]);this.plank.rotation.set(.05*Math.sin(s*1.1),turn+.22+.03*Math.sin(s*.4),.035*Math.sin(s*.8));
    this.tub.position.set(p2[0],L-.20+.06*Math.sin(s*.8+2),p2[1]);this.tub.rotation.set(.13*Math.sin(s*.7),s*.05,.15+.1*Math.sin(s*.9));
    const b=this.story.cast.people?.get('big');if(b?.p){b.fixedY=b.p.y=L-1.37+.05*Math.sin(s*.9+.8)}
    // The lamp: near in one piece, and a long time leaving in the next.
    const far=p.lamp==='near'?Math.max(9,34-Math.min(25,(this.near=(this.near??0)+dt)*1.6)):p.lamp==='gone'?9+(this.off=(this.off??0)+dt)*7.5:0,on=p.lamp?1:0;
    const [x,z]=P(-1.6-far*.12,far),m=this.lamp.material,flick=.85+.15*Math.sin(s*9.1)*Math.sin(s*5.3);
    m.opacity=on*flick*Math.min(1,1.2-far/110);this.lamp.position.set(x,L+1.25+.08*Math.sin(s*.8),z);this.lamp.scale.setScalar(.22+far*.021);
    this.path.material.opacity=m.opacity*.34;this.path.position.set(x+(at[0]-x)*.12,L+.05,z+(at[1]-z)*.12);this.path.scale.set(.14+far*.013,.7+far*.02,1);
  }
  end(){
    if(this.gone)return;this.gone=true;const T=this.T,e=this.xp.engine,c=e.camera,w=this.xp.walker;Object.assign(e.dateSpec,this.date);e.atticSky?.clouds?.ask?.(null);
    T.el.classList.remove('riding');T.el.hidden=true;T.whoEl.textContent=T.lineEl.textContent='';this.quiet?.();this.story.cast.remove('big');
    for(const [o,m] of this.moored)o.layers.mask=m;this.root.removeFromParent();this.root.traverse(o=>{o.geometry?.dispose?.()});this.map.dispose();
    c.fov=w._currentFov=w.baseFov;c.updateProjectionMatrix();this.xp.veil.hidden=false;this.xp.veil.classList.remove('lift');this.xp.veilTime=0;this.xp.steady=0;this.dark.remove();this.done();
  }
}
