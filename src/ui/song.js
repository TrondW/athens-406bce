import {hydriaView,jarVisit} from '../living/market-arrival.js';
import * as THREE from 'three/webgpu';
import { people, scenes, endings, restoreStage, nextStage, speaker } from '../living/song.js';
import { reading, sampleReading } from '../living/diction.js';
import { expression } from '../living/acting.js';
import {porchVisit,oliveGateVisit} from '../arch/erechtheion-plan.js';
import { fantasy } from '../data/period.js';

const saveKey = 'athens.song.1';
const stops = [
  ['Street of the Tripods', 'The price of a chorus',
    'A wealthy sponsor helped pay for a chorus. A bronze tripod could commemorate victory. The bases here are conjectural. The famous monument of Lysikrates belongs to 335–334 BCE.',
    [218.5, 62.5, -0.29, 0.045]],
  ['Acropolis', 'Six maidens',
    'Look up at the south porch of the Erechtheion. Six carved women support the roof. Work on this Ionic temple spanned 421–406 BCE. This scene imagines it newly finished.',
    porchVisit],
  ['Pandroseion', 'Athena’s gift',
    'In the founding myth Athena gave the city an olive tree. Look through the gate west of the Erechtheion. The tree belongs to the sanctuary tradition. The steps, flowers and shape of the canopy are imagined.',
    oliveGateVisit],
];

const byId = id => document.getElementById(id);
const show = (el, value) => { if (el.hidden === value) el.hidden = !value; };
const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

export class Song {
  constructor({ engine, walker, residents, audio, collision, travel, festival, storyEnabled = true }) {
    Object.assign(this, { engine, walker, residents, audio, collision, travel, festival });
    this.panel = byId('scene');
    this.hud = byId('explore');
    this.prompt = byId('speak');
    this.tracker = byId('objective');
    this.bearing = byId('bearing');
    this.marker = new THREE.Vector3();
    this.note = byId('field-note');
    byId('dismiss-note').onclick = () => { this.note.hidden = true; };
    byId('next-stop').onclick = () => this.stop((this.stopIndex + 1) % stops.length);
    this.options = byId('responses');
    this.strings = byId('strings');
    this.open = false;
    this.stage = 0;
    try { this.stage = restoreStage(localStorage.getItem(saveKey)); } catch {}
    this.storyEnabled = storyEnabled;
    this.tracking = storyEnabled;
    this.tracker.hidden = !storyEnabled;
    if(storyEnabled)this.festival.finish(this.stage, false);
    this.tracker.onclick = () => this.journal();
    byId('journal').onclick = () => this.journal();
    this.prompt.onclick = () => this.talk();
    byId('leave').onclick = () => this.close();
    byId('repeat').onclick = () => this.listen();
    for (let i = 1; i <= 5; i++) {
      const b = document.createElement('button');
      b.textContent = i;
      b.style.setProperty('--length', (43 - i * 4) + 'px');
      b.onclick = () => this.pluck(i);
      this.strings.append(b);
    }
  }

  save(stage) {
    this.stage = stage;
    try { localStorage.setItem(saveKey, String(stage)); } catch {}
  }

  close() {
    if (this.actor) this.actor.speaking = false;
    expression.value.set(0,0,0,0);
    this.script = null;
    if (this.cameraStart) {
      const c = this.engine.camera;
      c.fov = this.cameraStart.fov;
      c.updateProjectionMatrix();
      if (this.engine.post) {
        const u=this.engine.post.uniforms;
        u.focusBlend.value = 0;
        if (u.inspectionLens) u.inspectionLens.value=0;
      }
    }
    this.inspecting = null;
    this.panel.classList.remove('inspecting');
    byId('source-photo').hidden = true;
    this.actor = this.cameraStart = this.lesson = this.playback = null;
    this.open = false;
    this.panel.hidden = true;
    document.body.classList.remove('reading');
    this.walker.suspendInput();
    document.activeElement?.blur();
  }

