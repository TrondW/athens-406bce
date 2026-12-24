// A graphics program keeps the values it was last given. three.js compares single numbers and
// vectors before it sends them again, but not lists: those go out anew for every object with a
// different material. The lists of the rooms, porches and lamps are the same for hundreds of
// objects, and sending them took more than two fifths of a frame. Here a list that a program
// already holds is not sent again. Nothing in the picture changes.
const LISTS=['uniform1fv','uniform2fv','uniform3fv','uniform4fv'];

export function rememberUniforms(gl){
  if(gl.uniformMemory)return gl.uniformMemory;
  const stats={sent:0,spared:0};
  for(const name of LISTS){
    const send=gl[name],held=new WeakMap(); // a location belongs to one program for good
    gl[name]=function(at,list,...rest){
      if(!at||rest.length||list.length<5)return send.call(this,at,list,...rest);
      const old=held.get(at),n=list.length;
      if(old&&old.length===n){
        let i=0;while(i<n&&old[i]===list[i])i++;
        if(i===n){stats.spared++;return}
        old.set(list);
      }else held.set(at,Float32Array.from(list));
      stats.sent++;send.call(this,at,list);
    };
  }
  return gl.uniformMemory=stats;
}
