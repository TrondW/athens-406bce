// Compositions for pipeline/stoa-paintings.js. Metres from the upper left.
import {boards,C,person,rider,horse,hill,tree,reeds,water,ship,walls,label,begin,finish,raw,within} from './stoa-paintings.js';
const sh=(emblem,field=C.black,ink=C.white,rim=C.gold)=>({emblem,field,ink,rim});
const hop=(o)=>person({dress:'chiton',cuirass:C.white,helmet:C.gold,greaves:true,beard:true,...o});
const charge={lean:16,near:[38,-8],far:[-32,-52],arm:[-58,-118],hold:'spear',aim:98,arm2:[62,88],guard:'far'};
const stand={lean:2,near:[9,-2],far:[-9,-13],arm:[20,40],arm2:[25,95],hold2:'spear',aim2:176,guard:'near'};

const scenes={
  // The lines at Argive Oinoe, moments before they meet (1.15.1).
  oinoe(){
    hill([[-.1,1.12],[.8,.95],[1.9,1.05],[3.1,.8],[4.3,.98],[5.4,.86],[6.5,1.02]],'rgba(189,138,62,.17)');
    walls(2.62,.98,1.15,.4,{gate:true});label('ΟΙΝΟΕ',3.2,.46,.06);tree(2.3,1.1,.6);tree(4.2,1.06,.5);
    for(const [x,e,c] of [[.62,'star',C.red],[1.12,'serpent',C.black],[1.62,'triskeles',C.deep]])hop({...stand,x,y:1.68,s:.118,cloth:C.ochre,trim:C.deep,shield:sh(e,c),crest:C.black});
    for(const x of [4.78,5.28,5.78])hop({...stand,f:-1,x,y:1.68,s:.118,cloth:C.red,trim:C.black,shield:sh('lambda',C.white,C.red),crest:C.white,cuirass:C.gold,hair:C.black,long:true});
    hill([[-.1,1.86],[.9,1.72],[2,1.84],[3.2,1.93],[4.4,1.8],[5.5,1.88],[6.5,1.76]],'rgba(150,100,52,.2)');
    for(const [x,e,c,k] of [[.5,'owl',C.black,C.white],[1.06,'bull',C.red,C.white],[1.62,'gorgon',C.black,C.cream]])hop({...charge,lean:9,near:[26,-4],far:[-24,-36],x,y:2.36,s:.15,cloth:k,trim:C.red,arm:[24,70],arm2:[10,92],hold2:'spear',aim2:122,hold:null,guard:'near',shield:sh(e,c)});
    hop({x:2.44,y:2.38,s:.153,lean:-4,near:[16,2],far:[-20,-24],arm:[-20,20],arm2:[86,98],open2:true,cloth:C.red,trim:C.gold,cloak:C.ochre,crest:C.white,hold:'spear',aim:170});
    for(const x of [4.86,5.42,5.96])hop({...charge,f:-1,lean:9,near:[26,-4],far:[-24,-36],x,y:2.36,s:.15,cloth:C.red,trim:C.black,arm:[24,70],arm2:[10,92],hold2:'spear',aim2:122,hold:null,guard:'near',shield:sh('lambda',C.white,C.red),cuirass:C.gold,long:true,crest:C.black});
    hop({f:-1,x:3.98,y:2.38,s:.153,lean:0,near:[12,0],far:[-16,-22],arm:[16,-160],hold:'spear',aim:176,arm2:[40,70],cloth:C.deep,trim:C.white,cloak:C.red,crest:C.red,long:true,cuirass:C.gold});
    label('ΑΘΕΝΑΙΟΙ',1.1,.5,.075);label('ΛΑΚΕΔΑΙΜΟΝΙΟΙ',5.3,.5,.075);
  },
  // Theseus and the Athenians against the Amazons (1.15.2).
  amazons(){
    hill([[-.1,1.2],[1,.92],[2.3,1.12],[3.6,.9],[4.9,1.08],[6.2,.84],[7.5,1]],'rgba(189,138,62,.17)');
    tree(.62,1.12,.72);tree(6.98,1.0,.68);
    rider({horse:{x:1.75,y:1.52,s:.118,f:1,color:C.white,shade:C.cream,mane:C.ochre},dress:'amazon',cloth:C.red,trim:C.gold,leg:C.cream,cap:'phrygian',lean:4,arm:[-70,-130],hold:'spear',aim:104,arm2:[60,60],long:true});
    rider({horse:{x:6.08,y:1.48,s:.118,f:-1,color:C.brown,shade:C.deep,mane:C.black},dress:'amazon',cloth:C.white,trim:C.red,leg:C.ochre,cap:'phrygian',capColor:C.red,lean:-14,arm:[-96,-60],arm2:[84,92],hold2:'bow',aim2:90,long:true});
    hop({...charge,x:3.0,y:1.5,s:.12,cloth:C.ochre,trim:C.deep,shield:sh('star'),crest:C.black});
    person({dress:'amazon',f:-1,x:4.05,y:1.48,s:.12,cloth:C.ochre,trim:C.deep,leg:C.white,cap:'phrygian',capColor:C.deep,lean:6,near:[34,-6],far:[-28,-46],arm:[-140,-170],hold:'axe',aim:150,arm2:[60,95],guard:'far',pelta:{field:C.white},long:true});
    hop({...charge,x:5.0,y:1.48,s:.12,hold:'sword',aim:100,cloth:C.white,trim:C.black,shield:sh('serpent'),crest:C.white});
    hill([[-.1,1.98],[1.2,1.78],[2.6,1.94],[3.8,1.8],[5,1.95],[6.3,1.8],[7.5,1.92]],'rgba(150,100,52,.2)');
    person({dress:'amazon',x:.72,y:2.38,s:.15,cloth:C.white,trim:C.red,leg:C.ochre,cap:'phrygian',lean:-6,near:[24,-6],far:[-20,-34],arm:[-86,-62],arm2:[86,92],hold2:'bow',aim2:90,long:true});
    hop({...charge,f:-1,x:2.0,y:2.38,s:.152,cloth:C.ochre,trim:C.red,shield:sh('owl'),crest:C.red,arm2:[70,96]});
    person({dress:'chiton',x:3.42,y:2.4,s:.166,cloth:C.white,trim:C.gold,cloak:C.red,fly:1.1,fillet:C.gold,hair:C.brown,lean:14,near:[44,-6],far:[-38,-50],arm:[-120,-176],hold:'sword',aim:128,arm2:[70,96],guard:'far',shield:sh('bull'),boot:C.brown,name:'ΘΕΣΕΥΣ',nx:-.78,ny:.84,ns:.07});
    rider({horse:{x:5.0,y:2.42,s:.155,f:-1,rear:20,color:C.white,shade:C.cream,mane:C.red,legs:[[74,-30],[48,-60],[-14,-46],[-34,-18]]},dress:'amazon',cloth:C.deep,trim:C.gold,leg:C.cream,cap:'phrygian',capColor:C.gold,lean:8,arm:[-130,-168],hold:'axe',aim:140,arm2:[56,70],long:true,name:'ΗΙΠΠΟΛΥΤΕ',nx:.78,ny:-.12,ns:.055});
    person({dress:'amazon',x:6.62,y:2.4,f:-1,s:.15,cloth:C.ochre,trim:C.black,leg:C.white,cap:'phrygian',capColor:C.red,lean:24,near:[84,-20],far:[-8,-92],arm:[30,8],arm2:[50,80],guard:'far',pelta:{field:C.red},hair:C.black,long:true});
  },
  // Troy taken. The kings meet over Ajax's outrage on Kassandra (1.15.2).
  // CONJECTURE: the wooden horse behind the walls. Pausanias names none.
  troy(){
    walls(.12,1.02,3.0,.72,{broken:true});walls(4.6,.98,2.7,.62,{broken:true,gate:true});
    raw((g,{shape,line,M,L,B})=>{shape(()=>{M([3.3,1.1]);L([3.42,.66]);B([3.45,.42],[3.62,.3],[3.78,.24]);L([3.8,.18]);L([3.86,.25]);B([3.98,.28],[4.02,.36],[4.2,.5]);B([4.22,.56],[4.14,.6],[4.08,.57]);B([3.98,.52],[3.92,.54],[3.9,.62]);L([3.98,1.1])},C.brown,.012);for(let i=0;i<5;i++)line([[3.4+.02*i,.68+.09*i],[3.92,.68+.09*i]],.006);line([[3.44,.62],[3.56,.4],[3.76,.27]],.035,C.deep)});
    hill([[-.1,1.12],[1.2,.98],[2.6,1.1],[3.9,1.0],[5.2,1.12],[6.5,.98],[7.5,1.08]],'rgba(189,138,62,.17)');
    const king=(o)=>person({dress:'himation',beard:true,fillet:C.gold,near:[84,4],far:[70,-6],lean:2,arm:[24,70],arm2:[34,98],hold2:'staff',aim2:178,cloth:C.white,...o});
    const rock=(x,y,k)=>raw((g,{shape,line,M,L,B})=>{shape(()=>{M([x-.26*k,y]);B([x-.3*k,y-.3*k],[x-.1*k,y-.36*k],[x+.02*k,y-.34*k]);B([x+.24*k,y-.36*k],[x+.27*k,y-.16*k],[x+.24*k,y]);L([x-.26*k,y])},'#a08a63',.013,C.deep);line([[x-.1*k,y-.3*k],[x-.04*k,y-.12*k],[x+.1*k,y-.08*k]],.007,C.brown)});
    rock(.72,1.7,1);king({x:.72,y:1.7,s:.122,wrap:C.deep,trim:C.gold,hair:'#cbbd9f',beard:'#cbbd9f',name:'ΝΕΣΤΟΡ',nx:.1,ny:.92,ns:.055});
    rock(1.68,1.66,1);king({x:1.68,y:1.66,s:.124,wrap:C.red,trim:C.gold,name:'ΑΓΑΜΕΜΝΟΝ',nx:.08,ny:.93,ns:.055});
    person({dress:'chiton',x:2.62,y:1.7,s:.12,cloth:C.ochre,cloak:C.deep,beard:true,cap:'pilos',lean:4,arm:[30,120],open:true,arm2:[10,20],name:'ΟΔΥΣΕΥΣ',nx:.02,ny:1.02,ns:.055});
    for(const [x,c,w,v] of [[5.2,C.white,C.deep,C.ochre],[5.86,C.rose,C.red,C.white],[6.5,C.cream,C.black,C.red]])person({dress:'peplos',f:-1,x,y:1.68,s:.118,cloth:c,trim:w,veil:v,hair:C.black,nod:14,lean:6,arm:[16,130],arm2:[8,60]});
    label('ΤΡΟΙΑΔΕΣ',5.9,.3,.066);
    hill([[-.1,1.96],[1.3,1.84],[2.6,1.98],[3.9,1.86],[5.2,1.96],[6.4,1.84],[7.5,1.94]],'rgba(150,100,52,.2)');
    rock(.86,2.4,1.22);king({x:.86,y:2.4,s:.152,wrap:C.ochre,trim:C.red,hair:C.brown,name:'ΜΕΝΕΛΑΟΣ',nx:-.44,ny:.6,ns:.066});
    hop({x:1.98,y:2.4,s:.152,lean:0,near:[8,0],far:[-10,-12],arm:[12,40],arm2:[24,96],hold2:'spear',aim2:177,cloth:C.red,trim:C.black,crest:C.white,guard:'near',shield:sh('gorgon')});
    // Ajax by the altar
    raw((g,{shape,line,M,L})=>{shape(()=>g.rect(3.36,2.02,.5,.38),C.white,.012);shape(()=>g.rect(3.3,1.95,.62,.08),C.cream,.012);shape(()=>g.rect(3.3,2.36,.62,.06),C.cream,.012);for(let i=0;i<5;i++)line([[3.5+.05*i,1.95],[3.49+.05*i+.02*(i%2),1.85-.03*(i%3)]],.022,i%2?C.red:C.gold)});
    hop({x:2.9,y:2.4,s:.158,lean:8,near:[18,0],far:[-16,-24],arm:[64,86],open:true,arm2:[14,50],cloth:C.white,trim:C.deep,cloak:C.black,crest:C.black,name:'ΑΙΑΣ',nx:.46,ny:1.14,ns:.078});
    // Kassandra on the ground, still holding the image of Athena
    person({dress:'peplos',f:-1,x:4.46,y:2.4,s:.152,sit:.42,near:[96,28],far:[88,40],lean:14,nod:16,cloth:C.white,trim:C.red,veil:C.ochre,hair:C.brown,arm:[48,96],arm2:[62,110],name:'ΚΑΣΑΝΔΡΑ',nx:.34,ny:.78,ns:.07});
    raw((g,{shape,line,M,L,B})=>{shape(()=>{M([4.03,2.36]);L([4.07,1.78]);L([4.17,1.78]);L([4.21,2.36]);g.closePath()},C.brown,.01);shape(()=>g.arc(4.12,1.73,.055,0,7),C.brown,.01);line([[4.03,1.74],[4.06,1.62],[4.2,1.62],[4.21,1.76]],.026,C.gold);for(let i=0;i<4;i++)line([[4.06,1.9+.11*i],[4.19,1.9+.11*i]],.008,C.gold);line([[4.08,1.84],[3.96,1.7]],.03,C.brown)});
    person({dress:'peplos',f:-1,x:5.42,y:2.4,s:.152,cloth:C.red,trim:C.gold,hair:C.black,bun:true,fillet:C.white,lean:-2,arm:[10,30],arm2:[40,150],name:'ΛΑΟΔΙΚΕ',nx:.5,ny:.63,ns:.058});
    person({dress:'peplos',f:-1,x:6.2,y:2.42,s:.15,sit:.42,near:[92,20],far:[84,34],lean:20,nod:22,cloth:C.ochre,trim:C.deep,veil:C.deep,hair:C.black,arm:[40,140],arm2:[50,150]});
    person({dress:'peplos',x:6.86,y:2.4,f:-1,s:.146,cloth:C.white,trim:C.black,hair:C.deep,long:true,lean:8,nod:12,arm:[30,70],arm2:[20,130]});
  },
  // Marathon: the fight, the rout into the marsh, the ships (1.15.3).
  marathon(){
    hill([[-.1,1.05],[1.4,.72],[2.8,.98],[4.2,.78],[5.6,.98],[7,1.05],[9.5,1.02]],'rgba(189,138,62,.17)');
    hill([[-.1,1.9],[1.2,1.78],[2.6,1.92],[4,1.8],[5.2,1.94],[6.4,1.9],[7.9,1.96]],'rgba(150,100,52,.2)');
    water([[6.86,1.03],[9.5,.9],[9.5,2.6],[7.86,2.6],[7.62,2.2],[7.38,1.8],[7.08,1.4]]);
    tree(.5,1.02,.68);
    const pers=(o)=>person({dress:'persian',cap:'persian',capColor:C.ochre,beard:true,hair:C.black,...o});
    // gods and heroes look on from the higher ground
    person({dress:'peplos',x:2.92,y:1.3,s:.128,cloth:C.white,trim:C.gold,belt:C.black,helmet:C.gold,crest:C.red,lean:2,arm:[8,30],arm2:[42,120],hold2:'spear',aim2:174,guard:'near',shield:sh('gorgon',C.deep),r:1,name:'ΑΘΕΝΑΙΑ',nx:-.42,ny:.84,ns:.062});
    person({dress:'chiton',x:3.92,y:1.27,s:.13,cloth:C.ochre,trim:C.brown,cloak:C.gold,beard:true,hair:C.black,lean:3,arm:[-30,20],hold:'club',aim:20,arm2:[30,70],name:'ΗΕΡΑΚΛΕΣ',nx:.4,ny:.86,ns:.062});
    person({dress:'chiton',x:4.75,y:1.26,s:.124,cloth:C.white,trim:C.red,cloak:C.red,hair:C.brown,wreath:true,arm:[20,40],arm2:[36,84],open2:true,name:'ΜΑΡΑΘΟΝ',nx:.4,ny:.84,ns:.062});
    // the Plataeans, in the felt caps of Boeotia, and the Athenian line
    for(const [x,e] of [[.95,'bull'],[1.45,'star']])person({dress:'chiton',cuirass:C.cream,cap:'pilos',beard:true,...charge,x,y:1.62,s:.12,cloth:C.red,trim:C.deep,shield:sh(e)});
    label('ΠΛΑΤΑΙΕΣ',1.35,.66,.062);
    pers({f:-1,x:2.24,y:1.64,s:.12,lean:4,near:[26,0],far:[-24,-36],cloth:C.ochre,trim:C.deep,leg:C.rose,arm:[-90,-50],arm2:[84,92],hold2:'bow',aim2:90});
    // a second rank between the first fighters
    hop({...charge,x:3.02,y:2.04,s:.136,cloth:C.red,trim:C.black,crest:C.black});
    pers({f:-1,x:4.08,y:2.02,s:.134,lean:-6,near:[28,0],far:[-24,-38],cloth:C.ochre,trim:C.red,leg:C.white,capColor:C.red,arm:[-110,-140],hold:'spear',aim:100,arm2:[50,90],guard:'far',pelta:{field:C.white}});
    hop({...charge,x:5.1,y:2.06,s:.134,cloth:C.ochre,trim:C.deep,crest:C.white});
    pers({x:3.0,y:2.4,s:.14,roll:-84,lean:-6,near:[24,-20],far:[-6,-10],cloth:C.white,trim:C.black,leg:C.red,arm:[150,120],arm2:[100,60]});
    hop({...charge,x:.62,y:2.38,s:.152,cloth:C.white,trim:C.red,shield:sh('owl')});
    // the general who calls his men on. His name was not written, it was said.
    hop({x:1.52,y:2.38,s:.158,lean:10,near:[30,-4],far:[-26,-38],arm:[-12,26],hold:'spear',aim:168,arm2:[84,94],open2:true,cloth:C.red,trim:C.gold,cloak:C.white,fly:.8,crest:C.white,cuirass:C.gold});
    pers({f:-1,x:2.52,y:2.38,s:.15,lean:-12,near:[36,4],far:[-22,-40],cloth:C.red,trim:C.gold,leg:C.white,capColor:C.white,arm:[-120,-150],hold:'sword',aim:140,arm2:[50,96],guard:'far',pelta:{field:C.white}});
    hop({x:3.42,y:2.38,s:.156,lean:2,near:[14,0],far:[-16,-20],arm:[20,60],hold:'sword',aim:70,arm2:[40,80],cloth:C.ochre,trim:C.deep,crest:C.black,stuck:[[.2,-.3,112],[.35,.2,98],[.1,.5,80],[-.1,-.1,124]],name:'ΚΑΛΛΙΜΑΧΟΣ',nx:.27,ny:1.27,ns:.066});
    person({dress:'chiton',x:4.72,y:2.4,s:.156,cloth:C.brown,trim:C.ochre,beard:true,hair:C.black,cap:'pilos',capColor:C.cream,lean:18,near:[42,-6],far:[-36,-52],arm:[-130,-165],hold:'plough',aim:138,arm2:[40,96],boot:C.deep,name:'ΕΧΕΤΛΟΣ',nx:-.5,ny:.24,ns:.066});
    pers({f:-1,x:5.52,y:2.4,s:.15,lean:-26,near:[62,-10],far:[8,-60],cloth:C.white,trim:C.red,leg:C.ochre,arm:[70,130],open:true,arm2:[90,120],open2:true});
    // Theseus rises out of the earth
    within([5.1,.2,1.3,1.18],()=>person({dress:'chiton',x:5.72,y:1.86,s:.138,cloth:C.white,trim:C.red,cloak:C.deep,fillet:C.gold,hair:C.brown,arm:[-140,-170],hold:'sword',aim:150,arm2:[40,96]}));
    raw((g,{shape,line,M,B})=>{shape(()=>{M([5.3,1.42]);B([5.36,1.3],[5.5,1.38],[5.64,1.33]);B([5.8,1.4],[5.98,1.28],[6.12,1.43]);B([5.9,1.47],[5.55,1.48],[5.3,1.42])},C.brown,.012)});label('ΘΕΣΕΥΣ',6.02,.82,.062);
    // the marsh
    water([[5.95,2.12],[6.5,2.0],[7.3,2.04],[7.6,2.2],[7.7,2.46],[6.0,2.46]],'#6e6b52');
    pers({x:6.42,y:2.34,s:.146,lean:30,near:[50,-30],far:[-30,-70],cloth:C.red,trim:C.white,leg:C.cream,arm:[100,120],open:true,arm2:[80,110],open2:true});
    pers({x:7.05,y:2.46,s:.146,lean:44,near:[60,-20],far:[-10,-60],cloth:C.ochre,trim:C.black,leg:C.red,capColor:C.red,arm:[60,130],open:true,arm2:[120,140],open2:true});
    pers({x:6.6,y:1.72,s:.122,lean:20,near:[46,-14],far:[-34,-60],cloth:C.white,trim:C.deep,leg:C.ochre,capColor:C.red,arm:[-40,-80],arm2:[70,100],open2:true});
    reeds(6.15,2.44,9,.5);reeds(7.45,2.44,11,.56);reeds(6.85,2.46,5,.3);
    // the ships of the Phoenicians
    ship(7.36,1.38,.66);ship(7.72,2.12,.72);
    hop({x:7.24,y:1.72,s:.118,lean:12,near:[34,-6],far:[-28,-44],arm:[96,112],open:true,arm2:[120,130],open2:true,cloth:C.red,trim:C.black,crest:C.white});
    pers({x:8.16,y:1.9,s:.112,lean:18,near:[60,-10],far:[-10,-40],cloth:C.ochre,trim:C.red,leg:C.white,arm:[90,140],open:true,arm2:[100,130]});
    hop({x:7.86,y:2.4,s:.146,lean:12,near:[36,-4],far:[-28,-46],arm:[-140,-172],hold:'axe',aim:140,arm2:[60,96],guard:'far',cloth:C.white,trim:C.red,shield:sh('triskeles')});
    pers({f:-1,x:8.72,y:2.02,s:.13,lean:8,near:[30,-4],far:[-20,-30],cloth:C.deep,trim:C.gold,leg:C.cream,arm:[-90,-50],arm2:[86,94],hold2:'bow',aim2:88});
    reeds(8.9,2.46,6,.26);
  },
};
export function paint(canvas,name,px=330){
  const b=boards[name];canvas.width=Math.round(b.w*px);canvas.height=Math.round(b.h*px);
  begin(canvas.getContext('2d'),name,px);scenes[name]();finish(name);
}
export {boards};
