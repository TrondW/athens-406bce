// Dry-laid marble walls. The stones of a finished Classical wall touch, face to face
// over a few centimetres all round (anathyrosis), so all that shows of a joint is a
// line as thin as a hair where the two arrises are eased. A gap in the model would be
// narrower than a pixel from eight metres on and fall apart into dashes. Here every
// stone is one flat face that meets its neighbours, and the marble shader draws the
// joint over the width of a pixel (AF_STONES in gl-finish-shader.js), so that it grows
// fainter with distance and is gone when it is too fine to see.
//
// Attribute `stones`: place on the stone (x, y) and its breadth and height (z, w), in
// metres. A negative breadth marks a face left rough inside its drafted margin. Zero is
// marble without joints. `uv` holds two numbers of each stone's own: the shader takes
// another piece of the photographed marble for it, so that no vein crosses a joint.
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {MeshBuilder,boxC,hash3} from './geom.js';

const near=.006;

export class Ashlar{
  constructor(){this.list=[];this.other=new MeshBuilder();}
  /** A stone from min to max whose face looks along `axis` (0 x, 1 y, 2 z) to `side` (1 or -1).
   *  flat: only its face, where the sides never show. seed, other: a stone drawn in two parts
   *  has the same numbers in both; below, above: how far it goes on past this part of it. */
  block(axis,side,min,max,{rough=false,flat=false,below=0,above=0,
    seed=hash3(...min.map((a,i)=>Math.round((a+max[i])*25))),other=hash3(...max.map((a,i)=>Math.round((a+min[i])*13+7)))}={}){
    const u=axis===0?2:0,v=axis===1?2:1;
    this.list.push({axis,side,u,v,face:side>0?max[axis]:min[axis],back:side>0?min[axis]:max[axis],
      lo:[min[u],min[v]],hi:[max[u],max[v]],rough,flat,below,above,seed,other});
  }
  /** The same by its middle and size. */
  blockC(axis,side,cx,cy,cz,sx,sy,sz,o){
    this.block(axis,side,[cx-sx/2,cy-sy/2,cz-sz/2],[cx+sx/2,cy+sy/2,cz+sz/2],o);
  }
  /** One face of a wall that stands across `axis`, from `from` to `to` along it, its courses lying
   *  between the heights `lines`. An opening {a, b, sill, head} is spanned by a lintel in one piece
   *  that bears on the wall to both sides. Gives the stones laid, [a, b, y0, y1, course]. */
  wall(axis,side,face,from,to,lines,{openings=[],length=1.24,bear=.34,rough=false}={}){
    const at=(s,y,d)=>axis===0?[face-d,y,s]:[s,y,face-d];
    const lay=(a,b,y0,y1,o)=>this.block(axis,side,at(a,y0,side>0?.02:0),at(b,y1,side>0?0:-.02),{rough,flat:true,...o});
    const laid=[],e=1e-3,n=Math.max(1,Math.round((to-from)/length)),l=(to-from)/n;
    const spans=openings.map(o=>{
      const low=lines.find(y=>y>=o.head-e)??lines.at(-1),high=lines.find(y=>y>=low+Math.max(.3,(o.b-o.a)/5))??lines.at(-1);
      const mark={seed:hash3(o.a*9,o.head*9,1),other:hash3(o.b*7,o.head*7,2)},{a,b}={a:Math.max(from,o.a-bear),b:Math.min(to,o.b+bear)};
      if(low>o.head+e)lay(o.a,o.b,o.head,low,{...mark,above:1});
      if(high>low+e)lay(a,b,low,high,{...mark,below:low>o.head+e?1:0});
      return {...o,low,high,wide:[a,b]};
    });
    for(let row=0;row<lines.length-1;row++){
      const y0=lines[row],y1=lines[row+1],cuts=[];
      for(const o of spans){
        if(o.head>y0+e&&o.sill<y1-e){
          cuts.push([o.a,o.b]);
          if(o.sill>y0+e)lay(o.a,o.b,y0,o.sill);
        }else if(y0>=o.low-e&&y1<=o.high+e)cuts.push(o.wide);
      }
      cuts.sort((p,q)=>p[0]-q[0]);
      let start=from;
      for(const [a,b] of [...cuts,[to,to]]){
        if(a-start>.02){
          // Joints of the common bond, but no chip of a stone beside an opening.
          const joints=[start];
          for(let k=0;k<=n;k++){const s=from+(k+(row%2)/2)*l;if(s>start+.32&&s<a-.32)joints.push(s);}
          joints.push(a);
          for(let i=1;i<joints.length;i++){lay(joints[i-1],joints[i],y0,y1);laid.push([joints[i-1],joints[i],y0,y1,row]);}
        }
        start=Math.max(start,b);
      }
    }
    return laid;
  }
  /** What fills a wall between its two faces. The sun must meet stone well behind the face it lights:
   *  a face on its own lets a line of light through along every corner. */
  core(x,y,z,w,h,d){this.plain(m=>boxC(m,x,y,z,w,h,d,0));}
  /** Take over the stones of another. */
  join(more){this.list.push(...more.list);this.other.merge(more.other);return this;}
  /** Any other marble. draw(builder) */
  plain(draw){draw(this.other);}
  /** For a marble with vertexColors. vary: how far the stones differ in tone; more for limestone than for marble. */
  geometry(vary=.08){
    const P=[],N=[],C=[],S=[],U=[],I=[];
    const quad=(points,normal,places,size,stone)=>{
      const from=P.length/3,a=.99-vary/2+vary*stone.seed;
      points.forEach((p,i)=>{
        P.push(...p);N.push(...normal);C.push(a**.94,a,a**1.09);
        S.push(...places[i],...size);U.push(stone.seed,stone.other);
      });
      const [p,q,,r]=points,e=q.map((x,i)=>x-p[i]),f=r.map((x,i)=>x-p[i]);
      const turn=(e[1]*f[2]-e[2]*f[1])*normal[0]+(e[2]*f[0]-e[0]*f[2])*normal[1]+(e[0]*f[1]-e[1]*f[0])*normal[2];
      const o=turn>0?[0,1,2,0,2,3]:[0,2,1,0,3,2];
      I.push(...o.map(i=>from+i));
    };
    // Stones of one face, to see where a wall ends and its side shows.
    const walls=new Map();
    for(const s of this.list){
      const key=[s.axis,s.side,Math.round(s.face*250)].join();
      if(!walls.has(key))walls.set(key,[]);
      walls.get(key).push(s);
    }
    for(const wall of walls.values())for(const s of wall){
      const {axis,side,u,v,lo,hi,face,back,below,above}=s,w=hi[0]-lo[0],h=hi[1]-lo[1];
      const at=(d,a,b)=>{const p=[0,0,0];p[axis]=d;p[u]=a;p[v]=b;return p;};
      const out=[0,0,0];out[axis]=side;
      quad([at(face,lo[0],lo[1]),at(face,hi[0],lo[1]),at(face,hi[0],hi[1]),at(face,lo[0],hi[1])],out,
        [[0,below],[w,below],[w,below+h],[0,below+h]],[s.rough?-w:w,below+h+above],s);
      if(s.flat)continue;
      for(const k of [0,1])for(const end of [0,1]){
        // The side is hidden where other stones of the same face lie against it.
        const m=1-k,edge=end?hi[k]:lo[k],length=hi[m]-lo[m];
        let covered=0;
        for(const t of wall)if(t!==s&&Math.abs((end?t.lo[k]:t.hi[k])-edge)<near)
          covered+=Math.max(0,Math.min(t.hi[m],hi[m])-Math.max(t.lo[m],lo[m]));
        if(covered>length*.97)continue;
        const n=[0,0,0];n[k?v:u]=end?1:-1;
        const a=(d,c)=>k?at(d,c,edge):at(d,edge,c),place=c=>k?[c,.5]:[.5,c];
        quad([a(face,lo[m]),a(back,lo[m]),a(back,hi[m]),a(face,hi[m])],n,
          [place(0),place(0),place(length),place(length)],k?[length,1]:[1,length],s);
      }
    }
    const more=this.other,from=P.length/3;
    if(more.count){
      for(const [list,part] of [[P,more.P],[N,more.N]])for(const x of part.array)list.push(x);
      for(let i=0;i<more.count;i++){C.push(1,1,1);S.push(0,0,0,0);U.push(0,0);}
      for(const i of more.I.array)I.push(from+i);
    }
    const g=new BufferGeometry();
    for(const [name,list,size] of [['position',P,3],['normal',N,3],['uv',U,2],['color',C,3],['stones',S,4]])
      g.setAttribute(name,new Float32BufferAttribute(list,size));
    g.setIndex(I);
    return g;
  }
}
