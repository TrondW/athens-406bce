// Small offerings beside the summit path. Positions and architectural
// surrounds are scenic. Preserve the existing socket and table footprints.
import {BufferAttribute} from 'three';
import {MeshBuilder,box,boxC,extrudeOutline,lathe} from './geom.js';
import {carveLetters,pitch,lead} from './attic-lettering.js';
import {pitcher} from './greek-dining.js';
import {mulberry32} from '../core/rng.js';
import {mouldedBlock,profileBuilder} from '../sculpt/props.js';

// Council and People formula in Old Attic, including restored letters.
// IG I³ 40, line 1. No specific decree or findspot is implied.
// https://www.atticinscriptions.com/inscription/IGI3/40?text_type=greek
const formula='ΕΔΟΧΣΕΝΤΕΙΒΟΛΕΙΚΑΙΤΟΙΔΕΜΟΙ';

function palmette(m,h){
  // The ridges fall back into the stone between the seven carved leaves.
  const point=(i,r,z=.0378)=>{
    const a=Math.PI*i/7;
    return [.383*h*r*Math.cos(a),h*(.29+.71*r*Math.sin(a)),z];
  };
  const outline=[[.21*h,0]];
  for(let i=0;i<7;i++){
    for(const [u,r] of [[0,.71],[.23,.94],[.5,1],[.77,.94]])
      outline.push(point(i+u,r).slice(0,2));
    const a=point(i,.71),b=point(i+1,.71),c=point(i+.5,1);
    const root=point(0,0),ridge=point(i+.5,.62,.038+.059*h);
    m.triP(root,a,ridge);
    m.triP(root,ridge,b);
    m.triP(a,c,ridge);
    m.triP(ridge,c,b);
  }
  outline.push(point(7,.71).slice(0,2),[-.21*h,0]);
  extrudeOutline(m,outline,.038);
}

export function inscription(m,colors,text,{half,face,bevel,y0,y1,scale,top,offset=0,forms=null}){
  const edge=half-bevel,bottom=top-lead*scale;
  const end=pitch*text.length*scale*.5;
  box(m,[-half,y0,-face],[half,y1,face],bevel,null,{pz:false});
  const panel=(l,r,b,t)=>m.quadP([l,b,face],[r,b,face],[r,t,face],[l,t,face]);
  panel(-edge,edge,y0+bevel,bottom);
  panel(-edge,edge,top,y1-bevel);
  panel(-edge,offset-end,bottom,top);
  panel(offset+end,edge,bottom,top);
  m.push().translate(offset,top,face).scale(scale,scale,Math.max(scale,.54));
  carveLetters(m,text,mulberry32(406040),colors,0,0,text.length,forms);
  m.pop();
}

function stone(m,colors,keepNormals=false){
  const g=m.geometry();
  if(!keepNormals)g.computeVertexNormals();
  const tint=new Float32Array(m.count*3).fill(1);
  colors.forEach((rgb,i)=>tint.set(rgb,i*3));
  g.setAttribute('color',new BufferAttribute(tint,3));
  return g;
}

// Two inscribed blocks have been associated with the Promachos, but
// both that attribution and the reading are uncertain. Use only the
// restored verb of dedication, with no donor or campaign assigned.
// IG I³ 505, https://atticinscriptions.com/inscription/IGI3/505?text_type=greek
export function promachosStep(){
  const m=new MeshBuilder(),colours=[];
  // Raubitschek and Stevens, Hesperia 15 (1946) pp. 112–113, n. 6.
  // Seven .612 m widths and one .97 m edge give a 5.254 m platform.
  // Keep the preserved ΕΘΕ together. The shorter horizontals and
  // upright cross follow their reading, the setting out is scenic.
  // https://www.ascsa.edu.gr/uploads/media/hesperia/146884.pdf#page=6
  const forms={Ε:'6929252161 2555',Θ:'143171949779391714 355575 535557'};
  const half=2.627,scale=3.66;
  for(let side=0;side<4;side++){
    m.push().rotateY(side*Math.PI/2);
    for(let i=0;i<7;i++){
      const x=half-.306-i*.612;
      const text=side===0&&({3:'ΣΑΝ',4:'ΕΘΕ',5:'ΑΝ'})[i];
      m.push().translate(x,0,half-.485);
      if(text)inscription(m,colours,text,{
        half:.306,face:.485,bevel:.004,y0:-.18,y1:.18,scale,top:.119,
        offset:i===5?.5*pitch*scale:0,forms,
      });
      else box(m,[-.306,-.18,-.485],[.306,.18,.485],.004);
      m.pop();
    }
    m.pop();
  }
  box(m,[-half+.97,-.18,-half+.97],[half-.97,.18,half-.97],.004);
  return stone(m,colours);
}

