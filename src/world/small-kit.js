// Small things at eye level: a dozen trade pitches in the Agora and six
// working corners on the summit. Objects and their evidence are ranked in
// docs/coordination/verdure77-objects.md. The kinds are attested or
// plausible for the date. Where each one stands is invented.
//
// Shapes are in metres with the ground at y = 0. Colours are linear.
import {BoxGeometry,BufferAttribute,CatmullRomCurve3,ConeGeometry,CylinderGeometry,Group,IcosahedronGeometry,
  LatheGeometry,Mesh,Object3D,SphereGeometry,TorusGeometry,TubeGeometry,Vector2,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {kitMaterial,surfaced} from './sanctuary-surface.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],bark=[.115,.083,.055],willow=[.27,.175,.078],rush=[.20,.175,.075],
  clay=[.46,.20,.093],soot=[.024,.021,.019],hemp=[.41,.31,.17],hide=[.205,.098,.044],cream=[.70,.60,.41],
  marble=[.63,.60,.54],lime=[.72,.70,.65],iron=[.055,.05,.047],linen=[.50,.43,.31],wet=[.20,.205,.20],
  silver=[.36,.40,.42],garlic=[.68,.60,.50],onion=[.33,.125,.045],straw=[.52,.39,.17],green=[.14,.17,.06];

// A bulb with its dry neck, a tuft of root and ribs of papery skin.
// Garlic is squat and cloved, onions round with a brown sheen.
export function bulb(k,r,c,[x,y,z],{clove=false,dir=1,sides=8,turn=0,tilt=0}={}){
  const g=new LatheGeometry([[0,-.80],[.66,-.60],[.97,-.10],[.88,.32],[.30,.84],[.12,1.2],[.09,1.66]].map(([a,b])=>new Vector2(a*r,b*r*(clove?.86:.95))),sides);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getZ(i),p.getX(i)),h=p.getY(i)/r,m=1+(clove?.10:.035)*Math.cos(a*(clove?5:sides/2))*(h<.8?1:0);
    p.setXYZ(i,p.getX(i)*m,p.getY(i),p.getZ(i)*m);
  }
  g.computeVertexNormals();
  const spin=[tilt+(dir<0?Math.PI:0),turn,tilt*.6];
  k.add(g,c,[x,y,z],spin,1,.24);
  k.add(new ConeGeometry(r*.24,r*.34,5),[.24,.18,.11],[x,y-dir*r*.86,z],[dir>0?Math.PI:0,0,0]);
}

