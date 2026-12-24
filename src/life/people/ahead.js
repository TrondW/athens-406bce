// A talk turns the picture round in one frame, and whatever has never stood in
// the picture before then goes to the graphics card at once: up to half a
// second at a quiet house. So when somebody he can talk to comes within fifteen
// metres, the shapes and pictures round that place are handed over beforehand,
// a few milliseconds a frame, out of the share that all builders have
// (src/core/frame-share.js). Also what the talk itself needs: its script for
// the light on the faces, and its letters.
import * as T from 'three';
import {frameShare} from '../../core/frame-share.js';
export const NEAR=15,ROUND=170,MS=3,AGAIN=5000;
// Everything near, and of the city beyond (a house on a hill sees half of it) the nearest hundred megabytes.
const VIEW=2500,MOST=1e8;
const weight=g=>{let n=(g.index?.count??0)*4;for(const k in g.attributes){const a=g.attributes[k];n+=a.count*a.itemSize*4}return n};
const ball=new T.Sphere();

export class Ahead{
  /** engine: the one that draws (renderer, scene, worldRoot). */
  constructor(engine,share=frameShare,clock=()=>performance.now()){
    this.clock=clock;this.engine=engine;this.share=share;this.sent=new WeakSet();this.places=[];this.stack=null;this.line=[];this.at=null;this._make();this.stats={failed:0,shapes:0,pictures:0,ms:0,worst:0};
  }
  /** Two stand-ins, never seen: drawing one of them makes three.js send the lists of a shape. Their own small shaders are linked long before. */
  _make(){
    const g=new T.BufferGeometry(),m=()=>new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false});
    this.scene=new T.Scene();this.scene.matrixWorldAutoUpdate=false;this.eye=new T.OrthographicCamera();this.target=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
    this.one=new T.Mesh(g,m());this.many=new T.InstancedMesh(g,m(),1);for(const o of [this.one,this.many]){o.frustumCulled=false;o.visible=false;o.matrixAutoUpdate=false;this.scene.add(o)}
    this.ready=false;const r=this.engine.renderer,was=r.getRenderTarget();
    try{this.one.visible=this.many.visible=true;r.setRenderTarget(this.target);r.compile?.(this.scene,this.eye)}finally{r.setRenderTarget(was);this.one.visible=this.many.visible=false}
  }
  /** Linked beside us; the first question to each takes a moment, so one of them a frame. */
  _linked(){
    if(this.ready)return true;const r=this.engine.renderer;if(!r.properties)return this.ready=true;
    for(const o of [this.one,this.many]){const p=r.properties.get(o.material).currentProgram;if(!p||o.asked)continue;if(p.isReady()){p.getUniforms();o.asked=true}return false}
    return this.ready=true;
  }
  /** Somebody to talk to at (x,z), in the coordinates of the city. */
  come(x,z){
    if(this.stack||this.line.length)return false;
    // Houses and people go on arriving while he walks up to somebody: look again now and then, for what is new.
    const t=this.clock(),old=this.places.find(p=>Math.hypot(p[0]-x,p[1]-z)<20);
    if(old){if(t-old[2]<(old[3]<3?1500:AGAIN))return false;old[2]=t;old[3]++}
    else if(this.places.push([x,z,t,0])>40)this.places.shift();
    this.at=new T.Vector3(x,this.engine.camera?.position.y??0,z);this.stack=[this.engine.worldRoot];this.far=0;
    if(!this.talk){this.talk=true;import('../../living/folk.js').catch(()=>{});if(typeof document!=='undefined')for(const c of ['talk-who','talk-line']){const e=document.querySelector('.'+c);if(e){const s=getComputedStyle(e);document.fonts?.load(`${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`).catch(()=>{})}}}
    return true;
  }
  get busy(){return !!this.stack||this.line.length>0}
  /** Once a frame. */
  step(){if(this.busy&&this._linked())this.share.give('people ahead',MS,this._work)}
  _work=ms=>{
    const from=performance.now(),end=from+ms;let n=0;
    // What is there, a few hundred objects at a time …
    while(this.stack&&(++n&63||performance.now()<end)){
      const o=this.stack.pop();if(!o){this.stack=null;this.line.sort((a,b)=>b.d-a.d);break}
      if(!o.visible)continue;for(const c of o.children)this.stack.push(c);
      const g=o.geometry;if(!o.isMesh||o.isBatchedMesh||!g?.attributes?.position||!o.material)continue;
      if(this.sent.has(o)&&this.sent.has(g))continue;
      const b=o.boundingSphere??g.boundingSphere;if(!b)continue;
      ball.copy(b).applyMatrix4(o.matrixWorld);const w=this.engine.worldRoot.position,d=Math.hypot(ball.center.x-w.x-this.at.x,ball.center.z-w.z-this.at.z)-ball.radius;
      if(d<VIEW)this.line.push({o,d});
    }
    // … and then the nearest first.
    while(!this.stack&&this.line.length&&performance.now()<end){
      const {o,d}=this.line.pop();if(d>ROUND&&!this.sent.has(o.geometry)&&(this.far+=weight(o.geometry))>MOST){this.line.length=0;break}
      this._send(o);
    }
    const t=performance.now()-from;this.stats.ms+=t;this.stats.worst=Math.max(this.stats.worst,t);
  }
  _send(o){
    if(!o.parent)return;const known=this.sent.has(o);this.sent.add(o);
    const r=this.engine.renderer;
    for(const m of Array.isArray(o.material)?o.material:[o.material])for(const k in m){const v=m[k];if(v?.isTexture&&!v.isRenderTargetTexture&&v.image&&!this.sent.has(v)){this.sent.add(v);if(v.image.width||v.image.data)try{r.initTexture(v);this.stats.pictures++}catch(e){this._failed(o,e)}}}
    const g=o.geometry;if(this.sent.has(g)&&(known||!o.isInstancedMesh))return;this.sent.add(g);
    // A shape that changes its form asks its mesh how far (three.js reads the length of morphTargetInfluences), and the stand-in has no answer.
    if(!g.morphAttributes||Object.keys(g.morphAttributes).length||o.isSkinnedMesh)return;
    const p=o.isInstancedMesh?this.many:this.one,{start,count}=g.drawRange,was=r.getRenderTarget();
    p.geometry=g;if(p===this.many){p.instanceMatrix=o.instanceMatrix;p.instanceColor=o.instanceColor}
    p.visible=true;g.drawRange.start=0;g.drawRange.count=3;
    try{r.setRenderTarget(this.target);r.render(this.scene,this.eye);this.stats.shapes++}
    catch(e){this._failed(o,e)}
    finally{r.setRenderTarget(was);g.drawRange.start=start;g.drawRange.count=count;p.visible=false}
  }
  /** Then it goes when it is drawn, as it always has. */
  _failed(o,e){this.stats.failed++;if(this.stats.failed===1)console.warn('[people] '+(o.name||'a shape')+' cannot be sent ahead',e)}
  stop(){this.stack=null;this.line.length=0;this.target?.dispose();this.one?.material.dispose();this.many?.material.dispose()}
}
