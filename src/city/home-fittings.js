// Furniture, tools and household goods for the excavated houses, workshops
// and shops. INTERPRETATION unless a comment names a find: the reports give
// walls and a few objects, not where anything stood on one day in 406.
// Forms follow Attic vase paintings and the Attic Stelai lists (furniture
// sold in 414): couch, three-legged table, stool, chest, upright loom.
// Local frame of one piece: +y up, its back toward -z.
import {pictureFloors,pictureGoods,pictureLevel,pictureLevels,pictureRooms} from './picture-rooms.js';
import {banquetKit,banquetSize} from './banquet.js';
import {WovenGoods,covers,pillows,hangings,cloaks} from '../arch/woven-goods.js';
import {Group,Mesh,MeshStandardMaterial,MeshBasicMaterial,CustomBlending,AddEquation,OneFactor,ZeroFactor,SrcAlphaFactor,BufferGeometry,Float32BufferAttribute,Vector3} from 'three/webgpu';
import {MeshBuilder,boxC} from '../arch/geom.js';
import {paint,paintedMesh,paintedGeometry,vessel} from './household-objects.js';
import {cellOf,twoLevels} from './room-detail.js';
import {vaseGroup,householdVaseMaterial} from '../world/museum-vases.js';
import {coarse,cutLeg,pawLeg,turnedLeg} from '../sculpt/wares.js';
import {goodsKit,goodsSize} from './kitchen-goods.js';
import {dishOf} from '../plants/table-fruit.js';
import {garland} from '../plants/garlands.js';
import {Thing} from '../sculpt/household.js';
import {wareMaterial} from '../materials/household-ware.js';
import {mulberry32} from '../core/rng.js';
import {setHome} from '../world/small-places.js';
import {fires,firelight,lampNight} from '../materials/fire-kit.js';

const wood=0x8d5a33,dark=0x4f2f1d,pale=0xbd8a55,clay=0xb86e48,slip=0x2f221d,buff=0xd2b07c,
  iron=0x34302c,bronze=0x8a6a3a,linen=0xe3d6b8,red=0x8f3527,ochre=0xc08a36,blue=0x3d5670,
  leather=0x7a4a2a,marble=0xe9e4d8,stone=0x9d9484,ash=0x77716a,charcoal=0x231e1a,straw=0xbfa05c,
  bone=0xd8ccae,wool=0xd9cbb0;
const tau=Math.PI*2;
// boxC marks chamfers in the second aux channel, which here is the green of
// the tint, so goods are cut without them.
const box=(m,x,y,z,w,h,d,k=wood)=>boxC(m,x,y,z,w,h,d,0,paint(k));
// Turned work. profile: [radius,height,colour].
function turned(m,x,y,z,profile,n=12){
  m.push().translate(x,y,z);
  // The light form for a few steps off: six sides, every other ring.
  if(m.light){n=Math.min(n,6);if(profile.length>5)profile=profile.filter((q,i)=>!(i%2)||i===profile.length-1)}
  vessel(m,profile,n);
  m.pop();
}
const post=(m,x,y,z,h,r,k)=>turned(m,x,y,z,[[r*.8,0,k],[r,h*.08,k],[r*.55,h*.16,k],
  [r*1.15,h*.3,k],[r*.7,h*.42,k],[r*.82,h*.8,k],[r*1.05,h*.9,k],[r*.9,h,k]],10);