// Collects painted parts, then hands back one geometry.
export function kit(seed){
  const parts=[],rng=new RNG('kit/'+seed),pose=new Object3D();
  function add(g,colour,[x=0,y=0,z=0]=[],[a=0,b=0,c=0]=[],scale=1,shade=.16,grain=.06){
    const out=g.index?g.toNonIndexed():g;
    pose.position.set(x,y,z);pose.rotation.set(a,b,c);
    if(typeof scale==='number')pose.scale.setScalar(scale);else pose.scale.set(...scale);
    pose.updateMatrix();out.applyMatrix4(pose.matrix);
    const n=out.attributes.position.count,col=new Float32Array(n*3),k=1+rng.range(-shade,shade);
    for(let i=0;i<n;i+=3){
      const v=k*(1+rng.range(-grain,grain));
      for(let j=0;j<3;j++)for(let q=0;q<3;q++)col[3*(i+j)+q]=colour[q]*v;
    }
    out.setAttribute('color',new BufferAttribute(col,3));
    for(const name of Object.keys(out.attributes))if(!['position','normal','color'].includes(name))out.deleteAttribute(name);
    parts.push(out);
  }
  const box=(w,h,d,c,p,r)=>add(new BoxGeometry(w,h,d),c,p,r);
  const rod=(a,b,r,c,sides=6,end=r)=>{
    const p=new Vector3(...a),q=new Vector3(...b),g=new CylinderGeometry(end,r,p.distanceTo(q),sides);
    g.translate(0,p.distanceTo(q)/2,0);
    const o=new Object3D();o.position.copy(p);o.quaternion.setFromUnitVectors(new Vector3(0,1,0),q.sub(p).normalize());
    o.updateMatrix();g.applyMatrix4(o.matrix);add(g,c);
  };
  const cord=(pts,r,c,n=14,sides=5)=>add(new TubeGeometry(new CatmullRomCurve3(pts.map(p=>new Vector3(...p))),n,r,sides),c);
  const turn=(profile,c,p,r,sides=14)=>add(new LatheGeometry(profile.map(([x,y])=>new Vector2(x,y)),sides),c,p,r,1,.16,.008); // one clay body: no face of its own colour
  const ball=(r,c,p,s=[1,1,1],rot,detail=1)=>add(new IcosahedronGeometry(r,detail),c,p,rot,s);
  // Coiled rush or willow: rings of rope, so the weave shows in outline.
  function basket(r,h,c,p,{flare=.16,fill,lump=.04}={}){
    const rows=Math.max(4,Math.round(h/.032));
    for(let i=0;i<rows;i++){
      const t=i/(rows-1);
      add(new TorusGeometry(r*(1-flare+flare*t),h/rows*.62,5,16),c,[p[0],p[1]+h*(i+.5)/rows,p[2]],[Math.PI/2,0,0],1,.2);
    }
    add(new CylinderGeometry(r*.9,r*(1-flare),h*.7,14),c.map(v=>v*.45),[p[0],p[1]+h*.36,p[2]]);
    if(fill)for(let i=0;i<Math.round(r*r*.75/(lump*lump));i++){
      const a=i*2.4,d=r*.82*Math.sqrt(rng.random());
      if(fill===onion||fill===garlic){
        bulb({add},lump*rng.range(.78,1.0),fill,[p[0]+Math.cos(a)*d,p[1]+h*.80+.55*(r-d)*.35,p[2]+Math.sin(a)*d],{clove:fill===garlic,turn:a,tilt:rng.range(-1.5,1.5)});rng.range(0,3);continue;
      }
      ball(lump*rng.range(.8,1.15),fill,[p[0]+Math.cos(a)*d,p[1]+h*.80+.55*(r-d)*.35,p[2]+Math.sin(a)*d],[1,rng.range(.75,1),1],[rng.range(0,3),0,0],lump<.03?0:1);
    }
  }
  // The finer kit of the sanctuaries gives surfaces a material. Here a shared model
  // may ask for one, and only its colour counts.
  const as=(_kind,draw)=>draw();
  return {coarse:true,rng,add,box,rod,cord,turn,ball,basket,as,done(){
    const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g;
  }};
}

