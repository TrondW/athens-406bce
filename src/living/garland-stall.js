// A summer myrtle seller. Trade attested in Thesmophoriazusae 446–458.
// The table, plants and their arrangement are reconstructed. All pieces
// share the existing Agora draw. The cloth and tips alone move in the wind.
import * as T from 'three/webgpu';
import {mix,positionGeometry,texture,uv,vec2,vec3} from 'three/tsl';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mulberry32} from '../core/rng.js';
import {getPbrSet} from '../materials/pbr_textures.js';
import {surfaceRelief} from '../materials/relief.js';
import {fillet} from './fillet.js';
import {sheetTier} from './surface-tier.js';

const {PI,sin,cos}=Math,tau=2*PI;
const v=(x,y,z)=>new T.Vector3(x,y,z);
const up=v(0,1,0),east=v(1,0,0),front=v(0,0,1);
const greens=[0x556522,0x65792c,0x42541e,0x80923e,0x738335];
const reed=[0x996539,0xc39052,0xa4723c,0xb78246,0xc49861];
export const garlandTable={x:-357.74,z:-473.26,w:1.43,d:.62,h:.816};
const posts=[[-358.50,-473.70,2.67],[-356.84,-473.69,2.78]];

// Reuse the market trestle's scanned wood, with V running along the grain.
// The overlaid pigment still carries the dye, occlusion and worn corners.
export function garlandGrain(material){
  material.userData.garlandGrain=true;
  if(typeof window==='undefined'||typeof Image==='undefined')return;
  const {map}=getPbrSet('rough_wood');
  const p=positionGeometry,axis=uv().x.negate();
  const pole=vec2(p.x.sub(p.z),p.y),board=vec2(p.z.add(p.y),p.x),rail=vec2(p.x.add(p.y),p.z);
  const tc=axis.lessThan(1.5).select(pole,axis.lessThan(2.5).select(board,rail));
  const wood=axis.greaterThan(.5).select(1,0);
  const color=texture(map,tc.mul(.68)).rgb.mul(vec3(6.5,7.7,9.8)).clamp(.16,1.86);
  material.colorNode=mix(vec3(1),color,wood.mul(.74));
  material.normalNode=surfaceRelief(color.g.mul(wood),.00108,.23);
}