// Preserve the existing moulded base dimensions. The earlier rectangular
// museum labels stood 20 mm in front of the die. An extract from the
// Kalis dedication is cut into the marble here instead. The wording and
// its association with each individual figure are conjectural.
// https://www.theacropolismuseum.gr/en/inscribed-base-dedication-6
// Zeus in the Agora has the dative of a gift in the old letters: ΔΙΙ
// ΕΛΕΥΘΕΡΙΟΙ, as Pausanias 1.3.2 names him. No base of his is known, so
// the line is conjectural. The last two stand in the imagined city only.
const words={athena:'ΑΝΕΘΕΚΕΝΑΘΕΝΑΙΑΙ',lemnia:'ΑΘΕΝΑΙΑΙ',other:'ΑΝΕΘΕΚΕΝ',
  eleutherios:'ΔΙΙΕΛΕΥΘΕΡΙΟΙ',sophokles:'ΣΟΦΟΚΛΕΣ',lykeios:'ΑΠΟΛΛΟΝΙΛΥΚΕΙΟΙ'};
export function statueBase({w,d,h},recipient){
  const m=new MeshBuilder(),colours=[];
  const s=h/1.6,half=w/2,face=d/2;
  const foot=profileBuilder().up(.14,.12).up(.1,.03).torus(.06,.035)
    .cove(.06,.02,.05).up(.015,.02).cyma(.015,0,.03);
  const cap=profileBuilder().cyma(0,.05,.06).up(.05,.02)
    .cyma(.05,.12,.07).up(.13,.09).up(.1,.03);
  const course=(p,y,closed)=>m.merge(mouldedBlock(
    p.pts.map(([dr,v])=>[dr*s,v*s+y]),half,face,{cap:closed}));
  course(foot,0,false);
  course(cap,h-cap.y*s,true);
  const text=words[recipient]??words.other;
  const scale=Math.min(2.5,.77*w/(pitch*text.length));
  inscription(m,colours,text,{
    half,face,bevel:.0035,y0:foot.y*s,y1:h-cap.y*s,scale,top:h*.609+.5*lead*scale,
  });
  return stone(m,colours,true);
}

// Letters too worn to read: a leg, a bar or half a ring is left of each, and
// some are gone. Digits, so that they cannot be mistaken for a word.
const worn={0:'1159',1:'5159 1949',2:'191161',3:'17143171',4:'5159',5:'115597',6:'9955',7:'79979471',' ':''};
let rubbed=406000;
const rub=n=>{const rnd=mulberry32(++rubbed);return Array.from({length:n},()=>rnd()<.26?' ':Math.floor(rnd()*8)).join('')};

