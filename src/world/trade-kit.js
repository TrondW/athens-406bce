// Trades the city was missing, and the things left at house doors. The trades
// are named in fifth-century sources or in the record of finds listed in
// docs/coordination/AMENITIES80-evidence.md. How each one looked at the street
// is conjecture. Metres, ground at y = 0, front towards +z. Linear colours.
import {CylinderGeometry} from 'three';
import {kit} from './sanctuary-surface.js';
import {coarse,aspis,lamp} from '../sculpt/wares.js';
import {owlSeal} from './owl-mark.js';
import {sanctuaryTrades,sized,sizedModel} from './sanctuary-kit.js';
import {gymnasiumTrades} from './gymnasium-kit.js';
import {workshopTrades} from './workshop-kit.js';
import {brushed,jar,stool} from './trade-parts.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],bark=[.115,.083,.055],clay=[.46,.20,.093],buff=[.52,.36,.20],soot=[.024,.021,.019],
  meat=[.30,.050,.036],fat=[.62,.45,.34],iron=[.055,.05,.047],bronze=[.30,.19,.07],lime=[.60,.57,.50],willow=[.27,.175,.078],
  rush=[.20,.175,.075],linen=[.56,.50,.38],water=[.05,.075,.07],pig=[.36,.225,.17],leaf=[.095,.16,.055],red=[.33,.07,.04],blue=[.07,.13,.24];

// A pointed transport jar leaning on its neighbours.
function amphora(k,x,z,lean,c=buff,y=0){
  k.turn([[0,0],[.035,.05],[.12,.22],[.165,.44],[.15,.56],[.06,.66],[.05,.84],[.07,.88],[.05,.88]],c,[x,y,z],[lean,0,0],12);
}
function table(k,w,d,h){
  k.box(w,.045,d,pale,[0,h,0]);
  for(const x of [-1,1])for(const z of [-1,1])k.rod([x*(w/2-.08),0,z*(d/2-.07)],[x*(w/2-.1),h,z*(d/2-.09)],.025,wood);
}

// What the two boards say, in the letters the state used in 406. The decree is
// put together from standing formulas of the period: the opening of IG I³ 110,
// the archon of 406/5 and the order to write it up "on a whitened board" for
// anyone to see. The list is headed by the ten tribes, as on IG I³ 1162. No
// real board survives, so the arrangement is conjecture.
const posted=[
  ['ΕΔΟΧΣΕΝ',['ΤΕΙ ΒΟΛΕΙ ΚΑΙ','ΤΟΙ ΔΕΜΟΙ ΕΠΙ','ΚΑΛΛΙΟ ΑΡΧΟΝΤ','ΟΣ ΑΝΑΓΡΑΦΣΑΙ','ΔΕ ΤΑΔΕ ΤΟΝ Γ','ΡΑΜΜΑΤΕΑ ΤΕΣ','ΒΟΛΕΣ ΕΝ ΣΑΝΙ','ΔΙΟΙ ΛΕΛΕΥΚΟ','ΜΕΝΟΙ ΚΑΙ ΚΑΤ','ΑΘΕΝΑΙ ΣΚΟΠΕ','Ν ΤΟΙ ΒΟΛΟΜΕΝ','ΟΙ']],
  ['ΚΑΤΑΛΟΓΟΣ',['ΕΡΕΧΘΕΙΔΟΣ','ΑΙΓΕΙΔΟΣ','ΠΑΝΔΙΟΝΙΔΟΣ','ΛΕΟΝΤΙΔΟΣ','ΑΚΑΜΑΝΤΙΔΟΣ','ΟΙΝΕΙΔΟΣ','ΚΕΚΡΟΠΙΔΟΣ','ΗΙΠΠΟΘΟΝΤΙΔΟΣ','ΑΙΑΝΤΙΔΟΣ','ΑΝΤΙΟΧΙΔΟΣ']],
];

