// Lykos' face held still, for judging it: the studio of tools/hero-stage.mjs with a lens that hangs on his head.
//
//   node tools/hero-face-sheet.mjs like   --out FILE.jpg [--pictures FIVE.jpg]   the owner's five views, same lens and crop, in soft
//                                         studio light; with --pictures his five pictures in the row above (never in the repository)
//   node tools/hero-face-sheet.mjs looks  [names] --light high,low,shade,lamp,studio --out FILE.jpg
//   options  --root COPY   --face jawOpen=.5   --gaze .3,.1   --yaw 180 (turned out of the light)   --away 4 (the version of him one sees from 4 m, as large as from near)   --wide 56 (with it: that lens)   --post ssao=0 (settings of the picture, gl-optics.js)   --tall 620   --query a=1.  Several sheets from one page: ... + looks eye --out B.jpg
// names of looks: front half side eyes eye mouth nose ear cheek nape. He is set down, breathes for a second, then nothing moves:
// the picture gathers its samples as in a still moment of the game. It waits in the same line as the studio.
import {spawn} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {standInLine} from './hero-stage.mjs';

const HERE=path.dirname(fileURLToPath(import.meta.url)),HOME=path.resolve(HERE,'..'),CHROME=process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const WORK='/Volumes/Loadstar/Code/athens-work/hero10',LINE=process.env.STAGE_LINE??(existsSync(WORK)?WORK+'/stage-line':path.join(process.env.TMPDIR??'/tmp','athens-stage-line'));
/** Sheets are parted by a + so that one page makes them all. */
const jobs=[[]];for(const a of process.argv.slice(2))a==='+'?jobs.push([]):jobs.at(-1).push(a);
const read=argv=>{const o={},words=[];for(let i=0;i<argv.length;i++)argv[i].startsWith('--')?o[argv[i].slice(2)]=argv[++i]:words.push(argv[i]);return {o,cmd:words[0]??'like',words:words.slice(1),out:path.resolve(o.out??'face.jpg')}};
const list=jobs.map(read),{o:first}=list[0],root=path.resolve(first.root??HOME);