// Rows of the public stones, set out stoichedon, one letter to a square.
// The openings are the fixed ones. Where a name or the matter of a decree
// would be ours to invent the stone is worn instead.
const council='ΕΔΟΧΣΕΝΤΕΙΒΟΛΕΙΚΑΙΤΟΙΔΕΜΟΙ';
const wrap=(text,n=15)=>text.match(new RegExp('.{1,'+n+'}','g'));
const decree=tribe=>wrap(council+tribe+'ΕΠΡΥΤΑΝΕΥΕ'+rub(9)+'ΕΓΡΑΜΜΑΤΕΥΕ'+rub(8)+'ΕΠΕΣΤΑΤΕ'+rub(7)+'ΕΙΠΕ'+rub(56));
const victory=(tribe,chorus,flute)=>[tribe,'ΕΝΙΚΑ',chorus,rub(10),'ΕΧΟΡΕΓΕ',rub(9),'ΕΔΙΔΑΣΚΕ',rub(11),flute];
const fallen=tribe=>[tribe,'ΗΟΙΔΕΕΝΤΟΙ','ΠΟΛΕΜΟΙ','ΑΠΕΘΑΝΟΝ',...[8,10,7,9,11,8,9].map((n,i)=>rub(n+i%2))];
export const publicStones={
  // Council and People, the presiding tribe, secretary, chairman, mover:
  // the order of IG I³ 40 and its like. No particular decree is meant.
  antiochis:decree('ΑΝΤΙΟΧΙΣ'),
  leontis:decree('ΛΕΟΝΤΙΣ'),
  // The decree on first fruits for Eleusis had one copy at the sanctuary
  // and one in the Council House. IG I³ 78, lines 1-4 and 48-52.
  // https://www.atticinscriptions.com/inscription/IGI3/78
  firstFruits:wrap('ΤΙΜΟΤΕΛΕΣΑΧΑΡΝΕΥΣΕΓΡΑΜΜΑΤΕΥΕ'+council+'ΚΕΚΡΟΠΙΣΕΠΡΥΤΑΝΕΥΕΤΙΜΟΤΕΛΕΣΕΓΡΑΜΜΑΤΕΥΕΚΥΚΝΕΑΣΕΠΕΣΤΑΤΕΤΑΔΕΟΙΧΣΥΓΓΡΑΦΕΣΧΣΥΝΕΓΡΑΦΣΑΝ'+rub(30)),
  // Tribe, chorus, producer, trainer, piper, as on the victors' stones.
  // Conjectural here: no such stone is known from this court.
  boys:victory('ΑΚΑΜΑΝΤΙΣ','ΠΑΙΔΟΝ','ΕΥΛΕ'),
  men:victory('ΠΑΝΔΙΟΝΙΣ','ΑΝΔΡΟΝ','ΕΥΛΕ'),
  // "Of Erechtheis: these died in the war", the heading of IG I³ 1147. The
  // names below are worn. The stone of a second tribe is conjectural.
  // https://www.atticinscriptions.com/inscription/IGI3/1147
  erechtheis:fallen('ΕΡΕΧΘΕΙΔΟΣ'),
  kekropis:fallen('ΚΕΚΡΟΠΙΔΟΣ'),
  // First fruits for Athena, without a giver.
  gift:['ΑΝΕΘΕΚΕΝ','ΤΕΙΑΘΕΝΑΙΑΙ','ΑΠΑΡΧΕΝ'],
};

// The face of a shaft with its rows cut in and rubbed with red. The grooves
// are part of the stone, as on the decree by the west court.
function writtenShaft(m,colours,rows,{half,face,y0,y1,bevel=.006,least=12}){
  const columns=Math.max(least,...rows.map(r=>r.length)),scale=1.80*half/(columns*pitch);
  const letters=rows.map(r=>r.padEnd(columns)).join('');
  const edge=half-bevel,wide=.9*half,top=y1-.085,bottom=top-rows.length*lead*scale;
  box(m,[-half,y0,-face],[half,y1,face],bevel,null,{pz:false});
  const panel=(l,r,b,t)=>m.quadP([l,b,face],[r,b,face],[r,t,face],[l,t,face]);
  panel(-edge,edge,y0+bevel,bottom);
  panel(-edge,edge,top,y1-bevel);
  panel(-edge,-wide,bottom,top);
  panel(wide,edge,bottom,top);
  const cut=[],first=m.count;
  m.push().translate(0,top,face).scale(scale,scale,Math.max(1,.6*scale));
  carveLetters(m,letters,mulberry32(406041),cut,0,0,columns,worn);
  m.pop();
  // Which letter a groove belongs to: worn ones have lost most of the paint.
  const P=m.P.array;
  for(let i=first;i<m.count;i++){
    if(!cut[i])continue;
    const c=Math.floor((P[i*3]+wide)/(pitch*scale)),r=Math.floor((top-P[i*3+1])/(lead*scale));
    const old=/\d/.test(letters[r*columns+c]??' '),deep=cut[i][0];
    colours[i]=old?[.50+.5*deep,.36+.5*deep,.29+.5*deep]:[.20+.62*deep,.045+.17*deep,.03+.11*deep];
  }
}

