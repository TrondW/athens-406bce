// Things, as the graver draws them: jars, walls, ships, the sea, fire,
// rope, trees. Always from the side, the outline first, then a few lines that
// say what it is made of: jars and bricks are clay, posts and tables wood, walls
// stone. k is the palette (brush.js).
import {C,SILVER,trace,stroke,strokes,pen,shape,relief,boxed,toward,leafCut,dot,ring,mix,at,clamp,noise,lay} from './brush.js';
const PI=Math.PI;
/** A band of even width with a contour on both sides: handles, beams, straps. */
export function strap(g,p,w,fill,line,e=1.2,close=false){g.beginPath();trace(g,p,close);g.lineCap='round';g.lineJoin='round';g.strokeStyle=line;g.lineWidth=w+e*2;g.stroke();g.strokeStyle=fill;g.lineWidth=w;g.stroke();
  if(w>1.6&&g.createLinearGradient){g.save();g.translate(-w*.13,-w*.17);g.strokeStyle=toward(fill,'#ffffff',.42);g.lineWidth=w*.34;g.stroke();g.restore()}}
/** A straight pole from a to b, thicker at a. */
export function pole(g,a,b,w,v=w,k=SILVER,fill=k.wood,e=1.1){const x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1,n=[-y/l,x/l];g.beginPath();g.moveTo(a[0]+n[0]*w/2,a[1]+n[1]*w/2);g.lineTo(b[0]+n[0]*v/2,b[1]+n[1]*v/2);g.lineTo(b[0]-n[0]*v/2,b[1]-n[1]*v/2);g.lineTo(a[0]-n[0]*w/2,a[1]-n[1]*w/2);g.closePath();g.fillStyle=relief(g,[[a[0]+n[0]*w/2,a[1]+n[1]*w/2],[b[0]+n[0]*v/2,b[1]+n[1]*v/2],[b[0]-n[0]*v/2,b[1]-n[1]*v/2],[a[0]-n[0]*w/2,a[1]-n[1]*w/2]],fill);g.strokeStyle=k.line;g.lineWidth=e;g.lineJoin='round';g.fill();g.stroke()}
// ---- jars: half their outline, from the foot up, for a height of 1 ----
const JARS={
  amphora:[[.045,0],[.06,.03],[.11,.12],[.25,.34],[.30,.52],[.27,.66],[.15,.77],[.085,.83],[.08,.93],[.11,.955],[.11,1]],
  pithos:[[.17,0],[.20,.02],[.32,.2],[.41,.46],[.42,.64],[.35,.82],[.25,.9],[.245,.935],[.30,.955],[.30,1]],
  hydria:[[.16,0],[.17,.035],[.10,.065],[.23,.27],[.32,.48],[.33,.6],[.27,.71],[.13,.77],[.10,.85],[.10,.935],[.17,.965],[.17,1]],
  jug:[[.23,0],[.24,.035],[.31,.16],[.36,.32],[.34,.5],[.23,.67],[.15,.79],[.17,.91],[.23,1]],
  cup:[[.40,0],[.42,.07],[.34,.12],[.60,.42],[.70,.75],[.69,1]],
  bowl:[[.46,0],[.48,.09],[.30,.17],[.86,.52],[1.16,.90],[1.20,1]],
  pot:[[.22,0],[.40,.12],[.52,.36],[.50,.6],[.34,.78],[.32,.86],[.42,1]],
  bucket:[[.30,0],[.31,.04],[.37,.45],[.42,.94],[.45,.95],[.45,1]],
  basin:[[.55,0],[.6,.04],[.86,.5],[1,.92],[1.04,1]],
};
/** Both sides of a jar as points, foot at 0,0. */
export const jarLine=(kind,h)=>{const p=JARS[kind];return [...p.map(([r,t])=>[r*h,-t*h]),...p.slice().reverse().map(([r,t])=>[-r*h,-t*h])]};
export const jarWide=(kind,t)=>{const p=JARS[kind];for(let i=1;i<p.length;i++)if(p[i][1]>=t){const u=(t-p[i-1][1])/(p[i][1]-p[i-1][1]||1);return mix(p[i-1][0],p[i][0],u)}return p.at(-1)[0]};
/** What a vessel is made of, where nobody says: a bucket is wood, a basin bronze, everything else clay. */
const MADE={bucket:'wood',basin:'bronze'};
/** A jar standing at x,y. deco: lines, tongues; body: its colour. */
export function jar(g,x,y,h,kind,{k=SILVER,body=C[MADE[kind]??'clay'],deco=true,handles=true,e=Math.max(1.1,h*.012),turn=0}={}){
  g.save();g.translate(x,y);if(turn)g.rotate(turn);const W=t=>jarWide(kind,t)*h,t=Math.max(3,h*.05);
  if(handles){const both=p=>{for(const s of [-1,1])strap(g,p.map(q=>[q[0]*s*h,-q[1]*h]),t,body,k.line,e)};
    if(kind==='amphora')both([[.09,.93],[.2,.93],[.23,.84],[.2,.72]]);if(kind==='hydria'){both([[.31,.55],[.42,.6],[.44,.66],[.31,.64]]);strap(g,[[-.12*h,-.93*h],[-.24*h,-.94*h],[-.26*h,-.8*h],[-.24*h,-.70*h]],t,body,k.line,e)}
    if(kind==='jug')strap(g,[[-.16*h,-.95*h],[-.34*h,-1.02*h],[-.44*h,-.8*h],[-.36*h,-.46*h]],t,body,k.line,e);if(kind==='cup')both([[.66,.84],[.92,.9],[.9,.62],[.62,.52]]);if(kind==='pot')strap(g,[[-.36*h,-.95*h],[-.62*h,-.96*h],[-.6*h,-.6*h],[-.5*h,-.5*h]],t,body,k.line,e);
    if(kind==='bucket')strap(g,[[-.42*h,-.96*h],[-.3*h,-1.42*h],[.3*h,-1.42*h],[.42*h,-.96*h]],t*.7,body,k.line,e)}
  shape(g,jarLine(kind,h),body,k.line,e);const fine=toward(body,C.ink,.5);
  if(deco){const band=(a,w=e*1.5)=>{const r=W(a);strokes(g,[[[[-r+e,-a*h],[0,-a*h+r*.10],[r-e,-a*h]],w,.8,.8]],k.line)};
    if(kind==='pithos'){for(const a of [.28,.52,.76])band(a);for(let i=-3;i<4;i++)strokes(g,[[[[i*.085*h-.02*h,-.58*h],[i*.085*h+.02*h,-.60*h],[i*.085*h,-.70*h]],e*1.1]],fine);band(.925)}
    else if(kind==='bucket'){band(.18);band(.82);strokes(g,[-2,-1,0,1,2].map(i=>[[[i*.13*h,-.2*h],[i*.155*h,-.8*h]],e*.8]),fine)}
    else if(kind==='bowl'||kind==='basin'){band(.72);strokes(g,[-3,-2,-1,1,2,3].map(i=>[[[i*.10*h,-.24*h],[i*.2*h,-.6*h]],e*.8]),fine)}
    else if(kind==='cup'){band(.3);band(.84)}
    else{band(.30);band(.34,e);band(.64);for(let i=-3;i<=3;i++)strokes(g,[[[[i*W(.68)*.24,-.67*h+Math.abs(i)*0],[i*W(.72)*.22,-.74*h]],e*1.6,.9,.9]],k.line)}}
  g.restore();
}
/** Grain, meal or barley, lying up to this line: a sheet of seeds. */
export function seeds(g,x,y,w,h,{k=SILVER,c=C.gold}={}){
  lay(g,'seeds'+c,x,y,w,h,g=>{g.fillStyle=c;g.fillRect(x,y,w,h);const n=Math.min(1500,Math.round(w*h/42));for(let i=0;i<n;i++)dot(g,x+w*noise(i,31),y+h*noise(i,32),3.2,i%3===0?'#f4dfa0':i%3===1?'#9a7528':'#c79a3c',1.5,noise(i,33)*3);g.globalAlpha=.8;for(let i=0;i<n/7;i++){const a=x+w*noise(i,34),b=y+h*noise(i,35),r=noise(i,36)*3;pen(g,[[a,b],[a+Math.cos(r)*5,b+Math.sin(r)*5]],1,k.line)}g.globalAlpha=1});
}
/** A jar cut open, with what is in it up to a level 0..1. */
export function openJar(g,x,y,h,kind,level,{k=SILVER,wall=h*.045,c=C.gold,wet=false}={}){
  g.save();g.translate(x,y);const out=jarLine(kind,h),mouth=JARS[kind].at(-1)[0]*h;pen(g,[[-mouth,-h*.997],[0,-h*1.024],[mouth,-h*.997]],Math.max(2,h*.026),C.earth,.8,.8);shape(g,out,C.clay,k.line,Math.max(1.4,h*.012));
  const inn=JARS[kind].filter(p=>p[1]>.05).map(([r,t])=>[Math.max(.01,r*h-wall),-(t<.12?.075:t)*h]),all=[...inn,...inn.slice().reverse().map(p=>[-p[0],p[1]])];inn[0][1]=all.at(-1)[1]=-h*.06;
  g.save();g.beginPath();trace(g,all);g.closePath();g.clip();g.fillStyle='#231a12';g.fillRect(-h,-h*1.1,h*2,h*1.2);const top=-h*(.06+.86*clamp(level)),W=h*Math.max(.46,...JARS[kind].map(p=>p[0]));
  if(level>0){g.beginPath();g.moveTo(-W,top+h*.018);g.quadraticCurveTo(0,top-h*.03,W,top+h*.018);g.lineTo(W,0);g.lineTo(-W,0);g.closePath();g.save();g.clip();if(wet){g.fillStyle=c;g.fillRect(-W,-h,W*2,h)}else seeds(g,-W,-h,W*2,h,{k,c});g.restore();strokes(g,[[[[-W,top+h*.018],[0,top-h*.006],[W,top+h*.018]],2.4,.9,.9]],wet?C.pale:k.line)}
  g.restore();g.beginPath();trace(g,all);g.closePath();g.strokeStyle=k.line;g.lineWidth=Math.max(1.1,h*.008);g.stroke();
  // where the clay is cut: slanting strokes
  const L=[];if(h>100)for(let i=0;i<13;i++){const t=.1+i*.068,r=jarWide(kind,t)*h;for(const s of [-1,1])L.push([[[s*(r-wall*.95),-t*h],[s*(r-wall*.05),-t*h-wall*.7]],Math.max(1,h*.006)])}strokes(g,L,k.line);g.restore();return {top:y+top,inner:h*.40};
}
// ---- walls ----
/** One squared stone, its lower left corner at x,y. */
export function stone(g,x,y,w,h,i=0,{k=SILVER,tone,e=Math.max(1.2,h*.02)}={}){
  g.fillStyle=boxed(g,x,y-h,w,h,tone??[C.stone,'#9faba4','#b8c2bc'][i%3]);g.fillRect(x,y-h,w,h);g.strokeStyle=k.line;g.lineWidth=e;g.lineJoin='miter';g.strokeRect(x,y-h,w,h);
  const m=Math.min(w,h)*.13,L=[[[[x+m,y-m],[x+m,y-h+m],],e*.7],[[[x+m,y-h+m],[x+w-m,y-h+m]],e*.7]],T=[];for(let j=0;j<5;j++){const a=x+m*2+(w-m*5)*noise(i*5+j,41),b=y-h+m*2+(h-m*4)*noise(i*5+j,42);T.push([[[a,b],[a+m*(.8+noise(j+i,43)),b-m*.4]],e*.8])}strokes(g,T,k.thin);strokes(g,L,k.thin);
  if(i%3===1){const a=x+w*.5,b=y-h*.45,r=h*.09;shape(g,[[a-r,b-r*.8],[a+r,b-r*.8],[a+r*1.1,b+r],[a-r*1.1,b+r]],null,k.line,e*.8)}
}
/** Courses of masonry, painted once. */
export function masonry(g,x,y,w,h,s,{k=SILVER,long=1.7,key=''}={}){
  lay(g,'wall'+key+[s,long].join(),x,y-h,w,h,g=>{g.save();g.beginPath();g.rect(x,y-h,w,h);g.clip();for(let r=0;r*s<h;r++)for(let a=x-(r%2)*s*long*.5,i=r*7;a<x+w;a+=s*long,i++)stone(g,a,y-r*s,s*long,s,i,{k});g.restore()});
}
// ---- the sea ----
/** Rows of water: each a running line of small crests. t moves them. */
export function sea(g,x,y,w,h,{k=SILVER,t=0,run=null,rows=Math.max(2,Math.round(h/22)),edge=true,c=C.sea,fill}={}){
  const u=Math.max(26,Math.min(44,w/22)),W=w+u*2;g.save();g.beginPath();g.rect(x,y-u*.5,w,h+u*.5);g.clip();
  if(fill){g.fillStyle=fill;g.fillRect(x,y,w,h)}
  for(let r=0;r<rows;r++){const yy=y+(r+.15)*h/rows,off=(((run===null?t*(9-r*.8)*(r%2?-1:1):run*(.8+.05*r))+r*u*.37)%u+u)%u,first=edge&&r===0;g.globalAlpha=first?1:.62-.3*r/rows;
    g.save();g.translate(x-u+off-u,yy);lay(g,'crest'+c+(first?'1':'0')+Math.round(u),0,-u*.30,W+u,u*.5,g=>{const L=[];for(let i=0;i<=W/u+1;i++){const a=i*u;L.push([[[a,u*.10],[a+u*.28,-u*.06],[a+u*.52,-u*.24],[a+u*.74,-u*.12],[a+u*.62,u*.02]],first?2.8:2,.4,.2],[[[a+u*.5,u*.12],[a+u*.76,u*.14],[a+u,u*.10]],first?2.2:1.5,.3,.5])}strokes(g,L,c)});g.restore()}
  g.globalAlpha=1;g.restore();
}
/** A fish or two under a ship. */
export function fish(g,x,y,l,{k=SILVER,dir=1}={}){g.save();g.translate(x,y);g.scale(l/40*dir,l/40);shape(g,[[20,0],[12,-5.6],[0,-7],[-12,-2.4],[-20,-7,1],[-17.4,0],[-20,7,1],[-12,2.4],[0,6],[12,4.6]],k.body,k.line,1.2);dot(g,13.6,-1.4,1.5,k.line);strokes(g,[[[[9,-5.4],[7,0],[9,4.6]],1.3],[[[-2,-6.6],[-4,-10],[-9,-5]],1.3],[[[4,-1],[-10,0]],1]],k.line);g.restore()}
/** The dolphin that goes with every ship on a pot. */
export function dolphin(g,x,y,l,{k=SILVER,dir=1,turn=0}={}){g.save();g.translate(x,y);g.scale(l/50*dir,l/50);g.rotate(turn);shape(g,[[27,4],[20,1.6],[14,-5],[2,-10.6],[-2,-17],[-7,-10.4],[-18,-4],[-26,5],[-33,3],[-30,8.4],[-31,14],[-25,10],[-12,4.8],[-2,4.6],[-4,10],[3,5.4],[14,5.6],[20,5.4]],k.body,k.line,1.3);dot(g,14.6,-.4,1.5,k.line);strokes(g,[[[[26,4.4],[19,4],[15.4,3]],1.2],[[[-22,3],[-8,-2],[9,-2]],1.1]],k.line);g.restore()}
// ---- ships ----
/** A warship, bow to the right: ram, eye, the curled stern. L long, keel at y. */
export function trireme(g,x,y,L,{k=SILVER,dir=1,oars=0,phase=0,mast=false,tone=C.hull,row=true,steer=true}={}){
  g.save();g.translate(x,y);g.scale(L/100*dir,L/100);const e=Math.max(.34,1.1*100/L),line=k.line;
  if(row&&oars){const L2=[];for(let i=0;i<oars;i++){const a=-30+58*i/(oars-1),s=Math.sin(phase)*3.4,d=3+Math.max(0,Math.cos(phase))*1.6;L2.push([[a,-7.8],[a-3+s,d]])}g.beginPath();for(const [a,b] of L2){g.moveTo(...a);g.lineTo(...b)}g.strokeStyle=C.silver;g.lineWidth=.75;g.lineCap='round';g.stroke();g.beginPath();for(const [,b] of L2){g.moveTo(b[0]+.25,b[1]-1.6);g.lineTo(b[0],b[1]+.4)}g.lineWidth=1.5;g.stroke()}
  if(mast){g.fillStyle=C.wood;g.fillRect(-.5,-40,1,30)}
  shape(g,[[51,-2.2,1],[45,-4.8],[43.4,-7.6],[45.6,-12.4],[45,-17],[42,-19.4],[40.6,-17],[42,-14.4],[39.6,-11.6],[26,-10.4],[0,-10],[-28,-10.6],[-38,-13],[-44,-18.6],[-46.6,-25],[-44.6,-30.4],[-40,-31.4,1],[-42,-27.6],[-38.6,-28.4,1],[-41.4,-24.6],[-37.6,-24.8,1],[-41,-20.4],[-39,-16],[-37,-13.4,1],[-46,-12],[-43,-5.4],[-36,-1.2],[-26,0],[28,0],[42,-.4]],tone,line,e);
  strokes(g,[[[[44,-6.4],[20,-7.4],[-20,-7.4],[-42,-10]],e*1.5,.8,.5],[[[43.6,-8.4],[20,-9],[-20,-9],[-41,-12]],e,.8,.5],[[[49,-2.4],[30,-3],[-20,-3],[-40,-5]],e*1.2,.6,.4]],line);
  const E=[38.6,-6.2];g.beginPath();trace(g,[[E[0]-3,E[1]],[E[0]-.6,E[1]-1.9],[E[0]+3.2,E[1]-.4],[E[0]+.4,E[1]+1.5]]);g.fillStyle=C.white;g.fill();g.strokeStyle=line;g.lineWidth=e*.8;g.stroke();dot(g,E[0]+.3,E[1]-.2,1,line);
  g.fillStyle=line;for(let i=0;i<20;i++)g.fillRect(-31+i*3.1,-8.5,.9,.7);const T=[];for(let i=0;i<8;i++)T.push([[[-32+i*8.4,-6.2],[-30+i*8.4,-4.2]],e*.8]);strokes(g,T,k.thin);
  // the steering oar
  if(steer){strokes(g,[[[[-37,-14],[-42,-4],[-43.6,2.6]],1.1,.8,.8]],C.silver);shape(g,[[-42.4,-2],[-41.8,3],[-43.6,5.4],[-45,2.6],[-43.8,-2]],tone,line,e*.8)}g.restore();
}
/** A round ship with its sail. wind bends the cloth. */
export function roundShip(g,x,y,s,{k=SILVER,wind=0,light=false,dir=1,tone=C.hull,sail=C.white,furled=false}={}){
  g.save();g.translate(x,y);g.scale(s/100*dir,s/100);const e=Math.max(1,.9*100/s);
  g.fillStyle=C.wood;g.fillRect(-1.4,-94,2.8,82);strokes(g,[[[[-34,-88],[0,-92],[34,-88]],4,.7,.7]],C.wood);
  const b=wind*13;if(furled){shape(g,[[-34,-87],[-20,-90],[0,-92],[20,-90],[34,-87],[27,-82],[20,-84],[10,-81],[0,-84],[-10,-81],[-20,-84],[-27,-82]],sail,k.line,e*1.2);strokes(g,[-24,-12,0,12,24].map(a=>[[[a-1,-91],[a+1,-82]],e*1.2]),k.line);strokes(g,[[[[-33,-87],[-44,-36]],e,.9,.9],[[[33,-87],[44,-30]],e,.9,.9]],C.rope)}else{shape(g,[[-32,-87],[0,-90],[32,-87],[33+b,-62],[27+b*.5,-36],[0+b*.4,-31],[-27+b*.5,-36],[-31+b,-62]],sail,k.line,e*1.2);strokes(g,[-20,-7,7,20].map(a=>[[[a,-89],[a+b*.9,-62],[a*.9+b*.5,-34]],e*1.1]),k.line);strokes(g,[[[[-31+b*.6,-72],[b*.6,-74],[32+b*.6,-72]],e],[[[-31+b*.9,-54],[b*.8,-56],[31+b*.9,-54]],e]],k.thin);}
  shape(g,[[44,-30],[47,-33],[41,-22],[34,-8],[20,0],[-20,0],[-34,-8],[-42,-22],[-47,-36],[-41,-38],[-38,-26],[-26,-19],[0,-16],[28,-18],[38,-24]],tone,k.line,e*1.2);strokes(g,[[[[40,-20],[20,-10],[-20,-10],[-40,-24]],e*1.6,.6,.6],[[[32,-6],[10,-3.6],[-14,-3.6],[-32,-8]],e*1.2]],k.line);
  dot(g,32,-15,2.8,C.white);dot(g,32.4,-15,1.3,k.line);strokes(g,[[[[-34,-26],[-44,-6],[-46,6]],2.4,.8,.8]],C.silver);if(light){dot(g,40,-40,3.4,'#fff3cf');ring(g,40,-40,6,1.6,C.gold)}g.restore();
}
// ---- rope, fire, trees, furniture ----
/** A laid rope through points. */
export function rope(g,p,w,{k=SILVER,c=C.rope}={}){const P=()=>{g.beginPath();trace(g,p,false)};g.lineCap='round';g.lineJoin='round';P();g.strokeStyle=k.line;g.lineWidth=w+2.2;g.stroke();P();g.strokeStyle=c;g.lineWidth=w;g.stroke();if(w>2.4){P();g.setLineDash([w*.35,w*.75]);g.lineCap='butt';g.strokeStyle=k.line;g.lineWidth=w*.62;g.stroke();g.setLineDash([])}}
/** Fire: tongues of red, orange and a pale yellow; it is the warm thing in a picture of silver. */
export function fire(g,x,y,h,t=0,{k=SILVER,wide=.5,n=3,lean=0}={}){
  for(const [z,c] of [[1,'#b23a1e'],[.68,'#e08a3c'],[.38,'#fbe3a6']]){g.beginPath();for(let i=0;i<n;i++){const o=(i-(n-1)/2)*h*wide/n*1.5*z,q=h*z*(.72+.28*Math.sin(t*(5+i)+i*2.1))*(n>1&&i!==(n>>1)?.72:1),b=h*wide*.42*z*(n>2?.8:1),l=lean*h*.4*z+Math.sin(t*4+i*1.7)*h*.05;trace(g,[[x+o-b,y],[x+o-b*.95+l*.3,y-q*.36],[x+o-b*.15+l*.7,y-q*.62],[x+o+l*1.3,y-q,1],[x+o+b*.55+l*.6,y-q*.5],[x+o+b,y-q*.2],[x+o+b*.7,y]])}g.fillStyle=c;g.fill()}
}
/** The light round a flame on the dark metal: only a warmth. */
export function glow(g,x,y,r,a=.5,c='#d9822c'){const q=g.createRadialGradient(x,y,0,x,y,r),h=Math.round(clamp(a)*255).toString(16).padStart(2,'0');q.addColorStop(0,c+h);q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
/** An olive tree, its leaves by turns green and silver. */
export function olive(g,x,y,h,{k=SILVER,seed=1,leaf=C.leaf}={}){
  lay(g,'olive'+seed+leaf,x-h*.6,y-h*1.05,h*1.2,h*1.08,g=>{const J=(a,l,p,d,s)=>{const q=[p[0]+Math.sin(a)*l,p[1]-Math.cos(a)*l],m=[(p[0]+q[0])/2+(noise(s,51)-.5)*l*.3,(p[1]+q[1])/2];pen(g,[p,m,q],Math.max(1.4,h*.05*Math.pow(.6,d)),C.wood,1,.6);
      if(d>=2)for(let i=0;i<9;i++){const t=.1+i*.11,b=at(p,q,t),r=a+(i%2?1:-1)*(.7+noise(s+i,52)*.4),L=h*.055;dot(g,b[0]+Math.sin(r)*L*.8,b[1]-Math.cos(r)*L*.8,L*.62,i%3?leaf:'#c1ccc6',L*.2,r-PI/2)}
      if(d<3)for(let i=0;i<(d?3:3);i++)J(a+(i-1)*(.62-.06*d)+(noise(s*3+i,53)-.5)*.35,l*(.62+.12*noise(s+i,54)),q,d+1,s*4+i+1)};
    shape(g,[[x-h*.05,y],[x-h*.02,y-h*.1],[x-h*.045,y-h*.2],[x-h*.01,y-h*.31],[x+h*.03,y-h*.31],[x+h*.02,y-h*.18],[x+h*.05,y-h*.08],[x+h*.07,y]],C.wood,k.line,1.2);strokes(g,[[[[x+h*.02,y-h*.02],[x,y-h*.14],[x+h*.01,y-h*.29]],1.6]],k.line);J(0,h*.24,[x+h*.01,y-h*.28],1,seed)});
}
/** A stool, a table with three legs, a chest. */
export function stool(g,x,y,w,h,{k=SILVER}={}){const e=Math.max(1,h*.03);for(const s of [-1,1]){pole(g,[x+s*w*.36,y-h*.9],[x+s*w*.44,y],h*.13,h*.09,k,k.wood,e);dot(g,x+s*w*.385,y-h*.55,h*.075,k.wood);ring(g,x+s*w*.385,y-h*.55,h*.075,e,k.line)}shape(g,[[x-w*.5,y-h],[x+w*.5,y-h],[x+w*.5,y-h*.86],[x-w*.5,y-h*.86]].map(p=>[...p,1]),k.wood,k.line,e)}
export function table(g,x,y,w,h,{k=SILVER}={}){const e=Math.max(1,h*.02);for(const s of [-.40,.36,.42]){const a=x+w*s;shape(g,[[a-h*.05,y-h*.9],[a-h*.035,y-h*.4],[a-h*.06,y-h*.06],[a+h*.10,y],[a+h*.02,y-h*.1],[a+h*.05,y-h*.4],[a+h*.05,y-h*.9]],k.wood,k.line,e)}shape(g,[[x-w*.5,y-h,1],[x+w*.5,y-h,1],[x+w*.5,y-h*.9,1],[x-w*.5,y-h*.9,1]],k.wood,k.line,e);strokes(g,[[[[x-w*.47,y-h*.95],[x+w*.47,y-h*.95]],e]],k.thin)}
/** A post with its capital: a house, a hall, a stoa. */
export function column(g,x,y,h,{k=SILVER,w=h*.11}={}){lay(g,'col'+Math.round(w*10),x-w*1.2,y-h-1,w*2.4,h+2,g=>{const e=Math.max(1,w*.05);shape(g,[[x-w*.5,y,1],[x-w*.38,y-h*.9,1],[x+w*.38,y-h*.9,1],[x+w*.5,y,1]],C.stone,k.line,e);strokes(g,[-.3,-.1,.1,.3].map(a=>[[[x+a*w,y-2],[x+a*w*.78,y-h*.89]],e,.9,.9]),k.line);shape(g,[[x-w*.42,y-h*.9],[x-w*.8,y-h*.95],[x+w*.8,y-h*.95],[x+w*.42,y-h*.9]],C.stone,k.line,e);g.fillStyle=C.stone;g.strokeStyle=k.line;g.lineWidth=e;g.fillRect(x-w*.95,y-h,w*1.9,h*.05);g.strokeRect(x-w*.95,y-h,w*1.9,h*.05)})}
/** A hill or a shore: the line that says where the land is. */
export function rise(g,p,{k=SILVER,fill}={}){if(fill){g.beginPath();trace(g,p,false);g.lineTo(p.at(-1)[0],p.at(-1)[1]+2000);g.lineTo(p[0][0],p[0][1]+2000);g.closePath();g.fillStyle=fill;g.fill()}pen(g,p,2.4,k.edge,.6,.6)}
/** A small clay lamp with its flame, the nozzle to the right. */
export function lamp(g,x,y,s,t=0,{k=SILVER,lit=true}={}){if(lit)fire(g,x+s*.62,y-s*.12,s*.95,t,{wide:.42,n:1});shape(g,[[x-s*.5,y-s*.1],[x-s*.3,y-s*.28],[x+s*.2,y-s*.26],[x+s*.62,y-s*.2],[x+s*.66,y-s*.02],[x+s*.3,y+s*.16],[x-s*.3,y+s*.16]],C.clay,k.line,Math.max(1,s*.05));strap(g,[[x-s*.46,y-s*.12],[x-s*.8,y-s*.2],[x-s*.74,y+s*.1],[x-s*.44,y+s*.04]],s*.09,C.clay,k.line,Math.max(.8,s*.04))}
/** Two pipes at a piper's mouth, in the units of the figure: give it as over. */
const blown=Object.assign((g,J)=>{const m=J.mouth,h=J.hn;for(const [d,z] of [[1.4,1.08],[-1.2,1.12]]){const e=[mix(m[0],h[0]+3,z*1.35),mix(m[1],h[1]+d,z*1.35)];g.beginPath();g.moveTo(m[0]-.4,m[1]);g.lineTo(e[0],e[1]);g.lineCap='round';g.strokeStyle=C.ink;g.lineWidth=2.4;g.stroke();g.strokeStyle=C.white;g.lineWidth=1.3;g.stroke()}},{still:true});
export const pipes=()=>blown;
/** The pipes taken from the mouth: held low in the near hand. */
export const pipesDown=Object.assign((g,J)=>{for(const d of [0,1.6]){g.beginPath();g.moveTo(J.hn[0]-2,J.hn[1]+d);g.lineTo(J.hn[0]+15,J.hn[1]-7+d*1.8);g.lineCap='round';g.strokeStyle=C.ink;g.lineWidth=2.4;g.stroke();g.strokeStyle=C.white;g.lineWidth=1.3;g.stroke()}},{still:true});
/** Dust where something came down: a few short strokes, soon gone. a 1..0 */
export function dust(g,x,y,s,a,k=SILVER){if(a<=0)return;g.globalAlpha=Math.min(1,a*1.4);const L=[];for(let i=0;i<7;i++){const q=-PI*(.08+.84*i/6),r=s*(1.4-a)*(.7+.3*noise(i,61)),l=s*.26*a;L.push([[[x+Math.cos(q)*r,y+Math.sin(q)*r*.6],[x+Math.cos(q)*(r+l),y+Math.sin(q)*(r+l)*.6]],2.4])}strokes(g,L,C.cloth);g.globalAlpha=1}
// Bricks dried in the sun: clay, but not of the kiln, so greyer than a pot.
const MUD=['#a67a60','#9a6f56','#b38869','#8f664e'],GAP='#30241a',FIELD=['#a9b4ae','#98a49d','#bcc6c0','#8c9992'];
/** One sun-dried brick in a wall, lower left at x,y: uneven, with straw in it. */
export function mud(g,x,y,w,h,i=0,{k=SILVER,tone,e=1.6,rough=.16,straw=1.5}={}){
  const a=n=>(noise(i,n)-.5)*h*rough,T=[],S=[],own=tone??MUD[Math.floor(noise(i,11)*4)];shape(g,[[x+a(1),y-h+a(2),1],[x+w*.5,y-h+a(3)*.7],[x+w+a(4),y-h+a(5),1],[x+w+a(6),y+a(7)*.4,1],[x+w*.45,y+a(8)*.5],[x+a(9),y+a(10)*.4,1]],own,k.line,e);
  for(let j=0;j<Math.max(2,w/h*straw);j++){const X=x+w*(.08+.84*noise(i*7+j,12)),Y=y-h*(.2+.6*noise(i*7+j,13)),r=(noise(i*7+j,14)-.5)*1.4,l=h*(.18+.22*noise(i*7+j,15))*(straw>4?.42:1),p=[[X,Y],[X+Math.cos(r)*l,Y+Math.sin(r)*l]];(j%3?S:T).push([p,e*.85,.9,.9])}strokes(g,T,toward(own,C.ink,.5));strokes(g,S,'#d9cf94');
}
/** A lump as it comes off: three courses that still hold together; split draws them apart. */
export function lump(g,x,y,w,h,i=0,{k=SILVER,tone,e=1.8,split=0}={}){
  const H=h/3;if(split<.12){g.fillStyle=GAP;g.fillRect(x+w*.05,y-h*.97,w*.90,h*.95)}for(let r=0;r<3;r++){const cut=[.56,.20,.66][(r+i)%3],o=split*(r-1)*w*.16,l=w*(.03+.05*noise(i+r,21)),q=w*(.03+.06*noise(i+r,22));g.save();g.translate(x+w/2+o,y-H*(r+.5));g.rotate(split*(noise(i+r,23)-.5)*.9);const a=-w/2+l*(r%2),b=w/2-q*((r+1)%2),m=a+(b-a)*cut;mud(g,a,H/2,m-a-1,H-1,i*9+r*2,{k,tone,e});mud(g,m+1+split*w*.1,H/2,b-m-1,H-1,i*9+r*2+1,{k,tone,e});g.restore()}
}
/** A city wall of sun-dried brick in clay on a foot of field stones; b the height of a course. The ends crumble. */
export function mudwall(g,x,y,w,h,b,{k=SILVER,foot=b*3.4,key=''}={}){
  lay(g,'mud'+key+[Math.round(w),Math.round(h),Math.round(b)].join(),x-b,y-h-b,w+b*2,h+b+4,g=>{
    const n=Math.round((h-foot)/b),L=b*4,low=y-h+n*b;g.fillStyle=GAP;g.beginPath();g.moveTo(x+b,y);g.lineTo(x+n*b*.5,y-h);g.lineTo(x+w-n*b*.62,y-h);g.lineTo(x+w-b,y);g.fill();
    // field stones, as they were found, the gaps full of clay
    let i=0;for(let r=0;r<3;r++){const H=(y-low)/3;for(let a=x+(r%2)*b*.8-b*.3,W;a<x+w-b*.6;a+=W+b*.06,i++){W=b*(1.0+1.1*noise(i,31));const t=y-H*r,u=H*(.86+.2*noise(i,32)),q=j=>(noise(i,33+j)-.5)*b*.34;shape(g,[[a+b*.16+q(1),t-1],[a+q(2)*.4,t-u*.55],[a+W*.24+q(3),t-u+q(4)*.4],[a+W*.72+q(5),t-u*1.02+q(6)*.4],[a+W-b*.06+q(7)*.3,t-u*.5],[a+W*.84+q(8),t-1]],FIELD[i%4],k.line,1.7);strokes(g,[[[[a+W*.3,t-u*.62],[a+W*.5,t-u*.7],[a+W*.62,t-u*.6]],1.1]],k.thin)}}
    for(let r=0;r<n;r++){const t=low-r*b,l=x+r*b*.5+noise(r,41)*b*1.1,e=x+w-r*b*.62-noise(r,42)*b*1.5;for(let a=x-(r%2)*L*.5-L*.1,j=0;a<e;a+=L,j++){const p=Math.max(a+1.2,l),q=Math.min(a+L-1.2,e);if(q-p>b*.5)mud(g,p,t,q-p,b-2.4,r*40+j,{k})}}
    // what has crumbled off lies at both ends
    for(let j=0;j<26;j++){const s=j%2?1:-1,a=(s>0?x+w-b*.6:x+b*.6)+s*b*(noise(j,51)*2-.6),z=b*(.16+.26*noise(j,52));shape(g,[[a-z,y],[a-z*.7,y-z*.9],[a+z*.4,y-z],[a+z,y]],MUD[j%3?0:3],k.line,1.1)}
  });
}
/** One sun-dried brick, its middle at x,y; broken: three pieces. */
export function brick(g,x,y,w,h,{k=SILVER,tone=MUD[2],tilt=0,broken=false,e=1.8}={}){g.save();g.translate(x,y);g.rotate(tilt);const B=(a,b,w,h,r)=>{g.save();g.translate(a,b);g.rotate(r);shape(g,[[-w/2,-h/2,1],[w/2,-h/2+h*.05,1],[w/2,h/2,1],[-w/2,h/2,1]],tone,k.line,e);strokes(g,[[[[-w*.34,-h*.12],[-w*.1,-h*.16],[w*.12,-h*.1]],e*.8],[[[-w*.05,h*.2],[w*.16,h*.16],[w*.36,h*.2]],e*.8]],k.thin);g.restore()};if(broken)for(const [a,b,r] of [[-w*.42,h*.1,.3],[w*.34,h*.2,-.4],[0,-h*.1,.1]])B(a,b,w*.42,h*.7,r);else B(0,0,w,h,0);g.restore()}
/** A small bird on a line: r is its breast. */
export function bird(g,x,y,r,{k=SILVER,tone=C.silver,dir=1}={}){g.save();g.translate(x,y);g.scale(r/10*dir,r/10);strokes(g,[[[[-1,-5],[-1.6,0]],1.5,.9,.9],[[[2.4,-5],[2.4,0]],1.5,.9,.9]],tone);shape(g,[[17,-15.4],[13.4,-18.6],[9,-18.8],[5,-15],[-4,-11.6],[-12,-6.8],[-23,-3.4],[-22,-.6],[-11,-3.2],[-3,-4],[5,-5.4],[10,-10],[12,-14]],tone,k.line,1);dot(g,11.4,-15.6,1.1,k.line);strokes(g,[[[[5,-12.4],[-3,-9.4],[-12,-4.6]],1.2],[[[3,-9],[-3,-7],[-9,-4.4]],1]],k.line);g.restore()}
/** A runner's torch: a cup with a guard for the hand. Its foot at x,y; f is the flame, wind bends it. */
export function torch(g,x,y,s,f,t=0,{k=SILVER,wind=0,turn=0}={}){g.save();g.translate(x,y);g.rotate(turn);pole(g,[0,s*.16],[0,-s*.26],s*.07,s*.09,k,C.bronze,Math.max(1,s*.02));if(f>0)fire(g,0,-s*.40,s*(.34+1.25*f),t,{wide:.46,n:f>.35?3:1,lean:wind});shape(g,[[-s*.17,-s*.26,1],[s*.17,-s*.26,1],[s*.20,-s*.42],[s*.12,-s*.38],[-s*.12,-s*.38],[-s*.20,-s*.42]],C.bronze,k.line,Math.max(1,s*.02));g.restore()}
/** Bread, a cake, a round of dough seen from the side. */
export const loaf=(g,x,y,r,{k=SILVER,c=C.crust}={})=>{shape(g,[[x-r,y],[x-r*.8,y-r*.55],[x,y-r*.8],[x+r*.8,y-r*.55],[x+r,y]],c,k.line,1.2);strokes(g,[[[[x-r*.4,y-r*.66],[x-r*.2,y-r*.2]],1.4],[[[x+r*.1,y-r*.76],[x+r*.25,y-r*.24]],1.4]],k.line)};
export {stroke,dot};