// The two tiered displays use the same leaf, blossom and tying patterns
// as the foreground stand with fewer subdivisions for the finer details.
function floralWork(top,seed,compact=false){
  const rng=mulberry32(seed),choose=a=>a[Math.floor(rng()*a.length)];
  const positions=[],colors=[],wind=[],indices=[],ranges={},sheets=[];
  const tint=new T.Color(),tmp=v(0,0,0);
  // Negative U identifies the direction of timber grain in the near
  // stall. V remains exclusively the bend weight, including on fillets.
  function point(p,col,intensity=1,breeze=0,grain=0){
    const i=positions.length/3;
    positions.push(p.x,p.y,p.z);
    tint.set(col).multiplyScalar(intensity);
    colors.push(tint.r,tint.g,tint.b);
    wind.push(grain,breeze);
    return i;
  }
  function patch(rows,cols,write,wrap=false){
    if(!compact&&cols<=3)sheets.push({start:indices.length,rows,cols,wrap});
    const start=positions.length/3,stride=wrap?cols:cols+1;
    for(let i=0;i<=rows;i++)for(let j=0;j<stride;j++){
      write(i/rows,j/cols,i,j);
      if(i===rows||j===cols)continue;
      const a=start+i*stride+j,b=start+i*stride+(j+1)%stride;
      indices.push(a,b,a+stride,b,b+stride,a+stride);
    }
  }
  function part(name,run){
    const first=indices.length;
    run();
    ranges[name]=[first,indices.length-first];
  }
  function append(g,col,grain=0){
    const start=positions.length/3;
    const {position,uv,color}=g.attributes,c=new T.Color();
    for(let i=0;i<position.count;i++){
      tmp.fromBufferAttribute(position,i);
      if(color)point(tmp,c.fromBufferAttribute(color,i),1,uv.getY(i));
      else point(tmp,col,1+.06*sin(5*tmp.x+17*tmp.z+27*tmp.y),0,grain);
    }
    if(g.index)for(const i of g.index.array)indices.push(start+i);
    else for(let i=0;i<position.count;i++)indices.push(start+i);
  }
  const pipe=(path,r,n,col,closed=false,sides=5)=>append(new T.TubeGeometry(
    new T.CatmullRomCurve3(path,closed),n,r,sides,closed),col);
  const wood=(w,h,d,x,y,z,c)=>append(new RoundedBoxGeometry(w,h,d,1,.003).translate(x,y,z),
    c,h>Math.max(w,d)?-1:w>d?-2:-3);

  // Hollow reeds alternate over and under the stakes. The continuous
  // rim binds the upper ends and a dark liner holds the cut stems.
  function hamper(cx,y,cz){
    const at=(angle,t,r=0)=>v(cx+sin(angle)*(.132+.074*t+r),y+.006+.175*t,cz+cos(angle)*(.132+.074*t+r));
    append(new T.CylinderGeometry(.191,.125,.146,32).translate(cx,y+.073,cz),0x523720);
    const n=24;
    for(let i=0;i<n;i++){
      const a=i*tau/n;
      pipe([at(a,0),at(a,.5),at(a,1)],.005,2,choose(reed));
    }
    for(let row=0;row<13;row++){
      const col=choose(reed);
      patch(2,n*2,(u,t)=>{
        const wave=cos(PI*(n*t+row));
        point(at(t*tau,(row+.95*u+.052*sin(t*tau*3))/13,.007*wave+.002*sin(PI*u)),
          col,(.74+.27*sin(PI*u)+.09*wave)*(.78+.22*row/12));
      },true);
    }
    for(const t of [0,1]){
      const rim=Array.from({length:n},(_,k)=>at(tau*k/n,t));
      pipe(rim,t?.009:.006,n*2,0xa87333,true,7);
    }
    for(let i=0;i<n;i++){
      const a=i*tau/n;
      const wrap=Array.from({length:9},(_,k)=>at(a,.994+.061*cos(PI*k/4),.0098*sin(PI*k/4)));
      pipe(wrap,.0021,8,choose(reed),true,4);
    }
  }

  // Fold each lanceolate blade along a lighter midrib. A myrtle sprig
  // bears opposite pairs of pointed leaves about 25–50 mm long.
  function leaf(start,dir,side,len,width,dye,motion=0,grounded=false){
    const normal=dir.clone().cross(side).normalize();
    const profile=(t,u)=>{
      const p=start.clone().addScaledVector(dir,len*t)
        .addScaledVector(side,u*width*(.014+.986*sin(PI*t)**.73))
        .addScaledVector(normal,len*((.092-.057*Math.abs(u))*sin(PI*t)-.038*t*t));
      if(grounded)p.y=Math.max(top+.0006,p.y);
      return p;
    };
    patch(compact?2:4,2,(t,u)=>point(profile(t,1-2*u),dye,(u===.5?1.31:.84)*(.66+.44*t),motion*t));
  }
  function bloom(center,axis,r,col,petals,eye,motion){
    const side=axis.clone().cross(east).normalize(),other=axis.clone().cross(side),phase=rng()*tau;
    const around=a=>side.clone().multiplyScalar(cos(a)).addScaledVector(other,sin(a));
    const width=petals===5?.58:.3;
    for(let i=0;i<petals;i++){
      const a=phase+tau*(i+.14*rng())/petals;
      const radial=around(a),across=around(a+PI/2);
      const roll=.12+.42*rng(),length=r*(.81+.23*rng());
      patch(compact?2:3,compact?2:3,(t,u)=>{
        const k=1-u*2;
        const p=center.clone().addScaledVector(radial,length*(.03+t*(1-.15*k*k)))
          .addScaledVector(across,length*k*width*(.06+sin(2.67*t)))
          .addScaledVector(axis,length*(roll*t*t+.08*k*k+.041*k*sin(a)-.065*sin(PI*t)));
        point(p,col,.55+.46*t+.12*rng(),motion);
      });
    }
    const crown=center.clone().addScaledVector(axis,r*.13);
    const mid=point(crown,eye,1,motion);
    for(let i=0;i<10;i++)point(center.clone().addScaledVector(around(i*tau/10),r*.24),eye,.68+.42*rng(),motion);
    for(let i=0;i<10;i++)indices.push(mid,mid+i+1,mid+1+(i+1)%10);
    if(petals===5&&!compact){
      for(let i=0;i<9;i++){
        const a=i*2.4;
        const p=crown.clone().addScaledVector(around(a),r*.46).addScaledVector(axis,r*.36);
        const k=point(p,0xe4b452,1.1,motion);
        point(p.clone().addScaledVector(around(a+PI/2),r*.087),0xf4e0a0,.95,motion);
        indices.push(mid,k,k+1);
      }
    }
  }
  function sprig(start,end,phase,flower=false){
    const axis=end.clone().sub(start).normalize();
    const tangent=axis.clone().cross(Math.abs(axis.x)>.95?up:east).normalize();
    pipe([start,end],.00155,1,0x605024,false,4);
    for(let k=0;k<5;k++){
      const node=start.clone().lerp(end,.19+k*.19);
      const across=tangent.clone().applyAxisAngle(axis,phase+1.56*k);
      for(const sign of [-1,1]){
        const dir=axis.clone().addScaledVector(across,sign*(1.07+.52*rng())).normalize();
        leaf(node,dir,axis.clone().cross(dir).normalize(),.028+.021*rng(),.006+.0027*rng(),choose(greens),.006);
      }
      if(flower&&k===3){
        const tip=node.clone().addScaledVector(across,.018).addScaledVector(axis,.015);
        pipe([node,tip],.001,1,0x516427,false,4);
        bloom(tip,across,.014,0xfff7db,5,0xe4b03b,0);
      }
    }
  }
  function bouquet(cx,y,cz,count,red){
    hamper(cx,y,cz);
    for(let k=0;k<count;k++){
      const a=k*2.4,spread=Math.sqrt(k/count);
      const base=v(cx+.072*spread*sin(a),y+.127,cz+.072*spread*cos(a));
      const tip=v(cx+.224*spread*sin(a),y+.55-.189*spread+.09*rng(),cz+.224*spread*cos(a));
      if(k%4===0){sprig(base,tip,a,true);continue}
      const axis=tip.clone().sub(base).normalize(),across=v(cos(a),0,-sin(a));
      pipe([base,tip],.0021,1,0x576127);
      const direction=axis.clone().addScaledVector(across,k%3===0?1:-1).normalize();
      leaf(base.clone().lerp(tip,.38),direction,axis.clone().cross(direction),.089,.018,choose(greens),.006);
      const lower=axis.clone().addScaledVector(across,k%3===0?-1.5:1.5).normalize();
      leaf(base.clone().lerp(tip,.174),lower,axis.clone().cross(lower),.114,.019,choose(greens),.007);
      const pale=rng()<.27;
      bloom(tip,axis,.029+rng()*.017,pale?0xffefc3:choose(red),pale?9:5,pale?0xcf841c:0x392431,.003);
    }
  }

  // Two bent branches with overlapping ends, interleaved leaves and
  // short lashings. One unfurnished arc on the board awaits new sprigs.
  function wreath(center,side,vertical,r,unfinished=false){
    const normal=side.clone().cross(vertical);
    const radial=a=>side.clone().multiplyScalar(sin(a)).addScaledVector(vertical,cos(a));
    const at=a=>center.clone().addScaledVector(radial(a),r+.002*sin(a*3));
    for(const sign of [-1,1]){
      const path=Array.from({length:24},(_,k)=>at(sign*(k*PI/21-.12)));
      pipe(path,.0041,28,0x806238,false,6);
      const leaves=compact?17:37;
      for(let k=0;k<leaves;k++){
        if(unfinished&&sign===1&&k<15)continue;
        const a=sign*(PI*(k+.3)/leaves),node=at(a),tangent=radial(a-PI*.5*sign);
        const side=radial(a);
        for(const direction of (unfinished||compact?[-1,1]:[-1,.15,1])){
          const axis=tangent.clone().addScaledVector(side,direction*(.58+rng()*.86))
            .addScaledVector(normal,.06+.44*rng()).normalize();
          const vein=axis.clone().cross(normal).normalize().applyAxisAngle(axis,rng()-.5);
          leaf(node,axis,vein,.037+.013*rng(),.009,choose(greens),.004,unfinished);
        }
        if(k%8===3)bloom(node.clone().addScaledVector(normal,.003),normal,.014,0xfff5db,5,0xe8b852,0);
        if(k%8===6){
          // Contrasting cut flowers tucked under the leafy wrapping.
          bloom(node.clone().addScaledVector(normal,.005),normal,.026,k%16===6?0xcd4233:0xe8ac43,5,0x6e2e20,0);
        }
      }
    }
    for(const a of [0,PI])for(const u of [-.032,.032]){
      const path=Array.from({length:8},(_,i)=>at(a+u).addScaledVector(radial(a),.005*cos(i*PI/4))
        .addScaledVector(normal,.005*sin(i*PI/4)));
      pipe(path,.0019,8,0xc29559,true,4);
    }
  }

  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(wind,2));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(indices);
    if(sheets.length)sheetTier(g,sheets);
    g.computeVertexNormals();
    g.userData.ranges=ranges;
    return g;
  }
  return {rng,choose,indices,point,patch,part,append,pipe,wood,leaf,bloom,sprig,bouquet,wreath,finish};
}

