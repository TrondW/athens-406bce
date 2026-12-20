// All body parts use the same continuous deformation in bind space. Three has
// already applied instanceMatrix when evaluating positionNode, so rotate only
// the displacement. Negative stride is the speaker's gesture envelope.
import { Vector4 } from 'three/webgpu';
import {stridePose,trialGait} from './gait.js';
import {
  Fn, normalLocal, attribute, uniform, step, abs, clamp, cos, dot, float, fract, fwidth, length, max, mix, positionGeometry, positionLocal,
  sin, smoothstep, time, vec3,
} from 'three/tsl';

export const expression = uniform(new Vector4());

const fall = (a, b, x) => float(1).sub(smoothstep(a, b, x));

// Material names alone do not determine a grip. The gold fasteners
// share a draw with the jug and the two teachers carry different rolls.
export function heldObject(rig,slot){
  if(slot==='mat_skin')return rig.carry;
  if(rig.carry==='pitcher'&&slot==='mat_prop_bronze')return rig.carry;
  if(rig.carry==='stick'&&slot==='mat_prop_wood')return rig.carry;
  if(rig.carry==='roll'&&(slot==='mat_prop_wood'||slot==='mat_prop_papyrus'))return rig.carry;
  return null;
}

// Bind-space distances stay on the face as it turns. Fade the smallest
// pigment marks when the camera covers several millimetres per pixel.
export function skinResponse(rig, base, fine, medium) {
  const offset = positionGeometry.sub(uniform(vec3(...rig.eye)));
  const x = abs(dot(offset,uniform(vec3(...rig.side))));
  const y = dot(offset,uniform(vec3(...rig.up)));
  const z = dot(offset,uniform(vec3(...rig.front)));
  const front = smoothstep(-.048,-.008,z);
  const face = front.mul(smoothstep(-.092,-.045,y)).mul(fall(.055,.086,y));
  const nose = fall(.004,.020,x).mul(fall(.023,.042,abs(y.add(.013)))).mul(front);
  const brow = smoothstep(.01,.035,y).mul(fall(.045,.072,x)).mul(face);
  const oil = max(nose,brow.mul(.67));
  const cheek = fall(.010,.027,abs(y.add(.026))).mul(smoothstep(.012,.033,x)).mul(face);
  const detail = fall(.0015,.0055,length(fwidth(positionGeometry)));
  const freckle = smoothstep(.674,.786,fine).mul(smoothstep(.34,.58,medium))
    .mul(cheek.add(nose.mul(.56))).mul(detail);
  const warmth = medium.sub(.50).mul(cheek.mul(.62).add(nose.mul(.42)));
  const tint = vec3(1).add(vec3(.10,-.46,-.54).mul(warmth))
    .sub(vec3(.24,.33,.38).mul(freckle));
  // Fine, discontinuous folds track the actual eye spacing, soften
  // toward the temples and disappear at ordinary walking distances.
  const orbit=x.sub(uniform(rig.spacing));
  const lower=y.add(.011).sub(orbit.mul(orbit).mul(13)).add(medium.sub(.5).mul(.0016));
  const trough=fall(.0006,.0027,abs(lower)).mul(fall(.009,.022,abs(orbit)));
  const outer=smoothstep(.011,.021,orbit).mul(fall(.022,.034,orbit));
  const crease=fall(.00025,.0016,abs(y.add(.004).add(orbit.mul(.19))))
    .add(fall(.00025,.0015,abs(y.sub(.001).sub(orbit.mul(.15))))).mul(outer);
  const contours=trough.mul(.24).add(crease.mul(.18)).mul(face).mul(detail);
  const warm=vec3(1,.84,.74).mul(contours);
  return {color:base.mul(tint).mul(vec3(1).sub(warm)), oil};
}

