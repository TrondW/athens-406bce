// What late.js shows: Archias at the harbour, the neighbours with their bowls,
// and the stone with the name of Lykos on the Acropolis.
import * as T from 'three';
import {Crowd} from '../sets/crowd.js';
import {homeAt,homeYaw} from '../../world/home-site.js';
import {GRID} from '../../ui/look.js';
import {spots,words} from './late.js';
const places=[[8.4,1.35],[9.5,1.25],[10.6,.9],[10.1,2.4]];
const clay=0xb0673f,marble=0xe9e2d2,bronze=0x9a6a2f;
function letters(list,w,h){
  const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const g=c.getContext('2d'),n=Math.max(...list.map(l=>l.length)),dx=c.width*.90/n,dy=Math.min(dx*1.35,c.height*.94/list.length);
  g.font='600 '+Math.round(Math.min(dx,dy)*.98)+'px '+GRID;g.textAlign='center';g.textBaseline='middle';
  // Each letter stands under another, as in a stoichedon inscription. Cut, and painted red.
  list.forEach((l,j)=>[...l].forEach((ch,i)=>{const x=c.width*.05+(i+.5)*dx,y=c.height*.03+(j+.5)*dy;g.fillStyle='#ffffff44';g.fillText(ch,x+1.5,y+2);g.fillStyle='#8f2f20';g.fillText(ch,x,y)}));
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,transparent:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2}));m.name='story:letters';return m;
}
/** Local: the letters look towards +z. */
export function gift(g){
  const G=new T.Group(),mat=(c,r=.75,metal=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:metal}),add=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=o.userData.castShadow=true;o.name='story:gift';G.add(o);return o},turn=(l,n=36)=>new T.LatheGeometry(l.map(p=>new T.Vector2(...p)),n);
  const M=mat(marble),B=mat(bronze,.38,.8);add(new T.BoxGeometry(.72,.34,.62),mat(0xa9a08c,.9),0,.02,0);let w=.42,h=.62,y=1.0,z=.176;
  if(g.kind==='plaque'){add(new T.BoxGeometry(.09,1.3,.09),mat(0x6b4a30,.9),0,.8,0);add(new T.BoxGeometry(.50,.62,.035),mat(clay),0,1.24,.06);w=.46;h=.56;y=1.24;z=.081}
  else if(g.kind==='basin'){add(turn([[.0,0],[.20,0],[.21,.04],[.135,.10],[.115,.40],[.13,.70],[.20,.76],[.42,.84],[.46,.93],[.45,.95],[.40,.93],[.30,.88],[0,.86]]),M,0,.18,0);add(new T.BoxGeometry(.60,.46,.10),M,0,.42,.33);w=.56;h=.42;y=.42;z=.383}
  else{add(new T.BoxGeometry(.44,1.42,.34),M,0,.90,0);add(new T.BoxGeometry(.54,.10,.44),M,0,1.66,0);
    add(turn([[0,0],[.07,.0],[.10,.06],[.115,.15],[.10,.23],[.06,.27],[0,.27]],24),B,0,1.72,0);const head=add(new T.SphereGeometry(.083,22,16),B,0,2.03,.012);head.scale.set(1.08,.92,.95);
    for(const s of [-1,1]){add(new T.TorusGeometry(.030,.008,8,18),B,s*.034,2.04,.083);add(new T.SphereGeometry(.013,10,8),mat(0x2a1a12,.3),s*.034,2.04,.086);const v=add(new T.SphereGeometry(.10,18,14),B,s*.085,1.86,-.012);v.scale.set(.34,1.05,.72);v.rotation.z=s*.12}
    const b=add(new T.ConeGeometry(.013,.04,8),B,0,2.012,.096);b.rotation.x=2.5}
  const L=letters(words(g),w,h);L.position.set(0,y,z);G.add(L);return G;
}
export class Show{
  constructor(life,w){
    this.key=w.key;this.id=w.id;const host=life.host;this.host=host;
    if(w.id==='gift'){
      const m=this.mesh=gift(w.g),[x,z]=spots.gift,E=host.engine;m.position.set(x,host.ground(x,z),z);m.rotation.y=.2;this.rot=m.rotation.y;
      const c=host.collision;if(c?.addOBB){const f=c.late??=(()=>{const f={open:true};c.addOBB({cx:x,cz:z,halfW:.36,halfD:.31,rotY:this.rot,minY:m.position.y-1,maxY:m.position.y+2,tag:'story:his stone',isPassable:()=>f.open});return f})();f.open=false}
      const show=()=>{if(!this.over)(E?.addWorld?o=>E.addWorld(o):o=>host.world.add(o))(m)},all=[];m.traverse(o=>o.isMesh&&all.push(o));E?.linkMeshes?E.linkMeshes(all).then(show,show):show();return;
    }
    const plan=w.id==='archias'?[{x:spots.archias[0],z:spots.archias[1],yaw:.15,act:'idle',things:[],who:{seed:4111,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0xefe6d0,border:0x4c2f5a,pattern:3,shod:true,tall:1.03}}]:
      w.who.map((p,i)=>{const [u,v]=places[i],[x,z]=homeAt(u,v);return {x,z,yaw:homeYaw(Math.atan2(7.2-u,1.4-v)),act:'idle',things:['hand-empty'],who:p.who}});
    this.crowd=new Crowd(host,{id:'late-'+w.id,plan,moods:{on:m=>[m.a.act,0]}});this.crowd.set('on');
  }
  update(dt){if(!this.crowd)return;const w=this.host.xp?.walker?.worldPos;if(w)this.crowd.shy(w);this.crowd.update(dt)}
  end(){this.over=true;this.crowd?.end();const m=this.mesh;if(m){m.removeFromParent();m.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}});if(this.host.collision?.late)this.host.collision.late.open=true}}
}
export {places};