  page(label, title, line, choices, book = false) {
    if (!this.open) this.walker.suspendInput();
    this.note.hidden = true;
    this.open = true;
    document.body.classList.add('reading');
    this.panel.classList.toggle('book', book);
    this.panel.hidden = false;
    this.hud.hidden = true;
    this.lesson = this.playback = null;
    if (this.actor) {
      this.script = reading(line);
      this.elapsed = 0;
      this.actor.speaking = this.script.duration>0;
    }
    setText(byId('scene-label'), label);
    setText(byId('scene-title'), title);
    setText(byId('scene-line'), line);
    byId('lyre').hidden = true;
    this.options.replaceChildren();
    for (const [text, fn] of choices) {
      const b = document.createElement('button');
      b.textContent = text;
      b.onclick = fn;
      this.options.append(b);
    }
    this.options.firstChild?.focus({ preventScroll: true });
  }

  journal() {
    if (this.actor || this.inspecting) return;
    const s = scenes[this.stage], end = endings[this.stage];
    const buttons = !this.storyEnabled ? [] : s ? [
      ['Travel to ' + people[s.id][0], () => {
        const r = this.residents.get(s.id);
        const [x,z] = s.drop;
        this.close();
        this.travel(x, z, Math.atan2(x - r.x, z - r.z), -0.035);
      }],
      [this.tracking ? 'Hide the trail' : 'Show the trail', () => { this.tracking = !this.tracking; this.close(); }],
    ] : [
      ['Hear the dedication', () => this.play(end.notes)],
      ['Revisit the choice', () => {
        this.save(3);
        this.festival.finish(3, false);
        this.journal();
      }],
    ];
    buttons.push(['Explore three historical stops', () => this.stop(0)]);
    if (this.jar) buttons.push(['Visit the painted water jar', () => {
      this.close();
      this.travel(...jarVisit);
      this.inspectJar();
    }]);
    buttons.push(['Return to Athens', () => this.close()]);
    if(!this.storyEnabled){
      this.page('Athens   /   406 BCE','Field notes',
        'Visit the Street of the Tripods, the Acropolis and the olive tree at the Pandroseion.',buttons,true);
      return;
    }
    this.page('Athens   /   406 BCE   ·   A fictional story', 'A Song for Two',
      s ? s.place + '   ·   ' + s.goal + '. ' + ['A copyist has a question about a song.', 'Look for the woman carrying a jug beside the cart.', 'Her sister sells garlands in the Agora.', 'The chorus is waiting in the orchestra.'][this.stage]
        : end.title + '   ·   ' + end.line, buttons, true);
  }

  stop(i) {
    const [place, title, note, drop] = stops[i];
    this.page('0' + (i+1) + '   /   03     ·     ' + place, title,
      note + (fantasy ? ' Imagined monuments are enabled.' : ''), [
        ['Visit ' + place, () => {
          this.close();
          this.travel(...drop);
          this.stopIndex = i;
          this.note.hidden = false;
          setText(byId('place'), place + '   /   ' + title);
          setText(byId('note'), note);
        }],
        ['Next   ·   ' + stops[(i+1)%3][1], () => this.stop((i+1)%3)],
        ['Journal', () => this.journal()],
      ], true);
  }

  get jar() {
    const group = this.festival.group;
    if (!group?.userData.hydria) return null;
    return this.hydria ??= group.getObjectByProperty('uuid', group.userData.hydria);
  }

  jarAhead() {
    const jar = this.jar;
    if (!jar) return null;
    const { worldPos, lookDir } = this.walker;
    const v = this.marker.copy(jar.position);
    v.y += .23;
    v.sub(worldPos);
    if (v.lengthSq() > 2.45 ** 2 || v.normalize().dot(lookDir) < .961) return null;
    const { x, y, z } = jar.position;
    return this.collision.raycastCameraArm(worldPos.x, worldPos.y, worldPos.z, x, y + .23, z, .02) < 1 ? null : jar;
  }