/** A low square plinth under a bronze, its name on the front. */
export function heroPlinth(name,size){
  const m=new MeshBuilder(),colours=[];
  inscription(m,colours,name,{half:size/2,face:size/2,bevel:.0008,y0:0,y1:.14,scale:1.18,top:.109});
  return stone(m,colours);
}

/** A plain upright slab with a few large rows, for a boundary stone. */
export function boundaryStone(rows,shaft){
  const m=new MeshBuilder(),colours=[];
  writtenShaft(m,colours,rows,{...shaft,least:Math.max(...rows.map(r=>r.length))});
  return stone(m,colours);
}

// Plain civic stones share a socket and two sloping raking cornices.
// Without rows they stay unlettered and mark a boundary.
export function markerStone(cluster=false,rows=null){
  const m=new MeshBuilder(),colours=[];
  const base=cluster?.34:.24,depth=cluster?.31:.28;
  const crown=cluster?2.04:2.12,apex=cluster?.25:.39;
  const paint=c=>{
    while(colours.length<m.count)colours.push([c,c*.99,c*.975]);
  };
  box(m,[-.46,-.51,-depth],[.46,base,depth],.009);
  paint(.87);
  box(m,[-.397,base,-.181],[.397,base+.054,.181],.004);
  paint(.96);
  const start=m.count;
  if(rows)writtenShaft(m,colours,rows,{half:.356,face:.111,y0:base+.054,y1:crown-.078});
  else box(m,[-.356,base+.054,-.111],[.356,crown-.078,.111],.006);
  const xyz=m.P.array;
  for(let i=start;i<m.count;i++){
    const t=(xyz[i*3+1]-base-.054)/(crown-base-.132);
    xyz[i*3]*=1-.097*t;
    xyz[i*3+2]*=1-.116*t;
  }
  paint(1);
  box(m,[-.356,crown-.078,-.133],[.356,crown-.049,.133]);
  paint(.78);
  box(m,[-.393,crown-.049,-.15],[.393,crown,.15],.004);
  paint(.975);
  m.push().translate(0,crown,-.105);
  extrudeOutline(m,[[-.355,0],[.355,0],[0,apex-.052]],.21);
  m.pop();
  paint(.85);
  m.push().translate(0,crown,-.135);
  const edge=apex-.052,slope=edge/.355;
  extrudeOutline(m,[[-.404,-.049*slope],[0,edge],[.404,-.049*slope],
    [.404,.052-.049*slope],[0,apex],[-.404,.052-.049*slope]],.27);
  m.pop();
  paint(1);
  return stone(m,colours);
}

export function dedicationDie({w,d},athena){
  const m=new MeshBuilder(),colors=[];
  // Extract from the Kalis dedication, without assigning a donor.
  // Leave out Athena's name on the reused south-slope bases.
  // https://www.theacropolismuseum.gr/en/inscribed-base-dedication-6
  inscription(m,colors,athena?'ΑΝΕΘΕΚΕΝΑΘΕΝΑΙΑΙ':'ΑΝΕΘΕΚΕΝ',{
    half:w*.5,face:d*.5,bevel:.008,y0:.22,y1:.94,scale:1.14,top:.655,
  });
  return stone(m,colors);
}

