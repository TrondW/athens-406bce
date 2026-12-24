// The horizontal shelf is only about .90 m deep. A tall seated figure
// can fit in profile where its legs would project in a frontal pose.
// See Rhys Carpenter, Hesperia, “The Lost Statues”, p. 13. These placements are interpretive.
import {Color,Euler,Float32BufferAttribute,Matrix4,Quaternion,Vector3} from 'three';

export function pedimentSlots(layout) {
  // Spread the row out towards the corners. Preserve the order from the
  // seeded composition, since it controls both pose and painted finish.
  const ordered=layout.slice().sort((a,b)=>a.u-b.u);
  const slots=new Map();
  for(const [i,f] of ordered.entries()){
    const left=ordered[i-1]?.u??f.u-.94;
    const right=ordered[i+1]?.u??f.u+.94;
    const start=1.14*(f.u+left)/2;
    const stop=1.14*(f.u+right)/2;
    slots.set(f,{centre:f.u?(start+stop)/2:0,width:stop-start});
  }
  return slots;
}

// Use actual vertices. A tilted ankle, a bent knee and a plinth under a
// museum cast can all have different lowest points at the same scale.
export const seatPedimentFigure=(g,place,shelf)=>fitted(g,place,shelf).matrix;
function fitted(g,{pose,slot,sign},{half,slope,depth,back,yBase}){
  const {centre,width}=slot;
  const direction=Math.sign(pose.u);
  const rest=pose.yaw||0,roll=pose.roll||0;
  const cs=Math.cos(roll),sn=Math.sin(roll);
  const p=g.attributes.position;
  const angles=direction&&!pose.team?[rest,0,...[.35,.69,1,1.25,1.43,Math.PI/2].map(t=>-direction*t)]:[0];
  let bottom=Infinity;
  for(let i=0;i<p.count;i++)bottom=Math.min(bottom,sn*p.getX(i)+cs*p.getY(i));

  // Fit against both slopes and the blue backing. Hands and folds may
  // project slightly beyond the lip. The supporting feet must stay inside.
  let best;
  const relief=.90;
  for(const yaw of angles){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity,toe=-Infinity;
    let left=-Infinity,right=-Infinity;
    for(let i=0;i<p.count;i++){
      const X=p.getX(i),Y=p.getY(i),Z=relief*p.getZ(i);
      const u=cs*X-sn*Y,x=c*u+s*Z,y=sn*X+cs*Y-bottom,z=-s*u+c*Z;
      x0=Math.min(x0,x);x1=Math.max(x1,x);
      z0=Math.min(z0,z);z1=Math.max(z1,z);
      left=Math.max(left,y-slope*x);right=Math.max(right,y+slope*x);
      if(y<.115)toe=Math.max(toe,z);
    }
    const dx=direction?(x0+x1)/2:0;
    const scale=Math.min(pose.s*1.02,(width+.11)/(x1-x0),
      (depth+.10)/(z1-z0),(depth-.06)/(toe-z0),
      ((half-centre)*slope-.028)/(right-slope*dx),
      ((half+centre)*slope-.028)/(left+slope*dx))*(pose.fill??1);
    // Prefer the original twist where two poses fill the same area.
    const value=scale*(1-.06*Math.abs(yaw-rest));
    if(!best||best.value<value){
      const z=Math.max(.042-z0*scale,Math.min(pose.z,depth-.018-toe*scale,depth+.142-z1*scale));
      best={x:centre-scale*dx,z,yaw,scale,value,wide:(x1-x0)*scale};
    }
  }
  const {x,z,yaw,scale:k}=best;
  const pos=new Vector3(sign*x,yBase-bottom*k,sign*(back+z));
  const turn=new Quaternion().setFromEuler(new Euler(0,yaw+(sign<0?Math.PI:0),roll,'YXZ'));
  return {matrix:new Matrix4().compose(pos,turn,new Vector3(k,k,k*relief)),wide:best.wide};
}

