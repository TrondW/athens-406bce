// A graphics program keeps the values it was last given. three.js compares single numbers and
// vectors before it sends them again, but not lists: those go out anew for every object with a
// different material. The lists of the rooms, porches and lamps are the same for hundreds of
// objects, and sending them took more than two fifths of a frame. Here a list that a program
// already holds is not sent again. Nothing in the picture changes.
const LISTS=['uniform1fv','uniform2fv','uniform3fv','uniform4fv'];

/** Rows of four numbers that lie in memory as the graphics program wants them, so three.js has nothing to copy
 *  together for each object. `stamp` counts the changes: an unchanged list is recognised at a glance. */
export function quads(n){
  const value=new Float32Array(4*n);value.stamp=1;
  const row=k=>({
    set(x,y,z,w){const f=Math.fround;if(value[k]!==f(x)||value[k+1]!==f(y)||value[k+2]!==f(z)||value[k+3]!==f(w)){value[k]=x;value[k+1]=y;value[k+2]=z;value[k+3]=w;value.stamp++}return this},
    setComponent(i,v){if(value[k+i]!==Math.fround(v)){value[k+i]=v;value.stamp++}return this},
    get x(){return value[k]},get y(){return value[k+1]},get z(){return value[k+2]},get w(){return value[k+3]},
  });
  return {value,list:Array.from({length:n},(_,i)=>row(4*i))};
}

export function rememberUniforms(gl){
  if(gl.uniformMemory)return gl.uniformMemory;
  const stats={sent:0,spared:0};
  for(const name of LISTS){
    const send=gl[name],held=new WeakMap(); // a location belongs to one program for good
    gl[name]=function(at,list,...rest){
      if(!at||rest.length||list.length<5)return send.call(this,at,list,...rest);
      const old=held.get(at),n=list.length,{stamp}=list;
      if(stamp!==undefined&&old&&old.from===list&&old.stamp===stamp){stats.spared++;return}
      if(old&&old.length===n){
        old.from=stamp===undefined?null:list;old.stamp=stamp;
        let i=0;while(i<n&&old[i]===list[i])i++;
        if(i===n){stats.spared++;return}
        old.set(list);
      }else{const kept=Float32Array.from(list);kept.from=stamp===undefined?null:list;kept.stamp=stamp;held.set(at,kept)}
      stats.sent++;send.call(this,at,list);
    };
  }
  // Lists of matrices: the sun's, and the places of those who stand near. Single ones three.js compares itself.
  const send=gl.uniformMatrix4fv,held=new WeakMap();
  if(send)gl.uniformMatrix4fv=function(at,turned,list,...rest){
    if(!at||rest.length||list.length<32)return send.call(this,at,turned,list,...rest);
    const old=held.get(at),n=list.length;
    if(old?.length===n){let i=0;while(i<n&&old[i]===list[i])i++;if(i===n){stats.spared++;return}old.set(list)}else held.set(at,Float32Array.from(list));
    stats.sent++;send.call(this,at,turned,list);
  };
  return gl.uniformMemory=stats;
}