  startCloseup() {
    const { camera, worldRoot } = this.engine;
    this.cameraStart = { pos: camera.position.clone().sub(worldRoot.position), rot: camera.quaternion.clone(), fov: camera.fov, time: 0 };
  }

  inspectJar() {
    this.inspecting = this.jar;
    this.panel.classList.add('inspecting');
    this.orbit = 0;
    this.startCloseup();
    const source = byId('source-photo');
    byId('jar-photo').src = this.inspecting.material.map.image.src;
    const showJar = photo => {
      source.hidden = !photo;
      this.page('Attica   /   c. 430 BCE', 'A gift for the bride',
        photo ? 'Attributed to the Orpheus Painter. The wedding scene circles the original jar. This photograph gives us one view, so the model leaves the unseen figures unpainted.'
              : 'Find the small winged figure. Eros is offering the bride a pair of shoes. This painted water jar, or hydria, stands just over 42 cm tall. Its place at this stall is imagined.',
        [[photo ? 'View the jar in Athens' : 'See the museum photograph', () => showJar(!photo)],
         ['Return to the street', () => this.close()]]);
    };
    showJar(false);
    return true;
  }

  talk() {
    if (this.open) return false;
    if (this.jarAhead()) return this.inspectJar();
    const r = speaker(this.residents, this.walker.worldPos, this.walker.lookDir, this.collision);
    if (!r) return false;
    this.actor = r;
    this.startCloseup();
    const s = scenes[this.stage], end = endings[this.stage];
    const [name, role, idle] = people[r.id];
    if (s?.id === r.id) {
      this.page(role, name, s.line, [[s.action, () => {
        if (s.notes) this.learn(s);
        else { this.save(1); this.close(); }
      }], ['Later', () => this.close()]]);
    } else {
      const reprise = end && r.id === 'philon';
      const previous = scenes.findIndex(scene => scene.id === r.id);
      const reminder = previous >= 0 && previous < this.stage && scenes[previous].after;
      this.page(role, name, (reprise ? end.line : end?.[r.id]) || reminder || idle,
        [...(reprise ? [['Play it again', () => this.play(end.notes)]] : []), ['Farewell', () => this.close()]]);
    }
    return true;
  }

  learn(s) {
    this.page(people[s.id][0] + '   /   Lyre', ['','The call','The answer','The rehearsal'][this.stage], '', []);
    this.lesson = s;
    this.actor.speaking = false;
    byId('lyre').hidden = false;
    this.strings.firstChild.focus();
    this.listen();
  }

  play(notes) {
    this.playback = { notes, cursor: 0, wait: 0 };
  }

  listen() {
    this.played = '';
    setText(byId('scene-line'), 'Listen, then repeat the notes.');
    this.play(this.lesson.notes);
    byId('phrase').replaceChildren(...this.lesson.notes.map(n => {
      const el = document.createElement('span');
      el.textContent = n;
      return el;
    }));
  }

  pluck(n) {
    if (!this.lesson || this.playback) return;
    const s = this.lesson;
    this.audio.pluck(n);
    const idx = this.played.length, cell = byId('phrase').children[idx];
    this.flash(n);
    if (n !== s.notes[idx]) {
      cell.className = 'miss';
      setText(byId('scene-line'), 'Hold there. Try string ' + s.notes[idx] + '.');
      return;
    }
    setText(byId('scene-line'), 'Keep playing…');
    cell.className = 'played';
    this.played += n;
    if (this.played.length < s.notes.length) return;
    const [name, role] = people[s.id];
    const finish = choice => {
      const result = nextStage(this.stage, s.id, this.played, choice);
      this.save(result);
      this.festival.finish(result, true);
      this.page('A Song for Two   /   Complete', endings[result].title, endings[result].line, [['Return to Athens', () => this.close()]]);
      this.play(endings[result].notes);
    };
    if (s.id === 'philon') {
      this.page(role, name, s.after, Object.entries(endings).map(([key, end]) => [end.answer, () => finish(key)]));
    } else {
      this.save(nextStage(this.stage, s.id, this.played));
      this.page(role, name, s.after, [['Continue', () => this.close()]]);
    }
  }