export const objects={
  // A bowed pole across two loads, put down with the ropes slack.
  yoke(k,empty){
    k.cord([[-.78,.05,.42],[-.3,.11,.40],[.3,.11,.38],[.78,.05,.36]],.021,wood,16,7);
    for(const s of [-1,1]){
      k.basket(.21,.27,willow,[s*.52,0,0],empty?{}:{fill:s<0?onion:[.16,.022,.045],lump:.034});
      for(const e of [-1,1])k.cord([[s*.52+e*.2,.26,0],[s*.52+e*.13,.40,.12],[s*.6,.21,.36],[s*.72,.07,.385]],.0065,hemp,10);
    }
  },
  // Thrushes and quail were sold live and plucked.
  birdCages(k){
    for(const [x,y,z,turn] of [[0,0,0,.1],[.47,0,.07,-.25],[.2,.37,.02,.3]]){
      const w=.21,h=.33;
      k.box(.44,.022,.44,pale,[x,y+.012,z],[0,turn,0]);
      const c=Math.cos(turn),s=Math.sin(turn),at=(u,v,q)=>[x+c*u+s*q,y+v,z-s*u+c*q];
      for(let i=0;i<8;i++){
        const t=-w+2*w*i/7;
        for(const e of [-w,w]){k.rod(at(t,.02,e),at(t,h,e),.0042,willow,4);k.rod(at(e,.02,t),at(e,h,t),.0042,willow,4)}
        k.rod(at(t,h,-w),at(t,h,w),.0042,willow,4);
      }
      for(const v of [.12,.23,h])for(const e of [-w,w]){k.rod(at(-w,v,e),at(w,v,e),.0055,bark,4);k.rod(at(e,v,-w),at(e,v,w),.0055,bark,4)}
      for(let i=0;i<3;i++){
        const p=at(k.rng.range(-.12,.12),.075,k.rng.range(-.12,.12)),a=k.rng.range(0,6);
        k.ball(.052,[.145,.10,.057],p,[1.35,.92,.9],[0,a,0]);
        k.ball(.026,[.12,.08,.045],[p[0]+Math.cos(a)*.066,p[1]+.045,p[2]-Math.sin(a)*.066]);
      }
    }
  },
  // A wet slab on two stones, and a block with the knife left in it.
  fishStall(k){
    for(const s of [-1,1])k.box(.17,.55,.48,marble.map(v=>v*.62),[s*.42,.275,0],[0,.03*s,0]);
    k.box(1.18,.085,.64,wet,[0,.60,0],[.07,0,0]);
    for(let i=0;i<15;i++){
      const x=-.50+.072*i,l=k.rng.range(.085,.125),z=k.rng.range(-.06,.04),y=.665-z*.07;
      k.ball(l,silver,[x,y,z],[.20,.17,1],[0,k.rng.range(-.12,.12),0]);
      k.add(new ConeGeometry(.026,.055,4),silver.map(v=>v*.7),[x,y,z+l*1.02],[-Math.PI/2,0,0],[1,1,.3]);
    }
    k.ball(.115,[.31,.045,.04],[.43,.685,.17],[1,.4,.8]);
    k.add(new CylinderGeometry(.235,.225,.15,16),pale,[.98,.53,.18]);
    for(let i=0;i<3;i++)k.rod([.98+.12*Math.cos(i*2.1),.46,.18+.12*Math.sin(i*2.1)],[.98+.2*Math.cos(i*2.1),0,.18+.2*Math.sin(i*2.1)],.026,wood);
    k.box(.21,.045,.006,iron,[1.0,.645,.15],[0,.5,.45]);
    k.rod([1.08,.69,.10],[1.16,.735,.055],.013,wood);
    k.basket(.23,.24,rush,[-.86,0,.23],{fill:silver,lump:.038});
  },
  // Plaited garlic and onions on a rail between two crossed trestles.
  garlicRail(k){
    for(const s of [-1,1])for(const e of [-1,1])k.rod([s*.86,0,e*.34],[s*.80,1.62,-e*.05],.023,wood);
    k.rod([-.97,1.54,0],[.97,1.54,0],.021,wood,7);
    for(let i=0;i<8;i++){
      const x=-.70+.2*i,red=i%3===1,n=k.rng.int(5,10);
      k.cord([[x,1.56,0],[x+.012,1.3,.03],[x,1.5-n*.083,.015]],.010,straw,8);
      for(let j=0;j<n;j++)for(const s of [-1,1])
        bulb(k,red?.036:.029,red?onion:garlic,[x+s*.034,1.43-j*.083-(s>0?.03:0),.018+k.rng.range(-.02,.02)],{clove:!red,turn:j*2.1+s,tilt:.35*s});
    }
    k.basket(.25,.22,willow,[-.32,0,.13],{fill:garlic,lump:.034});
    k.basket(.22,.20,willow,[.26,0,.05],{fill:onion,lump:.042});
  },
  // Soft cheese is drained and sold in the basket that shaped it. A larger
  // wheel, marked by the plait, has been cut into.
  cheeses(k){
    k.box(1.15,.035,.52,pale,[0,.42,0]);
    for(const s of [-1,1])for(const e of [-1,1])k.rod([s*.47,.41,e*.18],[s*.54,0,e*.24],.021,wood);
    k.box(1.02,.007,.54,linen,[0,.441,.02]);
    for(let i=0;i<4;i++){
      const x=-.41+.19*i,z=-.11+.03*(i%2);
      k.basket(.085,.075,rush,[x,.444,z],{flare:.2});
      k.add(new SphereGeometry(.076,14,5,0,6.2832,0,Math.PI/2),cream,[x,.505,z],[],[1,.42,1],.05);
    }
    const wheel=(x,y,z,r,h,from,sweep)=>{
      k.add(new LatheGeometry([[0,0],[r*.94,0],[r,h*.14],[r*.985,h*.3],[r,h*.42],[r*.985,h*.56],[r,h*.7],[r*.985,h*.84],[r*.92,h],[0,h]].map(p=>new Vector2(...p)),26,from,sweep),
        [.60,.44,.20],[x,y,z],[],1,.05);
      if(sweep<6)for(const a of [from,from+sweep])k.box(.004,h*.94,r*.95,cream,[x+Math.sin(a)*r*.475,y+h/2,z+Math.cos(a)*r*.475],[0,a,0]);
    };
    wheel(.36,.445,-.06,.135,.085,.5,5.3);
    wheel(.08,.445,.14,.105,.07,0,6.2832);wheel(.09,.515,.145,.10,.065,1,6.2832);
    wheel(.36,.447,.10,.12,.08,-.35,.6);
    k.box(.16,.026,.004,iron,[-.14,.460,.17],[1.4,.5,0]);
    k.rod([-.23,.462,.135],[-.32,.468,.085],.012,wood);
  },
  // Whole goat skins, hair inwards, tied where the neck and legs came off.
  // Full skins sag flat on the ground. An emptied one lies in folds.
  wineskins(k,spent){
    const skin=(x,z,a,s,full)=>{
      const g=new SphereGeometry(1,26,18),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const u=p.getX(i),q=p.getZ(i);let v=p.getY(i);
        // Shoulders taper to the neck at +x, haunches stay broad.
        const w=(u>0?1-.52*u*u:1-.10*u*u),fold=.028*Math.sin(9*u+4*q)+.018*Math.sin(17*q-6*u);
        v=v<0?Math.max(v,-.55)*.9:v*(full?1:.42)+fold*(full?.5:1.8);
        p.setXYZ(i,.37*u+.04*u*u,.155*(v+.50),.205*q*w*(full?1:1.12)+.02*Math.sin(5*u));
      }
      g.computeVertexNormals();
      const c=Math.cos(a),n=Math.sin(a),at=(u,v,q)=>[x+(c*u+n*q)*s,v*s,z+(-n*u+c*q)*s];
      k.add(g,hide,[x,0,z],[0,a,0],s,.08);
      const y=full?.11:.055;
      k.rod(at(.33,y,0),at(.50,y+.055,.02),.047*s,hide,10,.024*s);
      k.rod(at(.50,y+.055,.02),at(.56,y+.09,.03),.022*s,hide,8,.034*s);
      k.add(new TorusGeometry(.027*s,.009*s,6,12),hemp,at(.50,y+.057,.02),[0,a+Math.PI/2,0]);
      for(const e of [-1,1])for(const [u,d,l] of [[.20,.12,.15],[-.27,.14,.19]]){
        const from=at(u,.06,e*d),to=at(u+(u>0?.07:-.09),.022,e*(d+l));
        k.rod(from,to,.040*s,hide,8,.015*s);
        k.ball(.021*s,hide,at(u+(u>0?.08:-.10),.022,e*(d+l+.02)));
        k.add(new TorusGeometry(.018*s,.006*s,5,8),hemp,at(u+(u>0?.063:-.08),.026,e*(d+l*.88)),[0,a,0]);
      }
    };
    skin(0,0,.2,1,true);
    skin(.24,.52,-.35,.88,!spent);
    k.turn([[0,0],[.045,.004],[.05,.03],[.09,.075],[.098,.10],[.09,.10],[.045,.04],[0,.036]],[.045,.03,.026],[-.52,0,.30]);
  },
  // A pierced clay stand holding coals, and the pot it blackened.
  // Cold, the pot stands beside it with the lid askew.
  brazier(k,cold){
    const lift=cold?-.295:0,over=cold?-.38:0;
    k.turn([[.165,0],[.155,.03],[.115,.07],[.105,.13],[.16,.18],[.185,.255],[.182,.27],[.165,.262],[.14,.20],[0,.185]],clay);
    for(let i=0;i<5;i++)k.box(.034,.05,.02,soot,[.112*Math.cos(i*1.257),.105,.112*Math.sin(i*1.257)],[0,-i*1.257+Math.PI/2,0]);
    for(let i=0;i<14;i++)k.ball(.03,i%(cold?2:4)?soot:[.42,.40,.37],[.10*Math.cos(i*2.4)*Math.sqrt(i/14),.215,.10*Math.sin(i*2.4)*Math.sqrt(i/14)],[1,.7,1],[i,0,0],0);
    for(let i=0;i<3;i++)k.box(.036,.055,.045,clay,[.165*Math.cos(i*2.09),.285,.165*Math.sin(i*2.09)],[0,-i*2.09,0]);
    k.turn([[0,.295],[.09,.305],[.142,.36],[.146,.41],[.115,.465],[.10,.485],[.118,.515],[.108,.515],[.09,.485],[0,.47]],[.10,.052,.032],[over,lift,0]);
    for(const s of [-1,1])k.add(new TorusGeometry(.033,.0085,5,10,Math.PI),[.09,.05,.03],[over+s*.118,.475+lift,0],[0,0,-s*Math.PI/2]);
    k.turn([[0,0],[.13,.004],[.155,.035],[.148,.042],[.12,.018],[0,.014]],clay,[.41,0,.12]);
    k.rod([.33,.02,.06],[.52,.055,.17],.008,pale,5);
  },
  charcoal(k){
    for(const [x,z,s] of [[0,0,1],[.44,.16,.86]]){
      k.turn([[0,0],[.22*s,.01],[.255*s,.12],[.24*s,.36*s],[.20*s,.52*s],[.215*s,.57*s],[.18*s,.56*s],[.155*s,.48*s]],[.105,.083,.058],[x,0,z],[0,s,.04],11);
      for(let i=0;i<20;i++)k.ball(.045,soot,[x+.15*s*Math.cos(i*2.4)*Math.sqrt(i/20),.51*s+k.rng.range(-.01,.03),z+.15*s*Math.sin(i*2.4)*Math.sqrt(i/20)],[1,.7,.8],[i,i,0],0);
    }
    for(let i=0;i<26;i++)k.ball(k.rng.range(.012,.036),soot,[k.rng.range(-.35,.85),.012,k.rng.range(.2,.65)],[1,.6,.8],[i,0,0],0);
  },
  // Brushwood tied for the altar and the kitchen.
  faggots(k){
    for(const [x,y,z] of [[0,.15,0],[.34,.15,.03],[.17,.41,.01]]){
      for(let i=0;i<22;i++){
        const a=i*2.4,r=.13*Math.sqrt(i/22),u=k.rng.range(-.03,.03),l=k.rng.range(.40,.56);
        k.rod([x+Math.cos(a)*r,y+Math.sin(a)*r,z-l],[x+Math.cos(a)*r*1.2+u,y+Math.sin(a)*r*1.15,z+l],k.rng.range(.006,.017),i%3?bark:[.21,.165,.11],5);
      }
      for(const e of [-.25,.24])k.add(new TorusGeometry(.140,.0085,5,16),hemp,[x,y,z+e]);
    }
  },
  besom(k){
    k.rod([0,.03,0],[.10,1.22,.30],.014,pale,7);
    for(let i=0;i<34;i++){
      const a=i*2.4,r=.03+.09*Math.sqrt(i/34);
      k.rod([.028,.36,.085],[Math.cos(a)*r-.03,.008,Math.sin(a)*r-.02],.0034,bark,4,.0018);
    }
    k.add(new TorusGeometry(.026,.009,5,10),hemp,[.027,.335,.08],[1.35,0,0]);
    for(let i=0;i<30;i++)k.box(.05,.005,.007,i%3?straw:green,[-.28+k.rng.range(-.2,.2),.008,k.rng.range(-.2,.2)],[0,k.rng.range(0,6),k.rng.range(-.2,.2)]);
  },
  // A donkey's wooden saddle, taken off and stood on its panels.
  packSaddle(k){
    for(const z of [-.25,.25]){
      for(const s of [-1,1])k.cord([[0,.55,z],[s*.13,.47,z],[s*.27,.24,z],[s*.33,.02,z]],.024,wood,10,6);
      for(const s of [-1,1])k.rod([s*.04,.50,z],[-s*.07,.66,z],.018,wood);
    }
    for(const s of [-1,1])for(const [x,y] of [[.10,.485],[.205,.36],[.295,.17]])k.box(.062,.022,.74,pale,[s*x,y,0],[0,0,-s*(x<.15?.75:1.12)]);
    // Straw-stuffed pads under the boards, quilted with cord.
    for(const s of [-1,1]){
      k.ball(.12,linen.map(v=>v*.72),[s*.235,.17,0],[.42,1.45,2.55],[0,0,s*.30],2);
      for(const z of [-.18,0,.18])k.cord([[s*.13,.33,z],[s*.21,.25,z],[s*.29,.13,z],[s*.30,.03,z]],.006,hemp,8,4);
    }
    for(const z of [-.10,.12])k.cord([[-.34,.10,z],[-.27,.29,z],[-.10,.52,z],[.10,.52,z],[.27,.29,z],[.34,.10,z]],.011,hide,18,5);
    k.cord([[.33,.12,.2],[.46,.02,.28],[.62,.015,.12],[.50,.015,-.1],[.7,.015,-.2]],.009,hemp,20);
  },
  // Raised bosses for the ropes, and the drafted edge left to protect it.
  // A second one split along a flaw and was left where it lay.
  marbleBlock(k,split){
    for(const x of [-.42,.42])k.box(.13,.11,.78,wood,[x,.055,0],[0,.04*x,0]);
    if(split){
      for(const s of [-1,1]){
        const g=new BoxGeometry(.58,.44,.59,5,4,4),p=g.attributes.position;
        for(let i=0;i<p.count;i++)if(p.getX(i)*s<-.28)
          p.setX(i,p.getX(i)+s*(.07*Math.sin(9*p.getY(i)+3)+.045*Math.sin(13*p.getZ(i))+.05));
        g.computeVertexNormals();
        k.add(g,marble,[s*(s>0?.36:.31),s>0?.31:.335,s>0?.05:0],[0,s>0?.12:0,s>0?-.09:0]);
      }
    }else k.box(1.19,.44,.59,marble,[0,.335,0]);
    if(!split)for(const z of [-1,1]){
      k.box(1.06,.32,.026,marble.map(v=>v*.93),[0,.335,z*.303]);
      for(const x of [-.27,.27])k.box(.12,.13,.10,marble,[x,.35,z*.34]);
    }
    if(!split)k.box(1.0,.002,.012,[.33,.05,.03],[0,.556,.12]);
    for(let i=0;i<120;i++){
      const a=k.rng.range(0,6.283),r=.36+.85*k.rng.random()**1.7;
      k.ball(k.rng.range(.007,.030),lime,[1.25*r*Math.cos(a),.008,r*Math.sin(a)],[1.3,.4,.8],[0,a*3,0],0);
    }
    if(split)return;
    k.rod([.30,.60,-.03],[.44,.60,.10],.014,pale,7);
    k.add(new CylinderGeometry(.052,.058,.12,10),wood,[.27,.605,-.055],[0,.8,Math.PI/2]);
    for(let i=0;i<4;i++)k.rod([-.36+.07*i,.567,-.15],[-.31+.07*i,.567,.05+.02*i],.0085,iron,6,.005);
  },
  // Runners, rollers and rope for moving a block by hand.
  sledge(k){
    for(const s of [-1,1]){
      k.box(.11,.13,1.9,wood,[s*.36,.185,0]);
      k.box(.11,.115,.28,wood,[s*.36,.245,-1.02],[.55,0,0]);
    }
    for(const z of [-.7,-.2,.3,.78])k.box(.92,.075,.13,pale,[0,.285,z],[0,.02*z,0]);
    for(const z of [-.62,.1,.72])k.rod([-.58,.06,z],[.58,.06,z+.05],.06,bark,9);
    for(let i=0;i<5;i++)k.add(new TorusGeometry(.215-.01*(i%2),.021,6,22),hemp,[.02,.345+.036*i,.03],[Math.PI/2+.03*(i%3),0,i]);
    k.cord([[.22,.36,.05],[.44,.33,.3],[.62,.03,.5],[.95,.02,.38],[1.15,.02,.72]],.019,hemp,24,6);
  },
  // The commissioners bought whitened boards to write the accounts on.
  accounts(k){
    for(const s of [-1,1])k.rod([s*.21,0,.17],[s*.17,.86,-.05],.016,wood);
    k.rod([0,0,-.33],[0,.82,-.05],.016,wood);
    k.box(.60,.44,.018,lime,[0,.60,.075],[-.25,0,0]);
    for(const e of [-1,1]){k.box(.63,.026,.026,wood,[0,.60+e*.22,.075-e*.055],[-.25,0,0]);k.box(.026,.46,.026,wood,[e*.305,.60,.075],[-.25,0,0])}
    for(let i=0;i<9;i++)for(const s of [-1,1]){
      const v=.16-.038*i,l=k.rng.range(.13,.21);
      k.box(l,.009,.002,soot,[s*.14-.105+l/2,.60+v,.0855-v*.255],[-.25,0,0]);
    }
    for(const s of [-1,1])for(const e of [-1,1])k.rod([.72+s*.15,.36,.05+e*.11],[.72+s*.19,0,.05+e*.15],.017,wood);
    k.box(.40,.032,.30,pale,[.72,.375,.05]);
    k.turn([[0,0],[.034,.002],[.036,.045],[.024,.056],[.018,.05],[0,.04]],soot,[.80,.391,.0]);
    k.rod([.60,.396,.10],[.75,.399,.14],.004,straw,4);
  },
};

