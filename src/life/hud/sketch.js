// Small pictures for the pages, silver on olive: one scene for what a line is about.
// The hand is that of life/works-art. Asked for when a page is open and never
// before; the page keeps the place free, so that nothing moves when it is painted.
import {SILVER,C,frieze,ground,floor,shape,strokes,dot} from '../works-art/brush.js';
import {figure} from '../works-art/figure.js';
import {jar,masonry,column,trireme,roundShip,sea,fire,loaf,table,stool,olive,torch,stone,pole,fish} from '../works-art/things.js';
const man=(a,x,H,pose,o={})=>figure(a.g,x,a.y,H,pose,{k:a.k,dress:'exomis',...o});
// Things made of boards and stone have corners; the brush would round them.
const sharp=(g,p,...o)=>shape(g,p.map(v=>[v[0],v[1],1]),...o);
// Every scene stands around a.x; a.H is as high as a man.
const roof=(a,x,y,w,h)=>{const p=[[x-w*.56,y],[x,y-h],[x+w*.56,y]];sharp(a.g,p,C.clay,a.k.line,1.4);strokes(a.g,[...Array(7)].map((_,i)=>[[[x-w*.42+i*w*.14,y],[x-w*.42+i*w*.14+(3-i)*w*.02,y-h*(1-Math.abs(i-3)/3.7)*.86]],1.4,.6,.6]),a.k.line)};
const wall=(a,x,w,h,s=a.H*.17)=>masonry(a.g,x-w/2,a.y,w,h,s,{k:a.k});
const door=(a,x,w,h)=>{sharp(a.g,[[x-w/2,a.y],[x-w/2,a.y-h],[x+w/2,a.y-h],[x+w/2,a.y]],a.k.line);strokes(a.g,[[[[x-w*.5,a.y-h],[x+w*.5,a.y-h]],3,.9,.9]],C.wood)};
const pots=(a,x,n=2)=>{jar(a.g,x,a.y,a.H*.5,'amphora',{k:a.k});if(n>1)jar(a.g,x+a.H*.34,a.y,a.H*.32,'jug',{k:a.k});if(n>2)jar(a.g,x+a.H*.62,a.y,a.H*.2,'cup',{k:a.k})};
const scenes={
  // his house, as far as it stands
  house(a,{stage=0,building=false}){
    const {g,x,H,k}=a,s=H*.17;
    if(stage<1)for(const [u,v,w,i] of [[-.82,0,.42,0],[-.39,0,.34,1],[-.66,1,.36,2],[.42,0,.36,3]])stone(g,x+u*H,a.y-v*s,w*H,s,i,{k});
    else{const h=stage<2?H*.52:H*.78,w=H*1.5;wall(a,x-H*.1,w,h,s);door(a,x+H*.18,H*.3,h*.82);if(stage>1)roof(a,x-H*.1,a.y-h,w,H*.32)}
    if(stage<1||stage>5)olive(g,x+H*(stage?.72:.2),a.y,H*.98,{k,seed:3});
    if(building)man(a,x+H*.62,H*.8,'bear',{head:'youth',dir:-1});
  },
  wheel(a){const {g,x,H,k}=a;stool(g,x-H*.38,a.y,H*.34,H*.27,{k});pole(g,[x+H*.24,a.y],[x+H*.24,a.y-H*.3],H*.07,H*.07,k);sharp(g,[[x-H*.02,a.y-H*.36],[x+H*.5,a.y-H*.36],[x+H*.5,a.y-H*.29],[x-H*.02,a.y-H*.29]],C.wood,k.line,1.3);jar(g,x+H*.24,a.y-H*.36,H*.3,'jug',{k});figure(g,x-H*.38,a.y,H,'sit',{k,dress:'exomis'})},
  paint(a){const {g,x,H,k}=a;stool(g,x-H*.38,a.y,H*.34,H*.27,{k});table(g,x+H*.38,a.y,H*.6,H*.32,{k});jar(g,x+H*.38,a.y-H*.33,H*.26,'cup',{k});figure(g,x-H*.38,a.y,H,'sit',{k,dress:'peplos',head:'woman'})},
  kiln(a){const {g,H,k}=a,x=a.x-H*.08,q=[];for(let i=0;i<=10;i++){const t=Math.PI*i/10;q.push([x+H*.42+Math.cos(t)*H*.42,a.y-Math.sin(t)*H*.62])}shape(g,q,C.clay,k.line,1.5);sharp(g,[[x+H*.2,a.y],[x+H*.24,a.y-H*.24],[x+H*.42,a.y-H*.24],[x+H*.46,a.y]],k.line);fire(g,x+H*.33,a.y,H*.22,0,{k});fire(g,x+H*.42,a.y-H*.6,H*.24,0,{k});man(a,x-H*.42,H*.95,'squat',{head:'old'})},
  row(a){const {g,x,H,k}=a;trireme(g,x,a.y-H*.12,H*(a.big?2.1:1.5),{k,oars:1});sea(g,x-H*1.6,a.y-H*.14,H*3.2,H*.16,{k,rows:2})},
  quay(a){const {g,k}=a,H=a.H*.84,x=a.x-a.H*.3;man(a,x-H*.1,H,'carry',{head:'youth'});jar(g,x+H*.02,a.y-H*.88,H*.28,'pot',{k});pots(a,x+H*.6,2)},
  stele(a){const {g,x,H,k}=a;sharp(g,[[x+H*.18,a.y],[x+H*.2,a.y-H*.84],[x+H*.39,a.y-H],[x+H*.58,a.y-H*.84],[x+H*.6,a.y]],C.white,k.line,1.5);strokes(g,[0,1,2,3].map(i=>[[[x+H*.27,a.y-H*(.74-i*.1)],[x+H*(.51-(i%2)*.06),a.y-H*(.74-i*.1)]],1.6,.8,.8]),k.line);man(a,x-H*.34,H*.96,'talk',{head:'man'})},
  press(a){const {g,x,H,k}=a;jar(g,x+H*.5,a.y,H*.5,'pithos',{k});if(a.big)olive(g,x+H*1.3,a.y,H,{k,seed:5});man(a,x-H*.3,H*.96,'haul',{head:'man'})},
  bowl(a){const {g,x,H,k}=a;sharp(g,[[x+H*.2,a.y],[x+H*.26,a.y-H*.3],[x+H*.16,a.y-H*.4],[x+H*.62,a.y-H*.4],[x+H*.52,a.y-H*.3],[x+H*.58,a.y]],C.stone,k.line,1.4);jar(g,x+H*.39,a.y-H*.4,H*.16,'bowl',{k,body:C.bronze});fire(g,x+H*.72,a.y,H*.3,0,{k});man(a,x-H*.36,H*.96,'lunge',{head:'man'})},
  band(a){const {g,x,H,k}=a,L=[];for(const u of [.12,.78])pole(g,[x+H*u,a.y],[x+H*u,a.y-H*.98],H*.045,H*.045,k);pole(g,[x+H*.06,a.y-H*.94],[x+H*.84,a.y-H*.94],H*.05,H*.05,k);sharp(g,[[x+H*.18,a.y-H*.9],[x+H*.72,a.y-H*.9],[x+H*.72,a.y-H*.6],[x+H*.18,a.y-H*.6]],C.cloth,k.line,1.2);for(let i=0;i<8;i++){const X=x+H*(.2+i*.072);L.push([[[X,a.y-H*.6],[X,a.y-H*.2]],1.2,.8,.8]);dot(g,X,a.y-H*.18,H*.026,C.clay)}strokes(g,L,C.silver);figure(g,x-H*.3,a.y,H*.96,'talk',{k,dress:'peplos',head:'woman'})},
  bread(a){const {g,x,H,k}=a;table(g,x+H*.42,a.y,H*.8,H*.42,{k});for(const u of [.2,.42,.64])loaf(g,x+H*u,a.y-H*.43,H*.11,{k});figure(g,x-H*.32,a.y,H*.96,'give',{k,dress:'peplos',head:'woman'})},
  person(a,{sex='men',age='adult'}){const {g,x,H,k}=a,woman=sex==='women';figure(g,x+H*.36,a.y,H*.96,'talk',{k,dir:-1,dress:woman?'peplos':'cloak',head:woman?'woman':age==='elder'?'old':'man'});man(a,x-H*.36,H*.96,'talk',{head:'youth'})},
  nobody(a){const {g,x,H,k}=a;man(a,x-H*.2,H*.96,'walk',{head:'youth'});column(g,x+H*.62,a.y,H*1.02,{k})},
  // what the days brought
  build(a){const {g,H,k}=a,x=a.x-H*(a.big?.75:.2);wall(a,x+H*.75,H*1.5,H*.55);man(a,x-H*.42,H*.96,'bear',{head:'youth'});stone(g,x-H*.32,a.y-H*.46,H*.3,H*.16,1,{k});if(a.big)figure(g,x+H*1.95,a.y,H*.96,'carry',{k,dir:-1,dress:'exomis',head:'old'})},
  hunger(a){const {g,x,H,k}=a;stool(g,x-H*.3,a.y,H*.34,H*.27,{k});figure(g,x-H*.3,a.y,H,'slump',{k,dress:'tunic',head:'youth'});jar(g,x+H*.42,a.y,H*.15,'bowl',{k})},
  food(a){scenes.bread(a)},
  ship(a){const {g,x,H,k}=a;roundShip(g,x,a.y-H*.1,H*.9,{k,wind:.6});sea(g,x-H*1.7,a.y-H*.14,H*3.4,H*.16,{k,rows:2})},
  feast(a){const {g,x,H,k}=a;for(const u of a.big?[-.9,0,.9]:[-.3])figure(g,x+u*H,a.y,H*.94,'walk',{k,dress:'long',head:'youth',wears:'wreath'});torch(g,x+H*(a.big?1.2:0),a.y-H*.56,H*.5,.16,0,{k})},
  market(a){const {g,x,H,k}=a;scenes.person(a,{sex:'men',age:'elder'});if(!a.big)return;pots(a,x+H*.95,3);fish(g,x-H*1.3,a.y-H*.1,H*.5,{k})},
  walk(a){const {g,x,H,k}=a;man(a,x-H*.2,H*.96,'walk',{head:'youth'});olive(g,x+H*(a.big?.9:.5),a.y,H*.95,{k,seed:2})},
};
export const names=Object.keys(scenes);
/** Paints scene `name` into a canvas of w by h units. big: the wide picture of a morning, dark with a branch of olive under it. */
export function paint(canvas,name,o={},{big=false}={}){
  const d=Math.min(2,globalThis.devicePixelRatio||1),w=canvas.clientWidth||+canvas.dataset.w,h=canvas.clientHeight||+canvas.dataset.h;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  const g=canvas.getContext('2d');if(!g)return;g.scale(d,d);const k=SILVER;let y;
  if(big)y=frieze(g,w,h,{k});else{y=h-9;ground(g,0,0,w,h,'olive');floor(g,0,y,w,k,2)}
  const H=(y-(big?14:8))*.94,a={g,k,big,y,H,x:w*.5};
  if(big&&w>H*4.6){column(g,H*.4,y,H*1.02,{k});column(g,w-H*.4,y,H*1.02,{k})}
  (scenes[name]??scenes.walk)(a,o);
}