// Keep the existing summit plinth sizes and the seats of the offerings.
// Below the visible steps the extended base runs into the sloping court.
export function votivePedestal(tripod=false){
  const m=new MeshBuilder(),colors=[];
  const course=(w,d,b,t,bevel=.006)=>box(m,[-w,b,-d],[w,t,d],bevel);
  if(tripod){
    course(.8,.8,-1.47,0);
    course(.71,.71,0,.24,.009);
    course(.58,.58,.24,.46,.008);
    m.merge(pedestalDie(.46,.46,.46,1.4));
  }else{
    course(.99,.71,-1.47,0);
    course(.89,.62,0,.24,.009);
    course(.801,.55,.24,.312);
    inscription(m,colors,'ΑΝΕΘΕΚΕΝΑΘΕΝΑΙΑΙ',{
      half:.76,face:.51,bevel:.006,y0:.312,y1:.92,scale:1.12,top:.693,
    });
    course(.794,.536,.92,.963,.004);
    course(.83,.57,.963,1.06);
  }
  return stone(m,colors,true);
}

function pedestalDie(hw,hd,y0,y1){
  const p=profileBuilder().up(.071,.059).up(.048,.012)
    .torus(.029,.017).cyma(.025,0,.034).up(0,.67)
    .cyma(0,.035,.021).up(.04,.017).cyma(.04,.08,.04).up(.08,.071);
  return mouldedBlock(p.pts.map(([out,y])=>[out,y0+y*(y1-y0)/p.y]),hw,hd);
}

export function tripodSeat(){
  const m=new MeshBuilder();
  lathe(m,[[.469,0],[.48,.01],[.48,.021],[.471,.029],[.44,.042],
    [.421,.057],[.416,.068],[.421,.075],[.434,.082],[.434,.093],
    [.422,.10]],32,{capTop:true,capBottom:true});
  return m.geometry();
}

// Feline feet on a much earlier Greek rod stand (Met 1997.145.1).
// https://www.metmuseum.org/art/collection/search/256861
// The cuff, toe profiles, proportions and reuse here are conjectural.
export function felineFoot(){
  const m=new MeshBuilder();
  const toe=[
    [.042,-.00144,.010,0],[.049,.004,.016,0],[.050,.018,.016,0],
    [.048,.032,.011,-.003],[.039,.043,.006,-.009],
    [.034,.058,0,-.017],[.033,.074,0,-.020],
  ];
  const steps=32;
  lathe(m,toe.map(([r,y])=>[r,y]),steps,{capBottom:true,capTop:true});
  const foot=m.geometry();
  const p=foot.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getZ(i),p.getX(i));
    const [,,rise,shift]=toe.find(([,y])=>Math.abs(y-p.getY(i))<.00001);
    const pad=Math.abs(a)<Math.PI/4?Math.sin(8*a)**2:0;
    p.setXYZ(i,.34+p.getX(i)+shift+rise*pad,p.getY(i)+.25*rise*pad*(p.getY(i)>.005?1:0),
      1.09*p.getZ(i)+.27*rise*pad*Math.sign(a));
  }
  foot.computeVertexNormals();
  const n=foot.attributes.normal;
  for(let row=0;row<toe.length;row++){
    const i=row*(steps+1),j=i+steps;
    const x=n.getX(i)+n.getX(j),y=n.getY(i)+n.getY(j),z=n.getZ(i)+n.getZ(j);
    const len=Math.hypot(x,y,z);
    n.setXYZ(i,x/len,y/len,z/len);
    n.setXYZ(j,x/len,y/len,z/len);
  }
  foot.computeBoundingBox();
  foot.computeBoundingSphere();
  return foot;
}