// Things left on the ground. A trodden scatter under every food pitch.
function waste(k,r){
  for(let i=0;i<70;i++){
    const a=k.rng.range(0,6.283),d=r*Math.sqrt(k.rng.random()),p=[Math.cos(a)*d,.006,Math.sin(a)*d],t=i%7;
    if(t<3)k.box(k.rng.range(.03,.10),.003,.006,straw,p,[0,a*5,0]);
    else if(t<5)k.ball(.008,[.045,.032,.02],p,[1.4,.8,.9],[0,a,0],0);
    else if(t<6)k.box(.045,.004,.022,garlic.map(v=>v*.8),p,[.1,a*3,.1]);
    else k.box(.05,.006,.035,clay,p,[.06,a*2,0]);
  }
}

// [x, z, clear radius, facing, objects at their offsets, litter]
// In the Agora x and z are a stall. findClear works outwards from it, so each
// group ends up on worn ground beside a counter, not alone in the open.
export const pitches=[
  ['fish',-349,-430,1.5,.7,[['fishStall',0,0,0]],1],
  ['garlic',-356,-436,1.35,2.2,[['garlicRail',0,0,0]],1],
  ['cheese',-324,-399,1.35,-.8,[['cheeses',0,0,0],['besom',-.82,.3,.6]],1],
  ['wine',-366,-457,1.3,1.1,[['wineskins',0,0,0]]],
  ['poultry',-332,-401,1.25,.3,[['birdCages',-.2,0,.2]],1],
  ['kitchen',-323,-452,1.3,-1.6,[['brazier',-.3,.1,0],['faggots',.45,-.25,1.3]],1],
  ['charcoal',-363,-430,1.35,2.8,[['charcoal',-.2,0,0]]],
  ['porter',-366,-441,1.15,-.4,[['yoke',0,0,0]]],
  ['saddle',-344,-385,1.2,1.9,[['packSaddle',-.1,0,0]]],
  ['porter-south',-339,-370,1.15,1.3,[['yoke',0,0,0,1]]],
  ['firewood',-372,-436,1.2,.5,[['faggots',-.15,0,.2],['besom',.75,.2,2]]],
  ['supper',-324,-391,1.2,2.4,[['brazier',0,0,.4,1],['wineskins',.2,.62,1,1]],1],
  ['north-yard',-49,-53,2.1,.4,[['marbleBlock',-.4,.2,0],['sledge',.75,-1.0,1.5]]],
  ['accounts',-57,-51,1.2,-2.6,[['accounts',-.3,0,0]]],
  ['west-yard',-50,9,1.7,-.3,[['marbleBlock',0,0,.2,1]]],
  // Wood and water for the great altar, and sweepings from the east porch.
  ['altar-wood',21,-50,1.5,.9,[['faggots',-.4,0,.1],['faggots',.55,.35,1.1],['yoke',.2,-1.0,.3,1]]],
  ['south-yard',12,29,1.8,.2,[['marbleBlock',-.3,0,.5],['besom',.9,.5,1.2]]],
  ['east-porch',47,16,1.3,-1.2,[['besom',.3,0,.4],['accounts',-.6,-.1,.3]]],
];