export function garlandStall(floor,world){
  const {x,z,w,d,h}=garlandTable,top=floor(x,z)+h;
  const {rng,choose,indices,point,patch,part,append,pipe,wood,leaf,bloom,sprig,bouquet,wreath,finish}=floralWork(top,845);
  part('trestle',()=>{
    const fx=w*.41,fz=d*.41;
    for(const dx of [-fx,fx]){
      wood(.087,.052,d-.02,x+dx,top-.084,z,0x7a4d2a);
      for(const dz of [-fz,fz]){
        const bottom=floor(x+dx,z+dz)-.072,cap=top-.11;
        wood(.068,cap-bottom,.068,x+dx,(bottom+cap)/2,z+dz,0x714329);
        append(new T.CylinderGeometry(.008,.008,.077,10).rotateX(PI/2)
          .translate(x+dx,top-.154,z+dz),0xa57947);
      }
    }
    // Tenon the aprons into the pegged legs. Their upper edges bear
    // directly on the outer boards, level with the two cross rails.
    for(const dz of [-fz,fz])wood(2*fx,.134,.043,x,top-.125,z+dz,0x56351f);
    world.addOBB?.({cx:x,cz:z,halfW:w/2,halfD:d/2,minY:top-h-.073,maxY:top,tag:'market',blocksCamera:false});
  });
  part('boards',()=>{
    for(let i=0;i<5;i++){
      const width=w+.006*sin(i*2),depth=.2*d-.0023,bevel=.0038;
      const board=new RoundedBoxGeometry(width,.058,depth,1,bevel);
      const p=board.attributes.position;
      const cx=x+.002*cos(3*i),cz=z+(i-2)*.2*d,base=[0x91603b,0xa97748,0x98623b,0x96603a,0xa36939][i];
      // Preserve the rounded edges, replacing just the two triangles of
      // the upper face with a grained surface in the same plane.
      for(let j=0;j<p.count;j+=3){
        if([0,1,2].every(k=>p.getY(j+k)>.02899))continue;
        for(let k=j;k<j+3;k++){
          const a=p.getX(k),b=p.getY(k),e=p.getZ(k);
          const intensity=(Math.abs(a)>width/2-bevel?.59:.81)+.13*sin(e*397+b*64+a*3+i);
          indices.push(point(v(cx+a,top-.029+b,cz+e),base,intensity,0,-2));
        }
      }
      const maxX=width/2-bevel,maxZ=depth/2-bevel;
      // Long fibres run with the plank. Keep even the fine bands below
      // the grid's Nyquist limit so adjacent vertices cannot alias to checks.
      patch(21,36,(u,t)=>{
        const a=maxX*(t*2-1),b=maxZ*(1-2*u);
        const distance=Math.hypot((a-.34*cos(i*4))*.48,b-.018*sin(i));
        const grain=28*u+1.2*sin(4*t+i)+4*Math.exp(-31*distance)+.34*sin(13*t+3*u);
        const fibres=1+.14*cos(grain)+.12*sin(grain*.53)+.055*cos(grain*1.82);
        const edge=u===0||u===1?1.12:1;
        // The feet and flax reel shut out most of the sky at contact.
        // The open wreath admits more light than the solid bases.
        const dx=cx-x+a,dz=cz-z+b;
        const feet=Math.min(Math.hypot(dx+.427,dz+.023)-.127,Math.hypot(dx-.526,dz+.06)-.056,
          Math.hypot(dx-.077,dz+.186)-.039);
        const arc=Math.abs(Math.hypot(dx-.06,dz-.033)-.121);
        const wool=Math.max(.129-dz,Math.min(Math.abs(dx+.263),Math.abs(dx+.181))-.034);
        const occlusion=Math.min(.57+.43*T.MathUtils.smoothstep(feet,-.019,.057),
          .8+.2*T.MathUtils.smoothstep(arc,.003,.049),.64+.36*T.MathUtils.smoothstep(wool,-.014,.026));
        point(v(cx+a,top,cz+b),base,fibres*edge*(1-.52*Math.exp(-distance*64))*occlusion,0,-2);
      });
      for(const sign of [-1,1])append(new T.CylinderGeometry(.005,.005,.006,7)
        .translate(x+sign*w*.41,top-.0025,cz),0x693e24);
    }
  });
  part('basket',()=>bouquet(x-.427,top,z-.023,42,[0xb02f32,0xe74722,0xc53642,0x935999]));
  part('work',()=>{
    wreath(v(x+.06,top+.007,z+.033),east,front.clone().negate(),.121,true);
    // A spool of flax binding. The working strand runs off the winding
    // towards the bare segment of the wreath.
    const spool=v(x+.077,top,z-.186);
    append(new T.CylinderGeometry(.019,.019,.102,12).translate(spool.x,top+.051,spool.z),0x9e683d);
    for(const h of [.005,.099])append(new T.CylinderGeometry(.039,.039,.01,18)
      .translate(spool.x,top+h,spool.z),0x80512d);
    const yarn=Array.from({length:185},(_,i)=>{
      const a=i*tau/12;
      return spool.clone().add(v(.031*cos(a),.013+i*.00043,.031*sin(a)));
    });
    append(new T.CylinderGeometry(.03,.03,.079,18).translate(spool.x,top+.052,spool.z),0xc99f68);
    pipe(yarn,.003,184,0xd8b681,false,4);
    // Cut ends and trimmings are left on the work surface.
    for(let i=0;i<20;i++){
      const a=i*2.41;
      const root=v(x+.073+.241*cos(a),top+.0012,z+.218*sin(a));
      leaf(root,v(cos(a),0,sin(a)),v(sin(a),0,-cos(a)),.025+.021*rng(),.006,choose(greens),0,true);
    }
    const start=v(x+.128,top+.004,z-.058);
    pipe([start,v(x+.228,top+.004,z-.134),v(x+.247,top+.005,z-.209),
      v(x+.181,top+.004,z-.222),v(x+.108,top+.013,z-.186)],.0026,23,0xd0a261);
  });
  // Dyed wool lengths hang over the near edge. Sample the transition
  // round the board explicitly, then let gravity pull down the fringe.
  part('wool',()=>{
    const edge=top-.004;
    for(const [cx,length,shade] of [[x-.263,.31,0x8c2925],[x-.181,.23,0x34526c]]){
      const drape=(i,t)=>{
        const drop=Math.max(0,(i-12)/16),wave=sin(9*t+6*drop);
        const dx=(t-.5)*.068+drop*.021*sin(drop*6.3);
        const y=i<=8?top+.0027:i<12?edge+.0067*cos((i-8)*PI/8):edge-length*drop;
        const dz=i<=8?.129+i*.022:i<12?.305+.009*sin((i-8)*PI/8):.314;
        return v(cx+dx,y+(i<=8?.0016*wave:0),z+dz+drop*(.019*sin(drop*4)+.009*wave));
      };
      patch(28,8,(_,t,i,j)=>{
        const band=(i===25||i===26||j===1||j===7);
        point(drape(i,t),band?0xe1b46a:shade,.94+.12*sin(t*11+i*.3));
      });
      for(let j=0;j<11;j++){
        const q=drape(28,j/10);
        pipe([q,q.clone().add(v(.004*cos(j),-.025-.017*rng(),.004*sin(j)))],.0019,1,shade,false,4);
      }
    }
  });
  part('vessel',()=>{
    const cx=x+.526,cz=z-.06;
    const turns=[[.045,0],[.058,.003],[.057,.017],[.044,.022],[.041,.034],[.064,.071],
      [.089,.12],[.103,.157],[.109,.191],[.111,.207],[.11,.232],[.108,.242],
      [.101,.254],[.088,.267],[.067,.277],[.047,.286],[.041,.308],[.039,.333],
      [.042,.341],[.049,.345],[.05,.357],[.048,.362],[.035,.362],[.032,.35],[.033,.286],[.001,.275]];
    // The dark slip was turned on the wheel. Put two samples about a
    // millimetre apart at each painted edge, instead of fading a whole band
    // from black to orange between the sparse profile rings.
    const profile=[];
    for(let i=0;i<turns.length;i++){
      const [r,y]=turns[i];
      const pigment=i<4||i===6||i===8||i===11||i===14||i>16?0x251c18:i===9||i===10?0xb96330:0xaa532b;
      if(i&&profile.at(-1)[2]!==pigment){
        const [pr,py,previous]=profile.at(-1);
        for(const t of [.473,.527])profile.push([pr+(r-pr)*t,py+(y-py)*t,t<.5?previous:pigment]);
      }
      profile.push([r,y,pigment]);
    }
    patch(profile.length-1,48,(_,t,i)=>{
      const [r,y,pigment]=profile[i],a=t*tau;
      const radial=r+.0007*sin(a*3+6*y)+.00035*cos(5*a-8*y);
      const rise=y>.017&&y<.358?.0008*sin(2*a+36*y):0;
      const tone=i>=profile.length-3?.4:.941+.042*sin(63*y+a*3)+.093*cos(295*y+.08*sin(7*a));
      point(v(cx+sin(a)*radial,top+y+rise,cz+cos(a)*radial),pigment,tone);
    },true);
    for(const sign of [-1,1])pipe([[.035,.326],[.098,.339],[.142,.308],[.135,.264],[.099,.242]]
      .map(([a,b])=>v(cx+sign*a,top+b,cz)),.009,15,0x33221c,false,7);
    for(let i=0;i<17;i++){
      const a=i*2.4,r=.05+.095*rng();
      const p=v(cx+cos(a)*r,top+.56+.133*rng(),cz+sin(a)*r);
      const base=v(cx+.008*cos(a),top+.282,cz+.008*sin(a));
      const neck=v(cx+.012*cos(a),top+.363,cz+.012*sin(a));
      pipe([base,neck],.0016,1,0x63502a,false,4);
      sprig(neck,p,a,i%2===0);
    }
  });
  part('posts',()=>{
    for(const [cx,cz,height] of posts){
      const y=floor(cx,cz);
      // A shaved pole has raised grain and a dark foot at the road.
      patch(16,26,(u,t)=>{
        const a=t*tau,along=(height+.26)*u-.17;
        const r=.062-.017*u+.0011*cos(7*a+along*.48)+.00086*sin(13*a-.33*along);
        const grain=.9+.19*cos(9*a+along*.51)+.14*sin(17*a+u)+.09*cos(a*4+u);
        point(v(cx+r*sin(a),y+along,cz+r*cos(a)),0x93633b,grain*(.5+.5*T.MathUtils.smoothstep(along,.03,.37)),0,-1);
      },true);
      append(new T.CylinderGeometry(.045,.045,.008,18).translate(cx,y+height+.086,cz),0x855835,-1);
      for(const offset of [.16,height-.025]){
        const radius=offset<1?.063:.048;
        const loop=Array.from({length:61},(_,i)=>v(cx+radius*cos(i*tau/12),y+offset+.00095*i,cz+radius*sin(i*tau/12)));
        pipe(loop,.0058,60,0xbe9258);
      }
      world.addCylinder({cx,cz,radius:.09,minY:y,maxY:y+height,tag:'rehearsal:post'});
    }
  });
  const [left,right]=posts.map(([cx,cz,height])=>v(cx,floor(cx,cz)+height,cz+.044));
  const cord=t=>left.clone().lerp(right,t).addScaledVector(up,-1.21*t*(1-t));
  part('overhead',()=>{
    pipe(Array.from({length:25},(_,i)=>cord(i/24)),.008,36,0x8a663e);
    for(let i=0;i<39;i++){
      const t=i/40;
      const foot=cord(t);
      sprig(foot,cord(t+.022).add(v(.064,sin(i*1.32)*.12-.035,cos(i*.78)*.089)),i*1.14,i%4===0);
    }
    for(let i=0;i<23;i++){
      const t=(i+.6)/23;
      const a=cord(t);
      const tip=a.clone().add(v(.065*cos(i*2.4),-.107-.056*rng(),.085*sin(i*2.4)));
      sprig(a,tip,i*1.63,i%4===2);
      if(i%3===0)bloom(tip,front,.034,0xca3828,5,0x712a21,0);
    }
    for(const [t,len,r,dye] of [[.169,.287,.146,0xaa4035],[.463,.3,.161,0xd9a855],[.795,.41,.145,0x78322c]]){
      const p=cord(t),knot=p.clone().add(v(.006,-len,.036));
      pipe([p,knot],.003,4,0xc69a61);
      wreath(knot.clone().addScaledVector(up,-r),east,up,r);
      append(fillet(knot.clone().addScaledVector(up,-2*r),east,.29+rng()*.17,dye));
    }
  });
  const other=[-359.72,-471.69];
  part('floor',()=>{
    const [a,b]=other,y=floor(a,b);
    bouquet(a,y-.003,b,25,[0xb44e26,0x8f4797,0x763853]);
    world.addCylinder({cx:a,cz:b,radius:.208,minY:y-.02,maxY:y+.59,tag:'market',blocksCamera:false});
  });
  return finish();
}