// The same outline in a handful of faces, for pieces seen from some steps off.
const farForm={
  cut:(m,k)=>{box(m,0,.075,0,.075,.15,.05,k);box(m,0,.21,0,.045,.12,.045,k);box(m,0,.345,0,.125,.15,.05,k)},
  turned:(m,k)=>turned(m,0,0,0,[[.030,0,k],[.018,.10,k],[.050,.26,k],[.034,.42,k]],5),
  pawlow:(m,k)=>{box(m,0,.19,.0,.032,.37,.040,k);box(m,0,.022,.02,.05,.044,.08,k)},
};
// A finer model from sculpt/wares.js, made once and tinted.
const models=new Map();
function piece(m,key,make,k,x=0,y=0,z=0,turn=0,s=1,fine=.6){
  if(m.light){
    const plain=farForm[key];
    if(plain){m.push().translate(x,y,z).rotateY(turn);if(s!==1)m.scale(s,s,s);plain(m,k);m.pop();return}
    key+=':light';fine=.12;
  }
  if(!models.has(key))models.set(key,coarse(make,fine));
  m.push().translate(x,y,z).rotateY(turn);if(s!==1)m.scale(s,s,s);m.merge(models.get(key),null,[...paint(k),0]);m.pop();
}
const disc=(m,x,y,z,r,h,k,n=14)=>turned(m,x,y,z,[[r,0,k],[r,h,k],[.002,h,k]],n);

