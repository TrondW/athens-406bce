#!/usr/bin/env node
// Live Automated Controls, Camera & Solid-Collision Playtest Harness for Golden Age Athens (406 BCE).
// Tests Keyboard-Only, Keyboard+Mouse, Gamepad, Movement Physics, 3rd-Person Spring-Arm Wall Pullback,
// Procedural House Wall Blocking & 45° Wall-Sliding, Enterable Closed/Open Doorways & Interior Walls,
// Monument Plinths, and Themistoclean Wall vs Open Dipylon Gate — saving full telemetry + 6 screenshots!
//
// Usage: node tools/verify-controls.mjs --round 1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const rIdx = args.indexOf('--round');
const ROUND = rIdx >= 0 && args[rIdx + 1] ? String(args[rIdx + 1]) : '1';
const OUT_DIR = path.join(ROOT, 'out', 'controls_audit', `r${ROUND}`);
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];
const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('No Chrome/Edge binary found');

async function main() {
  const server = await startServer(0, ROOT);
  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    args: [
      '--enable-unsafe-webgpu',
      '--use-angle=metal',
      '--enable-features=Vulkan,WebGPU',
      '--ignore-gpu-blocklist',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--window-size=1280,720',
    ],
  });

  try {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
    const errors = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));

    const t0 = Date.now();
    // Test the EXACT default interactive URL `/`!
    await page.goto(`http://127.0.0.1:${server.port}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__READY === true, { timeout: 120000 });
    const bootSec = Number(((Date.now() - t0) / 1000).toFixed(2));

    // Helper: deterministically step walker + streamers + render N frames at 60Hz (dt=1/60)
    const stepFrames = async (n, dt = 1 / 60) => {
      return page.evaluate(async ({ n, dt }) => {
        const engine = window.__ATHENS;
        const walker = window.__WALKER;
        const streamer = window.__STREAMER;
        window.__setLoopPaused?.(true);
        for (let i = 0; i < n; i++) {
          walker.update(dt);
          streamer.update(walker.worldPos, walker.velocity, walker.lookDir, engine.time, dt);
          engine.time += dt;
        }
        window.__syncHud?.();
        engine.renderFrame(0, null);
        const dev = engine?.renderer?.backend?.device;
        if (dev?.queue?.onSubmittedWorkDone) await dev.queue.onSubmittedWorkDone();
        const hudRect = document.getElementById('hud')?.getBoundingClientRect();
        const hintRect = document.getElementById('walk-hint')?.getBoundingClientRect();
        const pillText = document.getElementById('context-pill')?.classList?.contains('visible')
          ? (document.getElementById('context-pill')?.textContent || '') : '';
        return {
          x: Number(walker.worldPos.x.toFixed(3)),
          y: Number(walker.worldPos.y.toFixed(3)),
          z: Number(walker.worldPos.z.toFixed(3)),
          feetY: Number(walker._feetY.toFixed(3)),
          yaw: Number(walker.yaw.toFixed(3)),
          pitch: Number(walker.pitch.toFixed(3)),
          avatarYaw: Number(walker._avatarYaw.toFixed(3)),
          avatarVisible: Boolean(walker._avatarGroup?.visible),
          vx: Number(walker.velocity.x.toFixed(3)),
          vz: Number(walker.velocity.z.toFixed(3)),
          speed: Number(Math.hypot(walker.velocity.x, walker.velocity.z).toFixed(3)),
          fov: Number(engine.camera.fov.toFixed(2)),
          eyeHeight: Number(walker.eyeHeight.toFixed(3)),
          isCrouching: walker.isCrouching,
          isGrounded: walker._isGrounded,
          thirdPerson: walker.thirdPerson,
          armFrac: Number(walker._lastArmFraction.toFixed(3)),
          armDist: Number(walker._currentArmDist.toFixed(3)),
          hitTag: walker.lastCollision?.hitTag || null,
          hitCount: walker.lastCollision?.hitCount || 0,
          inside: window.__INTERIORS?.stats?.insideBuilding || null,
          inputDevice: walker.activeInputDevice,
          hintText: document.getElementById('walk-hint')?.textContent || '',
          pillText,
          hudGapPx: (hudRect && hintRect && hintRect.width > 0) ? Math.round(hintRect.left - hudRect.right) : 999,
        };
      }, { n, dt });
    };

    const telemetry = { round: ROUND, bootSec, colliderCount: 0, checks: {} };

    // 1. Default Interactive Spawn Check
    const spawnState = await page.evaluate(() => {
      const w = window.__WALKER;
      const cw = window.__COLLISIONS;
      return {
        active: w.active,
        x: Number(w.worldPos.x.toFixed(2)),
        z: Number(w.worldPos.z.toFixed(2)),
        distToShrine: Number(Math.hypot(w.worldPos.x - 220.0, w.worldPos.z - 53.5).toFixed(2)),
        staticColliders: cw?.staticCount || 0,
        hintText: document.getElementById('walk-hint')?.textContent || '',
      };
    });
    telemetry.colliderCount = spawnState.staticColliders;
    telemetry.checks.spawn = spawnState;
    const spawnSnap = await stepFrames(4);
    spawnState.pillText = spawnSnap.pillText;
    spawnState.hudGapPx = spawnSnap.hudGapPx;
    spawnState.hudNoOverlap = spawnSnap.hudGapPx >= 12;
    await page.screenshot({ path: path.join(OUT_DIR, '01_spawn_open_street.png') });

    // 2. Keyboard-Only Controls: Arrow Keys Look (Yaw + Pitch), WASD Sprint, Crouch, Jump & Buffer
    const yawBefore = (await stepFrames(2)).yaw;
    await page.keyboard.down('ArrowRight');
    const afterArrowRight = await stepFrames(28); // ~0.47s
    await page.keyboard.up('ArrowRight');
    await page.keyboard.down('ArrowUp');
    const afterArrowUp = await stepFrames(20);
    await page.keyboard.up('ArrowUp');

    // Sprint forward with Shift + W
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    const afterSprint = await stepFrames(35);
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ShiftLeft');
    await stepFrames(20); // decelerate cleanly

    // Crouch toggle & Jump auto-uncrouch
    await page.keyboard.press('KeyC');
    const afterCrouch = await stepFrames(25);
    await page.keyboard.press('Space');
    const midJump = await stepFrames(8);
    const landed = await stepFrames(42);

    telemetry.checks.keyboardOnly = {
      arrowRightYawDeltaDeg: Number((((afterArrowRight.yaw - yawBefore) * 180) / Math.PI).toFixed(1)),
      arrowUpPitchDeg: Number(((afterArrowUp.pitch * 180) / Math.PI).toFixed(1)),
      sprintSpeedMs: afterSprint.speed,
      sprintFov: afterSprint.fov,
      crouchEyeH: afterCrouch.eyeHeight,
      jumpUncrouched: !midJump.isCrouching,
      jumpAirborne: !midJump.isGrounded,
      jumpPeakGainM: Number((midJump.feetY - afterCrouch.feetY).toFixed(2)),
      landedGrounded: landed.isGrounded,
    };

    // 3. Mouse Drag-Look & Scroll-Wheel 1st <-> 3rd Person Zoom
    await page.evaluate(() => { window.__WALKER.enterAt(218.5, 62.5, -0.22, -0.02); });
    const preDrag = await stepFrames(2);
    await page.mouse.move(640, 360);
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(760, 320, { steps: 6 });
    await page.mouse.up({ button: 'left' });
    const postDrag = await stepFrames(2);
    await page.mouse.wheel({ deltaY: 120 });
    const afterWheelOut = await stepFrames(12);
    await page.mouse.wheel({ deltaY: -120 });
    await page.mouse.wheel({ deltaY: -120 });
    const afterWheelIn = await stepFrames(12);

    telemetry.checks.mouse = {
      dragYawDeltaDeg: Number((((postDrag.yaw - preDrag.yaw) * 180) / Math.PI).toFixed(1)),
      dragPitchDeltaDeg: Number((((postDrag.pitch - preDrag.pitch) * 180) / Math.PI).toFixed(1)),
      wheelZoomedTo3rd: afterWheelOut.thirdPerson,
      wheelArmDist: afterWheelOut.armDist,
      wheelZoomedBackTo1st: !afterWheelIn.thirdPerson,
    };

    // 4. Gamepad Analog Movement, Right-Stick Look, Y Camera Toggle & Adaptive HUD
    await page.evaluate(() => {
      window.__WALKER.enterAt(218.5, 62.5, -0.22, -0.02);
      // Press Y (button 3) to toggle 3rd-person, push Left Stick 55% forward & Right Stick 45% right
      const btns = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
      btns[3] = { pressed: true, value: 1 };
      window.__WALKER.setVirtualGamepad({ id: 'Xbox Wireless Controller (Virtual)', connected: true, axes: [0, -0.55, 0.45, -0.15], buttons: btns });
    });
    await stepFrames(2);
    const padWalk = await page.evaluate(async () => {
      const btns = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
      window.__WALKER.setVirtualGamepad({ id: 'Xbox Wireless Controller (Virtual)', connected: true, axes: [0, -0.55, 0.45, 0], buttons: btns });
      return true;
    });
    const padState = await stepFrames(24);
    await page.screenshot({ path: path.join(OUT_DIR, '02_gamepad_hud_3rd_person.png') });
    // Also test Gamepad Orbit Mode (Left Stick fly + Right Stick orbit) & Keyboard Map fast-travel!
    await page.evaluate(() => {
      window.__WALKER.exitToOrbit();
      const btns = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
      window.__WALKER.setVirtualGamepad({ id: 'Xbox Wireless Controller (Virtual)', connected: true, axes: [0.5, -0.6, 0.55, 0], buttons: btns });
    });
    const orbitPre = await page.evaluate(() => { const p = window.__ATHENS.camera.position; return { x: p.x, z: p.z }; });
    await stepFrames(18);
    const orbitPost = await page.evaluate(() => { const p = window.__ATHENS.camera.position; return { x: p.x, z: p.z }; });
    const gamepadOrbitMovedM = Number(Math.hypot(orbitPost.x - orbitPre.x, orbitPost.z - orbitPre.z).toFixed(2));
    await page.evaluate(() => { window.__WALKER.setVirtualGamepad(null); window.__WALKER.enterAt(218.5, 62.5, -0.22, -0.02); window.__WALKER.setThirdPerson(false); });

    // Keyboard-Only Map fast-travel check (`N` -> `ArrowRight` -> `Enter`)
    await page.keyboard.press('KeyN');
    const mapWasOpen = await page.evaluate(() => window.__MAP.isOpen);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    const afterMapTravel = await stepFrames(4);

    telemetry.checks.gamepad = {
      detectedDevice: padState.inputDevice,
      thirdPersonViaY: padState.thirdPerson,
      armDistDefaultM: padState.armDist,
      analogWalkSpeedMs: padState.speed,
      hintShowsGamepad: padState.hintText.includes('Gamepad'),
      hudNoOverlap: padState.hudGapPx >= 12,
      rightStickTurned: Math.abs(padState.yaw - (-0.22)) > 0.15,
      gamepadOrbitMovedM,
      gamepadOrbitWorks: gamepadOrbitMovedM > 2.0,
    };
    telemetry.checks.keyboardMapFastTravel = {
      mapOpened: mapWasOpen,
      mapClosedAfterEnter: await page.evaluate(() => !window.__MAP.isOpen),
      fastTraveledAwayFromTripods: Math.hypot(afterMapTravel.x - 218.5, afterMapTravel.z - 62.5) > 25.0,
    };

    // 5. Solid Monument Plinth Collision (2.3 m square tripod base @ 220, 53.5)
    await page.evaluate(() => {
      // Stand 4m west of tripod facing directly East (-Math.PI/2 -> +X)
      window.__WALKER.enterAt(216.0, 53.5, -Math.PI * 0.5, -0.02);
    });
    await page.keyboard.down('KeyW');
    const shrineHit = await stepFrames(65);
    await page.keyboard.up('KeyW');
    const shrineDist = Number(Math.hypot(shrineHit.x - 220.0, shrineHit.z - 53.5).toFixed(2));
    telemetry.checks.monumentCollision = {
      finalX: shrineHit.x, finalZ: shrineHit.z,
      distFromCenterM: shrineDist,
      // 1.15 m half-width viewed along the diagonal + 0.42 m capsule.
      blockedCleanly: Math.abs(shrineDist - (1.15 * Math.SQRT2 + .42)) < .04
        && shrineHit.hitCount > 0 && shrineHit.hitTag === 'monument:tripod',
      hitTag: shrineHit.hitTag,
    };

    // 6. Solid Procedural House Wall Blocking + 45° Tangential Wall-Sliding (on an open street-facing house!)
    const houseTest = await page.evaluate(() => {
      const cw = window.__COLLISIONS;
      const w = window.__WALKER;
      // Pick a solid street-facing procedural house whose +Z facade has >= 5m unobstructed street along +X tangent!
      let picked = null;
      const seen = new Set();
      for (const bucket of cw.grid.values()) {
        for (const c of bucket) {
          if (seen.has(c) || c.tag !== 'house' || c.halfW < 3.4 || c.halfD < 3.0) continue;
          seen.add(c);
          if (Math.hypot(c.cx - 155, c.cz + 220) > 120) continue;
          // Check 3 points along the +Z street frontage (x = -1, +1, +3.5m) are clear & level street!
          const zOut = c.halfD + 1.8;
          let clear = true;
          let yBase = null;
          for (const lx of [-0.5, 1.5, 3.5]) {
            const wx = c.cx + lx * c.cosR + zOut * c.sinR;
            const wz = c.cz - lx * c.sinR + zOut * c.cosR;
            const gy = w._groundYAt(wx, wz);
            if (yBase === null) yBase = gy;
            if (Math.abs(gy - yBase) > 0.65) { clear = false; break; }
            const r = cw.resolveCapsule(wx, wz, gy, 0.55, 1.72, null);
            if (r.hitCount > 0) { clear = false; break; }
          }
          if (clear) { picked = c; break; }
        }
        if (picked) break;
      }
      if (!picked) return null;
      const startLocalZ = picked.halfD + 2.2;
      const sx = picked.cx + startLocalZ * picked.sinR;
      const sz = picked.cz + startLocalZ * picked.cosR;
      const inWorldX = -picked.sinR;
      const inWorldZ = -picked.cosR;
      const yawStraight = Math.atan2(-inWorldX, -inWorldZ);
      window.__WALKER.enterAt(sx, sz, yawStraight, -0.02);
      return { cx: picked.cx, cz: picked.cz, halfW: picked.halfW, halfD: picked.halfD, cosR: picked.cosR, sinR: picked.sinR, yawStraight };
    });
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    const wallDirect = await stepFrames(55);
    // Rotate 45° diagonally toward the open +X street tangent against the wall to verify silky wall-sliding!
    await page.evaluate((yawDiag) => { window.__WALKER.yaw = yawDiag; }, houseTest.yawStraight - 0.78);
    const wallSlide = await stepFrames(48);
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ShiftLeft');
    await page.screenshot({ path: path.join(OUT_DIR, '03_wall_collision_slide.png') });

    const toLocalDist = (st) => {
      const dx = st.x - houseTest.cx;
      const dz = st.z - houseTest.cz;
      const lx = dx * houseTest.cosR - dz * houseTest.sinR;
      const lz = dx * houseTest.sinR + dz * houseTest.cosR;
      return { lx: Number(lx.toFixed(2)), lz: Number(lz.toFixed(2)) };
    };
    const locDirect = toLocalDist(wallDirect);
    const locSlide = toLocalDist(wallSlide);
    const slideDeltaM = Number(Math.hypot(wallSlide.x - wallDirect.x, wallSlide.z - wallDirect.z).toFixed(2));
    telemetry.checks.proceduralHouseCollision = {
      houseHalfD: Number(houseTest.halfD.toFixed(2)),
      directLocalZ: locDirect.lz,
      blockedWithoutPenetration: locDirect.lz >= houseTest.halfD + 0.30,
      hitTag: wallDirect.hitTag,
      diagonalSlideDistM: slideDeltaM,
      smoothWallSlide: slideDeltaM >= 1.8 && locSlide.lz >= houseTest.halfD + 0.25,
    };

    // 7. Enterable Building (House of Nikias): Closed Door Blocks -> Press E Opens -> Walk Inside -> Interior Back Wall Blocks!
    const nikias = await page.evaluate(() => {
      const e = window.__INTERIORS.setDoorOpen('house-of-nikias', false, true);
      const s = e.spec;
      const sinR = Math.sin(s.rotY);
      const cosR = Math.cos(s.rotY);
      // Stand 2.6m straight outside front doorway (+localZ = +d/2 + 2.6) facing directly INWARD (-localZ)!
      const sx = s.x + (s.d * 0.5 + 2.6) * sinR;
      const sz = s.z + (s.d * 0.5 + 2.6) * cosR;
      const inYaw = Math.atan2(sinR, cosR); // fwd = (-sin(yaw), -cos(yaw)) = (-sinR, -cosR) = inward!
      window.__WALKER.enterAt(sx, sz, inYaw, -0.02);
      return { sx, sz, inYaw, doorX: e.doorWorldX, doorZ: e.doorWorldZ };
    });
    await page.keyboard.down('KeyW');
    const closedDoorAttempt = await stepFrames(48);
    await page.keyboard.up('KeyW');
    await page.screenshot({ path: path.join(OUT_DIR, '04_closed_door_blocked.png') });

    // Now press E to open door, wait for swing, and walk straight inside the sunlit courtyard!
    await page.keyboard.press('KeyE');
    await stepFrames(35);
    await page.keyboard.down('KeyW');
    const walkedInside = await stepFrames(50);
    await page.keyboard.up('KeyW');
    await page.screenshot({ path: path.join(OUT_DIR, '05_open_door_inside_courtyard.png') });
    // Now keep walking straight into the solid back wall to verify interior walls stay 100% solid!
    await page.keyboard.down('KeyW');
    const hitBackWall = await stepFrames(95);
    await page.keyboard.up('KeyW');

    telemetry.checks.enterableDoorAndInterior = {
      closedDoorBlocked: closedDoorAttempt.inside === null && closedDoorAttempt.hitTag === 'door:house-of-nikias',
      closedDoorHitTag: closedDoorAttempt.hitTag,
      openedAndEnteredInside: walkedInside.inside !== null,
      insideName: walkedInside.inside,
      noXrayPillInside: !walkedInside.pillText.includes('Aqueduct'),
      interiorBackWallBlocked: hitBackWall.inside !== null && hitBackWall.hitTag === 'enterable-wall:house-of-nikias',
      backWallHitTag: hitBackWall.hitTag,
    };

    // 8. 3rd-Person Spring-Arm Wall Collision + Clean Avatar Hide (<1.18m) + Idle Free Camera Orbit Check
    await page.evaluate(() => {
      const e = window.__INTERIORS.entries.find((x) => x.spec.id === 'house-of-nikias');
      const s = e.spec;
      const cosR = Math.cos(s.rotY);
      const sinR = Math.sin(s.rotY);
      const sx = s.x + (-3.2) * cosR + (s.d * 0.5 + 1.05) * sinR;
      const sz = s.z - (-3.2) * sinR + (s.d * 0.5 + 1.05) * cosR;
      const outYaw = Math.atan2(-sinR, -cosR);
      window.__WALKER.enterAt(sx, sz, outYaw, -0.05);
      window.__WALKER.setThirdPerson(true);
    });
    const springArmWall = await stepFrames(30);
    await page.screenshot({ path: path.join(OUT_DIR, '06_third_person_spring_arm_wall.png') });

    const idleAvatarBefore = springArmWall.avatarYaw;
    await page.keyboard.down('ArrowRight');
    const idleOrbitAfter = await stepFrames(25);
    await page.keyboard.up('ArrowRight');

    telemetry.checks.thirdPersonCamera = {
      springArmFractionAtWall: springArmWall.armFrac,
      springArmPulledInCleanly: springArmWall.armFrac < 0.72,
      armDistAtWallM: springArmWall.armDist,
      avatarCleanlyHiddenWhenSqueezed: !springArmWall.avatarVisible,
      idleCameraRotatedDeg: Number((((idleOrbitAfter.yaw - springArmWall.yaw) * 180) / Math.PI).toFixed(1)),
      idleAvatarFeetStayedStill: Math.abs(idleOrbitAfter.avatarYaw - idleAvatarBefore) < 0.02,
    };

    // 9. Themistoclean Wall Solid vs Open Dipylon Gate Walkability
    const gateCheck = await page.evaluate(() => {
      // Test solid wall segment south of Dipylon vs open Dipylon Gate passage
      const cw = window.__COLLISIONS;
      let wallSeg = null;
      for (const bucket of cw.grid.values()) {
        for (const c of bucket) {
          if (c.tag === 'wall:themistoclean') { wallSeg = c; break; }
        }
        if (wallSeg) break;
      }
      if (!wallSeg) return { tested: false };
      const sx = wallSeg.cx + (wallSeg.halfW + 1.8) * wallSeg.cosR;
      const sz = wallSeg.cz - (wallSeg.halfW + 1.8) * wallSeg.sinR;
      const yawIn = Math.atan2(wallSeg.cosR, -wallSeg.sinR);
      window.__WALKER.setThirdPerson(false);
      window.__WALKER.enterAt(sx, sz, yawIn, 0);
      return { tested: true };
    });
    await page.keyboard.down('KeyW');
    const fortWallHit = await stepFrames(45);
    await page.keyboard.up('KeyW');

    // Dipylon Gate open passage check (-664, -762)
    await page.evaluate(() => { window.__WALKER.enterAt(-664, -762, 0.64, 0); });
    const dipStart = await stepFrames(2);
    await page.keyboard.down('KeyW');
    const dipAfter = await stepFrames(35);
    await page.keyboard.up('KeyW');
    telemetry.checks.fortificationWallAndGate = {
      solidWallBlocked: fortWallHit.hitTag === 'wall:themistoclean',
      dipylonGateWalkedM: Number(Math.hypot(dipAfter.x - dipStart.x, dipAfter.z - dipStart.z).toFixed(2)),
      dipylonGatePassable: Math.hypot(dipAfter.x - dipStart.x, dipAfter.z - dipStart.z) > 1.8,
    };

    telemetry.errors = errors;
    const jsonPath = path.join(OUT_DIR, 'telemetry.json');
    fs.writeFileSync(jsonPath, JSON.stringify(telemetry, null, 2));
    console.log(`[verify-controls] Round ${ROUND} DONE | boot=${bootSec}s | colliders=${telemetry.colliderCount} | errors=${errors.length}`);
    console.log(JSON.stringify(telemetry.checks, null, 2));
  } finally {
    await browser.close();
    await server.close();
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