export function summitStele(){
  const m=new MeshBuilder(),colors=[];
  const course=(w,d,y0,y1,b)=>box(m,[-w,y0,-d],[w,y1,d],b);
  course(.48,.33,-.7,0,0);
  course(.44,.29,0,.24,.009);
  course(.36,.21,.24,.341,.005);
  course(.33,.19,.341,.38,.004);
  // The panel and the cuts taper together so nothing lifts off at the top.
  const first=m.count;
  inscription(m,colors,formula,{
    half:.29,face:.098,bevel:.005,y0:.38,y1:2.04,scale:.347,top:1.772,
  });
  const points=m.P.array;
  for(let i=first*3;i<points.length;i+=3){
    const factor=1-.148*(points[i+1]-.38)/1.66;
    points[i]*=factor;
    points[i+2]*=factor;
  }
  course(.283,.105,2.04,2.07,.005);
  course(.31,.125,2.07,2.12,.006);
  course(.34,.14,2.12,2.18,.004);
  // A vertical tympanum and sloping cornice replace the four-sided cone.
  m.push().translate(0,2.18,-.11);
  extrudeOutline(m,[[-.32,0],[.32,0],[0,.19]],.22);
  m.pop();
  m.push().translate(0,2.18,-.135);
  extrudeOutline(m,[[-.34,-.016],[0,.184],[.34,-.016],[.34,.019],[0,.219],[-.34,.019]],.27);
  m.pop();
  for(const side of [-1,0,1]){
    const base=side?2.243:2.423;
    m.push().translate(side*.295,base,0);
    boxC(m,0,-.026,0,.085,.052,.118,.002);
    m.translate(0,0,-.019);
    palmette(m,side ? .088 : .122);
    m.pop();
  }
  return stone(m,colors);
}

export function offeringTable(){
  const m=new MeshBuilder();
  boxC(m,0,-.675,0,1.6,1.35,.98);
  boxC(m,0,.07,0,1.48,.14,.86,.007);
  for(const x of [-.52,.52]){
    boxC(m,x,.19,0,.22,.10,.76,.007);
    boxC(m,x,.53,0,.16,.58,.68,.009);
    boxC(m,x,.86,0,.22,.08,.74,.006);
  }
  boxC(m,0,.95,0,1.54,.10,.88,.009);
  boxC(m,0,1.03,0,1.62,.06,.94,.006);
  return m.geometry();
}

// The hollow boss rises out of a bearing ring. Diameters follow earlier
// Acropolis omphalos phialai EAM X 7035 and 7034 (500–480 BCE).
// https://www.theacropolismuseum.gr/en/phiale-0
// https://www.theacropolismuseum.gr/en/node/22562
function phiale(m,x,z,d){
  m.push().translate(x,1.06,z).scale(d);
  lathe(m,[[.026,.129],[.067,.115],[.092,.078],[.112,.029],[.146,.006],
    [.178,0],[.228,0],[.321,.018],[.41,.064],[.468,.126],[.488,.171],
    [.5,.184],[.5,.195],[.486,.196],[.472,.179],[.455,.132],[.398,.076],
    [.315,.033],[.226,.015],[.172,.016],[.133,.035],[.107,.092],[.082,.125],
    [.05,.14],[.026,.143]],24,{capTop:true,capBottom:true});
  m.pop();
}

export function baseBronzes(){
  const m=new MeshBuilder();
  phiale(m,.32,.04,.185);
  m.translate(-.26,1.06,0);
  lathe(m,[[.232,0],[.248,0],[.255,.003],[.258,.008],[.256,.013],
    [.253,.015],[.253,.029],[.258,.033],[.257,.038],[.253,.041],
    [.246,.041],[.244,.039],[.236,.039],[.234,.041],[.228,.041],
    [.226,.038],[.227,.004],[.232,0]],36);
  return m.geometry();
}

export function tableBronzes(){
  const m=new MeshBuilder();
  phiale(m,-.34,.06,.185);
  phiale(m,.08,-.10,.156);
  // Reuse the pinched lip and handle from the dining rooms. Here the
  // shoulder and foot bands are worked in the same bronze as the body.
  const clay=new MeshBuilder(),slip=new MeshBuilder();
  pitcher({clay,slip},0,0,0);
  m.translate(.36,1.06,.04).rotateY(-.37).scale(.9).merge(clay).merge(slip);
  return m.geometry();
}