// The next cloth of its kind for this house, so that no two neighbours match.
// Houses with a picture floor own the figured covers.
const next=(m,list)=>list[(m.goods.first+m.goods.n++)%list.length];
const kit={
  // Wooden couch: turned legs, leather lacing, mattress, woven cover, pillow.
  kline(m,r){
    for(const z of [-.37,.37])box(m,0,.37,z,1.86,.09,.06,wood);
    for(const x of [-.89,.89])box(m,x,.37,0,.06,.09,.74,wood);
    for(let i=0;i<9;i++)box(m,-.72+i*.18,.405,0,.04,.012,.72,leather,0);
    const w=m.goods,seed=w.first+7*w.n+1;
    w.stuffed('ticking',{y:.388,w:1.80,h:.124,d:.76,full:9,dent:.10,seed,nu:16,nv:12});
    const main=[red,ochre,blue,linen][Math.floor(r()*4)];
    // One couch in four has the flat legs of the better sort.
    for(const x of [-.89,.89])for(const z of [-.37,.37]){
      if(main===red)piece(m,'cut',()=>cutLeg(.42,.13,.055),dark,x,0,z,Math.PI/2);else piece(m,'turned',()=>turnedLeg(.42,.056),dark,x,0,z);
      if(x<0)turned(m,x,.40,z,[[.034,0,dark],[.026,.05,dark],[.026,.13,dark],[.044,.17,dark],[.044,.19,dark],[.002,.20,dark]],14);
    }
    w.coverlet(next(m,w.rich?covers.fine:covers.plain),{seed});
    const k=seed%pillows.length;
    w.stuffed(pillows[k],{x:-.66,y:.522,w:.46,h:.21,d:.62,tilt:.06,seed});
    if(seed%5)w.stuffed(pillows[(k+1)%pillows.length],{x:-.735,y:.675,z:.01,w:.38,h:.18,d:.54,tilt:-.24,turn:.07,seed:seed+9});
  },
  // Upright warp-weighted loom: cloth woven from the top, warp held taut by
  // two rows of clay weights (the common find of Greek houses).
  loom(m,r){
    for(const x of [-.66,.66]){
      box(m,x,.93,-.04,.075,1.94,.075,wood,.012);
      box(m,x,1.76,.04,.06,.06,.2,dark);
    }
    box(m,0,1.83,.02,1.5,.09,.09,dark,.02);
    box(m,0,.73,.06,1.38,.035,.035,pale);
    for(let j=0;j<12;j++){
      const k=[red,red,ochre,slip,linen,linen,slip,red,linen,linen,blue,linen][j];
      box(m,0,1.76-j*.052,.045,1.14,.053,.012,k,0);
      if(j===3)for(let i=0;i<18;i++)box(m,-.53+i*.0625,1.76-j*.052,.054,.028,.028,.008,ochre,0);
    }
    for(let i=0;i<38;i++){
      const x=-.555+i*.03,z=i%2?.09:.02;
      box(m,x,.66,z*.6+.02,.006,1.04,.006,wool,0);
      if(i%2===0||i%3===0){
        const y=.11+(i%2)*.075;
        turned(m,x,y,z,[[.024,0,clay],[.026,.012,clay],[.011,.07,buff],[.002,.075,clay]],5);
      }
    }
  },
  pithos(m){
    disc(m,0,-.01,0,.33,.022,0x6b5844,16);
    turned(m,0,-.12,0,[[.2,0,clay],[.36,.25,0x9e5736],[.45,.66,clay],[.42,.9,0x9e5736],[.27,1.04,clay],[.31,1.09,buff],[.31,1.12,clay]],20);
    disc(m,0,1.0,0,.33,.035,wood,18);
    disc(m,0,1.035,0,.06,.05,dark,10);
  },
  // A woven hanging on a rod: red ground, a key-pattern border above and
  // below and a fringe. Attested in vase painting, its design invented here.
  hanging(m,r){
    r();box(m,0,2.02,.034,1.44,.03,.03,dark);for(const x of [-.69,.69])box(m,x,2.02,.012,.03,.045,.045,dark);
    m.goods.hanging(next(m,hangings),{y:1.985,z:.012,seed:m.goods.first+m.goods.n});
  },
  // A rush mat or, in every second house, a woollen rug.
  mat(m,r){const wool=r()<.5;m.goods.rug(wool?'rug-lozenges':'mat-rush',{fringe:wool,seed:m.goods.first+m.goods.n++})},
  // Terracotta basin on a fluted stand, for washing.
  louterion(m){
    turned(m,0,0,0,[[.21,0,buff],[.13,.08,buff],[.09,.3,clay],[.1,.58,buff],[.14,.64,clay],[.36,.71,buff],[.4,.76,buff],[.36,.765,clay],[.32,.72,0x6c8a86],[.002,.7,0x57736f]],22);
  },
  // Small house altar of poros with the ash of the last offering.
  altar(m,r){
    const poros=0xd8c4a0,shade=0xc2ab86;
    box(m,0,.05,0,.52,.16,.52,stone);
    box(m,0,.16,0,.44,.06,.44,shade);
    box(m,0,.42,0,.34,.46,.34,poros);
    for(const [y,w,k] of [[.67,.39,shade],[.71,.47,poros],[.755,.43,poros]])box(m,0,y,0,w,.04,w,k);
    // Side rolls of an Attic house altar, painted red at the ends.
    for(const x of [-.19,.19]){
      box(m,x,.82,0,.09,.09,.43,poros);
      for(const z of [-.218,.218])box(m,x,.82,z,.055,.055,.006,red);
    }
    for(let i=0;i<16;i++)box(m,(r()-.5)*.24,.782+r()*.02,(r()-.5)*.34,.03+r()*.04,.015,.03+r()*.04,i%4?ash:charcoal);
    garland(m,[-.155,.60,.172],[.155,.60,.172],{sag:.10,leaves:26,flowers:4,size:.8,seed:m.goods.first});
    turned(m,.33,0,.12,[[.04,0,slip],[.075,.07,clay],[.045,.17,clay],[.02,.2,slip],[.033,.23,slip],[.002,.22,slip]],10);
  },
  // Marble worker: a bench with mallets, point, claw chisel, drill and a
  // pot of emery for rubbing down.
  toolbench(m,r){
    for(const x of [-.62,.62])for(const z of [-.22,.22])box(m,x,.3,z,.09,.68,.09,dark);
    box(m,0,.69,0,1.5,.09,.62,wood,.016);
    for(const x of [-.35,.02]){
      turned(m,x,.735,.02,[[.06,0,dark],[.075,.04,pale],[.07,.1,pale],[.055,.13,dark],[.002,.135,dark]],10);
      box(m,x+.13,.76,.02,.2,.035,.035,pale);
    }
    for(let i=0;i<6;i++){
      box(m,.18+i*.075,.748,-.04+(r()-.5)*.06,.022,.022,.24,iron,.004);
      box(m,.18+i*.075,.748,.1,.028,.028,.06,i%2?dark:bronze,.004);
    }
    box(m,-.62,.752,.18,.19,.012,.014,bone);// a bone stylus, as found
    turned(m,.62,.735,-.14,[[.06,0,clay],[.09,.07,clay],[.085,.1,clay],[.002,.085,0x3d3a38]],12);
  },
  // A block half worked, on two sleepers: drafted margin round a
  // point-picked face, lifting bosses on the ends, claw-chisel furrows on top,
  // the mallet and point laid down and spalls below.
  block(m,r){
    const face=0xd9d2c1,pit=0xb3ac9c,furrow=0xc4bdad;
    for(const x of [-.3,.3])box(m,x,.05,0,.14,.16,.62,wood);
    box(m,0,.37,0,.86,.48,.56,face);
    for(const y of [.165,.575])box(m,0,y,.282,.86,.055,.006,marble);
    for(const x of [-.4,.4])box(m,x,.37,.282,.055,.36,.006,marble);
    for(let i=0;i<170;i++)box(m,(r()-.5)*.72,.37+(r()-.5)*.34,.282,.008+r()*.016,.006+r()*.012,.005+r()*.01,i%3?pit:marble);
    for(const x of [-.445,.445])box(m,x,.4,0,.04,.12,.18,face);
    for(let i=0;i<13;i++)box(m,-.39+i*.065,.611,(r()-.5)*.04,.012,.004,.48+r()*.05,furrow);
    turned(m,.17,.612,.05,[[.045,0,dark],[.065,.025,pale],[.06,.085,pale],[.04,.105,dark],[.002,.108,dark]],10);
    box(m,.29,.655,.05,.18,.028,.028,pale);
    box(m,-.17,.624,-.08,.24,.018,.018,iron);
    for(let i=0;i<34;i++)box(m,(r()-.5)*1.1,.012,.34+r()*.2,.02+r()*.05,.012+r()*.02,.02+r()*.04,i%2?marble:face);
  },
  // A washing basin still being hollowed out, the foot still square.
  roughbasin(m,r){
    box(m,0,.06,0,.5,.18,.5,0xd9d3c4,.05);
    turned(m,0,.14,0,[[.17,0,0xd9d3c4],[.16,.14,marble],[.38,.28,marble],[.4,.36,marble],[.31,.365,0xd2ccbd],[.24,.3,0xc4beb0],[.002,.29,0xbdb7a9]],11);
    box(m,.12,.53,.05,.022,.022,.3,iron,.004);
  },
  // The block and base for an unfinished statuette; she herself is a carved piece (small-places.js).
  statuette(m){
    box(m,0,.3,0,.4,.6,.4,wood,.016);
    box(m,0,.65,0,.24,.09,.2,marble,.012);
  },
  // Marble chips and dust, the floor of a mason's yard.
  chips(m,r){
    for(let i=0;i<190;i++){
      const a=r()*tau,d=Math.sqrt(r())*.95,s=.012+r()*.04*(1-d*.6);
      const x=Math.cos(a)*d,z=Math.sin(a)*d*.75,k=paint(r()<.8?marble:0xc9c2b2);
      const p=[x+s,.004,z],q=[x-s*.6,.004,z+s*.8],t=[x-s*.5,.004,z-s*.9],u=[x,s*(.35+r()*.5),z];
      m.triP(p,u,q,k);m.triP(q,u,t,k);m.triP(t,u,p,k);
    }
  },
  // A shoemaker's low bench: awls, knife, lasts, hide and a tray of
  // hobnails and bone eyelets (both found at Simon's).
  cobbler(m,r){
    for(const x of [-.42,.42])for(const z of [-.14,.14])box(m,x,.2,z,.06,.46,.06,dark);
    box(m,0,.44,0,1.04,.07,.4,wood,.014);
    for(let i=0;i<3;i++){
      const x=-.34+i*.19;
      box(m,x,.5,-.05,.085,.055,.2,pale,.028);
      box(m,x,.55,-.11,.06,.07,.07,pale,.022);
    }
    for(let i=0;i<4;i++)box(m,.2+i*.045,.486,.06,.012,.014,.17,iron,.003);
    turned(m,.42,.475,-.07,[[.07,0,clay],[.095,.045,clay],[.075,.035,iron],[.002,.045,iron]],12);
    for(let i=0;i<26;i++)box(m,.2+r()*.16,.481,-.16+r()*.11,.012,.012,.012,i%4?iron:bone,.002);
    box(m,-.05,.488,.11,.34,.014,.17,leather,.004);
  },
  // Trodden scatter of hobnails with small bone rings or eyelets, as found in
  // the yard at Simon's (Thompson 1954 p. 54).
  hobnails(m,r){
    for(let i=0;i<70;i++){
      const a=r()*tau,d=.55*r();
      box(m,Math.cos(a)*d,.006,Math.sin(a)*d*.7,.014,.012,.014,i%5?iron:dark,0);
    }
    for(let i=0;i<9;i++){
      const a=r()*tau,d=.4*r();
      turned(m,Math.cos(a)*d,.001,Math.sin(a)*d*.7,
        [[.016,0,bone],[.016,.006,bone],[.007,.006,bone],[.007,0,bone]],9);
    }
  },
  // Black-glazed cup turned over to show the base where the owner scratched
  // his name (Agora P 22998, "of Simon"). The letters are too fine to model.
  cup(m){
    turned(m,0,0,0,[[.082,0,slip],[.078,.012,slip],[.055,.04,slip],[.02,.052,slip],
      [.022,.07,slip],[.044,.078,slip],[.044,.09,slip],[.032,.09,clay],[.002,.088,clay]],18);
  },
  // Finished and half-cut sandals hung on a rail.
  sandals(m,r){
    box(m,0,1.55,-.02,1.1,.04,.05,dark);
    for(let i=0;i<6;i++){
      const x=-.45+i*.18,k=i%2?leather:0x5d361f;
      box(m,x,1.36,0,.085,.25,.028,k,.012);
      for(const y of [1.42,1.3])box(m,x,y,.022,.1,.014,.012,dark,.002);
      box(m,x,1.5,-.005,.008,.09,.008,dark,0);
    }
    for(let i=0;i<4;i++)box(m,.02*(r()-.5),.03+i*.028,.02,.62-i*.05,.026,.46-i*.03,i%2?leather:0x8f6038,.008);
  },
  // Wooden trough and paddles for the plastered work court.
  paddles(m){
    for(const x of [-.14,.14]){
      m.push().translate(x,0,.13).rotateX(-.235);
      box(m,0,.72,0,.035,1.45,.035,wood);
      turned(m,0,0,0,[[.03,0,pale],[.085,.05,pale],[.08,.19,pale],[.02,.27,wood],[.002,.27,wood]],8);
      m.pop();
    }
    turned(m,.55,0,0,[[.16,0,clay],[.21,.12,clay],[.23,.24,buff],[.19,.23,clay],[.002,.08,slip]],16);
  },
  // Writing tablets, a lyre on its peg and a game board: a citizen's things.
  lyre(m){
    turned(m,0,1.15,0,[[.02,0,dark],[.14,.04,0x8a5a2c],[.155,.1,0x6e4420],[.11,.17,0x8a5a2c],[.002,.19,dark]],14);
    for(const s of [-1,1]){
      box(m,s*.1,1.46,.02,.028,.42,.028,pale,.01);
      box(m,s*.14,1.63,.02,.025,.14,.025,pale,.008);
    }
    box(m,0,1.62,.02,.34,.028,.028,dark,.008);
    for(let i=0;i<7;i++)box(m,-.06+i*.02,1.41,.045,.0035,.42,.0035,bone,0);
  },
  // Clay lamp on a bracket, burning in the dim back of a room. furnish()
  // adds its light on the plaster.
  walllamp(m){
    box(m,0,1.5,.05,.05,.12,.1,dark);box(m,0,1.565,.09,.16,.022,.17,wood);
    turned(m,0,1.577,.1,[[.03,0,slip],[.05,.012,slip],[.047,.03,slip],[.02,.034,clay],[.002,.03,charcoal]],12);
    box(m,0,1.597,.158,.022,.018,.05,slip);
  },
  // Floor cushions round a low board with cups and a bowl of figs.
  cushions(m,r){
    for(const x of [-.17,.17])box(m,x,.1,0,.05,.2,.3,dark);box(m,0,.21,0,.62,.035,.4,pale);
    for(const [x,z,k] of [[-.18,.06,slip],[.2,-.08,slip]])turned(m,x,.228,z,[[.028,0,k],[.012,.012,k],[.06,.045,k],[.063,.055,clay],[.002,.025,slip]],12);
    turned(m,.03,.228,.02,[[.05,0,clay],[.1,.035,buff],[.09,.034,clay],[.002,.014,clay]],14);
    dishOf(m,'fig',.03,.242,.02,7,{R:.050,rise:.22});
    const w=m.goods;for(const [x,z,W,D,turn] of [[-.72,.05,.52,.50,.1],[.7,-.05,.50,.52,-.2],[.05,.62,.50,.48,.35]])
      w.stuffed(next(m,pillows),{x,z,y:.004,w:W,h:.17,d:D,turn,dent:.32,seed:w.first+w.n});
  },
  // Cloak, broad hat, staff and strap purse on pegs by the door.
  cloak(m,r){
    box(m,0,1.72,.012,.74,.06,.025,wood);for(const x of [-.26,.02,.28])box(m,x,1.71,.05,.022,.022,.09,dark);
    r();m.goods.cloak(next(m,cloaks),{x:-.26,y:1.735,z:.04,seed:m.goods.first+m.goods.n});
    m.push().translate(.02,1.62,.06).rotateX(Math.PI/2-.12);turned(m,0,0,0,[[.21,0,straw],[.2,.012,straw],[.09,.02,0x9b7a40],[.08,.08,straw],[.002,.1,straw]],18);m.pop();
    box(m,.28,1.52,.07,.16,.18,.05,leather,.03);box(m,.28,1.66,.06,.02,.12,.012,dark,0);
    m.push().translate(.42,.8,.08).rotateX(-.06);box(m,0,0,0,.026,1.6,.026,pale,.008);m.pop();
  },
  // Hides over a rail and a tub of oak bark: a shoemaker's stock.
  hides(m,r){
    for(const x of [-.62,.62])box(m,x,.72,0,.05,1.5,.05,dark);box(m,0,1.46,0,1.36,.045,.045,wood);
    for(const [x,w,h,k] of [[-.36,.42,.92,leather],[.06,.38,.78,0x8f6038],[.42,.3,.98,0x5d361f]])for(let i=0;i<5;i++)box(m,x+(i-2)*w/5,1.46-h/2+.03*Math.abs(i-2),.03+.012*(i%2),w/5+.004,h-.06*Math.abs(i-2),.012,k,.003);
    turned(m,.05,0,.38,[[.2,0,dark],[.24,.3,wood],[.22,.3,wood],[.002,.24,0x4a2a18]],14);
  },
  // Kitchen, table, store and workroom: kitchen-goods.js, one mesh a corner.
  ...goodsKit,
  chest(m,r){
    goodsKit.chest(m);r();r();r();r();r();r();
    m.goods.folded([next(m,cloaks),next(m,cloaks),next(m,pillows)],{x:-.19,y:.553,seed:m.goods.first+m.goods.n});
  },
};
Object.assign(kit,banquetKit({box,turned,disc,piece,next,covers,pillows,cutLeg,turnedLeg,pawLeg}));
// What burns in them: kind of fire, place in the piece, radius of its bed.
const burning={walllamp:[['wick',0,1.608,.181,0]],lampstand:[['wick',.0766,1.040,0,0]],brazier:[['coals',0,.250,0,.13]],hearth:[['coals',0,.070,0,.19]],
  cook:[['coals',-.10,.070,.07,.19]],bake:[['coals',-.42,.250,.05,.13]]};