// Three tiers behind the shopfront. Vessel positions are measured at
// the foot. Each bunch starts below its own rim, within the opening.
export const flowerVessels=[
  { x: -1.32, y: 0.55, z: 0.72, kind: 'painted', sc: 0.96, bloom: 'lav' },
  { x: -0.68, y: 0.55, z: 0.74, kind: 'basket',  sc: 0.98, bloom: 'rose' },
  { x:  0.04, y: 0.55, z: 0.70, kind: 'bowl',    sc: 1.12, bloom: 'lav' },
  { x:  0.76, y: 0.55, z: 0.74, kind: 'basket',  sc: 0.92, bloom: 'saf' },
  { x:  1.34, y: 0.55, z: 0.70, kind: 'bowl',    sc: 1.00, bloom: 'rose' },
  { x: -1.24, y: 0.91, z: 0.12, kind: 'bowl',    sc: 1.08, bloom: 'rose' },
  { x: -0.46, y: 0.91, z: 0.08, kind: 'painted', sc: 0.88, bloom: 'lav' },
  { x:  0.32, y: 0.91, z: 0.12, kind: 'basket',  sc: 1.02, bloom: 'lav' },
  { x:  1.12, y: 0.91, z: 0.10, kind: 'painted', sc: 0.94, bloom: 'saf' },
  { x: -1.16, y: 1.23, z: -0.48, kind: 'painted', sc: 0.98, bloom: 'lav' },
  { x: -0.32, y: 1.23, z: -0.52, kind: 'bowl',    sc: 1.12, bloom: 'rose' },
  { x:  0.52, y: 1.23, z: -0.48, kind: 'painted', sc: 0.94, bloom: 'lav' },
  { x:  1.24, y: 1.23, z: -0.50, kind: 'bowl',    sc: 1.02, bloom: 'saf' },
];