export const trades={
  butcher(k){
    // Joints hang from a rail over a chopping block.
    for(const x of [-.85,.85]){k.rod([x,0,-.1],[x,1.75,-.1],.03,wood)}
    k.rod([-.95,1.72,-.1],[.95,1.72,-.1],.025,wood);
    for(let i=0;i<6;i++){
      const x=-.68+.27*i,l=k.rng.range(.15,.24);
      k.rod([x,1.72,-.1],[x,1.58,-.1],.007,iron,4);
      k.ball(l,i%3===1?fat:meat,[x,1.58-l*1.1,-.1],[.45,1.25,.4],[0,k.rng.range(0,3),0]);
      if(i%2===0)k.rod([x,1.58-l*2.2,-.1],[x+.01,1.58-l*2.9,-.1],.016,fat,5);
    }
    k.add(new CylinderGeometry(.29,.27,.62,14),pale,[-.35,.31,.28]);
    k.ball(.12,meat,[-.38,.67,.28],[1.2,.5,.8]);k.box(.24,.055,.008,iron,[-.18,.66,.33],[0,.4,1.2]);
    k.basket(.21,.2,willow,[.45,0,.32],{fill:meat,lump:.05});
  },
  lamps(k){
    // Tiers of small clay lamps.
    for(let r=0;r<3;r++){
      k.box(1.5,.03,.22,pale,[0,.5+r*.27,.2-r*.2]);
      for(let i=0;i<9;i++){
        const x=-.64+.16*i,z=.2-r*.2,c=i%3?clay:soot,y=.53+r*.27;
        k.as(i%3?'clay':'paint',()=>k.add(lamp(.043+.004*(i*r%3),{sides:k.coarse?14:22,handle:(i+r)%4!==1}),c,[x,y,z],[0,.12*(i%3-1),0]));
      }
    }
    for(const x of [-.7,.7]){k.rod([x,0,.28],[x,.5,.2],.024,wood);k.rod([x,0,-.26],[x,1.05,-.2],.024,wood)}
  },
  figurines(k){
    table(k,1.5,.5,.72);k.box(1.5,.03,.2,pale,[0,.93,-.14]);
    for(const x of [-.7,.7])k.box(.03,.2,.18,pale,[x,.83,-.14]);   // the wares are carved pieces (small-places.js)
  },
  perfume(k){
    table(k,1.25,.45,.74);
    for(let i=0;i<14;i++){
      const x=-.54+.083*i,z=-.1+.11*(i%3),h=k.rng.range(.09,.15),c=[soot,clay,lime,buff][i%4];
      k.turn([[0,0],[h*.22,0],[h*.3,h*.35],[h*.2,h*.72],[h*.08,h*.8],[h*.2,h],[h*.06,h]],c,[x,.763,z],[],9);
    }
    k.rod([.5,.76,.05],[.5,1.12,.05],.009,bronze,5);k.rod([.36,1.1,.05],[.64,1.1,.05],.007,bronze,5);
    for(const x of [.37,.63]){k.turn([[0,0],[.05,.012],[.055,.02]],bronze,[x,.92,.05],[],10);k.rod([x,.94,.05],[x,1.1,.05],.002,bronze,3)}
    stool(k,-.95,.1);
  },
  books(k){
    // Papyrus rolls, sold from a round box.
    table(k,1.1,.45,.7);
    for(let i=0;i<11;i++){const x=-.42+.085*i;k.rod([x,.75+.05*(i%2),-.15],[x+k.rng.range(-.05,.05),.75+.05*(i%2),.17],.027,linen,8)}
    k.add(new CylinderGeometry(.19,.18,.36,16),bark,[-.8,.18,.1]);
    for(let i=0;i<8;i++){const a=i*2.4,d=.13*Math.sqrt(i/8);k.rod([-.8+Math.cos(a)*d,.2,.1+Math.sin(a)*d],[-.8+Math.cos(a)*d*1.2,.52,.1+Math.sin(a)*d*1.2],.026,linen,8)}
  },
  sausages(k){
    // A tray over coals, with links on a cord.
    k.turn([[0,0],[.23,0],[.19,.1],[.21,.42],[.3,.5],[.26,.5],[.17,.42]],clay,[-.3,0,.1],[],14);
    k.add(new CylinderGeometry(.25,.25,.03,14),soot,[-.3,.485,.1]);
    for(let i=0;i<7;i++)k.rod([-.48+.06*i,.535,-.02],[-.46+.06*i,.535,.2],.02,meat,6);
    for(const x of [.2,1])k.rod([x,0,-.1],[x,1.45,-.1],.024,wood);
    k.rod([.12,1.42,-.1],[1.08,1.42,-.1],.02,wood);
    for(let i=0;i<6;i++)for(let j=0;j<5;j++)k.ball(.055,meat,[.3+.12*i,1.33-.115*j,-.1],[.42,1.05,.42]);
    k.basket(.2,.18,rush,[.55,0,.3],{fill:buff,lump:.06});
  },
  wineShop(k){
    // Jars stacked in two rows, a counter with jugs and cups.
    for(let i=0;i<6;i++)amphora(k,-1.05+.33*i,-.32,-.16);
    for(let i=0;i<5;i++)amphora(k,-.88+.33*i,-.05,-.24,i%2?clay:buff);
    k.box(.95,.8,.42,lime,[1.15,.4,.05]);k.box(1.05,.05,.5,pale,[1.15,.82,.05]);
    for(let i=0;i<3;i++)jar(k,.82+.24*i,0,.25,[clay,soot,buff][i],.845);
    for(let i=0;i<4;i++)k.turn([[0,0],[.03,0],[.012,.03],[.055,.06],[.062,.09],[.05,.065]],soot,[.8+.2*i,.845,.2],[],10);
  },
  barber(k){
    stool(k,0,0);stool(k,.95,-.15);k.box(1.6,.07,.36,pale,[-.1,.42,-.75]);for(const x of [-.7,.5])k.box(.1,.4,.3,wood,[x,.2,-.75]);
    k.rod([-.62,0,-.05],[-.62,1.0,-.05],.022,wood);k.turn([[0,0],[.13,.03],[.17,.09],[.16,.09]],bronze,[-.62,1.0,-.05],[],14);
    k.add(new CylinderGeometry(.11,.11,.012,16),bronze,[-.5,.56,-.72],[1.2,0,0]);
    k.box(.12,.008,.03,iron,[.1,.465,-.7]);k.rod([.2,.465,-.72],[.3,.47,-.68],.006,bronze,4);
    k.box(.5,.012,.34,linen,[.3,.465,-.78],[0,.2,0]);
  },
  fuller(k){
    // Treading vats and cloth drying on a rail.
    for(const x of [-.75,.1]){
      k.turn([[0,0],[.36,0],[.42,.42],[.45,.45],[.4,.45],[.36,.08],[0,.08]],clay,[x,0,.3],[],18);
      k.add(new CylinderGeometry(.385,.385,.012,18),water,[x,.34,.3]);
    }
    for(const x of [-1.3,1.3]){k.rod([x,0,-.45],[x,1.85,-.45],.03,wood)}
    k.rod([-1.4,1.82,-.45],[1.4,1.82,-.45],.022,pale);
    for(const [i,c] of [linen,red,lime].entries())for(const s of [-1,1])k.box(.72,1.15-.1*i,.012,c,[-.86+.86*i,1.26,-.45+s*.03],[s*-.02,0,0]);
    k.basket(.24,.24,willow,[.85,0,.25],{fill:linen,lump:.09});
  },
  // A small pillar shrine for the turn of a street: Hekate, or a hero.
  shrine(k){
    k.box(.95,.18,.75,lime,[0,.02,0]);k.box(.66,.75,.5,lime,[0,.48,-.03]);
    for(const x of [-.29,.29])k.box(.09,.62,.46,lime,[x,1.16,-.03]);k.box(.6,.62,.06,buff,[0,1.16,-.25]);
    k.box(.78,.09,.6,lime,[0,1.51,-.03]);for(const s of [-1,1])k.box(.44,.05,.62,clay,[s*.19,1.62,-.03],[0,0,s*-.42]);
    // In the niche stands a carved slab (base-reliefs.js), before it what people left.
    k.ball(.045,[.4,.27,.1],[.14,.9,.1]);k.ball(.04,red,[-.13,.89,.11]);
    k.turn([[0,0],[.045,0],[.055,.02],[.04,.034]],clay,[.02,.86,.15],[],9);
    for(let i=0;i<9;i++)k.ball(.045,leaf,[-.3+.075*i,1.42-.05*Math.sin(i*Math.PI/8),.22],[1,.6,.5]);
  },
  // Sows in a hurdle pen.
  pigs(k){
    for(let i=0;i<=8;i++)for(const z of [-1.1,1.1])k.rod([-1.6+.4*i,-.1,z],[-1.6+.4*i,.72,z],.022,bark,5);
    for(const z of [-1.1,1.1])for(let j=0;j<4;j++)k.rod([-1.65,.14+.16*j,z],[1.65,.16+.16*j,z],.017,willow,4);
    for(const x of [-1.6,1.6])for(let j=0;j<4;j++)k.rod([x,.14+.16*j,-1.1],[x,.16+.16*j,1.1],.017,willow,4);
    for(const [x,z,a,s,lying] of [[-.7,-.3,.4,1,1],[.55,.35,2.5,.95,0],[-.3,.62,-.5,.45,0],[.95,-.5,1.2,.45,0]]){
      const c=Math.cos(a),q=Math.sin(a),at=(u,y,v)=>[x+(c*u+q*v)*s,(y-(lying?.24:0))*s,z+(-q*u+c*v)*s],r=[0,a,0];
      k.ball(.27*s,pig,at(0,.5,0),[1.75,.95,.9],r,2);k.ball(.17*s,pig,at(.52,.52,0),[1.25,.95,.85],r,2);
      k.rod(at(.62,.48,0),at(.8,.45,0),.065*s,pig,8,.055*s);
      for(const v of [-.09,.09])k.ball(.07*s,pig,at(.47,.67,v),[.9,.9,.3],r,0);
      if(!lying)for(const u of [-.3,.3])for(const v of [-.13,.13])k.rod(at(u,.35,v),at(u,0,v),.045*s,pig,6,.032*s);
    }
    k.box(.9,.16,.3,bark,[.2,.08,-.85]);k.box(.8,.02,.22,water,[.2,.155,-.85]);
  },
  shadedWalk(k){
    // Posts and a lean-to roof along the court, with a bench behind.
    for(let i=0;i<7;i++){const x=-6+2*i;k.rod([x,-.4,1.6],[x,2.75,1.6],.115,lime,12,.095);k.box(.34,.12,.34,lime,[x,2.8,1.6]);k.rod([x,3.55,-1.7],[x,2.82,1.95],.05,wood,6)}
    k.box(12.5,.18,.2,wood,[0,2.92,1.6]);k.box(12.5,3.7,.35,[.56,.47,.36],[0,1.6,-1.7]);
    for(let j=0;j<8;j++)k.box(12.7,.05,.53,clay,[0,3.62-.2*(j*.5),-1.55+.5*j],[.2,0,0],1,.08);
    for(let i=0;i<36;i++)k.rod([-6.2+.355*i,3.68,-1.75],[-6.2+.355*i,2.92,2.1],.04,clay,5);
    k.box(11.6,.1,.42,lime,[0,.42,-1.25]);for(let i=0;i<7;i++)k.box(.2,.4,.36,lime,[-5.4+1.8*i,.2,-1.25]);
    for(let i=0;i<5;i++){const x=-4.5+2.1*i;k.box(.42,.5,.012,[linen,red,lime,blue,linen][i],[x,1.6,-1.5],[.06,0,0]);k.rod([x+.4,1.75,-1.5],[x+.4,1.55,-1.48],.012,bronze,5)}
    for(let i=0;i<5;i++)jar(k,-3.8+1.7*i,-1.25,.2,soot,.47);
  },
  wrestling(k){
    // The dug and raked sand, inside a low curb.
    k.box(6.8,.1,4.8,[.40,.31,.20],[0,-.01,0],[],1,.04);
    for(const s of [-1,1]){k.box(7.1,.2,.18,lime,[0,.02,s*2.45]);k.box(.18,.2,4.9,lime,[s*3.45,.02,0])}
    for(let i=0;i<26;i++)k.box(6.5,.018,.05,[.33,.255,.16],[0,.046,-2.2+.175*i]);
    k.rod([2.9,.08,1.8],[2.2,.12,.6],.018,wood,5);k.box(.42,.06,.1,iron,[2.17,.09,.55],[0,.5,0]);
  },
  training(k){
    // Jumping weights, a discus, javelins against a rack and an oil jar.
    for(const x of [-.9,.9])k.rod([x,-.1,0],[x,1.1,0],.03,wood);k.rod([-1,1.05,0],[1,1.05,0],.022,wood);
    for(let i=0;i<7;i++)k.rod([-.75+.22*i,0,.32],[-.72+.22*i,1.85,-.17],.011,pale,5);
    k.add(new CylinderGeometry(.13,.13,.028,20),bronze,[.62,.13,.4],[1.35,0,.1]);
    for(const x of [-.1,.12])k.ball(.09,lime,[x,.06,.48],[1.25,.6,.55]);
    jar(k,1.08,.35,.55);
  },
  // For the lost sanctuaries and offices (src/city/lost-sites.js).
  hearth(k){
    // The hearth of Hestia: a round curb, ash and embers, under four posts.
    k.turn([[0,0],[1.0,0],[1.0,.34],[.94,.4],[.74,.4],[.7,.3],[0,.3]],lime,[0,0,0],[],28);
    k.turn([[0,.31],[.66,.31],[.4,.37],[0,.41]],soot,[0,0,0],[],16);
    for(let i=0;i<12;i++){const a=i*2.4,d=.34*Math.sqrt(i/12);k.ball(.055,[.75,.17,.03],[Math.cos(a)*d,.41,Math.sin(a)*d],[1.3,.6,1],[a,0,0],0)}
    for(let i=0;i<5;i++){const a=i*1.3;k.rod([Math.cos(a)*.5,.4,Math.sin(a)*.5],[-Math.cos(a)*.1,.55,-Math.sin(a)*.1],.045,bark,7)}
    for(const x of [-1.5,1.5])for(const z of [-1.5,1.5]){k.rod([x,-.2,z],[x,2.6,z],.09,wood,10,.075);k.box(.3,.12,.3,lime,[x,.05,z])}
    for(const z of [-1.5,1.5])k.box(3.4,.16,.15,wood,[0,2.66,z]);
    for(let i=0;i<9;i++)k.box(.07,.09,3.6,pale,[-1.6+.4*i,2.78,0]);
  },
  axones(k){
    // Solon's laws on squared beams that turn in a frame.
    for(const x of [-.62,.62]){k.box(.1,1.7,.14,wood,[x,.85,0]);k.box(.12,.08,.62,wood,[x,.05,0])}
    k.box(1.4,.09,.12,wood,[0,1.72,0]);
    for(const y of [.62,1.24]){k.rod([-.66,y,0],[.66,y,0],.028,wood,8);k.box(1.08,.3,.3,pale,[0,y,0],[.3,0,0]);
      for(let i=0;i<7;i++)k.box(.94,.008,.004,soot,[0,y+.115-.036*i+.045,.153],[0,0,0])}
  },
  siteBench(k){k.box(3,.13,.46,lime,[0,.39,0]);for(const x of [-1.2,0,1.2])k.box(.24,.5,.38,lime,[x,.1,0])},
  notice(k){
    // Whitened boards where officials posted names and rules.
    for(const x of [-.75,.75])k.box(.09,1.85,.09,wood,[x,.8,0]);k.box(1.66,.08,.14,wood,[0,1.74,0]);
    posted.forEach(([heading,text],b)=>{
      const x=b?.36:-.36;k.box(.66,.86,.03,lime,[x,1.22,.02]);
      k.as('paint',()=>{k.add(brushed([heading],x-.27,1.555,.047,k.rng),red,[0,0,.0362]);k.add(brushed(text,x-.285,1.475,.0365,k.rng),soot,[0,0,.0362])});
    });
  },
  shields(k){
    k.box(3.2,.08,.1,wood,[0,1.5,0]);for(const x of [-1.55,0,1.55])k.box(.1,1.6,.1,wood,[x,.75,0]);
    // Bowl, plaited rim and a device on each, the back with arm band and cord.
    ['legs','bull','dolphin','star'].forEach((sign,i)=>{const at=[-1.18+.79*i,.98,.09],lean=[-.08,0,0],field=i%2?bronze:red,made={face:field,rim:bronze,sign:i%2?soot:lime,back:wood};
      for(const [part,g] of aspis(.385,sign))k.as(made[part]===bronze?'bronze':part==='back'?'wood':'paint',()=>k.add(g,made[part],at,lean,1,.05))});
    for(let i=0;i<8;i++)k.rod([-1.4+.4*i,-.05,.42],[-1.36+.4*i,2.3,-.02],.013,pale,5);
  },
  votives(k){
    // Shelves of small clay limbs and plaques given for a cure.
    for(const y of [.55,1.0,1.45])k.box(2.2,.05,.34,pale,[0,y,0]);for(const x of [-1.05,1.05])k.box(.07,1.6,.32,wood,[x,.8,0]);
    for(let r=0;r<3;r++)for(let i=0;i<8;i++){const x=-.88+.25*i,y=.58+.45*r;
      if((i+r)%3===0)k.box(.15,.2,.025,[lime,clay,red][i%3],[x,y+.11,.04],[-.12,0,0]);
      else if((i+r)%3===1)k.rod([x,y,0],[x+.02,y+.23,.02],.032,buff,8,.022)}   // and small images between them (small-places.js)
  },
  basin(k){k.turn([[0,0],[.26,0],[.22,.08],[.1,.16],[.09,.62],[.16,.72],[.4,.82],[.44,.9],[.4,.91],[.34,.85],[0,.8]],lime,[0,0,0],[],24);k.add(new CylinderGeometry(.37,.37,.01,24),water,[0,.87,0])},
  court(k){
    // Benches on three sides and two rough stones, one for each speaker.
    for(const s of [-1,1]){k.box(.5,.44,5.2,lime,[s*5.6,.2,.2]);k.box(.5,.44,5.2,[.5,.47,.41],[s*4.95,.02,.2])}
    k.box(8,.44,.5,lime,[0,.2,-2.9]);
    for(const s of [-1,1]){k.ball(.62,[.46,.44,.40],[s*1.9,.16,1.1],[1.15,.5,.95],[.1,s,0],2);k.box(.5,.04,.4,[.5,.48,.43],[s*1.9,.46,1.1],[.03,s,0])}
    k.box(.5,.62,.5,lime,[0,.3,-1.5]);k.turn([[0,0],[.14,0],[.2,.16],[.24,.3],[.21,.31],[.16,.14]],clay,[0,.62,-1.5],[],14);k.rod([.05,.75,-1.5],[.3,1.0,-1.48],.02,clay,6);
  },
  skiff(k){
    // Ribs, strakes, thwarts, a pair of oars and a mooring line.
    const at=(t,h)=>[2.5*t,.62*h-.2+.22*t*t,(.72*Math.sqrt(Math.max(0,1-t**4)))*Math.sqrt(h)];
    for(let i=0;i<12;i++)for(let j=0;j<4;j++)for(const s of [-1,1]){
      const p=at((i+.5)/6-1,(j+.5)/4),q=at((i+1)/6-1,(j+.5)/4),o=at(i/6-1,(j+.5)/4);
      k.box(.45,.19,.035,j===3?red:wood,[p[0],p[1],s*p[2]],[s*(.95-.25*j),-s*Math.atan2(q[2]-o[2],q[0]-o[0]),0]);
    }
    for(const x of [-1.1,0,1.1])k.box(.24,.04,1.24,pale,[x,.28,0]);k.box(4,.03,.6,wood,[0,-.1,0]);
    for(const s of [-1,1])k.rod([-1.5,.38,s*.3],[1.4,.36,s*.42],.022,pale,6);
    k.cord([[2.4,.5,0],[3.2,.1,-.8],[4,-.1,-2]],.014,rush,10,4);
  },
  measures(k){
    // A stone table with cut hollows, and the clay and bronze measures.
    k.box(2.1,.16,.8,lime,[0,.78,0]);for(const x of [-.75,.75])k.box(.3,.75,.62,lime,[x,.35,0]);
    for(const [x,r] of [[-.75,.2],[-.25,.15],[.12,.11]]){k.turn([[r+.03,.02],[r+.03,.03],[r,.03],[r*.7,.002],[0,.001]],[.42,.40,.36],[x,.86,.05],[],18)}
    for(const [x,r,h] of [[.5,.14,.24],[.82,.1,.17]])k.turn([[0,0],[r,0],[r,h],[r*.92,h],[r*.92,.02]],x<.6?bronze:clay,[x,.86,.05],[],18);
    // The city's owl on the clay one, towards the buyers.
    owlSeal(k,[.82,.95,.152],.038,0,clay,soot);
    k.rod([.2,.86,-.3],[.2,1.75,-.3],.02,wood,6);k.rod([-.15,1.68,-.3],[.55,1.72,-.3],.012,bronze,6);
    for(const x of [-.13,.53]){for(const e of [-1,1])k.rod([x,1.69,-.3],[x+e*.09,1.32,-.3],.003,soot,3);k.turn([[0,0],[.08,.012],[.12,.04],[.115,.045],[0,.02]],bronze,[x,1.29,-.3],[],14)}
  },
  hekate(k){
    // Three figures back to back on a pillar at the corner, with a supper bowl.
    k.box(1.5,.18,1.1,lime,[0,.03,0]);k.box(.42,.8,.42,lime,[0,.5,-.1]);k.box(.54,.08,.54,lime,[0,.93,-.1]);
    // The threefold goddess herself is a carved piece (small-places.js, hekate).
    k.turn([[0,0],[.12,.01],[.18,.07],[.165,.075],[.1,.025],[0,.02]],clay,[-.4,.12,.3],[],14);for(let i=0;i<3;i++)k.ball(.04,[.45,.3,.14],[-.44+.05*i,.17,.3],[1.2,.6,1],[],1);
    for(const x of [.3,.48])k.turn([[0,0],[.05,0],[.06,.025],[.035,.04],[0,.03]],soot,[x,.12,.32],[],10);
  },
  tanks(k){
    for(let t=0;t<3;t++){const x=-3.8+3.8*t,y=.62-.24*t;
      for(const s of [-1,1]){k.box(3.6,1.1,.3,[.42,.38,.31],[x,y-.5,s*2.3]);k.box(.3,1.1,4.6,[.42,.38,.31],[x+s*1.7,y-.5,0])}
      k.box(3.2,.04,4.4,t===2?[.33,.17,.09]:[.25,.15,.095],[x,y-.12-.04*t,0]);if(t<2)k.box(.7,.08,.3,clay,[x+1.9,y-.02,0],[0,0,-.2]);}
    k.rod([-2.2,.3,2.6],[-3.0,1.5,.9],.025,pale,6);k.box(.4,.1,.12,wood,[-3.0,1.5,.9]);k.basket(.24,.26,rush,[4.9,-.05,2.9],{fill:[.33,.17,.09],lump:.06});
  },
  rack(k){
    for(const y of [.35,.95,1.55])k.box(3.5,.05,.62,pale,[0,y,0]);for(const x of [-1.7,0,1.7])for(const z of [-.27,.27])k.rod([x,-.1,z],[x,2.2,z],.04,wood,6);
    for(let i=0;i<9;i++)k.rod([-1.9+.475*i,2.2,-.5],[-1.9+.475*i,2.05,.6],.025,rush,5);k.box(3.9,.04,1.2,rush,[0,2.17,.05],[.13,0,0]);
    for(let r=0;r<3;r++)for(let i=0;i<6;i++)jar(k,-1.4+.56*i,0,.36+.05*((i+r)%3),r===1?[.38,.22,.13]:buff,.375+.6*r);
  },
  // Things left at the door.
  door0(k){jar(k,-.28,0,.58);jar(k,.12,.05,.42,buff);k.turn([[0,0],[.1,0],[.17,.09],[.19,.1],[.15,.09]],clay,[.45,0,.05],[],12)},
  door1(k){k.box(1.2,.09,.36,buff,[0,.4,0]);for(const x of [-.45,.45])k.box(.2,.36,.32,buff,[x,.18,0]);jar(k,.36,0,.3,clay,.445);k.basket(.14,.12,rush,[-.3,.445,0],{fill:[.16,.022,.045],lump:.03})},
  door2(k){
    // Herbs in old jars cut down as pots.
    for(const [x,r,h] of [[-.34,.17,.3],[.1,.14,.24],[.45,.12,.2]]){
      k.turn([[0,0],[r*.62,0],[r,h],[r*1.1,h],[r*.9,h*.9],[0,h*.88]],clay,[x,0,0],[],12);
      for(let i=0;i<16;i++){const a=i*2.4,d=r*.9*Math.sqrt(i/16);k.ball(r*.34,leaf,[x+Math.cos(a)*d,h+r*.35+k.rng.range(0,r*.7),Math.sin(a)*d],[1,.75,1],[a,a,0],0)}
    }
  },
  door3(k){
    for(let i=0;i<13;i++){const row=i<5?0:i<9?1:2,n=i<5?i:i<9?i-5:i-9;k.rod([-.42+.05*k.rng.random(),.06+.095*row,-.2+.1*n+.05*row],[.4+.08*k.rng.random(),.06+.095*row,-.2+.1*n+.05*row],k.rng.range(.036,.05),bark,6)}
    k.rod([.62,0,.1],[.55,1.15,-.2],.014,pale,5);for(let i=0;i<9;i++)k.rod([.62,.3,.09],[.5+.03*i,0,.02+.02*(i%4)],.006,rush,3);
  },
  door4(k){k.basket(.23,.28,willow,[-.3,0,0],{fill:buff,lump:.05});k.basket(.18,.2,rush,[.12,0,.05],{fill:[.13,.17,.05],lump:.045});jar(k,.48,-.02,.5)},
  door5(k){
    // A hand mill on its block, with a stool beside it.
    for(let i=0;i<3;i++)k.rod([-.2+.21*Math.cos(i*2.1+.5),0,.17*Math.sin(i*2.1+.5)],[-.2+.17*Math.cos(i*2.1+.5),.36,.14*Math.sin(i*2.1+.5)],.045,bark,7);
    k.turn([[0,.35],[.27,.35],[.29,.37],[.28,.42],[0,.42]],wood,[-.2,0,0],[],14);
    k.turn([[0,.42],[.21,.42],[.235,.45],[.22,.485],[0,.475]],[.21,.185,.155],[-.2,0,0],[],16);k.turn([[0,0],[.05,0],[.065,.09],[.05,.18],[0,.19]],[.17,.15,.13],[-.26,.52,.03],[0,0,1.45],10);
    k.turn([[0,0],[.1,0],[.16,.08],[.14,.08]],buff,[-.2,0,.33],[],12);stool(k,.45,.05);
  },
};
export function tradeModel(name,variant=0){const k=kit('trade/'+name+'/'+variant);const gate=/^gateway([\d.]+)$/.exec(name);const cut=sized(name);
  if(gate)sanctuaryTrades.gateway(k,+gate[1]);else if(cut)sizedModel(k,cut);else (trades[name]??workshopTrades[name]??sanctuaryTrades[name]??gymnasiumTrades[name])(k);return k.done()}
