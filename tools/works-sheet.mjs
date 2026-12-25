// Pictures of every work of the hands and every small drawing, without the city: each work is stopped in a telling
// moment and photographed, then all of them are laid out on contact sheets. For whoever changes the brush.
//   node tools/works-sheet.mjs COPY OUT [--size 1440x810] [--beside OLDER_OUT] [--safe] [names…]
// A name takes everything that begins with it: t-wheel, b3, small. --beside puts the older picture to the left of the new one,
// --safe takes the colours for eyes that do not tell red from green.
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';import {join,resolve} from 'node:path';
const a=process.argv.slice(2),safe=a.includes('--safe')&&!!a.splice(a.indexOf('--safe'),1),opt=(n,d)=>{const i=a.indexOf('--'+n);return i<0?d:a.splice(i,2)[1]};
const size=opt('size','1440x810'),[W,H]=size.split('x').map(Number),beside=opt('beside',''),root=resolve(a.shift()),out=resolve(a.shift()),only=a;mkdirSync(out,{recursive:true});
// ---- the works: [name, options, how it is brought to its moment] ----
const bots="const {drive,run}=await import('/test/support/trade-bots.mjs');drive(w,'perfect');const until=(f,m=1200)=>{for(let i=0;i<m&&!f();i++)run(w,.05)};",hold=';w.update=dt=>{w.t+=0;w.paint&&0}',by=(n,o,js)=>[n,o,bots+js+hold],after=(n,s,o={})=>by(n,o,`run(w,${s})`);
const steps=n=>`for(let i=0;i<${n};i++)w.update(1/60)`;
const works={
  't-wheel':after('Wheel',14),'t-wheel2':by('Wheel',{kind:'hydria'},"until(()=>w.stage==='show'&&w.shown>2.6)"),'t-wheel3':after('Wheel',9,{kind:'lekythos'}),
  't-paint':after('Paint',9),'t-paint2':by('Paint',{subject:'owl'},"until(()=>w.stage==='show'&&w.shown>1)"),'t-paint3':by('Paint',{subject:'horse'},"until(()=>w.stage==='show'&&w.shown>1)"),'t-paint4':by('Paint',{subject:'dolphin'},"until(()=>w.stage==='show'&&w.shown>1)"),'t-paint5':by('Paint',{all:1,wish:'owl'},''),
  't-kiln':after('Kiln',30),'t-kiln2':by('Kiln',{},'until(()=>w.phase===2&&w.seal>.5)'),'t-kiln3':by('Kiln',{},"until(()=>w.phase===3);w.press('left');run(w,1.2)"),'t-kiln4':by('Kiln',{},"until(()=>w.stage==='show'&&w.shown>2)"),
  't-row':after('Row',12),'t-row2':by('Row',{},'until(()=>w.i>3&&w.u>.2&&w.u<.3)'),'t-row3':by('Row',{},'until(()=>w.plan[w.i]?.rest&&w.u>.3)'),
  't-quay':after('Quay',9),'t-quay2':by('Quay',{},"until(()=>w.at==='walk'&&w.p>.45)"),'t-quay3':by('Quay',{},"until(()=>w.at==='drop'&&w.in>.4)"),'t-quay4':by('Quay',{},"until(()=>w.at==='ask')"),
  't-stele':after('Stele',12),'t-stele2':by('Stele',{},'until(()=>w.li===4&&w.cutting)'),
  't-press':after('Press',20),'t-press2':by('Press',{},"until(()=>w.k==='oil'&&w.p>.5&&w.out>2)"),
  't-bowl':after('Bowl',12),'t-bowl2':by('Bowl',{},"until(()=>w.mode==='fire'&&w.T>780)"),'t-bowl3':by('Bowl',{},'until(()=>w.k===2&&w.hard>.6)'),
  't-band':after('Band',14),'t-band2':by('Band',{},'until(()=>w.made.length>9)'),'t-bread':after('Bread',16),'t-bread2':after('Bread',29),
  't-oil':['Oil',{},'w.start();w.oil=.74;w.tilt=.8;w.flow=.8;w.flame=.7;w.gulp=.4;w.update(1/60)'+hold],'t-oil2':['Oil',{},'w.start();w.oil=.96;w.flame=1;w.update(1/60)'+hold],
  'h-brick':['brick',{},"w.laid=[{y:0,a:0,hit:1},{y:0,a:0,hit:1},{y:0,a:.05,hit:.8}]"],'h-tiles':['tiles',{},steps(30)],'h-tiles2':['tiles',{},'w.laid=[0,.82,1.64,.02].map(at=>({at,q:1}));w.pos=1.5'],
  'h-well':['well',{},steps(90)],'h-well2':['well',{},"w.load=2;w.up_=5;w.show=5;w.hand='left';w.swing=.6;w.rest=0;w.full=.7;w.phase=1"],'h-ridge':['ridge',{},'w.sl=5;w.sr=4'],'h-ridge2':['ridge',{},'w.l=9;w.r=8;w.sl=9;w.sr=8'],
  'm-coins':['Coins',{},''],'m-coins2':['Coins',{},"while(w.list[w.i]&&w.list[w.i].grams>4)w.i++;w.act('weigh')"],'m-coins3':['Coins',{},"w.act('weigh')"],
  'b2-court':['Court',{},''],'b2-court2':['Court',{},"w.feel('laugh');w.level=.4"],'b2-court3':['Court',{},"w.feel('murmur')"],'b2-table':['Court',{case:'table'},''],
  'b3-brick':['Chain',{kind:'brick'},steps(55)],'b3-brick2':['Chain',{kind:'brick'},"w.i=9;w.phase='have';w.v=.9;w.clean=9"],'b3-water':['Chain',{kind:'water'},steps(55)],
  'b3-fire':['Chain',{kind:'fire'},steps(55)],'b3-fire2':['Chain',{kind:'fire'},"w.i=5;w.phase='come';w.u=.9;w.stamp=.17;w.spark={t:1.2,x:.55};w.hot=.5"],
  'b3-echo':['Steps',{mode:'echo'},steps(260)],'b3-echo2':['Steps',{mode:'echo'},"w.i=2;w.phase='you';w.sung=['up','right','left'];w.pop=.1;w.j=3"],'b3-rehearse':['Steps',{mode:'rehearse'},steps(300)],'b3-rehearse2':['Steps',{mode:'rehearse'},steps(300)+';w.flash={ok:false,t:.04}'],'b3-perform':['Steps',{mode:'perform'},steps(300)],
  'b3-costumes':['Costumes',{},"w.pick={cloth:'blue',head:'blade',hand:'lath',mark:'eyes'};w.show()"],'b3-jugs':['Jugs',{},"w.ready=0;w.left=.6;w.tilt=.55;w.air=.6;w.his=.7;w.down.add('act')"],'b3-jugs2':['Jugs',{},"w.ready=0;w.left=.8;w.tilt=0;w.air=1;w.his=.7;w.t=4;w.face={t:1,met:0};w.down.add('down')"],
  'b4-lamp':['g-lamp',{},'w.u=.42;w.x=-.2;w.lamp=-.4'],'b4-measure':['g-measure',{},"w.level=.6;w.flow=1;w.down.add('act')"],'b4-measure2':['g-measure',{},'w.level=1.25;w.flow=0;w.striking=.5;w.n=3'],
  'b4-compare':['g-measure',{compare:true},''],'b4-compare2':['g-measure',{compare:true},'w.i=1;w.tried=new Map([[0,1]]);w.anim=.8;w.into=.5'],'b4-caulk':['g-caulk',{},"for(let i=0;i<9;i++)w.fill[i]=.8+.2*(i%3)/2;w.x=9;w.heat=.7;w.down.add('act')"],'b4-caulk2':['g-caulk',{},"for(let i=0;i<15;i++)w.fill[i]=[1,.9,1.6,1][i%4];w.x=.55;w.heat=.9;w.down.add('act')"],'b4-caulk3':['g-caulk',{},"for(let i=0;i<20;i++)w.fill[i]=1;w.x=.74;w.heat=.12"],
  'b5-ration':['w-ration',{},'w.jar=74;w.day=16;w.i=2;w.bowls.forEach((b,i)=>{b.well=[.9,.7,.5,.8,.28,.95][i];b.give=[.5,.75,.5,.25,.5,.75][i]});w.pour=.8'],
  'b5-chorus':['w-chorus',{},"w.mine=true;w.rest=0;w.i=2;w.pose={who:1,way:'left',t:.28}"],'b5-chorus2':['w-chorus',{},"w.mine=false;w.pose={who:0,way:'up',t:.28}"],'b5-chorus3':['w-chorus',{},"w.mine=true;w.rest=0;w.i=1;w.pose={who:1,way:'down',t:.22}"],
  'b5-lever':['w-lever',{},"w.n=2;w.a=.25;w.v=.3;w.down.add('act')"],'b5-lever2':['w-lever',{},'w.n=4;w.a=-.2;w.v=-.3;w.took=13;w.help=true'],'b5-lever3':['w-lever',{},'w.n=3;w.a=.7;w.fall=.35'],
  'b5-lamp':['g-lamp',{covered:true},'w.u=.3;w.x=.2;w.lamp=.3;w.lit=true;w.looking=false'],'b5-lamp2':['g-lamp',{covered:true},"w.t=4;w.u=.55;w.x=.05;w.lamp=.1;w.down.add('act')"],'b5-haul':['g-haul',{},steps(70)+";w.l=.7;w.down.add('act')"],
  'd-boat':['d-boat',{},'w.n=8;w.u=.32'],'d-boat2':['d-boat',{},'w.n=11;w.u=.2;w.way=9'],'d-torch':['d-torch',{},'w.x=36;w.v=6;w.f=.7;w.others.forEach((o,i)=>{o.x=30+i*5})'],'d-torch2':['d-torch',{},"w.x=88;w.v=4;w.f=.25;w.t=7.2;w.down.add('left');w.others.forEach((o,i)=>{o.x=80+i*6;o.dead=i===1})"],
};
const stage=([name,o,js])=>`(async()=>{const D=DESK;${safe?"document.body.classList.add('safe');":''}D.host.still=()=>true;${W<500?"D.device('touch');":''}await D.life.work(${JSON.stringify(name)},${JSON.stringify(o)},()=>{});const w=D.life.job;${js};if(w.step)w.step=()=>{};if(w.tick)w.tick=()=>{};await new Promise(r=>setTimeout(r,200));for(const x of document.getAnimations())try{x.finish()}catch{}})()`;
// ---- the small drawings: rows of them on the grounds they have in the game ----
const table=(ground,cell,items)=>`document.body.replaceChildren(Object.assign(document.createElement('div'),{id:'sheet',style:'position:absolute;inset:0;overflow:auto;padding:16px;box-sizing:border-box;display:grid;grid-template-columns:repeat(auto-fill,${cell});gap:14px;align-content:start;font:16px var(--read);${ground}'}));const S=document.getElementById('sheet'),put=(e,t)=>{const f=document.createElement('div');f.append(e,t??'');S.append(f)},svg=(s,t,css='')=>{const d=document.createElement('div');d.innerHTML=s;if(css)d.firstChild.style.cssText=css;put(d,t)};${items};await new Promise(r=>setTimeout(r,300))`;
const vignettes=(w,h,big)=>`const {names,paint}=await import('/src/life/hud/sketch.js');for(const [n,o] of [...names.map(n=>[n,{}]),...[1,2,6].map(s=>['house',{stage:s,building:s<3}]),['person',{sex:'women'}]]){const c=document.createElement('canvas');c.style.cssText='display:block;width:${w}px;height:${h}px';put(c,n);paint(c,n,o,{big:${big}})}`;
const light='background:var(--silver);color:var(--ink)',dark='background:var(--night);color:var(--pale)';
const small={
  'small-now':table(light,'132px',vignettes(132,96,false)),'small-morning':table(dark,'640px',vignettes(640,250,true)),
  'small-book':table(light,'200px',"const {drawn,sketch}=await import('/src/life/book/sketches.js');for(const n of Object.keys(drawn))svg(sketch(n),n,'width:200px;height:150px;display:block')"),
  'small-hand':table(light,'200px',"const {moving}=await import('/src/life/book/sketches.js');for(const n of Object.keys(moving))for(const p of [.1,.9])svg(moving[n](p),n+' '+p,'width:200px;height:120px;display:block')"),
  'small-wares':table(light,'120px',"const {wares}=await import('/src/life/works-art/wares.js'),{mark}=await import('/src/life/market/marks.js');for(const n of Object.keys(wares))svg(mark(n),n,'width:120px;height:96px;display:block')"),
  'small-bag':table(dark,'170px',"const {keeps,keepsakes}=await import('/src/life/works-art/bag.js');const d=keepsakes(...Object.keys(keeps));for(const n of Object.keys(keeps))svg(d[n],n,'width:170px;height:136px;display:block')"),
  'small-coins':table(light,'200px',"const {coinMark}=await import('/src/life/hud/coins.js');for(const n of ['owl','drachma','half','obol'])svg(coinMark(n),n);const {calendar}=await import('/src/life/hud/pages.js');for(const e of calendar(DESK.life).slice(0,4)){e.style.gridColumn='1/-1';S.append(e)}"),
};
// ---- photographs ----
const pp=(await import('puppeteer-core')).default,{startServer}=await import(join(root,'tools/serve.mjs')),server=await startServer(0,root),port=server.port??server.address?.().port??server.server?.address().port;
const b=await pp.launch({executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--disable-gpu','--no-first-run','--hide-scrollbars','--mute-audio']});
const wants=n=>!only.length||only.some(o=>n.startsWith(o)),names=[...Object.keys(works),...Object.keys(small)].filter(wants),log=new Set();
const page=async()=>{const p=await b.newPage();await p.setViewport({width:W,height:H});p.on('pageerror',e=>log.add('ERROR '+e.message.slice(0,300)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))log.add(m.text().slice(0,300))});await p.goto(`http://127.0.0.1:${port}/tools/life-desk.html`,{waitUntil:'load'});await p.waitForFunction('window.__READY===true',{timeout:40000,polling:50});await p.evaluate(()=>{document.getElementById('desk').hidden=true;document.getElementById('desk').style.display='none';return document.fonts?.ready.then(()=>0)});return p};
try{
  for(const n of names){const p=await page();try{await p.evaluate(works[n]?stage(works[n]):`(async()=>{${small[n]}})()`)}catch(e){console.log(n,'FAILED',e.message.slice(0,300))}
    if(small[n]){const h=await p.evaluate(()=>document.getElementById('sheet')?.scrollHeight??0);if(h>H)await p.setViewport({width:W,height:Math.min(6000,h)})}
    writeFileSync(join(out,n+'.jpg'),await p.screenshot({type:'jpeg',quality:90}));await p.close()}
  // contact sheets: twelve works on each
  const p=await b.newPage(),pic=(d,n)=>existsSync(join(d,n+'.jpg'))?`<img src="data:image/jpeg;base64,${readFileSync(join(d,n+'.jpg')).toString('base64')}">`:'',list=names.filter(n=>works[n]),wide=W>H,cols=beside?(wide?2:4):(wide?3:8),many=beside?(wide?8:12):(wide?12:16);
  for(let i=0,k=1;i<list.length;i+=many,k++){await p.setViewport({width:2000,height:800});await p.setContent(`<style>body{margin:0;background:#777;font:20px system-ui;color:#fff;display:grid;grid-template-columns:repeat(${cols},1fr);gap:10px;padding:10px}div>span{display:flex;gap:4px}img{flex:1;min-width:0;width:0${beside?';max-width:50%':''}}</style>`+list.slice(i,i+many).map(n=>`<div>${n}<span>${beside?pic(resolve(beside),n):''}${pic(out,n)}</span></div>`).join(''));
    writeFileSync(join(out,(only.length?'some-':'sheet-')+k+'.jpg'),await p.screenshot({type:'jpeg',quality:86,fullPage:true}))}
  console.log(names.length+' pictures in '+out+(log.size?'\n'+[...log].join('\n'):', no errors'));
}finally{await b.close();process.exit(0)}