  flash(n) {
    this.strings.children[n-1].animate?.([{ color: '#fff4ac', transform: 'translateY(-5px)' }, {transform: 'none'}], 340);
  }

  key(e) {
    const code = e.code;
    if (e.repeat || e.metaKey || e.ctrlKey) return;
    if (code === 'Escape' || code === 'KeyJ') this.close();
    else if (code === 'KeyM') this.audio.toggleMute();
    else if (this.lesson && /^(Digit|Numpad)[1-5]$/.test(code)) this.pluck(Number(code.at(-1)));
    else if (this.lesson && code === 'KeyR') this.listen();
    else if (code === 'Tab' || code.startsWith('Arrow')) this.move(e.shiftKey || ['ArrowLeft','ArrowUp'].includes(code) ? -1 : 1);
    else if (code === 'Enter' || code === 'Space') this.confirm();
    else return;
    e.preventDefault();
  }

  move(step) {
    const buttons = [...this.panel.querySelectorAll('button')].filter(b => !b.closest('[hidden]'));
    buttons[(buttons.indexOf(document.activeElement) + step + buttons.length) % buttons.length]?.focus();
  }
  confirm() {
    if (this.panel.contains(document.activeElement)) document.activeElement.click();
  }
  gamepad(action) {
    if (action === 'map_confirm') this.confirm();
    if (action === 'map_prev') this.move(-1);
    if (action === 'map_next') this.move(1);
    if (action === 'close_modal' || action === 'map') this.close();
  }

  frame(dt) {
    const { camera } = this.engine, actor = this.actor;
    const target = new THREE.Vector3(actor.x, actor.y + actor.head, actor.z);
    const eye = this.walker.worldPos.clone().sub(target);
    eye.y = 0;
    const distance = Math.max(.36,Math.min(eye.length(), 1.8));
    if (eye.lengthSq()<1e-8) eye.set(Math.sin(actor.yaw||0),0,Math.cos(actor.yaw||0));
    eye.setLength(distance).add(target);
    eye.y += 0.015;
    // Off-axis composition leaves room for the text while keeping the lens
    // on the unobstructed line between the player and the performer.
    const wide = window.innerWidth > 880;
    target.y -= wide ? .098 : .25;
    if (wide) {
      const shift = Math.min(.26, camera.aspect * .104) / distance;
      target.x += (eye.z - actor.z) * shift;
      target.z -= (eye.x - actor.x) * shift;
    }
    const fov = Math.min(77, THREE.MathUtils.radToDeg(2 * Math.atan((wide ? .393 : .63) / distance)));
    // The eyes sit forward of the actor's pivot. Focus in camera space
    // since the speaker is deliberately framed to one side.
    const axial = new THREE.Vector3(actor.x, actor.y+actor.head, actor.z)
      .sub(eye).dot(target.clone().sub(eye).normalize());
    this.compose(dt, eye, target, Math.max(.26,axial-.04), fov);
    this.elapsed += dt;
    actor.speaking = this.elapsed < this.script?.duration && !this.lesson && !this.playback;
    sampleReading(actor.speaking ? this.script : null,this.elapsed,expression.value);
  }

  frameJar(dt) {
    // Pause secondary motion without resetting the current inspection angle.
    // Keep the deliberate entrance transition and responsive framing intact.
    if (!this.walker.reducedMotion) this.orbit += dt;
    const wide = window.innerWidth > 880 || (window.innerHeight <= 520 && window.innerWidth > window.innerHeight);
    const view = hydriaView(this.orbit,this.engine.camera.aspect,wide);
    const at = offset => new THREE.Vector3(...offset).add(this.inspecting.position);
    this.compose(dt, at(view.eye), at(view.target), view.focus, view.vfov);
  }

