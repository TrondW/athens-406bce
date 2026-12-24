// The open lobby of the old council house. By 406 it had begun to hold the
// records of the city, and the Mother of the Gods had her image here (Paus.
// 1.3.5; Arr. Peripl. 9). Her place in the building, the shelves and the
// public slave's table are conjectural. She sits with a drum and a libation
// bowl, as the statue by Agorakritos was described.
import {Mesh} from 'three';
import {kit,kitMaterial} from '../world/sanctuary-surface.js';
import {bowl,jug,lines} from '../world/sanctuary-kit.js';
import {placeStatue} from '../sculpt/gallery.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],marble=[.66,.63,.57],lime=[.40,.385,.35],linen=[.56,.50,.38],red=[.33,.065,.038],blue=[.055,.12,.27],clay=[.46,.20,.093],soot=[.024,.021,.019],white=[.64,.61,.54],straw=[.46,.36,.17],gold=[.55,.36,.09];
// Centres and full sizes on the floor. The two doorways stay clear.
export const lobbyFittings=lobby=>[
  {kind:'mother',x:0,z:lobby+.95,w:1.5,d:1.75},{kind:'offering',x:0,z:lobby+2.05,w:.95,d:.4},
  {kind:'shelves',x:-2.75,z:lobby+.32,w:2.1,d:.5},{kind:'shelves',x:2.75,z:lobby+.32,w:2.1,d:.5},
  {kind:'table',x:-1.9,z:9.0,w:1.6,d:.75},{kind:'board',x:2.3,z:10.35,w:2.2,d:.42},
];
const bronze=[.30,.19,.07],lamps=({x,z})=>[[x-.98,1.72,z+.62],[x+.98,1.72,z+.62]];
const build={
  mother(k,{x,z}){k.box(1.5,.18,1.75,lime,[x,.09,z]);k.box(1.34,.20,1.58,marble,[x,.28,z]);k.box(1.35,.035,1.59,red,[x,.21,z]);
    // Oil lamps on bronze stands: the lobby gets no sun on her face.
    for(const [u,y,v] of lamps({x,z})){k.turn([[0,0],[.13,0],[.12,.025],[.03,.05],[.017,.12]],bronze,[u,0,v],[],20);k.rod([u,.1,v],[u,y-.09,v],.014,bronze,9);
      k.turn([[0,0],[.075,.0],[.10,.02],[.10,.028],[0,.02]],bronze,[u,y-.095,v],[],20);k.turn([[0,0],[.03,0],[.047,.022],[.03,.04],[.012,.036]],clay,[u,y-.07,v],[],14);k.ball(.014,[1,.72,.30],[u,y-.008,v+.045],[.7,1.9,.7],[],1)}},
  offering(k,{x,z}){k.box(.95,.055,.4,marble,[x,.70,z]);for(const s of [-1,1])k.box(.10,.68,.30,marble,[x+s*.36,.34,z]);bowl(k,x-.25,.728,z,.13,[.30,.19,.07]);for(let i=0;i<6;i++)k.ball(.032,[.42,.20,.05],[x+.12+.05*(i%3),.755+.03*(i>2),z+.04*(i%2)],[1,.9,1],[],1);jug(k,x+.34,.728,z-.08,.24,clay)},
  shelves(k,{x,z,w,d}){
    for(const s of [-1,0,1])k.box(.06,2.05,d,wood,[x+s*(w/2-.03),1.03,z]);for(let j=0;j<5;j++)k.box(w,.045,d,pale,[x,.12+.47*j,z]);k.box(w,1.95,.025,wood,[x,1.05,z-d/2+.015]);
    for(let j=0;j<4;j++)for(let i=0;i<10;i++){const u=x-w/2+.16+i*(w-.30)/9,y=.145+.47*j,q=(i*7+j*5)%6;if(Math.abs(u-x)<.05)continue;
      if(q<3)for(const [a,b] of [[-.035,.034],[.035,.034],[0,.092]])k.rod([u+a,y+b,z-.16],[u+a,y+b,z+.20],.031,q?linen:straw,9);
      else if(q<5){k.box(.045,.27,.34,wood,[u-.03,y+.135,z+.02],[0,0,.04]);k.box(.04,.25,.32,pale,[u+.03,y+.125,z+.03]);k.box(.006,.17,.2,red,[u+.053,y+.13,z+.03])}
      else{k.turn([[0,0],[.06,0],[.085,.09],[.08,.19],[.055,.23],[.065,.25],[0,.26]],clay,[u,y,z+.04],[],16);k.box(.055,.06,.004,white,[u,y+.12,z+.128])}}
  },
  table(k,{x,z,w,d}){k.box(w,.055,d,pale,[x,.735,z]);for(const s of [-1,1])for(const e of [-1,1])k.box(.075,.71,.075,wood,[x+s*(w/2-.1),.355,z+e*(d/2-.08)]);
    const sheet=k.box(.52,.006,.34,linen,[x-.2,.766,z+.05]);k.rod([x-.47,.785,z+.05-.17],[x-.47,.785,z+.05+.17],.022,linen,10);lines(flat(k,.769,z+.05),.42,.26,[x-.2,.13,0],.03,2,{host:sheet});
    k.turn([[0,0],[.028,0],[.03,.04],[.02,.05]],soot,[x+.16,.763,z+.14],[],12);k.rod([x+.16,.79,z+.14],[x+.24,.93,z+.08],.004,straw,5);
    for(const s of [-1,1])k.box(.15,.012,.22,wood,[x+.48+s*.078,.771,z-.08],[0,0,s*.05]);
    k.box(.42,.05,.34,wood,[x,.44,z-.72]);for(const s of [-1,1])for(const e of [-1,1])k.rod([x+s*.18,0,z-.72+e*.14],[x+s*.15,.42,z-.72+e*.12],.019,wood,7);
    k.basket(.19,.30,straw,[x+w/2+.05,0,z+.42],{});for(let i=0;i<6;i++)k.rod([x+w/2+.05+.06*Math.cos(i),.06,z+.42+.06*Math.sin(i)],[x+w/2+.05+.12*Math.cos(i),.46,z+.42+.12*Math.sin(i)],.026,linen,9)},
  // Whitened boards on a stand: the business of the day.
  board(k,{x,z,w}){for(const s of [-1,1]){k.box(.08,1.95,.08,wood,[x+s*(w/2-.05),.975,z]);k.box(.12,.08,.42,wood,[x+s*(w/2-.05),.04,z])}for(const y of [.70,1.86])k.box(w,.06,.06,wood,[x,y,z]);
    for(let i=0;i<3;i++){const u=x+(i-1)*.67;const host=k.as('coat',()=>k.box(.60,1.02,.026,white,[u,1.28,z-.045])),back={...k,add:(g,c,[a,b,e],r)=>k.add(g,c,[2*u-a,b,e],[0,Math.PI,-(r?.[2]??0)])};lines(back,.50,.84,[u,1.70,z-.0590],.036,1,{host})}},
};
// Lines written on a sheet that lies on the table: y runs back along z.
const flat=(k,y,z)=>({...k,add:(g,c,[u,v,w],[,,r=0]=[])=>k.add(g.rotateZ(r).rotateX(-Math.PI/2),c,[u,y+w,z-v],[],1)});

export function councilLobby(g,lobby){
  const k=kit('council-lobby'),plan=lobbyFittings(lobby);for(const f of plan)build[f.kind](k,f);
  const place=(geometry,name)=>{const m=new Mesh(geometry,kitMaterial());m.name='Council:'+name;m.castShadow=false;m.receiveShadow=true;Object.assign(m.userData,{noMerge:true,walkable:false,basis:'conjectural'});g.add(m);return m};
  place(k.done(),'lobby-fittings');
  placeStatue({parent:g,figure:'mother',finish:'marble',x:plan[0].x,y:.38,z:plan[0].z,scale:.84,glow:lamps(plan[0])});
}
