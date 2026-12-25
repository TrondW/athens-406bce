// A picture that has gone to the graphics card lies decoded in the page as well,
// four bytes a point, and nobody looks at it again. This lets go of those copies.
// Its size stays known. Should three.js want to send it once more, for a second
// texture with other edges, it is read back from the card and sent a frame later.
/** `gl`: WebGL 2. `card(texture)`: its WebGLTexture if it has been sent as it is now. */
export function createPictureRest(gl,card){
  const stats={resting:0,bytes:0,back:0},owners=new Map(),orphans=new Set(),drop=gl.deleteTexture.bind(gl);
  // A texture thrown away while it alone holds the picture stays until the picture is wanted or gone.
  gl.deleteTexture=t=>{if(owners.has(t))orphans.add(t);else drop(t)};
  const free=t=>{owners.delete(t);if(orphans.delete(t))drop(t)};
  const gone=new FinalizationRegistry(t=>free(t));
  function read(glTexture,w,h,flipped){
    const frame=gl.createFramebuffer(),was=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),bytes=new Uint8ClampedArray(4*w*h);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,glTexture,0);
    const pack=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pack);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,was);gl.deleteFramebuffer(frame);
    // A bitmap is sent as it lies, a canvas is turned over if the texture says so.
    if(flipped){const row=4*w,out=new Uint8ClampedArray(bytes.length);for(let y=0;y<h;y++)out.set(bytes.subarray(y*row,y*row+row),(h-1-y)*row);return out}
    return bytes;
  }
  class Resting{
    constructor(source,glTexture,w,h,sent,flipped){this.width=w;this.height=h;Object.defineProperty(this,'_',{value:{source:new WeakRef(source),glTexture,sent,flipped}})}
    // three.js asks this before it sends a picture, and comes again on the next frame if it is told no.
    get complete(){
      const {source,glTexture,sent:[w,h],flipped}=this._,s=source.deref();
      if(s?.data===this){
        const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(read(glTexture,w,h,flipped),w,h),0,0);
        s.data=c;stats.back++;stats.resting--;stats.bytes-=4*this.width*this.height;free(glTexture);
      }
      return false;
    }
  }
  /** `sent`: the size at which it went to the card, which may be smaller. */
  function rest(texture,sent){
    const source=texture.source,bitmap=source?.data;
    if(typeof ImageBitmap==='undefined'||!(bitmap instanceof ImageBitmap)||!bitmap.width)return false;
    const t=card(texture);if(!t||owners.has(t))return false;
    const {width:w,height:h}=bitmap;
    source.data=new Resting(source,t,w,h,sent??[w,h],texture.flipY);owners.set(t,true);gone.register(source,t);
    bitmap.close();stats.resting++;stats.bytes+=4*w*h;return true;
  }
  return {stats,rest};
}