// Half sizes of the pieces a walker cannot pass through.
export const fittingSize={...banquetSize,kline:[.95,.43],chest:[.53,.29],loom:[.72,.14],pithos:[.4,.4],
  toolbench:[.76,.32],amphorae:[.52,.2],mortar:[.22,.22],block:[.45,.3],roughbasin:[.4,.4],counter:[.83,.33],louterion:[.3,.3],altar:[.25,.25],hearth:[.4,.4],firewood:[.48,.22],cushions:[.3,.2],hides:[.64,.1],...goodsSize};

// Light of the wall lamps on the plaster behind them, one mesh for a whole
// house. It fades by day, when the window outshines a lamp.
let shine;
function lampLight(lights,name){
  // Light on a wall takes the colour of the wall: a dark blue field near a lamp is
  // still blue. So the glow multiplies what is there (alpha, 1 or more) and adds
  // only a breath of its own (rgb), which carries it when the room is dark.
  const at=[],rgb=[],q=new Vector3(),up=new Vector3(0,1,0);
  const put=(l,x,y,z,k,lift)=>{q.set(x,y,z).applyAxisAngle(up,l[3]);at.push(l[0]+q.x,l[1]+q.y,l[2]+q.z);rgb.push(k,k*.47,k*.15,1+lift)};
  for(const l of lights){
    if(!l[4]){const rings=[[0,1],[.10,.80],[.22,.55],[.36,.34],[.52,.19],[.72,.09],[.98,.03],[1.3,0]],N=20;
    for(let i=1;i<rings.length;i++)for(let j=0;j<N;j++){
      const p=(r,a)=>[Math.cos(a*tau/N)*rings[r][0],Math.sin(a*tau/N)*rings[r][0],.012,.055*rings[r][1],1.5*rings[r][1]];
      for(const [r,a] of [[i-1,j],[i,j],[i,j+1],[i-1,j],[i,j+1],[i-1,j+1]])put(l,...p(r,a));
    }}
  }
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(at,3));g.setAttribute('color',new Float32BufferAttribute(rgb,4));
  g.setAttribute('normal',new Float32BufferAttribute(new Float32Array(at.length).fill(1),3));
  g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(at.length/3*2),2));
  if(!shine){
    shine=new MeshBasicMaterial({name:'home-lamp-light',vertexColors:true,transparent:true,depthWrite:false,side:2,
      blending:CustomBlending,blendEquation:AddEquation,blendSrc:OneFactor,blendDst:SrcAlphaFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor});
    shine.userData.keepShader=true;firelight(shine);
  }
  const mesh=new Mesh(g,shine);mesh.name=name+':lamps';
  // By night the eye opens, and the same breath of light would be a white disc.
  mesh.onBeforeRender=()=>shine.color.setScalar(1-.93*lampNight.value);mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=false;
  return mesh;
}