export function smallKitSite([name,,,radius,,items,litter]){
  const k=kit(name),parts=[];
  for(const [i,[shape,x,z,yaw,variant]] of items.entries()){
    const one=kit(name+'/'+i);
    objects[shape](one,variant);
    const g=one.done();
    g.rotateY(yaw);g.translate(x,0,z);
    parts.push(g);
  }
  if(litter){waste(k,radius*.98);parts.push(k.done())}
  const g=mergeGeometries(parts);
  g.name='small-kit:'+name;
  return g;
}

// Look outwards from the intended spot until the whole footprint is level,
// unbuilt and off the paved ways.
export function findClear([,x0,z0,radius],{soil,walkableHeightAt,collisionWorld,reach=9}){
  const free=(x,z)=>{
    const y=soil(x,z);
    for(let i=0;i<9;i++){
      const a=i*Math.PI/4,r=i<8?radius*.9:0,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r,h=soil(u,v);
      if(!(h>0)||Math.abs(h-y)>.05+.05*radius||Math.abs(walkableHeightAt(u,v,'wheel')-h)>.05)return false;
    }
    const hit=collisionWorld?.resolveCapsule(x,z,y,radius,1.6);
    return !hit?.hitCount||/^(traffic|resident):/.test(hit.hitTag??'');
  };
  for(let i=0;i<260;i++){
    const a=i*2.39996,r=reach*Math.sqrt(i/260),x=x0+Math.cos(a)*r,z=z0+Math.sin(a)*r;
    if(free(x,z))return [x,z];
  }
  return null;
}

