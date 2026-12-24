// Small things in two public buildings at the south-west corner of the square.
// Tholos: the fifty presidents ate and sacrificed here (Ath. Pol. 43.3; Dem.
// 19.190), there were small silver images (Paus. 1.5.1), and official weights
// and measures were found about it (Agora X, 1964). The low altar stands where
// no trace of one is recorded: a burnt patch only. Its form is conjectural.
// Prison: Vanderpool's reading of the Poros Building. Thirteen little cups for
// medicine and a small figure of an old man came from it (Hesperia 49, 1980,
// pp. 17-31; Camp, The Athenian Agora, 1986, pp. 113-116). Their place is ours.
import {Mesh} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {kit,kitMaterial} from '../world/sanctuary-surface.js';
import {bowl,jug,embers,write} from '../world/sanctuary-kit.js';
import {fires} from '../materials/fire-kit.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],poros=[.46,.40,.30],marble=[.66,.63,.57],bronze=[.30,.19,.07],silver=[.60,.60,.58],clay=[.46,.20,.093],soot=[.024,.021,.019],red=[.33,.065,.038],linen=[.56,.50,.38],iron=[.10,.095,.09],straw=[.46,.36,.17];
export const tholosFittings=[
  {kind:'altar',x:.1,z:-.1,w:.9,d:.9},{kind:'measures',x:-2.1,z:-5.55,w:1.7,d:.6},{kind:'images',x:2.3,z:-5.5,w:1.3,d:.5},{kind:'krater',x:-3.4,z:.1,w:.62,d:.62},
];
// Along the walls of the passage: x is measured to the wall face.
export const prisonFittings=plan=>[
  {kind:'bench',x:plan.passage-.27,z:(plan.rooms[3].z+plan.rooms[4].z)/2,w:.42,d:1.6},{kind:'cups',x:-plan.passage+.31,z:plan.divider+.95,w:.5,d:1.0},
  {kind:'water',x:plan.passage-.4,z:plan.divider+.75,w:.6,d:.6},
];
const legs=(k,x,z,w,d,h)=>{k.box(w,.05,d,pale,[x,h,z]);for(const s of [-1,1])for(const e of [-1,1])k.box(.065,h-.02,.065,wood,[x+s*(w/2-.08),h/2-.01,z+e*(d/2-.07)]);k.box(w-.2,.06,.03,wood,[x,h-.09,z])};
const make={
  altar(k,{x,z}){k.box(.9,.12,.9,poros,[x,.06,z]);k.box(.66,.52,.66,marble,[x,.38,z]);k.box(.80,.09,.80,marble,[x,.68,z]);k.box(.67,.05,.67,red,[x,.60,z]);for(const s of [-1,1])k.box(.80,.09,.09,marble,[x,.765,z+s*.355]);embers(k,x,.73,z,.24)},
  measures(k,{x,z,w,d}){legs(k,x,z,w,d,.78);
    for(let i=0;i<4;i++){const r=.135-.026*i,h=.24-.045*i,u=x-.60+.31*i;k.turn([[0,0],[r,0],[r,h],[r-.012,h],[r-.012,.02],[0,.02]],i%2?clay:bronze,[u,.805,z],[],22);k.turn([[r+.002,h*.62],[r+.006,h*.66],[r+.002,h*.70]],red,[u,.805,z],[],22)}
    for(let i=0;i<5;i++)k.box(.13-.018*i,.035,.13-.018*i,[.13,.13,.135],[x+.42+.13*(i%3),.823,z-.10+.2*(i>2)],[0,.2*i,0]);
    k.box(.5,.30,.03,linen,[x+.52,.98,z-.24]);write(k,'ΔΕΜΟΣΙΟΝ',[x+.52,.98,z-.222],{size:.045,colour:red})},
  images(k,{x,z,w,d}){legs(k,x,z,w,d,.86);for(let i=0;i<4;i++){const u=x-.45+.30*i,h=.30+.04*(i%2);k.box(.13,.04,.11,marble,[u,.905,z]);k.as('gold',()=>{k.turn([[0,0],[.052,0],[.040,h*.45],[.050,h*.68],[.022,h*.80],[0,h*.80]],silver,[u,.925,z],[],16);k.ball(.030,silver,[u,.925+h*.90,z],[1,1.2,1],[],2);k.rod([u+.045,.925+h*.62,z],[u+.075,.925+h*.42,z+.045],.011,silver,7);k.rod([u-.045,.925+h*.62,z],[u-.06,.925+h*.36,z+.02],.011,silver,7)})}bowl(k,x,.885,z+.16,.07,bronze)},
  krater(k,{x,z}){k.box(.62,.10,.62,wood,[x,.05,z]);k.turn([[0,0],[.15,0],[.16,.03],[.07,.09],[.08,.14],[.23,.30],[.27,.44],[.255,.52],[.31,.56],[.31,.58],[.25,.56],[.24,.50],[0,.49]],soot,[x,.10,z],[],30);k.turn([[.268,.36],[.274,.40],[.268,.45]],clay,[x,.10,z],[],30);for(const s of [-1,1])k.cord([[x+s*.24,.42,z],[x+s*.36,.50,z],[x+s*.30,.62,z]],.018,soot,10,6);jug(k,x+.45,0,z+.25,.30,clay)},
  bench(k,{x,z,w,d}){k.box(w,.07,d,pale,[x,.45,z]);for(const s of [-1,1])k.box(w-.06,.42,.10,poros,[x,.21,z+s*(d/2-.2)]);
    k.box(.05,1.0,.05,wood,[x+.17,2.0,z],[0,0,0]);for(let i=0;i<3;i++){const u=z-.40+.36*i;k.rod([x+.20,1.78,u],[x+.09,1.80,u],.012,iron,6);for(let j=0;j<4;j++)k.turn([[.032,-.007],[.042,0],[.032,.007],[.024,0],[.032,-.007]],iron,[x+.10,1.74-.066*j,u],j%2?[Math.PI/2,0,0]:[0,0,Math.PI/2],10)}
    k.box(.03,.05,1.2,wood,[x+.215,1.80,z]);jug(k,x-.02,.485,z+.55,.22,clay)},
  cups(k,{x,z,w,d}){legs(k,x,z,w,d,.74);for(let i=0;i<13;i++)k.turn([[0,0],[.020,0],[.026,.028],[.018,.040],[.023,.052],[.017,.050],[.012,.036],[0,.03]],soot,[x-.13+.085*Math.floor(i/5),.765,z-.38+.09*(i%5)],[],12);
    k.turn([[0,0],[.075,0],[.085,.05],[.10,.11],[.088,.11],[.07,.05],[0,.02]],clay,[x+.02,.765,z+.24],[],18);k.rod([x+.02,.79,z+.24],[x+.13,.93,z+.30],.014,wood,7);for(let i=0;i<9;i++)k.rod([x-.16+.012*i,.775,z+.36],[x-.05+.012*i,.785,z+.43],.004,[.18,.22,.07],4)},
  water(k,{x,z}){k.turn([[0,0],[.15,0],[.24,.20],[.27,.42],[.22,.62],[.13,.70],[.17,.76],[.15,.76],[.11,.69],[0,.60]],clay,[x,0,z],[],26);k.turn([[0,.77],[.17,.77],[.17,.79],[.03,.81],[0,.83]],wood,[x,0,z],[],20);jug(k,x-.02,.80,z,.13,soot);k.basket(.17,.20,straw,[x-.05,0,z+.55],{})},
};
export function officeFittings(name,list,floor=()=>0){
  const parts=list.map(f=>{const k=kit('office/'+f.kind);make[f.kind](k,f);return k.done().translate(0,floor(f.x,f.z),0)});
  const m=new Mesh(mergeGeometries(parts),kitMaterial());m.name=name+':fittings';m.castShadow=name!=='Tholos';m.receiveShadow=true;Object.assign(m.userData,{noMerge:true,walkable:false,basis:'conjectural'});
  const burning=list.filter(f=>f.kind==='altar').map(({x,z})=>['coals',{x,y:floor(x,z)+.775,z,bowl:.16,smoke:.3}]);
  if(burning.length)m.add(fires(burning,name+':altar-fire'));
  return m;
}
