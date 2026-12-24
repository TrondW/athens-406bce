// The old temple of Athena, for one night. By day only its foundations lie
// beside the Erechtheion. What still stood above them in 406 is disputed; for
// this night, and only in this mission, there are patched west rooms with a
// timber roof, and they burn. Afterwards they are gone again.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fires} from '../../materials/fire-kit.js';
// The west end of the inner building, from the survey of the foundations.
export const temple={x:-48.65,z:-44.05,yaw:.1374,long:14.5,half:6.7,high:4.7,door:[-1.1,1.0]};
const c=Math.cos(temple.yaw),s=Math.sin(temple.yaw);
export const inTemple=(x,z)=>[temple.x+x*c+z*s,temple.z-x*s+z*c];
const grain=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
/** The walls, for feet: [x,z,half length along x,half depth along z]. */
export const walls=()=>{const L=temple.long,H=temple.half,[a,b]=temple.door;return [[0,(-H+a)/2,.38,(H+a)/2],[0,(H+b)/2,.38,(H-b)/2],[L/2,-H,L/2,.38],[L/2,H,L/2,.38],[L,0,.38,H],[L*.5,-H*.55,.3,H*.45]]};
export class Blaze{
  constructor(host){
    this.host=host;this.group=new T.Group();this.group.name='story:old temple burning';this.t=0;this.on=false;const [x,z]=[temple.x,temple.z];this.y=Math.max(host.ground(x,z),host.ground(...inTemple(3,0)));
    this.group.position.set(x,this.y,z);this.group.rotation.y=temple.yaw;
    const parts=[];let gable=null;const box=(x,y,z,w,h,d,col,{rx=0,rz=0,soot=0}={})=>{const g=new T.BoxGeometry(w,h,d,Math.max(1,Math.round(w/1.2)),Math.max(1,Math.round(h/1.2)),Math.max(1,Math.round(d/1.2))),p=g.attributes.position,k=new Float32Array(p.count*3),q=new T.Color(col);if(rz)g.rotateZ(rz);if(rx)g.rotateX(rx);g.translate(x,y,z);
      for(let i=0;i<p.count;i++){const yy=p.getY(i),n=.9+.16*grain(i,Math.round(x*9+z*5)),dark=Math.max(0,Math.min(1,(yy-1.6)/3.2))*soot;k.set([q.r*n*(1-.86*dark),q.g*n*(1-.89*dark),q.b*n*(1-.9*dark)],i*3)}g.setAttribute('color',new T.BufferAttribute(k,3));g.deleteAttribute('uv');parts.push(g)};
    const L=temple.long,H=temple.half,[a,b]=temple.door,poros=0xbfa67c,wood=0x33241a;
    // courses of blocks, each a little out of line; the top is broken off
    walls().forEach(([wx,wz,hx,hz],n)=>{const alongX=hx>hz,len=2*Math.max(hx,hz),m=Math.max(1,Math.round(len/1.35));for(let r=0;r<9;r++)for(let i=0;i<m;i++){const y=.26+r*.52,o=(i+.5+(r%2?.0:.12))/m*len-len/2,top=temple.high-(n===5?1.6:0)-1.3*grain(i+n*9,4)*(n===0||n===1?.4:1);if(y>top)continue;const w=len/m-.03,j=(grain(i+r*7,n+2)-.5)*.05;box(wx+(alongX?o:j),y,wz+(alongX?j:o),alongX?w:hx*2,.49,alongX?hz*2:w,poros,{soot:.95})}});
    box(0,2.75,(a+b)/2,.80,.42,b-a+1.0,0x8d7a5b,{soot:.9});for(const z of [a-.1,b+.1])box(-.42,1.25,z,.12,2.5,.2,wood);
    // the gable over the door, and what is left of the roof
    // One slope still stands, the other has come down in steps of broken blocks.
    {const w=H-.35,top=2.9,shape=new T.Shape([[-w,0],[w,0],[w-.9,.18],[w-1.5,.62],[w-2.3,.70],[w-2.9,1.35],[w-3.7,1.42],[w-4.3,2.05],[.55,2.02],[.1,top],[-.35,top-.1]].map(p=>new T.Vector2(...p)));
      let g=new T.ExtrudeGeometry(shape,{depth:.6,bevelEnabled:false});g=g.index?g.toNonIndexed():g;g.rotateY(Math.PI/2);g.translate(-.3,temple.high+.02,0);const p=g.attributes.position,k=new Float32Array(p.count*3),q=new T.Color(0xa88f68);for(let i=0;i<p.count;i++){const d=1-.55*Math.min(1,(p.getY(i)-temple.high)/2.6);k.set([q.r*d,q.g*d*.95,q.b*d*.9],i*3)}g.setAttribute('color',new T.BufferAttribute(k,3));g.deleteAttribute('uv');gable=g}
    const beam=(x,side,l,drop=0)=>box(x,temple.high+1.35-drop,side*H*.47,.22,.26,l,wood,{rx:side*(.42+drop*.22)});for(let i=0;i<9;i++){const x=.9+i*1.55;if(i!==4&&i!==5)beam(x,-1,7.2,grain(i,3)*.35);if(i<3||i>6)beam(x,1,7.2,grain(i,7)*.4)}box(3.2,temple.high+2.75,0,5.6,.3,.3,wood);box(6.6,1.7,1.5,.26,.26,6.4,wood,{rx:.62});box(8.4,1.4,-1.8,.24,.24,5.8,wood,{rx:-.55});
    for(let i=0;i<34;i++){const x=.8+3.6*grain(i,11),side=i%2?1:-1,u=grain(i,12);box(x,temple.high+2.65-u*2.45,side*(.3+u*H*.88),.62,.05,.66,0x9a5234,{rx:side*.42,soot:.5})}
    const flat=[...parts.map(g=>g.toNonIndexed()),gable],geometry=mergeGeometries(flat);geometry.computeVertexNormals();for(const g of [...parts,...flat])g.dispose();
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.96,flatShading:true}),m=new T.Mesh(geometry,mat);m.castShadow=m.receiveShadow=m.userData.castShadow=true;m.name='story:old temple walls';this.group.add(m);
    // glowing edges of the beams, painted light and no lamp
    const ember=[];for(let i=0;i<9;i++)if(i!==4&&i!==5){const g=new T.BoxGeometry(.24,.05,5.4);g.rotateX(-.42);g.translate(.9+i*1.55,temple.high+1.18,-H*.47);g.deleteAttribute('uv');ember.push(g)}
    this.ember=new T.Mesh(mergeGeometries(ember),new T.MeshBasicMaterial({color:0xff6a1e}));this.ember.castShadow=this.ember.userData.castShadow=false;this.group.add(this.ember);
    // three states of the fire, all made at once and shown in turn
    const y=temple.high,set=(l,n)=>{const f=fires(l.map(([k,x,yy,z,bowl,height,smoke])=>[k,{x,y:yy,z,bowl,height,smoke}]),'story:old temple '+n);f.visible=false;this.group.add(f);return f};
    this.states=[
      set([['altar',1.5,y+1.3,-1.6,1.9,5.6,1],['altar',5.4,y+.8,1.2,2.4,8.4,1],['altar',9.0,y+.4,-2.4,2.2,7.0,1],['altar',12.0,y-.4,2.2,1.9,5.6,1],['torch',.5,y-.2,3.9,.7,3.0,.4],['hearth',1.6,.3,.1,.9,2.0,.3],['altar',4.6,1.2,3.4,1.2,3.6,.4],['flue',5.2,y+2.8,-1,2.0,2.0,1],['flue',10.4,y+2.2,0,2.2,2.2,1]],'high'),
      set([['altar',1.6,y+1.2,1.9,2.2,7.2,1],['altar',4.6,y+1.2,-2.2,2.6,9.2,1],['altar',7.8,y+.6,1.4,2.8,10.4,1],['altar',10.6,y+.4,-2.0,2.3,7.6,1],['altar',12.8,y-.2,2.6,2.0,6.2,1],['torch',.4,y-.1,-4.4,.8,3.8,.4],['hearth',1.4,.3,0,1.1,2.8,.4],['altar',.6,y+1.4,-3.6,1.0,3.0,.7],['flue',4.6,y+3,0,2.2,2.2,1],['flue',9.4,y+2.6,-.6,2.4,2.4,1]],'turned'),
      set([['coals',4.0,.5,1.6,.9,.5,.5],['coals',7.4,.6,-1.8,1.1,.6,.5],['coals',10.8,.5,1.2,.8,.45,.5],['flue',5.4,2.4,0,1.5,1.6,.7],['flue',9.4,2.2,-.8,1.7,1.8,.7]],'out'),
    ];
    // From the potters' street the flames themselves are too small to be drawn: a glow over the edge of the rock, with the smoke in it.
    this.glow=new T.Mesh(new T.PlaneGeometry(74,56),new T.ShaderMaterial({name:'story: glow over the rock',transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,uniforms:{k:{value:0},t:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;uniform float k,t;void main(){vec2 p=vec2((v.x-.5)*2.,v.y*1.6-.14);float beat=.88+.07*sin(t*7.3)+.05*sin(t*11.9+1.);float core=exp(-dot(p*vec2(3.6,3.4),p*vec2(3.6,3.4)));float wide=exp(-dot(p*vec2(1.7,1.7),p*vec2(1.7,1.7)));float smoke=.72+.28*sin(p.y*7.-t*.7+sin(p.x*9.+t*.4)*1.3);vec3 c=vec3(1.,.40,.10)*core*1.1+vec3(1.,.28,.06)*wide*.42*smoke;float edge=smoothstep(1.,.7,abs(p.x))*smoothstep(1.46,1.1,p.y)*smoothstep(-.14,.05,p.y);gl_FragColor=vec4(c*k*beat*edge,1.);}'}));
    this.glow.material.userData.keepShader=true;this.glow.position.set(x+7,this.y+27,z);this.glow.renderOrder=39;this.glow.castShadow=this.glow.userData.castShadow=false;this.glow.raycast=()=>{};this.glow.visible=false;
    const add=g=>host.engine?.addWorld?host.engine.addWorld(g):host.world.add(g);add(this.group);add(this.glow);this.group.visible=false;
    for(const [wx,wz,hx,hz] of walls()){const [cx,cz]=inTemple(wx,wz);host.collision?.addOBB?.({cx,cz,halfW:hx,halfD:hz,rotY:temple.yaw,minY:this.y-1,maxY:this.y+4.4,tag:'story:old temple',isPassable:()=>!this.on,blocksCamera:false})}
    {const [cx,cz]=inTemple(1.1,0);host.collision?.addOBB?.({cx,cz,halfW:.2,halfD:1.4,rotY:temple.yaw,minY:this.y-1,maxY:this.y+3,tag:'story:old temple heat',isPassable:()=>!this.on,blocksCamera:false})}
  }
  _light(state){
    const n=this.host.engine?.nightLights;if(!n?.guests)return;n.guests=n.guests.filter(s=>s.story!=='temple');if(state===null)return;
    const p=[2.2,3.2,.7][state];for(const [u,v,h,k] of [[-1.6,0,1.9,1],[-2.2,-4.4,4.6,.8],[-2.2,4.4,4.6,.8],[5,0,8.5,1.6],[10,-7.6,4.4,.8]]){const [x,z]=inTemple(u,v);n.guests.push({x,y:this.y+h,z,power:p*k,own:true,story:'temple'})}
  }
  /** 0 burning, 1 the wind has turned, 2 out; null: as on every other day. */
  show(state){this._light(state);this.on=state!==null;this.group.visible=this.on;this.states.forEach((f,i)=>{f.visible=i===state});this.ember.visible=state===0||state===1;this.want=state===null?0:[.85,1,.10][state];if(state===null){this.glow.visible=false;this.k=0}}
  update(dt,eye){
    if(!this.on)return;this.t+=dt;this.k=(this.k??0)+(this.want-(this.k??0))*Math.min(1,dt*1.4);const u=this.glow.material.uniforms,d=Math.hypot(eye.x-this.glow.position.x,eye.z-this.glow.position.z);u.k.value=this.k*Math.min(1,Math.max(0,(d-70)/160));u.t.value=this.host.still?.()?0:this.t;this.glow.visible=u.k.value>.01;this.glow.rotation.y=Math.atan2(eye.x-this.glow.position.x,eye.z-this.glow.position.z);
    this.ember.material.color.setHSL(.045,1,.42+.10*Math.sin(this.t*3.1));
  }
}
