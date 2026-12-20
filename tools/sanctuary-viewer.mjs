// No network or file imports in the finished page. The angles below also
// drive the CPU renderer in previews that do not offer a WebGL 2 context.
export function orientation(eye,look){
  const x=look[0]-eye[0],z=look[2]-eye[2];
  return [Math.atan2(x,-z),Math.atan2(look[1]-eye[1],Math.hypot(x,z))];
}

export function roomBasis(yaw,pitch,fov,aspect){
  const a=Math.sin(yaw),b=Math.cos(yaw),s=Math.sin(pitch),c=Math.cos(pitch);
  const h=Math.tan(fov*Math.PI/360),w=h*aspect;
  return [w*b,0,w*a,-h*a*s,h*c,h*b*s,c*a,s,-c*b];
}

export function projectRoom(source,width,height,axes,frame){
  const W=frame.width,H=frame.height,dst=frame.data;
  const [rx,ry,rz,ux,uy,uz,fx,fy,fz]=axes;
  for(let j=0;j<H;j++){
    const v=1-(2*j+1)/H;
    const bx=fx+v*ux,by=fy+v*uy,bz=fz+v*uz;
    for(let i=0;i<W;i++){
      const u=(2*i+1)/W-1;
      const x=bx+u*rx,y=by+u*ry,z=bz+u*rz;
      // Bilinear filtering with a wrapped meridian and clamped poles,
      // matching the WebGL sampler when the entrance straddles the seam.
      const tx=width*(.5+Math.atan2(x,-z)/(2*Math.PI))-.5;
      const ty=Math.min(height-1,Math.max(0,height*(.5-Math.atan2(y,Math.sqrt(x*x+z*z))/Math.PI)-.5));
      const l=Math.floor(tx),t=Math.floor(ty),du=tx-l,dv=ty-t;
      const a=4*(t*width+(l<0?width-1:l));
      const b=4*(t*width+(l+1===width?0:l+1));
      const below=t===height-1?0:4*width;
      const q=4*(j*W+i);
      for(let k=0;k<3;k++){
        const top=source[a+k]*(1-du)+source[b+k]*du;
        const low=source[a+below+k]*(1-du)+source[b+below+k]*du;
        dst[q+k]=Math.round(top*(1-dv)+low*dv);
      }
      dst[q+3]=255;
    }
  }
  return frame;
}

export function startTour(stations){
  const $=id=>document.getElementById(id);
  const buttons=[...document.querySelectorAll('nav button')];
  const canvas=$('room');
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  let gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,preserveDrawingBuffer:true});
  let program,tex,basis,pixels,context,photo,version=0,index=0,scheduled=false;
  let yaw=0,pitch=0,fov=44;
  const pointers=new Map();
  function shader(type,code){
    const s=gl.createShader(type);
    gl.shaderSource(s,code);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  function prepare(){
    if(!gl){context=canvas.getContext('2d',{alpha:false});return}
    program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,`#version 300 es
      out vec2 xy;
      void main(){
        xy=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
        gl_Position=vec4(xy,0.,1.);
      }`));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`#version 300 es
      precision highp float;
      in vec2 xy;
      uniform mat3 axes;
      uniform sampler2D room;
      out vec4 col;
      void main(){
        vec3 r=normalize(axes*vec3(xy,1.));
        vec2 uv=vec2(.5+atan(r.x,-r.z)*.159154943,.5-asin(clamp(r.y,-1.,1.))*.318309886);
        col=textureLod(room,uv,0.);
      }`));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    basis=gl.getUniformLocation(program,'axes');
    tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  }
  function upload(){
    if(gl){
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo);
    }else{
      const temp=document.createElement('canvas');
      temp.width=photo.width;temp.height=photo.height;
      const ctx=temp.getContext('2d');
      ctx.drawImage(photo,0,0);
      pixels=ctx.getImageData(0,0,temp.width,temp.height).data;
    }
  }
  function draw(){
    scheduled=false;
    if(!photo)return;
    const scale=Math.min(devicePixelRatio||1,(gl?3000:pointers.size?840:1600)/Math.max(innerWidth,innerHeight));
    const w=Math.max(1,Math.round(innerWidth*scale)),h=Math.max(1,Math.round(innerHeight*scale));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const axes=roomBasis(yaw,pitch,fov,w/h);
    if(gl){
      gl.viewport(0,0,w,h);
      gl.uniformMatrix3fv(basis,false,axes);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }else{
      context.putImageData(projectRoom(pixels,photo.width,photo.height,axes,context.createImageData(w,h)),0,0);
    }
  }
  function request(){
    pitch=clamp(pitch,-1.57,1.57);
    fov=clamp(fov,22,93);
    if(!scheduled){scheduled=true;requestAnimationFrame(draw)}
  }
  function reset(){
    const s=stations[index];
    [yaw,pitch]=orientation(s.eye,s.look);
    fov=innerWidth<innerHeight?Math.max(69,s.fov):s.fov;
    request();
  }
  async function visit(i){
    const id=++version;
    const next=new Image();
    next.src=stations[i].data;
    try{await next.decode()}catch{
      if(id===version)$('hint').textContent='The image could not load. Select a different view.';
      return;
    }
    if(id!==version)return;
    index=i;photo=next;upload();reset();
    buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
    $('hint').textContent='Drag to look around · Scroll or pinch to zoom';
    $('caption').textContent=stations[i].title;
  }
  function distance(){
    if(pointers.size!==2)return 0;
    const [a,b]=[...pointers.values()];
    return Math.hypot(a.x-b.x,a.y-b.y);
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
    $('hint').classList.add('quiet');
  };
  canvas.onpointermove=e=>{
    const last=pointers.get(e.pointerId);
    if(!last)return;
    const before=distance();
    pointers.set(e.pointerId,e);
    if(pointers.size===1){
      const radians=fov*Math.PI/(180*innerHeight);
      yaw-=(e.x-last.x)*radians;
      pitch+=(e.y-last.y)*radians;
    }else if(before>0)fov*=before/Math.max(1,distance());
    request();
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{pointers.delete(e.pointerId);request()};
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    fov*=Math.exp(clamp(e.deltaY*(e.deltaMode===1 ? .035 : .001),-.35,.35));
    request();
  },{passive:false});
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
  canvas.addEventListener('webglcontextrestored',()=>{prepare();if(photo)upload();request()});
  buttons.forEach((b,i)=>b.onclick=()=>visit(i));
  $('reset').onclick=reset;
  $('wider').onclick=()=>{fov+=8;request()};
  $('closer').onclick=()=>{fov-=8;request()};
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const step=.068;
    if(e.key==='ArrowLeft')yaw-=step;
    else if(e.key==='ArrowRight')yaw+=step;
    else if(e.key==='ArrowUp')pitch+=step;
    else if(e.key==='ArrowDown')pitch-=step;
    else if(e.key==='Home'||e.key==='0')reset();
    else if(e.key==='-'||e.key==='_')fov+=6;
    else if(e.key==='+'||e.key==='=')fov-=6;
    else if(/^[123]$/.test(e.key))visit(Number(e.key)-1);
    else return;
    e.preventDefault();request();
  });
  window.addEventListener('resize',request);
  prepare();visit(0);
}
