// A dining room set for guests. The couches stand end to end round the walls,
// one behind the other, so that everybody lies on his left elbow and sees the
// middle of the room; the door is off the middle to leave room for one couch
// more. Sizes: 1.7 to 1.9 m by .8 m, as cuttings and borders of the time show
// (Bergquist, Sympotic Space, in O. Murray, Sympotica, 1990). What stands and
// hangs about them follows cups and bowls painted in Athens in the fifth
// century. For each single room the arrangement is conjectural.
import {clockwise} from '../arch/floor-work.js';
import {mulberry32} from '../core/rng.js';
import {vase} from '../world/museum-vases.js';
import {festoon} from '../plants/garlands.js';
import {dishOf} from '../plants/table-fruit.js';

const wood=0x8d5a33,dark=0x4f2f1d,pale=0xbd8a55,clay=0xb86e48,slip=0x2f221d,buff=0xd2b07c,bronze=0x9a7540,red=0x8f3527,cream=0xe3d6b8;
export const couch={long:1.84,deep:.80,back:.05};

// Places for couches along the walls of a clockwise polygon, walked with the
// room on the right hand. Each keeps its foot in the corner and its head
// towards the next. seats: 0 for a wall without couches.
export function couchPlan(poly,doors=[],{long=couch.long,deep=couch.deep,back=couch.back,seats=1,most=99}={}){
  poly=clockwise(poly);const N=poly.length,out=[],need=deep+back,use=i=>Array.isArray(seats)?seats[(i+N)%N]:seats;
  const E=poly.map((a,i)=>{const b=poly[(i+1)%N],l=Math.hypot(b[0]-a[0],b[1]-a[1]),e=[(b[0]-a[0])/l,(b[1]-a[1])/l];return {a,l,e,n:[-e[1],e[0]]}});
  for(let i=0;i<N;i++){
    if(!use(i))continue;
    const {a,e,n,l}=E[i];
    // How much of this wall the neighbours' couches take at either corner.
    const turn=(f,g)=>Math.atan2(f.e[0]*g.e[1]-f.e[1]*g.e[0],f.e[0]*g.e[0]+f.e[1]*g.e[1]),before=turn(E[(i+N-1)%N],E[i]),after=turn(E[i],E[(i+1)%N]);
    const start=before>1.4?back:before>.05?need*Math.tan(before/2)+.03:.04;
    const end=l-(after>1.4&&use(i+1)?need+.04:after>1.4?back:after>.05?need*Math.tan(after/2)+.03:.04);
    let from=start;const runs=[];
    for(const d of doors.filter(d=>d.edge===i).sort((p,q)=>p.s-q.s)){runs.push([from,d.s-d.w/2-.09]);from=d.s+d.w/2+.09}
    runs.push([from,end]);
    for(const [u,v] of runs){
      const k=Math.floor((v-u)/(long*.905));if(k<1)continue;
      const each=Math.min((v-u)/k,long+.16),scale=Math.min(1,(each-.015)/long);
      for(let c=0;c<k&&out.length<most;c++){const s=u+each*(c+.5),o=back+deep/2;
        out.push({edge:i,x:a[0]+e[0]*s+n[0]*o,z:a[1]+e[1]*s+n[1]*o,turn:Math.atan2(n[0],n[1]),scale,n})}
    }
  }
  return out;
}

// Everything in the room as a list for furnish(): couches, a table before
// each, the mixing bowl on its stand, jug and ladle, lamps and what hangs on
// the walls. `middle`: where the bowl stands; `walls`: extra [kind,x,z,turn].
export function banquet({poly,doors=[],seats=1,middle,more=[],seed=1,plain=false,most}){
  const list=[],r=mulberry32(seed*7919+5),plan=couchPlan(poly,doors,{seats,most});
  plan.forEach((c,i)=>{
    list.push(['banquet',c.x,c.z,c.turn,{i:i+seed,plain,long:c.scale}]);
    const out=couch.deep/2+.235,along=.16+(r()-.5)*.10,t=c.turn;
    list.push(['repast',c.x+c.n[0]*out+Math.cos(t)*along,c.z+c.n[1]*out-Math.sin(t)*along,t+(r()-.5)*.07,{i:i+seed}]);
  });
  if(middle)list.push(['mixing',middle[0],middle[1],middle[2]??.3,{i:seed}]);
  return [...list,...more];
}