// The lip seam is deeper than the painted vermilion on the fitted meshes.
// Work in undeformed space so the crease stretches with the lower lip.
export function lipDepth(rig, motion, albedo) {
  const local = positionGeometry.sub(uniform(vec3(...rig.eye)));
  const x = abs(dot(local,uniform(vec3(...rig.side))));
  const y = dot(local,uniform(vec3(...rig.up)));
  const z = dot(local,uniform(vec3(...rig.front)));
  const width = fall(.014,.023,x);
  const gap = expression.x.mul(clamp(motion.x.negate(),0,1));
  const seam = y.sub(uniform(rig.lip)).add(.0005).sub(x.mul(.078));
  const ridge = fall(.00032,.00148,abs(seam));
  const inside = width.mul(ridge).mul(smoothstep(-.005,.011,z)).mul(gap.mul(.53).add(.30));
  return mix(albedo,vec3(.016,.003,.003),inside);
}

export function perform(rig, slot, motion, playerPhase, gaze = null, gaitEnabled = trialGait) {
  const p = positionGeometry, phase = motion.y;
  const carried=heldObject(rig,slot);
  const drape = rig.longDrape && (slot === 'mat_chiton' || slot === 'mat_himation');
  const trial = gaitEnabled && !playerPhase && !gaze;
  const gait = trial ? stridePose(motion,p,rig.stagger??0,drape) : null;
  const speed = gait ? mix(clamp(motion.x,0,1),gait.amount,gait.walking) : clamp(motion.x, 0, 1);
  const speaking = clamp(motion.x.negate(), 0, 1);
  // Keep landmark measurements out of WGSL literals so different faces
  // using the same program can share the same compiled pipeline.
  const anchor = uniform(vec3(...rig.eye));
  const offset = p.sub(anchor);
  const body = smoothstep(0.74, 1.38, p.y);
  const neck = smoothstep(-0.20, -0.10, offset.y);
  const breath = sin(time.mul(1.86).add(phase)).mul(body);
  const beat = expression.w.mul(speaking);
  const emphasis = expression.z.mul(speaking);
  const walk = playerPhase || time.mul(float(4.45).add(fract(phase.mul(2.17)).mul(1.25))).add(phase);
  const swing = gait ? mix(sin(walk).mul(speed),gait.swing,gait.walking) : sin(walk).mul(speed);
  const lr = smoothstep(-0.064, 0.064, p.x).mul(2).sub(1);
  const leg = fall(0.06, 0.93, p.y);
  const flight = max(float(0), cos(walk).mul(lr)).mul(speed);
  const hand = smoothstep(0.135, 0.218, abs(p.x)).mul(smoothstep(0.68, 0.87, p.y)).mul(fall(1.01, 1.38, p.y));
  let arms;
  // A longer forward swing on the recovery leg, then heel strike; the hem
  // follows at a fraction of the stride to avoid pulling a skirt into two legs.
  const stride = playerPhase ? 0.337 : 0.218;
  let dz = swing.mul(lr).mul(leg).mul(drape ? 0.086 : stride)
    .add(flight.mul(leg).mul(float(1).sub(leg)).mul(drape ? 0.09 : 0.24))
    .sub(swing.mul(lr).mul(hand).mul(0.074));
  let dy = flight.mul(leg).mul(drape ? 0.027 : 0.088)
    .add(swing.mul(swing).mul(smoothstep(0.08, 0.88, p.y)).mul(0.027))
    .add(hand.mul(beat.mul(0.024).add(speaking.mul(0.036))))
    .add(breath.mul(0.004));
  let dx = swing.mul(body).mul(0.019).add(breath.mul(0.006));
  let headTurn = sin(time.mul(0.91).add(phase)).mul(0.089)
    .add(sin(time.mul(1.72).add(phase.mul(4))).mul(0.048));
  if (gait) {
    // Foot motion includes the knee and is independent of the actor's
    // stationary gaze/identity seed. Carry the arm opposite its leg.
    dz = mix(dz,gait.dz.sub(swing.mul(lr).mul(hand).mul(.09)),gait.walking);
    dy = mix(dy,gait.dy.add(breath.mul(.004)),gait.walking);
    dx = mix(dx,gait.dx.add(breath.mul(.004)),gait.walking);
    // Hold a direction between glances instead of metronomic full-body
    // yaw. Offset period, side and excursion independently per actor.
    const span=fract(phase.mul(2.44)).mul(4).add(4.8);
    const t=fract(time.div(span).add(phase));
    const reach=smoothstep(.11,.18,t).mul(fall(.34,.48,t));
    const target=step(.5,fract(phase.mul(4.53))).mul(2).sub(1)
      .mul(fract(phase.mul(7.71)).mul(.16).add(.16));
    headTurn=headTurn.mul(.23).add(target.mul(reach));
  }
  // A speaker holds eye contact longer than a bystander.
  const attention = gaze ? gaze.z : float(0);
  const listing = sin(phase.mul(4.49)).mul(.225).mul(body).mul(neck.oneMinus()).mul(speed.oneMinus());
  const glance = headTurn.mul(neck).mul(float(1).sub(speaking.mul(.7))).mul(float(1).sub(attention.mul(.82)));
  let turn = listing.add(swing.mul(body).mul(gait ? .094 : -.115)).add(glance).add(beat.mul(body).mul(.043));
  if (gaze) turn = turn.add(gaze.x.mul(mix(body.mul(.28),float(1),neck)));
  const pivot = anchor.sub(vec3(0,.084,.078));
  const v = p.sub(pivot.mul(neck));
  const twistC = cos(turn).sub(1), twistS = sin(turn);
  dx = dx.add(v.x.mul(twistC)).add(v.z.mul(twistS));
  dz = dz.add(v.z.mul(twistC)).sub(v.x.mul(twistS)).add(body.mul(speed).mul(0.038));
  // Small differences between listening and talking. Tilt about a point
  // below the skull rather than about the actor's feet.
  const tilt = neck.mul(speaking).mul(sin(phase.mul(2.9)).mul(.033).add(emphasis.mul(.022)));
  dx = dx.sub(v.y.mul(tilt));
  dy = dy.add(v.x.mul(tilt));
  let nod = neck.mul(breath.mul(0.021).add(beat.mul(0.063)));
  if (gaze) {
    nod = nod.add(neck.mul(gaze.y));
    const forward = v.z.mul(cos(turn)).sub(v.x.mul(twistS));
    dy = dy.add(v.y.mul(cos(nod).sub(1))).sub(forward.mul(sin(nod)));
    dz = dz.add(v.y.mul(sin(nod))).add(forward.mul(cos(nod).sub(1)));
  } else {
    dy = dy.sub(v.z.mul(nod));
    dz = dz.add(v.y.mul(nod));
  }

  if (rig.hero) {
    // Individual proportions, with eyes, brows and hair staying on the skull.
    const identity = fract(phase.mul(5.39)).sub(0.5);
    dx = dx.add(offset.x.mul(neck).mul(identity).mul(0.14));
    dy = dy.sub(offset.y.mul(neck).mul(identity).mul(0.085));
    // Settle the weight onto one leg. Offset the shoulder line in the
    // other direction and release the support foot as the actor walks.
    const rest = float(1).sub(speed);
    const shift = sin(time.mul(.62).add(phase.mul(2.6)));
    const lean = sin(phase.mul(7.21)).mul(.043).add(shift.mul(.021)).add(breath.mul(.006)).mul(rest);
    const hip = smoothstep(.1,.99,p.y).mul(fall(1,1.71,p.y));
    dx = dx.add(hip.mul(lean));
    dy = dy.add(offset.x.mul(lean).mul(body).mul(1.12));
    if (!trial&&!gaze) dz = dz.add(leg.mul(lr).mul(lean).mul(1.48));
    if (rig.tailored) {
      // A short tunic for workers, a mantle for others. All the vertices
      // in the optional panel share the same mask, including its clasp.
      const panel = attribute('color','vec3').g;
      const simple = step(.62,fract(phase.mul(2.52))).mul(panel);
      dx=dx.sub(offset.x.mul(simple));
      dy=dy.add(float(1.19).sub(p.y).mul(simple));
      dz=dz.sub(p.z.add(.054).mul(simple));
    }
    // The same shoulder movement applies to the skin, fabric and pins.
    const shrug = smoothstep(.078,.19,abs(offset.x)).mul(body).mul(neck.oneMinus());
    dy = dy.add(shrug.mul(lr).mul(shift.mul(.011).add(emphasis.mul(.014))));
    // Keep the neck gap and the deltoid aligned across the fabric and pins.
    dy = dy.sub(smoothstep(.044,.176,abs(offset.x)).mul(body).mul(fall(-.11,-.03,offset.y)).mul(.021));
    const isSkin = slot === 'mat_skin';
    const isEye = slot === 'mat_eyes';
    if (rig.groomed && (isSkin || slot==='mat_prop_papyrus' || slot==='mat_prop_wood')) {
      // In the copyist scan both forearms project forward from the tunic.
      // The inner edge of the scroll is only 7 cm from the midline. A
      // lateral arm mask would stretch the roll and shear the thumb.
      const left=step(0,p.x);
      const weight=isSkin ? smoothstep(.045,.192,p.z).mul(smoothstep(.69,.82,p.y))
        .mul(fall(1.105,1.21,p.y)) : float(1);
      const elbow=mix(vec3(-.21,1.096,-.012),vec3(.152,1.067,-.018),left);
      const drift=sin(time.mul(.97).add(phase).add(left.mul(2.19)))
        .mul(sin(time.mul(.37).add(phase)).mul(.022).add(.053));
      // The free hand opens toward the listener, the occupied one
      // supports the roll. Hold each hand rigid through its entire arc.
      const pitch=drift.add(mix(.12,.055,left)).add(attention.mul(.082))
        .add(speaking.mul(mix(.105,.30,left))).add(beat.mul(mix(.062,.17,left)))
        .sub(swing.mul(left.mul(2).sub(1)).mul(.14));
      const yaw=sin(phase.mul(4.49)).mul(.115).mul(rest)
        .add(gaze ? gaze.x.mul(.14) : 0).add(beat.mul(.023)).sub(swing.mul(.058));
      const spread=mix(float(-.08),float(.11).add(speaking.mul(.18)).add(emphasis.mul(.1)),left);
      const rotate=(v,angle)=>{
        const c=cos(angle),s=sin(angle);
        return vec3(v.x.mul(c).add(v.z.mul(s)),v.y,v.z.mul(c).sub(v.x.mul(s)));
      };
      const orient=v=>rotate(vec3(v.x,v.y.mul(cos(pitch)).add(v.z.mul(sin(pitch))),
        v.z.mul(cos(pitch)).sub(v.y.mul(sin(pitch)))),yaw.add(spread));
      const translated=rotate(elbow,yaw).add(vec3(lean.mul(.89).add(swing.mul(.009)),
        breath.mul(.003).add(lean.mul(elbow.x).mul(.56)),swing.mul(swing).mul(.014)));
      arms={weight,orient,target:translated.add(orient(p.sub(elbow)))};
    } else if (isSkin || slot.startsWith('mat_prop')) {
      const bodyMotion=vec3(dx,dy,dz);
      // The projecting forearm is distinguishable from the torso by depth.
      // Use a rigid elbow rotation for the hand and the carried object.
      const extend = smoothstep(.125,.24,p.z).mul(fall(1.32,1.51,p.y));
      const ease = sin(time.mul(1.45).add(phase.mul(4))).mul(.067);
      // The staggered sandals of a veiled figure also project ahead of
      // the torso. Her forearm rotation must never pull her toes along.
      const forearm=extend.mul(smoothstep(.58,.76,p.y));
      const angle = forearm.mul(identity.mul(.54).add(ease).add(speaking.mul(.24)).add(beat.mul(.12)));
      const zArm = p.z.sub(.074),yArm=p.y.sub(1.048);
      dy = dy.add(zArm.mul(sin(angle))).add(yArm.mul(cos(angle).sub(1)));
      dz = dz.add(zArm.mul(cos(angle).sub(1))).sub(yArm.mul(sin(angle)));
      // Rotate the upper arm away from the chest without separating
      // fingers from the scroll. The weight fades out at the deltoid.
      const arm = smoothstep(.136,.20,abs(offset.x)).mul(fall(1.13,1.45,p.y))
        .mul(smoothstep(.66,.90,p.y)).mul(rest);
      dx=dx.add(arm.mul(lr).mul(.024));
      dz=dz.add(arm.mul(.026));
      const free = smoothstep(.123,.172,offset.x).mul(smoothstep(.56,.78,p.y))
        .mul(fall(1.0,1.33,p.y)).mul(float(1).sub(extend));
      // Resting arms flex at different times. Keep the wrist and any
      // carried object moving as one below the elbow.
      const elbow=fall(.98,1.18,p.y).mul(smoothstep(.58,.73,p.y))
        .mul(smoothstep(.132,.195,abs(offset.x))).mul(extend.oneMinus()).mul(rest);
      const bend=sin(time.mul(1.24).add(phase).add(lr.mul(1.47))).mul(.094)
        .add(speaking.mul(.157)).add(beat.mul(.077)).add(.14);
      const lower=float(1.08).sub(p.y).mul(elbow);
      dz=dz.add(lower.mul(sin(bend)));
      dy=dy.add(lower.mul(cos(bend).oneMinus()));
      dx=dx.add(free.mul(beat.mul(.023).add(.019).add(identity.mul(.045))));
      dz=dz.add(free.mul(breath.mul(.023).add(.042).add(speaking.mul(.055))));
      dy=dy.add(free.mul(speaking.mul(.045).add(.019)));
      let sleeve;
      if(isSkin){
        // Short tunics have a wider stance. Below the belt use depth to
        // separate the forearm and its load from the advancing thigh.
        if(rig.longDrape){
          const armReach=max(smoothstep(.186,.236,abs(offset.x)),smoothstep(.060,.123,p.z));
          sleeve=max(armReach,smoothstep(.91,1.03,p.y)).mul(smoothstep(.63,.78,p.y));
        }else{
          sleeve=max(smoothstep(.064,.082,p.z),smoothstep(.969,.991,p.y)).mul(smoothstep(.74,.85,p.y));
        }
        const adjusted=mix(bodyMotion,vec3(dx,dy,dz),sleeve);
        dx=adjusted.x;
        dy=adjusted.y;
        dz=adjusted.z;
      }
      if(carried){
        // A carried object and the whole forearm move together. The
        // transition to torso motion takes place above the elbow.
        const look=gaze?gaze.x:float(0);
        const rotate=(v,a)=>vec3(v.x.mul(cos(a)).add(v.z.mul(sin(a))),v.y,
          v.z.mul(cos(a)).sub(v.x.mul(sin(a))));
        let anchor,pivot,yaw,pitch,weight;
        if(carried==='stick'){
          weight=isSkin?fall(-.244,-.164,p.x).mul(smoothstep(-.034,.035,p.z))
            .mul(smoothstep(.82,1,p.y)).mul(fall(1.224,1.382,p.y)):float(1);
          anchor=vec3(-.316,.015,.345);
          const fulcrum=vec3(-.255,1.134,.05);
          yaw=sin(time.mul(.89).add(phase)).mul(.046).add(.19).add(look.mul(.042));
          pitch=swing.mul(-.137).add(shift.mul(.014));
          const planted=fulcrum.add(rotate(anchor.sub(fulcrum),yaw));
          const lift=max(0,gait?mix(cos(walk),sin(fract(motion.x).sub(.029).mul(-2*Math.PI)),gait.walking):cos(walk));
          let y=lift.mul(lift).mul(.061).mul(speed).sub(.001);
          const z=planted.z.add(swing.mul(.21));
          if(gaze){
            const feet=attribute('aCitSoles','vec4');
            y=y.add(feet.x).add(planted.x.mul(feet.z)).add(z.mul(feet.w));
          }
          pivot=vec3(planted.x,y,z);
          if(!isSkin)anchor=vec3(-.34,.015,.375);
        }else{
          anchor=carried==='pitcher'?vec3(-.102,.976,.348):vec3(-.139,.979,.264);
          const arm=fall(-.113,-.061,p.x).mul(smoothstep(-.042,.022,p.z));
          const hand=fall(-.051,-.019,p.x).mul(smoothstep(.071,.206,p.z));
          weight=isSkin?max(arm,hand).mul(smoothstep(.881,.938,p.y)).mul(fall(1.112,1.285,p.y)):
            step(1.22,p.y).oneMinus();
          yaw=sin(time.mul(1.07).add(phase)).mul(.082).add(look.mul(.14));
          pitch=shift.mul(-.043).sub(.058).sub(speaking.mul(.067)).add(swing.mul(.061));
          pivot=anchor.add(vec3(lean.mul(.65).sub(.022).add(look.mul(.025)),
            shift.mul(.013).add(speaking.mul(.044)).add(beat.mul(.016)),
            speaking.mul(.025).add(.035).add(swing.mul(.03))));
          if(carried==='pitcher'&&isSkin){
            // Preserve the open hand from wrist to fingertips. The nearer
            // thigh has similar lateral reach but stays behind this elbow.
            const open=step(0,p.x);
            const base=mix(vec3(dx,dy,dz),bodyMotion,open);
            dx=base.x;dy=base.y;dz=base.z;
            const inset=fall(.915,1.044,p.y).mul(.034);
            weight=mix(weight,smoothstep(.196,.204,p.x.sub(inset)).mul(smoothstep(.795,.828,p.y))
              .mul(fall(1.01,1.18,p.y)),open);
            const elbow=vec3(.245,1.052,-.056);
            const shoulder=sin(phase.mul(4.49)).mul(.112).mul(rest).add(look.mul(.139))
              .sub(swing.mul(.055)).add(beat.mul(.021));
            const inhale=sin(time.mul(1.86).add(phase));
            const armLean=sin(phase.mul(7.21)).mul(.043).add(shift.mul(.021)).add(inhale.mul(.003)).mul(rest);
            const delta=vec3(armLean.mul(.95).add(.007).add(swing.mul(.008)),
              inhale.mul(.002).add(armLean.mul(.109)).sub(.007).add(shift.mul(.007)).add(swing.mul(swing).mul(.024))
                .add(speaking.mul(.023)).add(beat.mul(.01)),
              speed.mul(.002).add(.016).sub(swing.mul(.049)));
            anchor=mix(anchor,elbow,open);
            pivot=mix(pivot,rotate(elbow,shoulder).add(delta),open);
            yaw=mix(yaw,shoulder.add(.09).add(speaking.mul(.104)).add(emphasis.mul(.056)),open);
            pitch=mix(pitch,sin(time.mul(1.23).add(phase)).mul(-.072).sub(.083).sub(speaking.mul(.175))
              .sub(beat.mul(.14)).add(swing.mul(.18)).sub(identity.mul(.12)),open);
          }
        }
        const orient=v=>{
          const q=rotate(v,yaw);
          return vec3(q.x,q.y.mul(cos(pitch)).sub(q.z.mul(sin(pitch))),
            q.y.mul(sin(pitch)).add(q.z.mul(cos(pitch))));
        };
        if(isSkin&&!rig.longDrape)weight=weight.mul(sleeve);
        arms={weight,orient,target:pivot.add(orient(p.sub(anchor)))};
      }
    }
    const x = dot(offset, uniform(vec3(...rig.side))), y = dot(offset, uniform(vec3(...rig.up)));
    const z = dot(offset, uniform(vec3(...rig.front)));
    const face = smoothstep(-0.054, -0.012, z);
    if (isSkin || isEye) {
      const period = fract(phase.mul(1.62)).mul(1.93).add(2.86);
      const t = fract(time.div(period).add(phase)).mul(period);
      const blink = smoothstep(0.0, 0.068, t).mul(fall(0.078, 0.19, t));
      // Upper lid travels farther than the lower. Retract the cornea on closure.
      const eye = isEye ? float(1) : face.mul(fall(0.010, 0.021, abs(abs(x).sub(uniform(rig.spacing))))).mul(fall(0.007, 0.018, abs(y)));
      dy = dy.sub(y.add(0.0015).mul(eye).mul(blink).mul(isEye ? 0.88 : 1.03));
      if (isEye) {
        dz = dz.sub(blink.mul(0.004));
        // Dwell between quick glances. Speakers spend longer looking at the player.
        const look=sin(time.mul(1.34).add(phase)).add(sin(time.mul(.69).add(phase.mul(3.2))).mul(.67));
        const glance=smoothstep(-.13,.13,look).sub(.5);
        dx = dx.add(glance.mul(float(.00186).sub(speaking.mul(.00114))).mul(float(1).sub(attention.mul(.48))));
        dy = dy.add(emphasis.mul(.00034));
      }
    }
    if (isSkin || slot === 'mat_beard') {
      const corner = smoothstep(.009,.020,abs(x)).mul(fall(.024,.04,abs(x)))
        .mul(fall(.002,.017,abs(y.sub(uniform(rig.lip))))).mul(face);
      dy = dy.add(corner.mul(beat.mul(.0011).add(speaking.mul(.0003))));
      const hinge=y.sub(uniform(rig.lip)).sub(abs(x).mul(.078));
      // Feather the movement through the chin. A hard hinge across a
      // single row of vertices pulls the centre of the beard into a point.
      const jaw = face.mul(fall(0.016, 0.054, abs(x))).mul(fall(-.005, .001, hinge))
        .mul(smoothstep(-0.164, -0.101, y));
      const vowel = expression.x.mul(speaking);
      const pout = expression.y.mul(speaking).mul(face)
        .mul(fall(.005,.024,abs(y.sub(uniform(rig.lip))))).mul(fall(.016,.037,abs(x)));
      dx = dx.sub(x.mul(pout).mul(.065));
      dz = dz.add(pout.mul(.0015));
      const upper=face.mul(fall(.007,.021,abs(x))).mul(fall(.001,.008,abs(hinge.sub(.003))));
      dy = dy.sub(jaw.mul(vowel).mul(.0056)).add(upper.mul(vowel).mul(.00065));
      dz = dz.sub(jaw.mul(vowel).mul(.0013));
    }
    if (slot === 'mat_brows' || isSkin) {
      const brow = face.mul(fall(.004,.018,abs(y.sub(.015)))).mul(fall(.015,.032,abs(abs(x).sub(.031))));
      dy = dy.add(brow.mul(.0029).mul(float(1).sub(lr.mul(.27))).mul(emphasis));
    }
  }
  if(gaze&&(slot==='mat_skin'||slot==='mat_leather')){
    const feet=attribute('aCitSoles','vec4');
    const grade=mix(feet.x,feet.y,step(0,p.x)).add(dot(p.xz,feet.zw));
    dy=dy.add(grade.mul(fall(.11,.56,p.y)));
  }
  const delta=vec3(dx,dy,dz);
  const move=arms ? mix(delta,arms.target.sub(p),arms.weight) : delta;
  const world=v=>vec3(v.x.mul(motion.z).add(v.z.mul(motion.w)),v.y,v.z.mul(motion.z).sub(v.x.mul(motion.w)));
  const position = positionLocal.add(world(move));
  if (!gaze && !trial) return position;
  // Instancing has already rotated the normals. Twist in world yaw,
  // pitch in the actor's frame and carry the result into the lighting pass.
  return Fn(() => {
    const nx = normalLocal.x.mul(cos(turn)).add(normalLocal.z.mul(twistS));
    const nz = normalLocal.z.mul(cos(turn)).sub(normalLocal.x.mul(twistS));
    const f = nx.mul(motion.w).add(nz.mul(motion.z));
    const change = f.mul(cos(nod).sub(1)).add(normalLocal.y.mul(sin(nod)));
    const torso=vec3(nx.add(change.mul(motion.w)),
      normalLocal.y.mul(cos(nod)).sub(f.mul(sin(nod))), nz.add(change.mul(motion.z)));
    if (arms) {
      const v=normalLocal;
      const local=vec3(v.x.mul(motion.z).sub(v.z.mul(motion.w)),v.y,v.z.mul(motion.z).add(v.x.mul(motion.w)));
      normalLocal.assign(mix(torso,world(arms.orient(local)),arms.weight).normalize());
    } else normalLocal.assign(torso);
    return position;
  })();
}