let matte;
const paintMaterial=()=>matte??=Object.assign(new MeshStandardMaterial({name:'home-fittings',side:2,vertexColors:true,roughness:.82}),{userData:{indoor:.8}});

// list: [kind,u,v,turn,opts]. floor(u,v) gives the floor level in the frame
// of the caller. `pots` lists museum vases as [id,u,lift,v,turn,scale].
// Rooms with a picture floor (picture-rooms.js) are found by the name.
export function furnish(...a){const g=furnishing(...a);let r;do r=g.next();while(!r.done);return r.value}
// The same a piece at a time, for a room that is furnished while he walks up.
export function* furnishing(name,list,clay,seed,pots=[]){
  const levels=pictureLevels(name,clay),floor=(u,v)=>pictureLevel(name,levels,u,v)??clay(u,v);
  const group=new Group(),all=[...list,...pictureGoods(name)],rich=!!pictureRooms[name];
  group.name=name+':fittings';
  group.userData.interpretation='Furniture, soft goods, their forms and places are conjectural. Finds are named in the source comments.';
  const lights=[],lit=[],wares=[];
  // What stands together is one mesh in two levels (room-detail.js). Both are
  // made by the same steps from the same numbers, so that nothing shifts.
  const corners=new Map();
  for(const light of [false,true]){
    const random=mulberry32(seed);let n=0;
    for(const [kind,u,v,turn=0,opts={}] of all){
      const {lift=0,scale=1}=opts,key=cellOf(u,v),tail=light?'light':'full';
      if(!kit[kind])throw new Error('unknown fitting '+kind);
      if(!corners.has(key))corners.set(key,{});
      const c=corners.get(key);
      if(!c[tail]){const m=c[tail]=new MeshBuilder();m.light=light;m.things=new Thing();m.goods=new WovenGoods();Object.assign(m.goods,{light,rich,first:seed%997})}
      const m=c[tail];m.goods.n=n;
      // Pots that belong to a piece, given in its own frame, go to the others of the house.
      m.vase=(id,x,y,z,a=0,k=1)=>{if(light)return;const q=Math.cos(turn),w=Math.sin(turn);wares.push([id,u+x*q+z*w,lift+y,v-x*w+z*q,a+turn,k])};
      if(kind==='walllamp'&&!light)lights.push([u,floor(u,v)+lift+1.62,v,turn]);
      if(kind==='lampstand'&&!light)lights.push([u,floor(u,v)+lift+1.043*scale,v,turn+Math.PI/2,.075*scale]);
      if(!light)for(const [what,x,y,z,bowl] of burning[kind]??[])lit.push([what,{x:u+scale*(x*Math.cos(turn)+z*Math.sin(turn)),y:floor(u,v)+lift+scale*y,z:v+scale*(z*Math.cos(turn)-x*Math.sin(turn)),bowl:bowl*scale,smoke:0}]);
      m.push().translate(u,floor(u,v)+lift,v).rotateY(turn);
      if(scale!==1)m.scale(scale,scale,scale);
      m.goods.m.copy(m.m);m.things.push(u,floor(u,v)+lift,v,turn,0,0,scale);kit[kind](m,random,opts);
      m.things.pop();m.pop();n=m.goods.n;yield;
    }
  }
  pots=[...pots,...wares];
  let part=0;
  for(const {full,light} of corners.values()){
    const tail=part++?':'+part:'';
    if(!full.empty)group.add(twoLevels(paintedMesh(full,group.name+':goods'+tail,paintMaterial()),paintedGeometry(full),paintedGeometry(light)));
    if(full.things.i.length){const mesh=twoLevels(new Mesh(undefined,wareMaterial()),full.things.geometry(),light.things.geometry());mesh.name=group.name+':wares'+tail;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)}
    if(!full.goods.empty)group.add(twoLevels(full.goods.mesh(group.name+':cloth'+tail),full.goods.geometry(),light.goods.geometry()));
    yield;
  }
  if(pictureRooms[name])for(const o of pictureFloors(name,levels)){group.add(o);yield}
  if(lights.length)group.add(lampLight(lights,group.name));
  // The street does not see these through the walls.
  if(lit.length){const f=fires(lit,group.name+':fires');f.userData.indoors=f.userData.fireStill=true;group.add(f)}
  if(pots.length){
    const places=pots.map(([id,u,lift,v,turn=0,scale=1])=>[id,u,floor(u,v)+lift,v,turn,scale]);
    const mesh=twoLevels(new Mesh(undefined,householdVaseMaterial()),vaseGroup(places),vaseGroup(places,true));
    mesh.name=group.name+':vases';
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  group.traverse(o=>{if(o.isMesh)o.userData.streetDetailMaxDist=/:wares/.test(o.name)?25:48});
  setHome(group,name,list,floor);
  return group;
}