// Bowls for the wine, with the scale that suits a company, and where it stands in them.
const mixers=[['aic-84551',1],['met-247961',1.12]];
const bowlOf=id=>{const p=vase(id),top=p.profile.at(-1)*p.height;return {h:p.height,top,y:p.height*.76,r:top*.74}};
// The pieces themselves, in the terms of home-fittings.js. m.vase puts a pot of
// the museums there.
export function banquetKit({box,turned,disc,piece,next,covers,pillows,cutLeg,turnedLeg,pawLeg}){
  const cup=(m,x,y,z,s=1,k=slip,tilt=0)=>{m.push().translate(x,y,z).rotateZ(tilt).scale(s,s,s);
    turned(m,0,0,0,[[.040,0,k],[.012,.013,k],[.013,.045,k],[.080,.068,k],[.092,.092,clay],[.086,.090,k],[.045,.060,k],[.002,.056,clay]],16);
    for(const h of [-1,1]){box(m,h*.112,.083,0,.052,.009,.012,k,.003);box(m,h*.134,.088,0,.010,.016,.040,k,.003)}m.pop()};
  const jug=(m,x,y,z,s=1,k=slip)=>{m.push().translate(x,y,z).scale(s,s,s);
    turned(m,0,0,0,[[.045,0,k],[.050,.012,k],[.085,.075,k],[.092,.120,0x9a4f31],[.075,.165,k],[.036,.205,k],[.034,.225,k],[.052,.250,k],[.040,.249,k],[.002,.20,slip]],16);
    box(m,0,.215,-.062,.018,.018,.055,k,.004);box(m,0,.165,-.095,.018,.105,.016,k,.004);m.pop()};
  return {
    // Dining couch: head board, turned or cut legs that stay in sight, mattress,
    // a cover to the rail and at the head one bolster, sometimes one cushion more.
    banquet(m,r,{i=0,plain=false,long=1}={}){
      const L=couch.long*long,h=L/2,cut=i%2===0;
      for(const z of [-.36,.36])box(m,0,.36,z,L-.04,.085,.055,wood,.008);
      for(const x of [-h+.05,h-.05])box(m,x,.36,0,.055,.085,.72,wood,.008);
      for(const x of [-h+.055,h-.055])for(const z of [-.36,.36]){
        if(cut)piece(m,'cut',()=>cutLeg(.42,.13,.055),dark,x,0,z,Math.PI/2,1,.36);else piece(m,'turned',()=>turnedLeg(.42,.056),dark,x,0,z,0,1,.40);
        if(x>0)turned(m,x,.40,z,[[.034,0,dark],[.026,.05,dark],[.026,.16,dark],[.042,.20,dark],[.042,.225,dark],[.002,.235,dark]],14);
      }
      // Head board with a rail, and studs of bronze on the front rail.
      box(m,h-.055,.545,0,.028,.115,.70,wood,.006);box(m,h-.055,.622,0,.045,.036,.74,dark,.012);
      for(const x of [-h+.16,h-.16])disc(m,x,.0,0,.001,.001,dark,4);
      for(let k=0;k<5;k++){m.push().translate(-h*.7+k*h*.35,.36,.388).rotateX(Math.PI/2);turned(m,0,0,0,[[.016,0,bronze],[.012,.006,bronze],[.002,.009,bronze]],8);m.pop()}
      const w=m.goods,seed=w.first+7*w.n+1;
      w.stuffed('ticking',{y:.392,w:L-.10,h:.118,d:.74,full:9,dent:.08,seed,nu:14,nv:10});
      w.coverlet(next(m,plain?covers.plain:covers.fine),{seed,x:-.17,width:L-.48,half:.362,front:.396,bed:.518,drop:.085,fringe:i%3!==1,nu:34,nv:20});
      const k=(w.first+i)%pillows.length;
      w.stuffed(pillows[k],{x:h-.26,y:.505,w:.34,h:.215,d:.66,seed,dent:.24,nu:12,nv:10});
      if(i%3!==2)w.stuffed(pillows[(k+1)%pillows.length],{x:h-.575,y:.522,w:.32,h:.13,d:.44,z:-.05,turn:(r()-.5)*.5,seed:seed+9,nu:10,nv:8});
    },
    // The low table of one guest, as high as the rail: bread, cake, figs,
    // olives, a cup. After the meal such tables went under the couch.
    repast(m,r,{i=0}={}){
      for(let k=0;k<3;k++){const a=[0,2.35,-2.35][k];piece(m,'pawlow',()=>pawLeg(.375,.038),dark,Math.cos(a)*.27,0,Math.sin(a)*.145,Math.PI/2-a,1,.30)}
      box(m,0,.395,0,.74,.035,.37,wood,.010);
      const y=.413;
      cup(m,-.24,y,.055+(r()-.5)*.04,1,slip);
      turned(m,.03,y,-.02,[[.085,0,clay],[.118,.030,i%2?slip:buff],[.104,.027,clay],[.002,.013,clay]],16);
      if(i%3===0)dishOf(m,'fig',.03,y+.013,-.02,7,{R:.060,rise:.14,seed:i});
      else if(i%3===1)dishOf(m,'olive',.03,y+.013,-.02,19,{R:.074,rise:.14,seed:i});
      else for(let k=0;k<5;k++)box(m,.03+(r()-.5)*.09,y+.026+k*.006,-.02+(r()-.5)*.09,.060,.022,.036,k%2?0xc9a35c:0xb98a45,.006);
      for(let k=0;k<2+i%2;k++)turned(m,.235+(k%2)*.052,y+(k>1?.026:0),-.085+k*.075,[[.040,0,0xb98548],[.057,.013,0xc79a5a],[.038,.029,0xd0a565],[.002,.034,0xc79a5a]],12);
      if(i%2)turned(m,-.045,y,.125,[[.030,0,slip],[.036,.018,slip],[.030,.021,clay],[.002,.010,0xb99a4c]],10);
    },
    // Mixing bowl with a painted zone, on its stand, with the wine jars, the
    // jug and the ladle of the boy who serves.
    mixing(m,r,{i=0}={}){
      turned(m,0,0,0,[[.185,0,dark],[.200,.028,dark],[.150,.055,wood],[.150,.120,wood],[.185,.142,dark],[.185,.160,dark],[.002,.160,dark]],22);
      // Bowl and jars are pots that exist: Attic red-figure of the museums (museum-vases.js).
      const [bowl,k]=mixers[i%2],h=bowlOf(bowl);
      m.vase(bowl,0,.160,0,(r()-.5)*.8,k);turned(m,0,.160+h.y*k,0,[[h.r*k,0,0x35141a],[.002,.001,0x3d171d]],24);
      // Ladle over the rim.
      m.push().translate(h.top*k*.62,.160+h.h*k-.02,h.top*k*.52).rotateZ(-.28).rotateX(.22);box(m,0,.03,0,.010,.30,.007,bronze,.002);box(m,.018,.182,0,.045,.010,.007,bronze,.002);m.pop();
      // A small table with the jug and clean cups; a jar on its ring.
      const x=.62,z=.10;
      for(let k=0;k<3;k++){const a=.4+[0,2.1,-2.1][k];piece(m,'pawlow',()=>pawLeg(.375,.038),dark,x+Math.cos(a)*.17,0,z+Math.sin(a)*.17,Math.PI/2-a,1,.30)}
      turned(m,x,.372,z,[[.235,0,wood],[.250,.012,wood],[.245,.030,pale],[.002,.030,wood]],24);
      jug(m,x-.09,.402,z-.04);cup(m,x+.09,.402,z+.06,.92);cup(m,x+.095,.402,z-.10,.92,0x7d3d28);
      disc(m,-.50,0,.12,.115,.045,0x6b5844,14);m.vase(['met-250545','aic-166','met-254896'][i%3],-.50,.035,.12,(r()-.5)*.6,[1,1.12,1.3][i%3]);
      m.vase('aic-65202',-.32,0,-.30,.4,1.1);
    },
    // The stand for the wine-throwing game: disc on a rod, a bowl half way.
    kottabos(m){
      turned(m,0,0,0,[[.130,0,bronze],[.105,.018,bronze],[.030,.045,bronze],[.012,.075,bronze],[.010,.70,bronze],[.014,.71,bronze],[.165,.722,bronze],[.172,.738,0xb08a4c],[.150,.735,bronze],[.012,.728,bronze],[.009,.76,bronze],[.008,1.42,bronze],[.022,1.435,bronze],[.006,1.46,bronze],[.002,1.47,bronze]],20);
      m.push().translate(0,1.472,0).rotateZ(.10);turned(m,0,0,0,[[.002,0,bronze],[.088,.004,bronze],[.094,.012,0xb08a4c],[.002,.008,bronze]],20);m.pop();
    },
    garland(m,r,{w=1.5,sag=.17,y=1.98}={}){
      for(const s of [-1,1])turned(m,s*w/2,y-.012,.012,[[.012,0,dark],[.012,.026,dark],[.002,.028,dark]],7);
      m.push().translate(0,y,0);festoon(m,w,sag,.26);m.pop();
      // Wool ribbons at the ends.
      for(const s of [-1,1])for(let k=0;k<7;k++)box(m,s*(w/2+.022),y-.05-k*.045,.020+.006*Math.sin(k*1.4),.020,.047,.004,k%2?cream:red,.001);
    },
    // Cups hung by one handle, a jug and a strigil and flask between them.
    cupwall(m,r,{y=1.62}={}){
      box(m,0,y+.085,.012,.98,.040,.018,wood,.004);
      for(let i=0;i<5;i++){const x=-.40+i*.20;turned(m,x,y+.078,.024,[[.008,0,dark],[.008,.016,dark]],6);
        if(i===2){jug(m,x,y-.20,.105,.86);continue}
        m.push().translate(x,y-.04,.030).rotateX(Math.PI/2);cup(m,0,0,0,.94,i%2?slip:0x7d3d28);m.pop()}
    },
  };
}
export const banquetSize={banquet:[.93,.40],repast:[.36,.18],mixing:[.62,.24],kottabos:[.13,.13]};