// Between the carved gods and the teams in the corners the gable was full. Figures of the library stand there shoulder to
// shoulder, clothed, each so tall that the head comes close under the cornice: upright near the middle, seated farther out,
// lying where the slope is low. They only hold the places of lost and still uncarved figures.
const upright=['koreStraps','oratorScroll','koreStraps','pedStride'];
export function fillGable(shelf,[a,b],geometry){
  const side=Math.sign(a+b)||1,near=Math.min(Math.abs(a),Math.abs(b)),far=Math.max(Math.abs(a),Math.abs(b)),row=[];
  const free=u=>(shelf.half-u)*shelf.slope;
  for(let u=near,i=0;far-u>.30&&i<24;i++){
    const id=free(u)>1.92?upright[(i+(side>0?1:0))%4]:free(u)>1.02?'pedSeated':'pedRecline';
    const pose={id,z:.36,s:9,fill:.95,yaw:id==='pedRecline'?side*Math.PI/2:-side*(i%2?.18:.42),roll:0,mirror:side<0};
    let wide=.6;
    for(let k=0;k<5;k++){pose.u=side*(u+wide/2);wide=fitted(geometry(id,pose.mirror),{pose,slot:{centre:pose.u,width:9},sign:1},shelf).wide}
    row.push({pose,wide});u+=wide*.96;
  }
  const sum=()=>row.reduce((n,f)=>n+f.wide*.96,0);
  if(row.length>1&&(far-near)/sum()<.82)row.pop();
  const k=(far-near)/sum();let at=near;
  return row.map(({pose,wide},i)=>{
    const w=wide*.96*k;pose.u=side*(at+w/2);at+=w;
    return {pose,slot:{centre:pose.u,width:wide},tint:(i*2+(side>0?1:0))%dress.length};
  });
}

// Paint for them, as strong as on the carved gods: garment and woven hem, skin, hair or helmet, by the height on the figure.
export const dress=[[0xe6d8be,0x2c4672],[0x7c2d28,0xcf9d45],[0xbf8c40,0x7f2b26],[0x2c4672,0xd9ab52],[0x9c4530,0xe6d8be]];
const neck={koreStraps:.835,oratorScroll:.875,athenaMini:.86,pedSeated:.795,pedStride:.80,pedRecline:.74};
export function paintFigure(source,type,tint){
  const g=source.clone(),p=g.attributes.position,open=source.attributes.color,man=type!=='koreStraps'&&type!=='pedSeated'&&type!=='athenaMini';
  // Bare arms and shins, the block under a seated figure and the shield keep colours of their own.
  const part=(x,y,z)=>{
    if(type==='koreStraps')return Math.abs(x-.02)>.19&&y>.86&&y<1.42?skin:null;
    if(type==='pedSeated')return y<.475&&z<.13?rock:x>.19&&y>.80||x<-.17&&y>.70||y>.66&&y<.80&&z>.27&&x<-.04?skin:null;
    if(type==='pedStride')return x>.36&&y>.85?hem:y<.56||Math.abs(x)>.20&&y>1.0||y>1.42?skin:null;
    if(type==='pedRecline')return y>.40&&z<.30||Math.abs(x)>.22&&y>.12&&z<.1?skin:null;
    return null;
  };
  g.computeBoundingBox();const {min,max}=g.boundingBox,h=max.y-min.y,line=min.y+h*(neck[type]??.86);
  const [cloth,hem]=dress[tint%dress.length].map(c=>new Color(c)),skin=new Color(man?0xb87a50:0xe6b18a),rock=new Color(0xcdbb98),hair=new Color(type==='pedStride'||type==='athenaMini'?0xc8963e:man?0x4a2c1c:0x7a4a28);
  let mid=0,n=0;for(let i=0;i<p.count;i++)if(p.getY(i)>line){mid+=p.getZ(i);n++}
  mid=n?mid/n:0;const out=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),head=y>line,c=head?(p.getZ(i)<mid-.01*h||y>max.y-h*.045?hair:skin):part(p.getX(i),y,p.getZ(i))??(y<min.y+h*.045?hem:cloth);
    const k=open?(head?.62:.46)+(head?.38:.54)*Math.min(1,open.getX(i)*1.05):1;
    out[3*i]=c.r*k;out[3*i+1]=c.g*k;out[3*i+2]=c.b*k;
  }
  g.setAttribute('color',new Float32BufferAttribute(out,3));return g;
}
