// Vitex agnus-castus on the summer banks. Measurements and limits in
// docs/coordination/SUMMER-SHRUBS.md. All shape variation is local to
// the plant, independent of the distribution and orientation of roots.
import {BufferGeometry,DataTexture,Float32BufferAttribute,LinearFilter,
  LinearMipmapLinearFilter,Vector3} from 'three/webgpu';
import {linear,species} from '../plants/species.js';
import {RNG} from '../core/rng.js';

const tau=2*Math.PI;
const radial=a=>new Vector3(Math.cos(a),0,Math.sin(a));
const tone=(colour,gain)=>colour.map(c=>c*gain);
const pith=[.75,.75]; // Opaque neutral tile for wood and petioles.

// A linear modulation map. Keep RGB right through transparent edges so
// trilinear samples don't leave a dark outline. No browser canvas or fetch.
function vitexMap(){
  const rng=new RNG('Vitex/veins'),n=256,data=new Uint8ClampedArray(n*n*4);
  const put=(x,y,r,g,b,a=255)=>data.set([r,g,b,a],4*(y*n+x));
  data.fill(255);
  for(let y=0;y<n;y++)for(let x=0;x<128;x++){
    const t=(y-6)/243,u=(x-63.5)/56;
    // A shoot opens from a point. Let the silhouette, veins and curved
    // midrib taper together across the entire blade, including the bend.
    // The unused corners beside the base are opaque padding for distant
    // mip levels. The actual leaf triangles only use |u| <= t.
    const width=Math.max(.341*Math.max(0,Math.sin(t*Math.PI))**.9,1-2.7*t);
    const d=Math.abs(u-.115*t*t+.031*Math.sin(t*6)),vein=t*10.2-2.1*d+.8*d*d;
    const ribs=Math.exp(-((Math.sin(Math.PI*vein)*5)**2))*(1-d);
    const mid=Math.exp(-((d*41)**2));
    const light=191+9*Math.sin(t*14+u)+45*u+25*ribs+48*mid-120*d*d+rng.range(-13,13);
    put(x,y,light+14*mid,light+8*mid,light, t<=1&&d<Math.max(.023,width)?255:51);
  }
  // A short lateral flower spray. Each little corolla has a pale lower
  // lip, violet throat, uneven lobes and pinpricks of pollen. The pale
  // centre at the foot meets the actual three-sided flower stalk.
  for(let y=0;y<132;y++)for(let x=128;x<n;x++){
    const u=(x-191.5)/56,t=(y-6)/115;
    const axis=t<.77&&Math.abs(u)<.29+.74*t;
    put(x,y,axis?100:174,axis?104:182,axis?104:189,axis?255:0);
  }
  function dab(x,y,w,h,a,r,g,b){
    const c=Math.cos(a),s=Math.sin(a),d=Math.max(w,h);
    for(let j=Math.max(0,Math.floor(y-d));j<y+d;j++)
      for(let i=Math.max(128,Math.floor(x-d));i<Math.min(n,x+d);i++){
        const dx=i-x,dy=j-y,k=((dx*c+dy*s)/w)**2+((dy*c-dx*s)/h)**2;
        if(k>1)continue;
        const l=1-.22*k+.1*dy/d;
        put(i,j,r*l,g*l,b*l);
      }
  }
  for(const [x,y,r] of [[190,23,9],[176,40,13],[213,46,12],[191,61,17],[156,65,15],
    [226,73,16],[169,92,13],[211,99,12],[192,105,9],[171,66,9],[207,69,14],[187,85,17]]){
    const angle=rng.range(-.72,.72),light=rng.range(.78,1.12);
    for(let i=0;i<5;i++){
      const a=angle+i*tau/5-Math.PI/2,c=Math.cos(a),s=Math.sin(a);
      dab(x+c*r*.54,y+s*r*.54,r*(i===0?.7:.56),r*.46,a,238*light,226*light,254*light);
    }
    dab(x,y,r*.35,r*.34,angle,82,46,121);
    for(const sign of [-1,1])dab(x+sign*.24*r,y+.09*r,1.2,1.6,angle,255,254,231);
  }
  // Keep the white wood swatch out of the neighbouring blade at small
  // mip sizes. The 20% alpha floor under that blade preserves area after
  // filtering while still testing out below the 38% threshold up close.
  for(let y=132;y<n;y++)for(let x=128;x<178;x++)data[4*(y*n+x)+3]=0;
  const map=new DataTexture(new Uint8Array(data.buffer),n,n);
  map.name='Vitex · veins and corollas';
  map.generateMipmaps=true;
  map.minFilter=LinearMipmapLinearFilter;
  map.magFilter=LinearFilter;
  map.needsUpdate=true;
  return map;
}

let atlas;
export function vitexSurface(){
  return {map:atlas??=vitexMap(),alphaTest:.38};
}
export function vitexMaterial(ground){
  return Object.assign(ground.clone(),vitexSurface());
}

