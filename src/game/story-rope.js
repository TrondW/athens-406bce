// The red rope. Two archers sweep the Agora with a cord dipped in ruddle, to
// drive loiterers up to the Pnyx (Aristophanes, Acharnians 21-22). They walk a
// little slower than a man who hurries. Whom it touches is marked, no more.
import * as THREE from 'three/webgpu';
import {people as names,asides} from './story-text.js';
import {spots} from './story-acts.js';
export const way=[[-376,-491],[-377,-473],[-386,-463],[-404,-445],[-422,-428],[-437,-422],[-441,-404],[-441,-386],[-444,-381],[-456,-369],[-457,-351],[-458,-333],[-459,-315],[-457,-297],[-459,-279],[-459,-261],[-464,-243],[-468,-230]];
// From the end of the archers' round up to the way in.
const up=[[-482,-202],[-494,-174],[-520,-146],[-546,-118],[-566,-92],[-586,-64],[-594,-42],[-600,-16]];
// Men on their way there: metres along the way at the start, side, pace.
const goers=[[34,-1.1,.98],[52,1.3,.86],[56,.2,.90],[96,-1.4,.70],[150,1.0,.92],[205,-.8,.66],[210,.6,.70]];
const N=22,half=1.9;
export class Rope{
  constructor(story){
    this.story=story;this.i=1;this.s=0;this.d=14;const g=this.geometry=new THREE.BufferGeometry();
    this.pos=new Float32Array((N+1)*4*3);g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));
    const idx=[];for(let i=0;i<N;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4;idx.push(a,b,a+4,b,b+4,a+4)}g.setIndex(idx);g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(this.pos.length).fill(.577),3));
    this.mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x8e1f16,roughness:.45,side:THREE.DoubleSide}));this.mesh.name='story:red rope';this.mesh.frustumCulled=false;this.mesh.castShadow=true;
    this.length=way.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-way[i][0],p[1]-way[i][1]),0);
    this.sides=[-1,1].map((k,i)=>{const [x,z]=this._at(k,0);story.cast.place('rope-'+(i+1),{x,z,yaw:this.yaw,clip:'idle',who:names['rope-'+(i+1)].who,ghost:true});return k});
    story.xp.engine.addWorld(this.mesh);
    // The whole square is going up the hill, some of them slowly.
    goers.forEach(([d,side,pace],i)=>{
      const id='goer-'+(i+1),[x,z]=this._at(side/half,d);let n=0,m=0;while(n<way.length-1&&m<=d){n++;m+=Math.hypot(way[n][0]-way[n-1][0],way[n][1]-way[n-1][1])}
      story.cast.place(id,{x,z,yaw:this.yaw,clip:'idle',who:names[id].who,ghost:true});
      const end=spots.wayIn,a=i*2.4;
      story.cast.walk(id,[...way.slice(n),...up].map(([x,z])=>[x+side*.8,z+side*.4]).concat([[end[0]+5+Math.cos(a)*2.2,end[1]-7+Math.sin(a)*2.2]]),{pace,then:()=>story.cast.clip(id,i%2?'listen':'talk')});
    });
    this._at(0,this.d);
  }
  _at(side,d){
    let k=0;while(k<way.length-2){const l=Math.hypot(way[k+1][0]-way[k][0],way[k+1][1]-way[k][1]);if(d<l)break;d-=l;k++}
    const [ax,az]=way[k],[bx,bz]=way[k+1],l=Math.hypot(bx-ax,bz-az),t=Math.min(1,d/l),ux=(bx-ax)/l,uz=(bz-az)/l;this.yaw=Math.atan2(ux,uz);this.mid=[ax+(bx-ax)*t,az+(bz-az)*t];this.u=[ux,uz];
    return [this.mid[0]-uz*side*half,this.mid[1]+ux*side*half];
  }
  update(dt){
    const S=this.story,C=S.cast,me=S.xp.walker.worldPos;
    if(!S.holds.size){
      // They give him a start, and close up on a man who dawdles.
      this.s+=dt;const gap=Math.hypot(me.x-this.mid[0],me.z-this.mid[1]);this.d+=dt*(this.s<4?0:gap>32?1.35:gap<3?.55:.92);
    }
    if(this.d>this.length)return this.end();
    const heads=this.sides.map((k,i)=>{
      const id='rope-'+(i+1),[x,z]=this._at(k,this.d),p=C.head(id),s=C.people?.get(id);if(p.x==null)return null;
      if(s&&Math.hypot(p.x-x,p.z-z)>.35){if(s.path){s.path.points[0]=[x,z];s.path.pace=Math.min(1.9,.7+Math.hypot(p.x-x,p.z-z)*.9)}else C.walk(id,[[x,z]],{pace:1})}
      return p});
    this._at(0,this.d);
    if(heads[0]&&heads[1]){
      const [a,b]=heads,g=(x,z)=>C.ground(x,z),ya=g(a.x,a.z)+.86,yb=g(b.x,b.z)+.86,o=[[0,.013],[.013,0],[0,-.013],[-.013,0]];
      for(let i=0;i<=N;i++){const t=i/N,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=ya+(yb-ya)*t-1.36*(t-t*t)+.02*Math.sin(this.s*5+t*7)*(t-t*t)*4;o.forEach(([h,v],k)=>{const j=(i*4+k)*3;this.pos[j]=x+this.u[0]*h;this.pos[j+1]=y+v;this.pos[j+2]=z+this.u[1]*h})}
      this.geometry.attributes.position.needsUpdate=true;
      // Does it touch him?
      if(!S.state.flags.rope&&!S.holds.size&&this.s>6){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((me.x-a.x)*dx+(me.z-a.z)*dz)/l));if(Math.hypot(a.x+dx*t-me.x,a.z+dz*t-me.z)<.5){S.state.flags.rope=true;S.aside(asides.painted,5.5)}}
    }
  }
  end(){if(this.over)return;this.over=true;this.mesh.removeFromParent();this.geometry.dispose();for(const i of [1,2])this.story.cast.remove('rope-'+i)}
}