/** Runs in the page. window.stage is the studio's own. */
function setup(LENS){
  const S=window.stage,{engine,body,hero,walker}=S,cam=engine.camera,{pose,root}=body,T=window.__THREE_FACE;
  const V=cam.position.constructor,Q=cam.quaternion.constructor;
  const LOOK={front:[[0,1.665,.05],[0,.01,1.05],21,900,900],half:[[0,1.665,.03],[.62,.03,.85],21,900,900],talk:[[0,1.655,.03],[.42,.03,1.05],25,480,480],film:[[0,1.655,.03],[.42,.03,1.05],25,1280,720],side:[[0,1.665,0],[1.05,.01,.02],21,900,900],eyes:[[0,1.686,.095],[.03,0,.27],21,1100,620],lash:[[.032,1.689,.107],[0,.0,.27],5.2,1200,700],lashL:[[.032,1.689,.107],[.17,.0,.21],5.2,1200,700],eye:[[.032,1.686,.105],[.02,.0,.14],20,900,620],
    mouth:[[0,1.612,.105],[.05,0,.25],22,1100,620],teeth:[[0,1.612,.100],[0,-.01,.30],14,760,620],teethL:[[.008,1.612,.095],[.21,-.01,.21],14,760,620],teethR:[[-.008,1.612,.095],[-.21,-.01,.21],14,760,620],nose:[[0,1.645,.12],[.14,.01,.22],20,900,720],ear:[[.072,1.672,-.01],[.36,.02,-.12],22,700,700],cheek:[[.045,1.63,.07],[.16,.02,.22],18,900,720],breast:[[0,1.49,.08],[.22,.12,.75],22,900,700],nape:[[0,1.60,-.06],[.17,.06,-.50],25,700,700]};
  let soft=null,wall=null;
  /** Like the pictures: a large soft light at the right of the lens, a weaker one at its left, one behind, white ground. */
  function studio(on){
    if(on&&!soft){
      soft=new T.Group();const add=(x,y,z,p,c=0xffffff)=>{const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);l.userData.from=[x,y,z];soft.add(l,l.target)};
      // from the lens: right, up, back
      for(const [x,y] of [[.56,.44],[.74,.44],[.56,.62],[.74,.62]])add(x,y,.8,2.0);
      for(const [x,y] of [[-.85,.35],[-1.,.0]])add(x,y,.45,.62);
      add(-.5,.5,-1.,1.2);
      const m=new T.MeshBasicMaterial({color:new T.Color(1.6,1.6,1.6)});m.userData.keepShader=true;wall=new T.Mesh(new T.PlaneGeometry(6,6),m);
    }
    if(on){engine.scene.add(soft);engine.worldRoot.add(wall)}else if(soft){soft.removeFromParent();wall.removeFromParent()}
  }
  const quat=()=>{const b=pose.list[pose.at.Head],q=b.Q.clone().multiply(b.Q0.clone().invert());return {b,q}};
  const place=(p,out=new V())=>{root.updateWorldMatrix(true,false);const {b,q}=quat();return root.localToWorld(out.fromArray(p).sub(b.P0).multiplyScalar(b.o.scale.x).applyQuaternion(q).add(b.P))};
  const way=(d,out=new V())=>{const {q}=quat();return out.fromArray(d).applyQuaternion(q).applyQuaternion(root.getWorldQuaternion(new Q())).normalize()};
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const turn=()=>new Promise(r=>setTimeout(r,0));
  window.faceSheet=async function(names,{light='studio',like=false,gaze=null,face=null,yaw=0,gather=40,k=2,away=0,wide=0,post=null}={}){
    window.__post??={...engine.post.settings};Object.assign(engine.post.settings,window.__post,post??{});
    body.face.hold=face;body.face.gaze(0,0);
    const list=[];studio(light==='studio');S.setLight(light==='studio'?'shade':light);
    const sun=engine.sunDir,az=Math.atan2(sun.x,sun.z),facing=light==='lamp'||light==='far'?.4:light==='shade'||light==='studio'?az+Math.PI-.5:az-40*Math.PI/180;
    S.place({yaw:facing+yaw*Math.PI/180});if(light==='lamp'){const a=facing,x=Math.cos(a)*.95+Math.sin(a)*.38,z=-Math.sin(a)*.95+Math.cos(a)*.38,[X,Z]=[-1500,-1900],g=engine.nightLights.guests.at(-1);if(g){g.x=X+x+.035;g.z=Z+z;g.y=1.43}}hero.waits=1e9;
    for(let i=0;i<70;i++){walker.update(1/60);if(gaze)body.face.gaze(...gaze);if(i>40)S.draw(1/60)}
    for(const n of names){
      let w,h,cut=null,up=new V(0,1,0),at,to,fov;
      if(like){
        const L=LENS[n],hw=Math.max(L.centre[0],400-L.centre[0]),hh=Math.max(L.centre[1],622-L.centre[1]);w=Math.ceil(2*hw*k);h=Math.ceil(2*hh*k);cut=[Math.round(w/2-L.centre[0]*k),Math.round(h/2-L.centre[1]*k),400*k,622*k];
        at=place(L.eye);to=at.clone().add(way(L.forward));up=way(L.up);fov=2*Math.atan(hh/L.focal)*180/Math.PI;
      }else{const [p,from,f,W,H]=LOOK[n];w=W;h=H;fov=f;at=place([p[0]+from[0],p[1]+from[1],p[2]+from[2]]);to=place(p);up=way([0,1,0])}
      // From farther off, as large in the picture as before (away, metres), or as small as it is there (wide: the angle of the game's lens). The body takes the version that belongs to the way.
      if(away){const d=at.clone().sub(to),l=d.length();at=to.clone().addScaledVector(d,away/l);fov=wide||2*Math.atan(Math.tan(fov*Math.PI/360)*l/away)*180/Math.PI}
      S.size(w,h);
      if(soft&&light==='studio'){for(const l of soft.children)if(l.isLight){const [a,b,c]=l.userData.from,back=at.clone().sub(to).normalize(),right=up.clone().cross(back).normalize();l.position.set(0,0,0).addScaledVector(right,a).addScaledVector(up,b).addScaledVector(back,c).multiplyScalar(5);l.target.position.set(0,0,0)}}
      if(light==='studio'){const d=to.clone().sub(at).normalize(),c=at.clone().addScaledVector(d,like?3.6:2.2);engine.worldRoot.worldToLocal(c);wall.position.copy(c);wall.lookAt(at)}
      const put=()=>{cam.position.copy(at);cam.up.copy(up);cam.lookAt(to);cam.up.set(0,1,0);if(Math.abs(cam.fov-fov)>1e-6){cam.fov=fov;cam.updateProjectionMatrix()}};
      const show=()=>{if(away)cam.fov=56;S.draw(1e-5)}; // the studio asks his body for its version by this number; the lens itself stays as put() has set it
      put();engine.post.reset();
      for(let i=0;i<gather;i++){put();show();if(i%8===7&&i<gather-1)await turn()}
      const [x,y,W,H]=cut??[0,0,w,h],c=canvas(W,H);c.getContext('2d').drawImage(engine.renderer.domElement,x,y,W,H,0,0,W,H);list.push({n,light,version:body.detail,w:W,h:H,jpg:c.toDataURL('image/jpeg',.95)});
    }
    return list;
  };
}