  compose(dt, eye, target, distance, fov) {
    const { camera, worldRoot, post } = this.engine, start = this.cameraStart;
    const end = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eye, target, camera.up));
    start.time = Math.min(1, start.time + dt / 0.64);
    const t = THREE.MathUtils.smootherstep(start.time, 0, 1);
    camera.position.lerpVectors(start.pos, eye, t).add(worldRoot.position);
    camera.quaternion.slerpQuaternions(start.rot, end, t);
    camera.fov = THREE.MathUtils.lerp(start.fov, fov, t);
    camera.updateProjectionMatrix();
    if (this.walker._avatarGroup) this.walker._avatarGroup.visible = false;
    if (post) {
      post.uniforms.focusDistance.value = distance;
      post.uniforms.focusBlend.value = t * (this.inspecting ? .97 : .95);
      if (post.uniforms.inspectionLens) {
        const halfHFovTan=camera.aspect*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5));
        post.uniforms.inspectionLens.value=Math.min(this.inspecting ? .035 : .058,.018/halfHFovTan);
      }
    }
  }

  update(dt, visible) {
    if (this.actor) this.frame(dt);
    else if (this.inspecting) this.frameJar(dt);
    const p = this.playback;
    if (p && (p.wait -= dt) <= 0) {
      if (this.lesson) {
        const cells = byId('phrase').children;
        if (p.cursor) cells[p.cursor-1].className = '';
        if (p.cursor < p.notes.length) {
          this.flash(p.notes[p.cursor]);
          cells[p.cursor].className = 'lit';
        } else setText(byId('scene-line'), 'Your turn. Play the notes in order.');
      }
      if (p.cursor < p.notes.length) {
        this.audio.pluck(p.notes[p.cursor++]);
        p.wait = p.cursor === 4 ? 0.74 : 0.41;
      } else this.playback = null;
    }
    const w = this.walker;
    show(this.hud, visible && !this.open);
    if (this.hud.hidden) { this.near = null; return; }
    this.near = w.active && (this.jarAhead() || speaker(this.residents, w.worldPos, w.lookDir, this.collision));
    show(this.prompt, Boolean(this.near));
    if (this.near) setText(this.prompt, (w.activeInputDevice === 'gamepad' ? 'X' : 'E') + (this.near === this.jar ? '     Inspect the water jar' : '     Talk to ' + people[this.near.id][0]));
    if (!this.note.hidden) {
      const [x,z] = stops[this.stopIndex][3];
      if (!w.active || Math.hypot(w.worldPos.x-x, w.worldPos.z-z) > 22) this.note.hidden = true;
    }
    const s = scenes[this.stage];
    show(this.tracker, Boolean(this.note.hidden && this.tracking && s && w.active));
    let marked = false;
    if (!this.tracker.hidden) {
      const r = this.residents.get(s.id);
      if (!r) return;
      const x = r.x - w.worldPos.x, z = r.z - w.worldPos.z;
      const bearing = Math.atan2(w.lookDir.x*z - w.lookDir.z*x, w.lookDir.x*x + w.lookDir.z*z);
      const heading = Math.abs(bearing) < .32 ? '' : bearing < 0 ? '◀' : '▶';
      if (this.near !== r && Math.hypot(x,z) < 60 && Math.abs(bearing) < 1.4) {
        const cam = this.engine.camera;
        cam.updateMatrixWorld();
        const n = this.marker.set(r.x, r.y + r.head + .38, r.z).add(this.engine.worldRoot.position).project(cam);
        if (n.z < 1 && Math.abs(n.x) < .95 && Math.abs(n.y) < .86) {
          marked = true;
          this.bearing.style.left = (50 + n.x*50) + '%';
          this.bearing.style.top = (50 - n.y*50) + '%';
        }
      }
      setText(byId('goal'), s.goal);
      setText(byId('range'), Math.round(Math.hypot(x,z)) + ' m ' + heading);
    }
    show(this.bearing, marked);
  }
}