export const flowerRims={painted:.58,basket:.26,bowl:.22};

// Shared, instanced sprays for the larger kraters by the colonnades.
// Soil fills the 34 cm radius opening just inside the turned rim.
export function agoraUrnSprays(){
  const {rng,choose,part,pipe,append,leaf,bloom,finish}=floralWork(0,406412,true);
  const roses=[0xac5548,0xcd776b,0xbd5957,0xe6ad93];
  part('soil',()=>append(new T.CircleGeometry(.354,24).rotateX(-PI/2).translate(0,.902,0),0x443324));
  for(let i=0;i<20;i++)part('shoot-'+i,()=>{
    const a=2.4*i,spread=Math.sqrt(i/20);
    const radial=v(sin(a),0,cos(a)),across=v(cos(a),0,-sin(a));
    const base=v(0,.875,0).addScaledVector(radial,.245*spread);
    const tip=v(0,1.56+.115*rng()-.31*spread,0).addScaledVector(radial,.43*spread);
    const axis=tip.clone().sub(base).normalize();
    pipe([base,tip],.005,1,0x655a30,false,4);
    for(let k=0;k<4;k++){
      const joint=base.clone().lerp(tip,.21+k*.22);
      const side=across.clone().applyAxisAngle(axis,k*1.49);
      for(const sign of [-1,1]){
        const branch=side.clone().multiplyScalar(sign).addScaledVector(axis,.22+k*.19).normalize();
        leaf(joint,branch,axis.clone().cross(branch).normalize(),
          .102+.053*rng(),.021+.009*rng(),choose(greens));
      }
    }
    if(i%2===0)bloom(tip,axis,.048+.016*rng(),i%6===0?0xffefd9:choose(roses),5,0xe1a44c,0);
    else leaf(tip,axis,across,.085,.019,choose(greens));
  });
  return finish();
}

