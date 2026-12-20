// The five arbours share a single table and pair of free-standing forms.
// Local y=0 is the ground at the centre. Only the feet continue below it
// to take up the cross-fall of the soil without tilting the eating surface.
import {BufferAttribute,Matrix4} from 'three';
import {MeshBuilder,boxC} from './geom.js';

export function tavernTable(){
  const b=new MeshBuilder();
  function trestles(z,table){
    b.push().translate(0,0,z);
    const half=table?1.20:1.10,top=table?.84:.51,bed=table?.765:.447;
    const edges=table?[-.43,-.198,.014,.215,.43]:[-.22,z>0?.013:-.009,.22];
    // Vary the dressed ends a little. A narrow open joint and two
    // chamfers catch light along each board, even at grazing angles.
    for(let i=0;i<edges.length-1;i++){
      const a=edges[i]+(i?.004:0),d=edges[i+1]-(i===edges.length-2?0:.004);
      const left=-half+[0,.009,.003,.014][i],right=half-[.011,0,.007,.002][i];
      boxC(b,(left+right)/2,(top+bed)/2,(a+d)/2,right-left,top-bed,d-a,
        [.009,.006,.008,.011][i]);
    }
    const end=table?.95:.855,leg=table?.107:.084,head=table?.232:.097;
    const tie=table?.209:.138,rail=table?.089:.071,shoulder=bed-rail;
    const foot=table?.298:.142,spread=(foot-head)/shoulder;
    // Stretcher through the low crossrails. Leave a projecting tenon
    // beyond each rail for the upright hardwood key.
    boxC(b,0,tie,0,2*(end+.129),table?.083:.055,.071,.004);
    for(const side of [-1,1]){
      const x=end*side;
      boxC(b,x,bed-rail/2,0,leg+.018,rail,table?.797:.403,.006);
      boxC(b,x,tie,0,leg-.019,table?.113:.073,2*(foot-spread*tie),0);
      boxC(b,x+.084*side,tie,0,.025,table?.141:.101,.046);
      for(const face of [-1,1]){
        // Shear the uprights so both ends bear flat against their seats.
        const depth=shoulder+.15;
        b.push().translate(x,shoulder,face*head)
          .apply(new Matrix4().makeShear(0,0,0,-face*spread,0,0));
        boxC(b,0,-depth/2,0,leg,depth,leg,.005);
        b.pop();
        boxC(b,x+side*leg/2,tie,face*(foot-spread*tie),.019,.023,.023);
      }
      // A diagonal from the tie up to the underside resists racking.
      const run=table?.402:.216,rise=bed-tie-.004;
      b.push().translate(x-side*run/2,tie+rise/2,0).rotateZ(Math.atan2(rise,-side*run));
      boxC(b,0,0,0,Math.hypot(run,rise),table?.062:.044,.061);
      b.pop();
    }
    b.pop();
  }
  trestles(0,true);
  for(const z of [-.78,.78])trestles(z,false);

  const geometry=b.geometry(),{position,normal}=geometry.attributes;
  const uv=new BufferAttribute(new Float32Array(2*position.count),2);
  for(let i=0;i<position.count;i++){
    const x=Math.abs(normal.getX(i)),y=Math.abs(normal.getY(i)),z=Math.abs(normal.getZ(i));
    uv.setXY(i,x>y&&x>z?position.getZ(i):position.getX(i),
      y>=x&&y>=z?position.getZ(i):position.getY(i));
  }
  geometry.setAttribute('uv',uv);
  return geometry;
}