export function createSmallKit({root,soil,walkableHeightAt,collisionWorld}){
  const group=new Group(),placed=[],up=new Vector3(0,1,0),normal=new Vector3();
  group.name='small-kit';
  // Wood, wicker, hide and marble in the grain of the finer kit.
  const material=kitMaterial();
  for(const site of pitches){
    const spot=findClear(site,{soil,walkableHeightAt,collisionWorld});
    if(!spot)continue;
    const [name,,,radius,yaw]=site,[x,z]=spot,y=soil(x,z),mesh=new Mesh(surfaced(smallKitSite(site)),material);
    mesh.name='small-kit:'+name;
    mesh.position.set(x,y-.004,z);
    normal.set(soil(x-.6,z)-soil(x+.6,z),1.2,soil(x,z-.6)-soil(x,z+.6)).normalize();
    mesh.quaternion.setFromUnitVectors(up,normal);
    mesh.rotateY(yaw);
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
    // The footprint keeps later pitches and plants away. People brush past
    // the edge, so the solid part is a little smaller.
    collisionWorld?.addCylinder({cx:x,cz:z,radius:radius*.72,minY:y-.1,maxY:y+.9,tag:'agora:small-kit',blocksCamera:false});
    placed.push({name,x,z,radius});
  }
  group.userData.placed=placed;
  root.add(group);
  return group;
}
