// The painting of a Panathenaic prize jar, after the type kept from about 530 BC on:
// Athena in arms between two columns with cocks and the words ΤΟΝ ΑΘΕΝΕΘΕΝ ΑΘΛΟΝ
// (of the games at Athens) on one side, the contest on the other. Black figures on a
// clay panel, incised lines, white for a woman's skin. The sprinters wear a white cloth
// as on the Perizoma group. One picture goes round the jar; see wrapPrizeJar in wares.js.
import {CanvasTexture,RepeatWrapping,SRGBColorSpace} from 'three';

const CLAY='#bd6534',SLIP='#17120f',WHITE='#e4d8bf',RED='#6d2219',W=2048,H=1024;

export function paintPrizeJar(c){
  // A body part: a row of points, each with its half width, drawn as one smooth taper.
  const limb=(pts,fill=SLIP)=>{
    c.fillStyle=fill;c.beginPath();
    for(let i=0;i<pts.length-1;i++){
      const p=pts[Math.max(0,i-1)],a=pts[i],b=pts[i+1],q=pts[Math.min(pts.length-1,i+2)];
      for(let k=0;k<=14;k++){
        const t=k/14,s=j=>.5*(2*a[j]+(b[j]-p[j])*t+(2*p[j]-5*a[j]+4*b[j]-q[j])*t*t+(3*a[j]-p[j]-3*b[j]+q[j])*t*t*t),x=s(0),y=s(1),r=Math.max(.25,a[2]+(b[2]-a[2])*t);
        c.moveTo(x+r,y);c.arc(x,y,r,0,7);
      }
    }
    c.fill();
  };
  const shape=(pts,fill=SLIP)=>{c.fillStyle=fill;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
  const line=(pts,w=.55,ink=CLAY)=>{c.strokeStyle=ink;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()};
  const disc=(x,y,r,fill=SLIP)=>{c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
  const at=(x,y,s,draw)=>{c.save();c.translate(x,y);c.scale(s,s);draw();c.restore()};

  function runner(beard){ // facing right, about a hundred units tall
    limb([[-6,20,2.7],[-18,28,2.2],[-27,20,1.5],[-30,16,1.7]]);                       // far arm
    limb([[-6,47,5.2],[-9,60,4.6],[-13,70,3],[-24,79,3.1],[-34,85,1.5],[-37,86,1.6]]);limb([[-37,86,1.7],[-35,92,1.5],[-32,96,1]]); // leg behind
    limb([[-1,14,2.4],[-1,20,6],[-3,28,6.3],[-5,37,4.6],[-6,45,5.6]]);                 // trunk
    limb([[-5,47,5.4],[6,51,4.7],[16,55,3],[19,65,3.1],[20,75,1.5]]);limb([[20,76,1.7],[24,79,1.4],[28,79,.9]]); // leg in front
    shape([[-12,41],[1,40.5],[4,46],[2,52],[-6,51],[-11,51]],WHITE);line([[-9,42],[-7,50]],.4,SLIP);line([[-3,42],[-1,50]],.4,SLIP);
    limb([[3,20,2.8],[13,28,2.3],[21,21,1.5],[25,15,1.7]]);                            // near arm
    disc(2,8,5.6);shape([[6,4],[9.4,8.6],[6.6,10],[7,13],[2,14]]);disc(-3.4,9,3);if(beard)shape([[2,11],[7.4,10.4],[8,16],[4,17.5]]);
    line([[-2.6,4.6],[2,3.4],[6,4.6]],.8,RED);disc(4.6,7.5,.75,CLAY);disc(4.7,7.5,.32);
    line([[-4,22],[-1,25],[4,23]]);line([[-1,26],[-3,37]],.45);line([[-5,31],[1,32]],.4);line([[-5,34.5],[0,35.2]],.4);
    line([[12,52],[17,56]],.45);line([[17,60],[18,70]],.45);line([[-13,68],[-10,72]],.45);line([[-16,75],[-26,80]],.45);line([[7,23],[12,26]],.45);
  }
  function cock(){ // on a column, facing right
    limb([[-7,-7,1.6],[-3,-7,4],[2,-8,3.6],[5,-13,1.9],[6,-16,1.7]]);
    for(const [x,y] of [[-14,-14],[-15,-10],[-14,-6]])limb([[-6,-8,1.8],[-11,y-1,1.3],[x,y+3,.5]]);
    shape([[4,-17],[5,-20.5],[6,-18.4],[7.4,-20.3],[8,-17]],RED);shape([[7,-16.4],[10,-15.4],[7,-14.6]]);shape([[6.4,-14],[8.2,-11],[5.6,-12]],RED);
    line([[-1,-4],[-1,0],[2,0]],.7,SLIP);line([[2,-4],[2,0],[5,0]],.7,SLIP);line([[-5,-9],[-1,-6],[2,-8]],.45);disc(6.3,-16.2,.5,CLAY);
  }
  function column(){shape([[-3.4,96],[-2.7,34],[2.7,34],[3.4,96]]);shape([[-5.6,31],[5.6,31],[3,35],[-3,35]]);shape([[-6.4,28],[6.4,28],[6.4,31],[-6.4,31]]);
    for(const x of [-1.4,0,1.4])line([[x,36],[x*1.2,95]],.35);at(0,28,.92,cock)}
  function athena(){ // striding left
    line([[47,6],[-47,19]],1.1,SLIP);shape([[-46,16.6],[-55,20.2],[-46,21.2]]);
    limb([[8,23,2.7],[17,21,2.1],[17,12,1.5],[15,9.5,1.9]],WHITE);                    // arm with the spear
    shape([[-6,20],[8,20],[9,30],[7,42],[13,58],[24,88],[23,91],[12,90],[2,91],[-10,90],[-22,91],[-23,88],[-13,62],[-6,42],[-8,30]]);
    shape([[7,24],[15,40],[21,58],[16,57],[13,63],[9,56],[6,44]],RED);
    limb([[-17,90,2],[-20,93.6,1.7],[-27,95,1]],WHITE);limb([[18,90,2],[17,93.6,1.7],[10,95,1]],WHITE);
    // The aegis with its snakes.
    for(let i=0;i<5;i++){const y=23+i*5.4;line([[6,y],[11+i*.4,y+1],[12+i*.5,y-2],[15+i*.5,y-1.4]],1,SLIP)}
    for(let y=23;y<41;y+=2.6)for(let x=-4+(y*10%4);x<7;x+=2.9){c.strokeStyle=CLAY;c.lineWidth=.35;c.beginPath();c.arc(x,y,1.2,0,3.14);c.stroke()}
    line([[-6,42.5],[7,42.5]],1.2,RED);
    for(const [a,b] of [[-4,-17],[-1,-9],[2,-1],[4,7],[6,15]])line([[a,46],[(a+b)/2-.6,68],[b,88]],.45);
    line([[-22,87],[23,87]],.5);line([[-22,84.6],[22,84.6]],.4);for(let x=-20;x<22;x+=3.4)disc(x,85.8,.55,WHITE);
    // Head, helmet and tall crest.
    limb([[1,20,2.6],[0,14,2.6]],WHITE);disc(-1.6,11,4.4,WHITE);shape([[-5,8.4],[-8.2,12],[-5.6,13],[-5.4,15.4],[-1,15.6]],WHITE);disc(-3.8,10.6,.6);line([[-5.6,13.7],[-3.8,13.6]],.35,SLIP);
    shape([[-6.6,8.2],[-5,3.6],[0,1.8],[5,4],[6.4,10],[6,17],[3.6,16],[2,11],[-1,8.8]]);line([[-5.8,7.4],[0,7.2],[4.4,11]],.5);
    limb([[-9,1.6,1],[-4,-4,2.4],[4,-4.4,2.8],[10,2,2.6],[12,12,1.9],[12.6,20,.8]]);line([[-7,1.4],[-3,-1.8],[3.6,-1.8],[8,3],[9.8,12]],.7,WHITE);
    // The shield covers the arm that holds it.
    disc(-19,36,16.5);c.strokeStyle=RED;c.lineWidth=2;c.beginPath();c.arc(-19,36,14.8,0,7);c.stroke();
    for(let i=0;i<20;i++)disc(-19+14.8*Math.cos(i*.31416),36+14.8*Math.sin(i*.31416),.55,WHITE);
    shape(Array.from({length:16},(_,i)=>{const r=i%2?3.2:10.6,a=i*Math.PI/8;return[-19+r*Math.sin(a),36-r*Math.cos(a)]}),WHITE);disc(-19,36,1.5);
  }

  const v=y=>H*(1-y);
  c.fillStyle=SLIP;c.fillRect(0,0,W,H);
  // Rays above the foot.
  c.fillStyle=CLAY;c.fillRect(0,v(.215),W,v(.075)-v(.215));
  for(let i=0;i<24;i++)shape([[i*W/24+6,v(.075)],[(i+.5)*W/24,v(.205)],[(i+1)*W/24-6,v(.075)]]);
  c.fillStyle=RED;c.fillRect(0,v(.245),W,5);c.fillRect(0,v(.262),W,5);
  // Two panels; the ground under the handles stays black. The contest lies across the seam.
  const top=v(.715),low=v(.33),half=345;
  for(const x of [0,W/2,W]){
    c.fillStyle=CLAY;c.fillRect(x-half,top,2*half,low-top);
    for(let i=0;i<30;i++){const t=x-half+(i+.5)*half/15;c.fillStyle=CLAY;c.fillRect(t-8,v(.775),16,top-v(.775)-7);c.fillStyle=i%2?SLIP:RED;c.beginPath();c.rect(t-5,v(.775),10,30);c.arc(t,v(.775)+30,5,0,7);c.fill()}
    c.fillStyle=SLIP;c.fillRect(x-half,low-9,2*half,3);
  }
  const s=(low-top)/112;
  for(const x of [0,W])for(const [i,dx] of [-62,2,66].entries())at(x+dx*s,top+10*s,s*.99,()=>runner(i!==1));
  at(W/2,top+12.5*s,s*.985,()=>{for(const x of [-66,66])at(x,0,1,column);athena();
    c.fillStyle=SLIP;c.font='bold 5.6px Arial, Helvetica, sans-serif';c.textAlign='center';[...'ΤΟΝΑΘΕΝΕΘΕΝΑΘΛΟΝ'].forEach((t,i)=>c.fillText(t,-57,36+i*3.95))});
}

let shared=null;
/** One texture for every prize jar in the city; null where there is no canvas. */
export function prizeJarTexture(){
  if(shared)return shared;
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const c=canvas.getContext('2d');if(!c)return null;
  paintPrizeJar(c);
  shared=new CanvasTexture(canvas);shared.colorSpace=SRGBColorSpace;shared.wrapS=RepeatWrapping;shared.anisotropy=8;
  return shared;
}
