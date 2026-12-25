// Our own letters: Latin (and Greek) capitals in the manner of the stonecutters of Athens
// about 440–405 BCE. Every glyph is made of chisel strokes: even in the middle, a little
// wider where the blade was turned out at the end. Writes two TrueType files:
//   Attic       letters at their own widths, for names and headings
//   Stoichedon  the same letters, each in an equal cell, as the public inscriptions were set
//   node tools/typeface.mjs [OUTDIR]      (default src/ui/type)
import {writeFileSync,mkdirSync} from 'node:fs';import {join} from 'node:path';
const H=700; // height of the letters in thousandths of the type size
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],len=a=>Math.hypot(...a),unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l]},left=a=>[-a[1],a[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const on=p=>[p[0],p[1],1],off=p=>[p[0],p[1],0];
const area=c=>{let s=0;for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const solid=c=>area(c)<0?c:[...c].reverse(),hole=c=>area(c)>0?c:[...c].reverse();
function pen(h){
  const FL=1.36;
  // One side of a stroke through points, with its joints cut flat like the point of a chisel.
  const side=(P,sgn,open,flare)=>{
    const n=P.length,out=[];
    for(let i=0;i<n;i++){
      const p=P[i],before=open&&i===0?null:unit(sub(p,P[(i-1+n)%n])),after=open&&i===n-1?null:unit(sub(P[(i+1)%n],p));
      if(!before||!after){
        const d=before??after,s=before?-1:1,N=left(d),f=(before?flare[1]:flare[0])?FL:1,L=len(before?sub(p,P[i-1]):sub(P[i+1],p)),reach=Math.min(150,L*.4);
        const tip=add(p,N,sgn*h*f),ctl=add(add(p,d,s*reach*.42),N,sgn*h),end=add(add(p,d,s*reach),N,sgn*h);
        if(f===1)out.push(on(tip));else out.push(...(before?[on(end),off(ctl),on(tip)]:[on(tip),off(ctl),on(end)]));
        continue;
      }
      const a=left(before),b=left(after),turn=before[0]*after[1]-before[1]*after[0],cos=dot(before,after),full=h*Math.abs(turn)/(1+cos+1e-9),outer=turn*sgn<0;
      if(!outer||full<h*.95)out.push(on(add(add(p,a,sgn*h),before,(outer?1:-1)*full)));
      else out.push(on(add(add(p,a,sgn*h),before,h*.95)),on(add(add(p,b,sgn*h),after,-h*.95)));
    }
    return out;
  };
  const line=(P,{flare=[1,1]}={})=>[solid([...side(P,1,true,flare),...side(P,-1,true,flare).reverse()])];
  const ring=P=>{const a=side(P,1,false,[0,0]),b=side(P,-1,false,[0,0]);return Math.abs(area(a))>Math.abs(area(b))?[solid(a),hole(b)]:[solid(b),hole(a)]};
  const half=(cx,cy,rx,ry,a0,a1)=>{const n=Math.max(1,Math.ceil(Math.abs(a1-a0)/45)),d=(a1-a0)/n*Math.PI/180,out=[];
    for(let i=0;i<=n;i++){const t=a0*Math.PI/180+d*i;out.push(on([cx+rx*Math.cos(t),cy+ry*Math.sin(t)]));if(i<n){const m=t+d/2,k=1/Math.cos(d/2);out.push(off([cx+rx*k*Math.cos(m),cy+ry*k*Math.sin(m)]))}}return out};
  const arc=(cx,cy,rx,ry,a0,a1)=>[solid([...half(cx,cy,rx+h,ry+h,a0,a1),...half(cx,cy,rx-h,ry-h,a0,a1).reverse()])];
  const round=(cx,cy,rx,ry=rx)=>[solid(half(cx,cy,rx+h,ry+h,0,360).slice(0,-1)),hole(half(cx,cy,rx-h,ry-h,0,360).slice(0,-1))];
  const dotAt=(x,y,r=h*1.28)=>[solid(half(x,y,r,r,0,360).slice(0,-1))];
  return {line,ring,arc,round,dot:dotAt,h};
}
function shapes(h){
  const {line,ring,arc,round,dot}=pen(h),t=H-h,b=h,j=(...o)=>o.flat();                    // t, b: middle of the uppermost and lowest bar
  const stem=(x,y0=0,y1=H)=>line([[x,y0],[x,y1]]),bar=(x0,x1,y,f=[0,1])=>line([[x0,y],[x1,y]],{flare:f});
  const bowl=(x,y0,y1,r)=>{const cy=(y0+y1)/2,ry=(y1-y0)/2,cx=x+r-ry*.98;return j(line([[x,y1],[cx+1,y1]],{flare:[0,0]}),arc(cx,cy,ry*.98,ry,90,-90),line([[x,y0],[cx+1,y0]],{flare:[0,0]}))};
  const O=r=>round(r+h,352,r,r);
  const g={
    A:j(line([[0,0],[262,H-h*.95],[524,0]]),bar(96,428,206,[0,0])),
    B:j(stem(0),bowl(0,372,t,238),bowl(0,b,372,282)),
    C:arc(272,350,272,H/2-h,52,308),
    D:j(stem(0),bowl(0,b,t,424)),
    E:j(stem(0),bar(0,322,t),bar(0,322,352),bar(0,322,b)),
    F:j(stem(0),bar(0,318,t),bar(0,286,372)),
    G:j(arc(272,350,272,H/2-h,52,318),line([[470,96],[470,318]],{flare:[0,0]}),bar(322,470+h,318,[1,0])),
    H:j(stem(0),stem(420),bar(0,420,356,[0,0])),
    I:stem(0),
    J:j(line([[210,176],[210,H]],{flare:[0,1]}),arc(50,178,160,178-h,0,-128)),
    K:j(stem(0),line([[356,618],[34,346]],{flare:[1,0]}),line([[34,354],[376,60]],{flare:[0,1]})),
    L:j(stem(0),bar(0,330,b)),
    M:line([[0,0],[78,H-h*.6],[318,214],[558,H-h*.6],[636,0]]),
    N:line([[0,0],[0,H-h*.55],[438,146],[438,H]]),
    O:O(262),
    P:j(stem(0),bowl(0,322,t,270)),
    Q:j(round(262+h,392,254,254),line([[300+h,300],[498+h,64]],{flare:[0,1]})),
    R:j(stem(0),bowl(0,338,t,270),line([[118,338],[366,0]],{flare:[0,1]})),
    S:j(arc(214,520,178,t-520,34,270),arc(214,520-(t-520)-2+0,0.01,0.01,0,1).slice(0,0),arc(214,(520-(t-520)+b)/2,190,(520-(t-520)-b)/2,90,-146)),
    T:j(stem(262),bar(0,524,t,[1,1])),
    U:j(line([[0,238],[0,H]],{flare:[0,1]}),line([[432,238],[432,H]],{flare:[0,1]}),arc(216,240,216,240-h,180,360)),
    V:line([[0,H],[262,h*.95],[524,H]]),
    W:line([[0,H],[196,h*.95],[388,560],[580,h*.95],[776,H]]),
    X:j(line([[0,0],[470,H]]),line([[0,H],[470,0]])),
    Y:j(line([[0,H],[238,322],[476,H]]),line([[238,338],[238,0]],{flare:[0,1]})),
    Z:line([[14,t],[418,t],[10,b],[438,b]]),
    0:round(214,350,214-h*.2,H/2-h),
    1:j(stem(170),line([[170,H-h*.4],[12,566]],{flare:[0,1]})),
    2:j(arc(196,H-h-178,184,178,158,-32),line([[352,430],[24,b],[404,b]],{flare:[0,1]})),
    3:j(arc(170,H-h-150,168,150,150,-90),arc(170,(372+b)/2,196,(372-b)/2,90,-150)),
    4:line([[332,0],[332,H-h*.5],[10,196],[452,196]]),
    5:j(line([[366,t],[60,t],[42,386]],{flare:[1,0]}),arc(182,224,204,224-h,132,-146)),
    6:j(round(216,222,204,222-h),line([[24,262],[262,H]],{flare:[0,1]})),
    7:line([[8,t],[404,t],[132,0]]),
    8:j(round(196,H-h-148,150,148),round(196,(H-h-296+b)/2,192,(H-h-296-b)/2)),
    9:j(round(206,H-222,204,222-h),line([[398,438],[160,0]],{flare:[0,1]})),
    'Γ':j(stem(0),bar(0,330,t)),'Δ':ring([[0,b],[290,H-h*1.0],[580,b]]),'Θ':j(O(262),dot(262+h,352,h*1.5)),'Λ':line([[0,0],[262,H-h*.95],[524,0]]),
    'Ξ':j(bar(0,400,t,[1,1]),bar(56,344,352,[1,1]),bar(0,400,b,[1,1])),'Π':j(stem(0),bar(0,420,t,[0,0]),line([[420,250],[420,H]],{flare:[1,1]})),
    'Σ':line([[424,H-h*.4],[20,t-10],[262,352],[20,b+10],[424,h*.4]]),'Φ':j(round(262+h,352,226,196),stem(262+h)),'Ψ':j(stem(238),line([[0,H],[0,430],[238,300],[476,430],[476,H]])),
    'Ω':j(arc(290,400,250,H-400-h,-56,236),bar(0,152,b,[1,0]),bar(428,580,b,[0,1])),
    '.':dot(0,h),',':line([[14,h*1.6],[-34,-92]],{flare:[0,1]}),':':j(dot(0,h),dot(0,432)),';':j(dot(0,432),line([[14,h*1.6],[-34,-92]],{flare:[0,1]})),
    '’':line([[14,H],[-30,H-190]],{flare:[1,0]}),'·':dot(0,350),'⁝':j(dot(0,140),dot(0,350),dot(0,560)),
    '-':bar(0,236,330,[1,1]),'–':bar(0,400,330,[1,1]),'—':bar(0,640,330,[1,1]),
    '!':j(line([[0,H],[0,214]],{flare:[1,0]}),dot(0,h)),'?':j(arc(176,H-h-158,172,158,156,-70),line([[232,404],[190,336],[190,206]],{flare:[0,0]}),dot(190,h)),
    '/':line([[0,-60],[300,H+20]]),'(':arc(300,330,240,460,138,222),')':arc(-140,330,240,460,42,-42),'+':j(bar(0,372,340,[1,1]),line([[186,154],[186,526]])),
    '&':j(arc(212,540,132,H-h-540,-38,218),line([[108,466],[452,0]],{flare:[0,1]}),line([[314,460],[96,290]],{flare:[0,0]}),arc(196,176,168,176-h,126,340),line([[352,120],[440,300]],{flare:[0,1]})),
    '←':j(bar(0,460,350,[0,0]),line([[190,540],[14,350],[190,160]])),'→':j(bar(0,460,350,[0,0]),line([[270,540],[446,350],[270,160]])),
    '↑':j(line([[190,20],[190,640]],{flare:[1,0]}),line([[0,460],[190,656],[380,460]])),'↓':j(line([[190,680],[190,60]],{flare:[1,0]}),line([[0,240],[190,44],[380,240]])),'×':j(line([[0,160],[340,500]]),line([[0,500],[340,160]])),'“':0,'”':0,'‘':0,'"':0,"'":0,
  };
  const shift=(c,x,y=0)=>c.map(k=>k.map(p=>[p[0]+x,p[1]+y,p[2]]));
  g["'"]=g['‘']=g['’'];g['“']=g['”']=g['"']=j(g['’'],shift(g['’'],150));
  for(const [a,l] of Object.entries({'Α':'A','Β':'B','Ε':'E','Ζ':'Z','Η':'H','Ι':'I','Κ':'K','Μ':'M','Ν':'N','Ο':'O','Ρ':'P','Τ':'T','Υ':'Y','Χ':'X'}))g[a]=g[l];
  return g;
}
const flat=c=>{const out=[];for(let i=0;i<c.length;i++){const p=c[i],q=c[(i+1)%c.length],r=c[(i+2)%c.length];if(p[2]){out.push(p);if(!q[2])for(const t of [.25,.5,.75])out.push([(1-t)**2*p[0]+2*t*(1-t)*q[0]+t*t*r[0],(1-t)**2*p[1]+2*t*(1-t)*q[1]+t*t*r[1]])}}return out};
function edges(cs){const L=[],R=[];for(let y=20;y<H;y+=34){let a=1e9,b=-1e9;for(const c of cs){const f=flat(c);for(let i=0;i<f.length;i++){const p=f[i],q=f[(i+1)%f.length];if((p[1]<=y)!==(q[1]<=y)){const x=p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]);a=Math.min(a,x);b=Math.max(b,x)}}}L.push(a);R.push(b)}return {L,R}}
function build(name,h,cell){
  const g=shapes(h),chars=Object.keys(g).filter(c=>g[c]&&g[c].length),glyphs=[{cs:[],adv:cell??500},{cs:[],adv:cell??250}],map=new Map([[32,1],[160,1]]);
  for(const c of chars){
    let x0=1e9,x1=-1e9;for(const k of g[c])for(const p of flat(k)){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0])}
    const roundish=/[OCGQΘ0369]/.test(c),open=/[AVWYTXΛΥΧΤ47]/.test(c),sb=roundish?46:open?30:70,w=x1-x0,adv=cell??Math.round(w+2*sb),dx=(cell?(cell-w)/2:sb)-x0;
    const cs=g[c].map(k=>k.map(p=>[Math.round(p[0]+dx),Math.round(p[1]),p[2]]));map.set(c.codePointAt(0),glyphs.length);
    if(/[A-ZΑ-Ω]/.test(c))map.set(c.toLowerCase().codePointAt(0),glyphs.length);glyphs.push({c,cs,adv,e:edges(cs)});
  }
  map.set(0x3c2,map.get(0x3a3));
  // The stones carry no accents and no breathings: every accented letter is cut as the plain one.
  for(let u=0xc0;u<0x2000;u++){if(u>0x24f&&u<0x370||u>0x3ff&&u<0x1e00||map.has(u))continue;const p=String.fromCodePoint(u).normalize('NFD').codePointAt(0);if(p!==u&&map.has(p))map.set(u,map.get(p))}
  // Pairs are set by eye, that is by the light between two letters.
  const kern=[];if(!cell){const light=(a,b)=>{let s=0,n=0;for(let i=0;i<a.e.R.length;i++){const d=Math.min(330,Math.max(12,(a.e.R[i]<-1e8?330:a.adv-a.e.R[i])+(b.e.L[i]>1e8?330:b.e.L[i])));s+=1/d**1.5;n++}return (s/n)**(-1/1.5)};
    const by=c=>glyphs.find(x=>x.c===c),goal=light(by('H'),by('H'));
    glyphs.forEach((a,i)=>glyphs.forEach((b,k)=>{if(!a.e||!b.e||!/[A-Z0-9.,’:Α-Ω]/.test(a.c+'')||!/[A-Z0-9.,’:Α-Ω]/.test(b.c+''))return;let v=Math.max(-150,Math.min(24,(goal-light(a,b))*.8)),near=1e9;for(let r=0;r<a.e.R.length;r++)for(const s of [-1,0,1]){const R=a.e.R[r],L=b.e.L[r+s];if(R>-1e8&&L<1e8)near=Math.min(near,a.adv-R+L)}v=Math.round(Math.max(v,Math.min(0,92-near)));if(Math.abs(v)>9)kern.push([i,k,v])}))}
  return ttf(name,glyphs,map,kern,!!cell);
}
function ttf(name,glyphs,map,kern,mono){
  const u16=(b,v)=>b.push(v>>8&255,v&255),u32=(b,v)=>b.push(v>>>24&255,v>>>16&255,v>>>8&255,v&255),B=f=>{const b=[];f(b);return Buffer.from(b)};
  const glyf=[],loca=[0];let X0=0,Y0=0,X1=0,Y1=0,maxP=0,maxC=0,at=0;const lsb=[];
  for(const {cs} of glyphs){const b=[];if(cs.length){const P=cs.flat();const x=P.map(p=>p[0]),y=P.map(p=>p[1]),bx=[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];lsb.push(bx[0]);X0=Math.min(X0,bx[0]);Y0=Math.min(Y0,bx[1]);X1=Math.max(X1,bx[2]);Y1=Math.max(Y1,bx[3]);maxP=Math.max(maxP,P.length);maxC=Math.max(maxC,cs.length);
      u16(b,cs.length);bx.forEach(v=>u16(b,v));let n=-1;for(const c of cs){n+=c.length;u16(b,n)}u16(b,0);P.forEach((p,i)=>b.push((p[2]?1:0)|(i===0?64:0)));let l=0;for(const v of x){u16(b,v-l);l=v}l=0;for(const v of y){u16(b,v-l);l=v}while(b.length%4)b.push(0)}else lsb.push(0);
    glyf.push(...b);at+=b.length;loca.push(at)}
  const codes=[...map].sort((a,b)=>a[0]-b[0]),segs=[];for(const [c,i] of codes){const s=segs.at(-1);if(s&&c===s.e+1&&i-c===s.d)s.e=c;else segs.push({s:c,e:c,d:i-c})}segs.push({s:65535,e:65535,d:1});
  const n=segs.length,sr=2*2**Math.floor(Math.log2(n)),sub4=B(b=>{u16(b,4);u16(b,16+8*n);u16(b,0);u16(b,n*2);u16(b,sr);u16(b,Math.log2(sr/2));u16(b,n*2-sr);segs.forEach(s=>u16(b,s.e));u16(b,0);segs.forEach(s=>u16(b,s.s));segs.forEach(s=>u16(b,s.d));segs.forEach(()=>u16(b,0))});
  const names=[[1,name],[2,'Regular'],[3,name+' 1.0'],[4,name],[5,'Version 1.0'],[6,name.replace(/ /g,'')],[0,'Drawn for Athens 406 BCE after Attic letter forms of the later fifth century BCE. MIT.']].sort((a,b)=>a[0]-b[0]);
  const T={
    'OS/2':B(b=>{u16(b,4);u16(b,560);u16(b,400);u16(b,5);u16(b,0);[650,600,0,75,650,600,0,350,50,300,0].forEach(v=>u16(b,v));b.push(2,0,5,3,0,0,0,0,0,0);[128+3,0,0,0].forEach(v=>u32(b,v));b.push(65,84,72,83);u16(b,64);u16(b,32);u16(b,0x3c9);u16(b,760);u16(b,-190);u16(b,0);u16(b,820);u16(b,200);u32(b,1);u32(b,0);u16(b,485);u16(b,H);u16(b,0);u16(b,32);u16(b,2)}),
    cmap:Buffer.concat([B(b=>{u16(b,0);u16(b,2);u16(b,0);u16(b,3);u32(b,20);u16(b,3);u16(b,1);u32(b,20)}),sub4]),
    glyf:Buffer.from(glyf),
    head:B(b=>{u32(b,0x10000);u32(b,0x10000);u32(b,0);u32(b,0x5f0f3cf5);u16(b,3);u16(b,1000);u32(b,0);u32(b,3800000000);u32(b,0);u32(b,3800000000);[X0,Y0,X1,Y1,0,8,2,1,0].forEach(v=>u16(b,v))}),
    hhea:B(b=>{u32(b,0x10000);[760,-190,0,Math.max(...glyphs.map(g=>g.adv)),X0,0,X1,1,0,0,0,0,0,0,0,glyphs.length].forEach(v=>u16(b,v))}),
    hmtx:B(b=>glyphs.forEach((g,i)=>{u16(b,g.adv);u16(b,lsb[i])})),
    loca:B(b=>loca.forEach(v=>u32(b,v))),
    maxp:B(b=>{u32(b,0x10000);[glyphs.length,maxP,maxC,0,0,2,0,0,0,0,0,0,0,0].forEach(v=>u16(b,v))}),
    name:B(b=>{u16(b,0);u16(b,names.length);u16(b,6+12*names.length);let o=0;for(const [id,s] of names){[3,1,0x409,id,s.length*2,o].forEach(v=>u16(b,v));o+=s.length*2}for(const [,s] of names)for(const c of s)u16(b,c.codePointAt(0))}),
    post:B(b=>{u32(b,0x30000);u32(b,0);u16(b,-90);u16(b,60);u32(b,mono?1:0);[0,0,0,0].forEach(v=>u32(b,v))}),
  };
  if(kern.length){kern.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const k=kern.slice(0,10900),m=k.length,s=6*2**Math.floor(Math.log2(m));T.kern=B(b=>{u16(b,0);u16(b,1);u16(b,0);u16(b,14+6*m);u16(b,1);u16(b,m);u16(b,s);u16(b,Math.log2(s/6));u16(b,6*m-s);k.forEach(e=>e.forEach(v=>u16(b,v)))})}
  const tags=Object.keys(T).sort(),sum=b=>{let s=0;for(let i=0;i<b.length;i+=4)s=(s+((b[i]<<24|(b[i+1]??0)<<16|(b[i+2]??0)<<8|(b[i+3]??0))>>>0))>>>0;return s},p2=2**Math.floor(Math.log2(tags.length)),dir=[],body=[];let o=12+16*tags.length;
  u32(dir,0x10000);u16(dir,tags.length);u16(dir,p2*16);u16(dir,Math.log2(p2));u16(dir,tags.length*16-p2*16);
  for(const t of tags){const b=T[t],pad=Buffer.alloc((4-b.length%4)%4);for(const c of t)dir.push(c.charCodeAt(0));u32(dir,sum(b));u32(dir,o);u32(dir,b.length);body.push(b,pad);o+=b.length+pad.length}
  const file=Buffer.concat([Buffer.from(dir),...body]),h=file.indexOf(Buffer.from([0x5f,0x0f,0x3c,0xf5]));file.writeUInt32BE((0xb1b0afba-sum(file))>>>0,h-4);return file;
}
const out=process.argv[2]??new URL('../src/ui/type',import.meta.url).pathname;mkdirSync(out,{recursive:true});
for(const [file,name,h,cell] of [['attic','Attic 406',38],['attic-strong','Attic 406 Strong',52],['stoichedon','Stoichedon 406',37,760]]){const b=build(name,h,cell);writeFileSync(join(out,file+'.ttf'),b);console.log(file,b.length,'bytes')}