const {default:puppeteer}=await import(pathToFileURL(path.join(HOME,'node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js')));
const {place,leave}=await standInLine();let browser=null,server=null,code=0;
const end=async()=>{const p=browser?.process();try{await Promise.race([browser?.close(),new Promise(r=>setTimeout(r,5000))])}catch{}if(p&&p.exitCode===null&&p.signalCode===null)p.kill('SIGKILL');browser=null;server?.kill();leave()};
for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>end().then(()=>process.exit(130)));
setTimeout(()=>end().then(()=>process.exit(2)),6e5).unref();
try{
  server=spawn(process.execPath,[path.join(HERE,'hero-stage.mjs'),'open','--root',root],{stdio:['ignore','pipe','inherit']});
  const port=await new Promise((done,fail)=>{let s='';server.stdout.on('data',d=>{s+=d;const m=/127\.0\.0\.1:(\d+)/.exec(s);if(m)done(m[1])});server.on('exit',()=>fail(Error('no server')))});
  browser=await puppeteer.launch({executablePath:CHROME,headless:'new',userDataDir:path.join(LINE,'browser-'+place),protocolTimeout:6e5,timeout:150000,args:['--use-angle=metal','--ignore-gpu-blocklist','--hide-scrollbars','--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
  const page=await browser.newPage(),said=new Set(),note=t=>{if(!said.has(t)){said.add(t);code=1;console.error('[face] '+t)}};
  page.on('pageerror',e=>{note('page: '+(e.stack??e.message).slice(0,900));if(/SyntaxError|ReferenceError/.test(e.stack??''))end().then(()=>process.exit(1))}); // it will never be ready then
  page.on('console',m=>{const t=m.text();if(m.type()==='error'&&!/^Failed to load/.test(t)||/THREE\.WebGLProgram|failed to link|\[hero\]/.test(t))note(t.slice(0,2500))});
  const q=first.query??'';
  await page.goto(`http://127.0.0.1:${port}/tools/hero-stage.html?dynamic=0&shaders=1&${q}`,{waitUntil:'domcontentloaded'});await page.waitForFunction('window.__READY',{timeout:240000,polling:100});await new Promise(r=>setTimeout(r,2600)); // the lines of his face, and with them the light in his mouth, come a second and a half after him (hero-lines.js)
  await page.evaluate(async()=>{window.__THREE_FACE=await import('three')});
  await page.evaluate(setup,JSON.parse(readFileSync(path.join(HERE,'hero-face-views.json'),'utf8')));
  for(const {o,cmd,words,out} of list){
    const lights=(o.light??(cmd==='like'?'studio':'high,shade,lamp')).split(','),names=(words[0]??(cmd==='like'?'left34,front,right34,right,back34':'front,half,eyes,mouth')).split(',');
    const rows=[];for(const light of lights)rows.push(await page.evaluate((n,p)=>window.faceSheet(n,p),names,{light,like:cmd==='like',yaw:+(o.yaw??0),away:+(o.away??0),wide:+(o.wide??0),post:o.post?Object.fromEntries(o.post.split(',').map(t=>t.split('=')).map(([k,v])=>[k,+v])):null,gaze:o.gaze?.split(',').map(Number)??null,face:o.face?Object.fromEntries(o.face.split(',').map(q=>q.split('=')).map(([k,v])=>[k,+(v??1)])):null}));
    if(o.pictures)rows.unshift(await page.evaluate(async(src,n)=>{const i=new Image();i.src=src;await i.decode();const box={front:0,right34:400,right:800,back34:1200,left34:1600};return n.map(n=>{const c=document.createElement('canvas');c.width=800;c.height=1244;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,box[n],250,400,622,0,0,800,1244);return {n,light:'the picture',w:800,h:1244,jpg:c.toDataURL('image/jpeg',.95)}})},'data:image/jpeg;base64,'+readFileSync(path.resolve(o.pictures)).toString('base64'),names));
    const jpg=await page.evaluate(async(rows,tall)=>{
      const wide=Math.max(...rows.map(r=>r.reduce((s,t)=>s+Math.round(t.w*tall/t.h)+6,-6))),c=document.createElement('canvas');c.width=wide;c.height=rows.length*(tall+6);const x=c.getContext('2d');x.fillStyle='#191816';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';
      for(const [j,r] of rows.entries()){let at=0;for(const t of r){const i=new Image();i.src=t.jpg;await i.decode();const w=Math.round(t.w*tall/t.h);x.drawImage(i,at,j*(tall+6),w,tall);at+=w+6}}
      return c.toDataURL('image/jpeg',.92);
    },rows,+(o.tall??(cmd==='like'?700:620)));
    mkdirSync(path.dirname(out),{recursive:true});writeFileSync(out,Buffer.from(jpg.split(',')[1],'base64'));console.log(out,rows.flat().map(t=>t.version??'').join(''));
  }
}catch(e){console.error('[face] '+(e.stack??e));code=1}
finally{await end()}
process.exit(code);
