// What film does when a man pulls a shirt over his head: the cloth goes past the lens, so near that it is only colour and soft
// folds, and behind it he is dressed. For a quarter of a second in all the picture is wool; then its hem goes up and out, and he is seen
// from the feet upwards. Nothing is cut and nothing fades, except for whoever wants the pictures calm.
//   const s=new Sweep(root,{calm})     root: where the pictures of the page hang; without a page it only keeps the time
//   s.begin({colour,band,short})       colour: [r,g,b] as on the screen, 0 to 255; band: that of a woven border at the hem, or null
//   s.step(dt)                         s.full: nothing of him is to be seen    s.open(): the hem goes up     s.on: it is still in the picture
//   s.end()                            gone at once
const IN=.17,OUT=.27,LONG=2.5,W=96,H=256,smooth=t=>{t=t<0?0:t>1?1:t;return t*t*(3-2*t)};
/** Soft folds that run with the cloth, and its two edges, neither straight nor sharp. One small picture, drawn large: that is the soft focus. */
function paint(canvas,[r,g,b],band,seed){
  canvas.width=W;canvas.height=H;const c=canvas.getContext('2d'),im=c.createImageData(W,H),d=im.data,s=seed*6.283;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=x/(W-1),v=y/(H-1),o=4*(y*W+x),q=u+.05*Math.sin(3.1*v+s)+.02*Math.sin(9*v+2*s);
    const fold=.55*Math.sin(q*15+s)+.30*Math.sin(q*27+1.7*s+1.2*v)+.15*Math.sin(q*51+3*v);let k=1+.17*fold-.10*Math.pow(Math.abs(fold),3)-.10*(v-.5);
    const top=.055+.020*Math.sin(u*5+s)+.012*Math.sin(u*13+2*s),low=.945+.022*Math.sin(u*4.2+2*s)+.010*Math.sin(u*11+s),a=smooth((v-top+.028)/.056)*smooth((low+.030-v)/.060);
    let R=r*k,G=g*k,B=b*k;if(band){const t=smooth(1-Math.abs(v-low+.085)/.028)*.75;R+=(band[0]*k-R)*t;G+=(band[1]*k-G)*t;B+=(band[2]*k-B)*t}
    // Where it is thin, at the hem, the light comes through.
    const e=1+.10*smooth((v-low+.05)/.05);d[o]=Math.min(255,R*e);d[o+1]=Math.min(255,G*e);d[o+2]=Math.min(255,B*e);d[o+3]=255*a;
  }
  c.putImageData(im,0,0);
}
export class Sweep{
  constructor(root,{calm=false}={}){this.root=root;this.calm=calm;this.state=null;this.t=0;this.at=1;this.el=null;this.no=0}
  get on(){return this.state!==null}
  get full(){return this.state==='full'}
  /** The whole picture is cloth, from its upper edge to its hem. */
  get covers(){return this.on&&this.top<=-.10&&this.top>=-1.325}
  /** Seconds since nothing of him has been seen. */
  get since(){return this.full?this.t:0}
  begin({colour=[120,100,80],band=null,short=false}={}){
    this.end();this.state='in';this.t=0;this.top=1.02;this.quick=short?.8:1;
    const D=globalThis.document;if(!D?.createElement||!this.root?.append||!D.body)return this;const e=this.el=D.createElement('div'),c=D.createElement('canvas');if(!c.getContext){this.el=null;return this}
    e.className='wear-sweep';e.setAttribute('aria-hidden','true');paint(c,colour,band,(this.no++*.37)%1);e.append(c);this.root.append(e);this._lay();return this;
  }
  step(dt){
    if(!this.state)return;this.t+=dt;const {t}=this;
    if(this.state==='in'){const k=Math.min(1,t/(IN*this.quick));this.top=1.02-1.18*(.35*k+.65*k*k);this.show=k;if(k>=1){this.state='full';this.t=0;this.v=9.4;this.show=1}}
    // Before the lens it goes on as fast as it came, then slower and slower: soon its hem is just below the picture, and waits there.
    else if(this.state==='full'){const e=Math.exp(-9*dt);this.top=Math.max(this.top-this.v*(1-e)/9,1.24-LONG);this.v*=e}
    else{const k=Math.min(1,t/(OUT*this.quick)),from=this.from;this.top=from-(from+LONG+.02)*(.55*k+.45*k*k);this.show=1-k;if(k>=1)return this.end()}
    this._lay();
  }
  open(){if(this.state!=='full')return;this.state='out';this.t=0;this.from=this.top}
  end(){this.state=null;this.t=0;this.el?.remove();this.el=null}
  _lay(){const e=this.el;if(!e)return;if(this.calm){e.style.opacity=String(this.show??0);e.style.transform=`translate3d(0,${(100*(1.1-LONG)/2/LONG).toFixed(2)}%,0)`}else e.style.transform=`translate3d(0,${(100*this.top/LONG).toFixed(2)}%,0) rotate(-2.2deg)`}
}
export const TALL=LONG;