export function vitex(seed){
  const rng=new RNG(seed),pos=[],normals=[],uv=[],colors=[],indices=[];
  const plant=species.vitex,leaf=plant.leaf.map(linear),flower=plant.flower.map(linear);
  const bark=linear(plant.bark),shoot=linear(plant.shoot),calyx=linear(plant.calyx);
  function vertex(p,n,colour,coord=pith){
    pos.push(p.x,p.y,p.z);
    normals.push(n.x,n.y,n.z);
    uv.push(...coord);
    colors.push(...colour);
    return pos.length/3-1;
  }
  function quad(a,b,c,d){
    indices.push(a,b,c,b,d,c);
  }
  function foliage(node,angle,level){
    const out=radial(angle),right=radial(angle+Math.PI/2);
    const length=rng.range(.042,.081),gain=rng.range(.78,1.13)*(.82+.36*level);
    const face=.5+.5*Math.sin(angle*1.17+level);
    const green=tone(leaf[face<.2?0:face<.86?1:2],gain);
    // Two faces share the length of the leaf stalk. A single ribbon
    // would disappear when seen edge-on against bright water.
    const end=node.clone().addScaledVector(out,length);
    end.y+=length*rng.range(.23,.74);
    const up=right.clone().cross(end.clone().sub(node)).normalize();
    const v=vertex(node,up,tone(green,.7));
    vertex(node.clone().addScaledVector(right,.0051),up,green);
    vertex(end,up,green);
    const cheek=right.clone().addScaledVector(up,.36).normalize();
    vertex(node,cheek,tone(green,.61));
    vertex(end,cheek,green);
    vertex(end.clone().addScaledVector(up,.0043),cheek,green);
    indices.push(v,v+1,v+2,v+3,v+4,v+5);
    const tilt=rng.range(-.27,.35),roll=rng.range(-.21,.21);
    for(let k=-2;k<=2;k++){
      const turn=angle+k*.49+rng.range(-.056,.056),dir=radial(turn);
      const side=radial(turn+Math.PI/2);
      const l=(.183-.023*Math.abs(k))*rng.range(.79,1.1)*(1.04-.17*level);
      const width=l*rng.range(.24,.315),bend=tilt+roll*k*.35+rng.range(-.12,.12);
      const twist=roll+rng.range(-.32,.32);
      const colour=tone(green,rng.range(.83,1.14));
      const base=vertex(end,up,tone(colour,.58),[.25,6/256]);
      // Reserve the extra bend for the large middle fans. A single
      // cutout per short leaflet leaves room for the three lower pairs.
      const bendMid=k===0&&(level===.5||level===.75);
      for(const f of bendMid?[.48,1]:[1]){
        const mid=end.clone().addScaledVector(dir,l*f);
        mid.y+=l*f*(bend+.26*(1-f));
        const normal=dir.clone().multiplyScalar(.52*f-.26-bend);
        normal.y=1;
        normal.addScaledVector(side,-twist*f).normalize();
        for(const sign of [-1,1]){
          const p=mid.clone().addScaledVector(side,width*sign*f);
          p.y+=width*sign*twist*f*f;
          const face=normal.clone().addScaledVector(side,sign*.52).normalize();
          vertex(p,face,tone(colour,(1+.23*f)*(1+.22*sign)),[(64+56*sign*f)/256,(6+243*f)/256]);
        }
      }
      indices.push(base,base+2,base+1);
      if(bendMid)quad(base+1,base+2,base+3,base+4);
    }
  }
  // Split the shading at a shallow crease on the three facets. The
  // duplicated corners occupy the very same points around each bend.
  function axis(points,radii,phase,colours,socket){
    const shift=new Vector3();
    const rings=points.map((p,i)=>{
      const tangent=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(i-1,0)]).normalize();
      const u=radial(phase);
      u.addScaledVector(tangent,-u.dot(tangent)).normalize();
      const v=u.clone().cross(tangent);
      const rays=[0,1,2].map(j=>u.clone().multiplyScalar(Math.cos(tau*j/3)).addScaledVector(v,Math.sin(tau*j/3)));
      const rim=rays.map(n=>p.clone().addScaledVector(n,radii[i]));
      if(socket){
        if(i===0)shift.subVectors(socket,rim[0]);
        for(const point of rim)point.add(shift);
      }
      const index=pos.length/3;
      for(let j=0;j<3;j++){
        const k=(j+1)%3;
        for(const [a,b] of [[j,k],[k,j]]){
          const n=rays[a].clone().lerp(rays[b],.34).normalize();
          vertex(rim[a],n,colours[i]);
        }
      }
      return {index,rim,tangent};
    });
    for(let i=1;i<rings.length;i++){
      for(let j=0;j<6;j+=2){
        const a=rings[i-1].index+j,b=rings[i].index+j;
        quad(a,b,a+1,b+1);
      }
    }
    const {rim,tangent}=rings.at(-1);
    indices.push(...[0,2,1].map(j=>vertex(rim[j],tangent,colours.at(-1))));
    return rings;
  }
  function spike(ring,angle,t){
    // Three flaring sprays per whorl, one along each edge. The lower
    // corners coincide with the stalk, including when it sways.
    const {rim}=ring;
    for(let j=0;j<3;j++){
      const a=rim[j],b=rim[(j+1)%3],side=b.clone().sub(a).normalize();
      const centre=a.clone().lerp(b,.5);
      const reach=(1-.46*t)*rng.range(.019,.031);
      const tip=centre.clone().addScaledVector(radial(angle+(j+.5)*tau/3),reach);
      tip.addScaledVector(side,rng.range(-.59,.59)*reach);
      tip.y+=rng.range(.04,.055)*(1.06-.23*t);
      const n=side.clone().cross(tip.clone().sub(centre)).normalize();
      const violet=tone(flower[t===0?0:t<1?1:2],rng.range(.82,1.16));
      const v=vertex(a,n,tone(violet,.56),[136/256,6/256]);
      vertex(b,n,tone(violet,.56),[248/256,6/256]);
      for(const sign of [-1,1]){
        const p=tip.clone().addScaledVector(side,sign*reach*1.20);
        p.y+=sign*reach*.19;
        vertex(p,n,tone(violet,1.23),[(192+sign*56)/256,121/256]);
      }
      quad(v,v+1,v+2,v+3);
    }
  }
  function pair(ring,turn,level){
    for(const a of [turn,turn+Math.PI]){
      const dir=radial(a);
      const node=ring.rim.reduce((u,v)=>u.dot(dir)>v.dot(dir)?u:v);
      foliage(node,a,level);
    }
  }
  const start=rng.random()*tau,lower=[];
  for(let i=0;i<6;i++){
    const angle=start+i*2.4+rng.range(-.32,.32),side=radial(angle+Math.PI/2);
    const flowering=i<4,spread=rng.range(.2,.5)+(flowering?0:.08);
    const h=rng.range(.89,1.15)-.28*spread-(flowering?0:.16);
    const sweep=rng.range(-.15,.15),bend=rng.range(.34,.63);
    const points=[],radii=[],colours=[];
    for(const t of [0,.32,.56,.77,1]){
      const p=radial(angle).multiplyScalar(.024+spread*(t+bend*t*(1-t)));
      p.addScaledVector(side,sweep*Math.sin(t*3.9));
      p.y=t*h-.061;
      points.push(p);
      radii.push(.004+.0095*(1-t)**1.52);
      colours.push(bark.map((c,j)=>c+(shoot[j]-c)*t*t));
    }
    if(flowering){
      const rise=rng.range(.13,.168),lean=radial(angle).multiplyScalar(rng.range(.012,.045));
      for(const t of [.29,.56,.8,1]){
        const p=points[4].clone().addScaledVector(lean,t*(1.4-.4*t));
        p.y+=rise*t;
        points.push(p);
        radii.push(.004-.0021*t);
        colours.push(tone(calyx,.88+.23*t));
      }
    }
    const rings=axis(points,radii,angle,colours);
    // Alternate each opposite pair by a quarter-turn. Leave the smaller
    // lateral shoots green. Shorten and lift the uppermost leaf fans.
    for(let j=i<3?1:2;j<=4;j++){
      const turn=angle+j*tau/4+rng.range(-.21,.21);
      pair(rings[j],turn,j/4);
      if(i>=3&&j===2)lower.push([rings[1],turn-tau/4]);
    }
    // Break up the gaps between long leaders. Each shorter axillary
    // branch shares a vertex with its parent and bears a fresh leaf pair.
    if(flowering){
      const socket=rings[2].rim[i%3],dir=radial(angle+(i%2?1:-1)*rng.range(.69,1.47));
      const knee=socket.clone().addScaledVector(dir,rng.range(.082,.132));
      knee.y+=rng.range(.08,.167);
      const tip=knee.clone().addScaledVector(dir,rng.range(.024,.071));
      tip.y+=rng.range(.088,.154);
      const arm=axis([socket,knee,tip],[.005,.004,.0025],angle,[colours[2],colours[3],colours[4]],socket);
      pair(arm[2],angle+rng.range(-.7,.7),.65);
    }
    if(flowering)for(let j=4;j<8;j++)spike(rings[j],angle+(j%2?.88:-.12),(j-4)/3);
  }
  // Draw these last. The seed and all existing shoot and flower
  // positions stay the same, including the short non-flowering stems.
  for(const [ring,turn] of lower)pair(ring,turn,.25);
  const geo=new BufferGeometry();
  for(const [name,data] of Object.entries({position:pos,normal:normals,color:colors,uv}))
    geo.setAttribute(name,new Float32BufferAttribute(data,name==='uv'?2:3));
  geo.setIndex(indices);
  return geo;
}