export function flowerDisplay(index){
  const {rng,choose,pipe,part,wreath,bloom,leaf,finish}=floralWork(0,47022+index,true);
  const palettes={
    lav:[0x89648c,0x8c709c,0xa590b7],rose:[0xc35350,0xbd373e,0xd78873],saf:[0xdf913e,0xe1b242,0xc57129],
  };
  for(const [i,{x,y,z,kind,sc,bloom:shade}] of flowerVessels.entries()){
    const rim=y+flowerRims[kind]*sc,neck=kind==='painted';
    const n=neck?6:10;
    part('vessel-'+i,()=>{
      for(let j=0;j<n;j++){
        const a=j*2.4+i*4.03,r=Math.sqrt(j/n),spread=(neck ? .133 : .185)*sc*r;
        const side=v(cos(a),0,-sin(a)),out=v(sin(a),0,cos(a));
        const base=v(x,rim-.04,z).addScaledVector(out,r*sc*(neck ? .028 : .11));
        const tip=v(x,rim+(.17+.08*rng()-.043*r+(neck ? .057 : 0))*sc,z).addScaledVector(out,spread);
        pipe([base,tip],.0025,1,0x536132,false,4);
        const axis=tip.clone().sub(base).normalize();
        for(const sign of [-1,1]){
          const origin=base.clone().lerp(tip,sign>0 ? .44 : .61);
          for(const rise of [.39,1.44]){
            const blade=axis.clone().multiplyScalar(rise).addScaledVector(side,sign).normalize();
            leaf(origin,blade,blade.clone().cross(axis).normalize(),.059+.044*rng(),.014,choose(greens));
          }
        }
        const pale=j%4===1;
        bloom(tip,axis,.027+.015*rng(),pale?0xfff4cf:choose(palettes[shade]),5,pale?0xd79f3a:0x6a3222,0);
      }
    });
  }
  // Each cord starts inside the front rail and meets the bound branch.
  part('eaves',()=>{
    for(const [x,len,r] of [[-1.33,.161,.164],[-.61,.27,.189],[.23,.21,.146],[1.555,.13,.142]]){
      const knot=v(x,2.55-len,1.252);
      pipe([v(x,2.60,1.232),v(x,2.55,1.252),knot],.0037,4,0xc19045);
      wreath(knot.clone().addScaledVector(up,-r),east,up,r);
    }
  });
  return finish();
}
