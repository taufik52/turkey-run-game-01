// The world: the turkey, the farmer, the hazards and the pickups, and the
// rules that move them. Rendering lives in render.js; this file only
// decides where everything is and what happens when things collide.

import { FARMER, SCORE, STAGES, TURKEY, VIEW } from './config.js';
import { makeRandom } from './random.js';

export function createWorld(seed) {
  const random = makeRandom(seed);
  let stageIndex = 0;
  let distance = 0; // metres run inside the current stage
  let totalDistance = 0; // metres run across all stages
  let score = 0;
  let lives = TURKEY.maxLives;
  let gap = FARMER.startGap; // pixels between Bram and Giblet
  let boostSeconds = 0;
  let hideSeconds = 0;
  let stumbleSeconds = 0;
  let invincibleSeconds = 0;
  let farmerState = 'chase'; // chase | search | sprint
  let farmerStateSeconds = 0;
  let alarmPlayed = false;
  let nextHazardAt = 1000; // first hazard arrives ~2s in, not on Giblet's beak
  // Knives are thrown on a distance timer (see trySpawnKnife), not by the
  // hazard planner: the next throw is this many metres down the road.
  let nextKnifeAt = 60;
  let spawned = [];
  let combo = 0; // consecutive pickups without a stumble
  let comboTimer = 0; // seconds left before the combo resets
  let floaters = []; // {x, y, text, seconds}
  let dust = []; // {x, y, seconds, size}
  let dustTimer = 0;
  let groundOffset = 0;
  let elapsed = 0;

  const turkey = {
    x: TURKEY.x, y: VIEW.groundY - TURKEY.height,
    vx: 0, vy: 0, width: TURKEY.width, height: TURKEY.height,
    onGround: true, facing: 1, runPhase: 0, hiding: false,
  };
  const farmer = {
    x: TURKEY.x - gap, y: VIEW.groundY - FARMER.height,
    width: FARMER.width, height: FARMER.height, runPhase: 0, facing: 1,
  };

  function stage() { return STAGES[stageIndex]; }

  // Pickup combo: every 3 pickups within 4s of each other raises the
  // pickup multiplier (x2 at 3, x3 at 6, x4 at 9+). A stumble or a
  // lapsed timer resets it. Metre score is never multiplied.
  function comboMult() { return Math.min(4, 1 + Math.floor(combo / 3)); }

  function spawnHazard(kind, x, vyOverride) {
    const base = { kind, x, passed: false, wobble: random.range(0, Math.PI * 2) };
    if (kind === 'fence') Object.assign(base, { width: 26, height: 54, y: VIEW.groundY - 54 });
    if (kind === 'hay') Object.assign(base, { width: 74, height: 48, y: VIEW.groundY - 48 });
    if (kind === 'puddle') Object.assign(base, { width: 96, height: 12, y: VIEW.groundY - 12 });
    if (kind === 'pumpkin') Object.assign(base, { width: 44, height: 44, y: VIEW.groundY - 44, roll: 0 });
    if (kind === 'barrel') Object.assign(base, { width: 56, height: 56, y: VIEW.groundY - 56, roll: 0, vx: 30 });
    if (kind === 'knife') {
      // A knife is thrown from just off the right edge of the screen so
      // the player SEES it fall: it sticks in the ground about 1.4s later
      // at landX, still well ahead of Giblet. (Round 2 spawned knives
      // thousands of px off-screen, so the fall and the red landing
      // marker were never visible at all — and the old "nudge the drop
      // away from Giblet" compared that far-off landing spot with his
      // screen position, so it could never fire either. Both are gone:
      // fairness now comes from trySpawnKnife's clearance check below.)
      Object.assign(base, { width: 16, height: 64, y: -70, vy: vyOverride ?? random.range(280, 360), spin: random.range(-3, 3), angle: 0 });
      const fallSeconds = (VIEW.groundY - base.height - base.y) / base.vy;
      base.landX = base.x - TURKEY.runSpeed * fallSeconds;
    }
    if (kind === 'oven') Object.assign(base, { width: 110, height: 92, y: VIEW.groundY - 92, heat: 0 });
    spawned.push(base);
  }

  function spawnPickup(kind, x) {
    const y = kind === 'feather'
      ? VIEW.groundY - 150
      : random.chance(0.5) ? VIEW.groundY - 52 : VIEW.groundY - 130;
    spawned.push({ kind, x, y, width: 30, height: 30, bob: random.range(0, Math.PI * 2), passed: false });
  }

  function planAhead() {
    // Keep the road ahead populated until well past the screen edge.
    const ahead = VIEW.width + 500;
    while (nextHazardAt < distance * 14 + ahead) {
      const at = nextHazardAt;
      const roll = random.next();
      const st = stage();
      if (st.theme === 'kitchen' && roll < 0.3) {
        spawnHazard('oven', at);
      } else if (st.theme === 'barn' && roll < 0.14) {
        spawnHazard('barrel', at);
      } else if (roll < 0.42) {
        spawnHazard('fence', at);
      } else if (roll < 0.6) {
        spawnHazard('hay', at);
      } else if (roll < 0.74) {
        spawnHazard('puddle', at);
      } else if (roll < 0.88) {
        spawnHazard('pumpkin', at);
      } else {
        spawnPickup(random.chance(0.12) ? 'feather' : random.chance(0.2) ? 'chilli' : 'corn', at);
      }
      if (random.chance(0.45)) spawnPickup('corn', at + random.range(90, 200));
      nextHazardAt += random.range(st.hazardEvery[0], st.hazardEvery[1]);
    }
  }

  // Throw one knife — but only when the ground where it will stick is
  // clear. The old planner spawned each knife 40-160px behind a fence or
  // oven, and the fall ate 337-435px of that gap, so the stuck blade
  // arrived 0-263px after the previous hazard: Giblet jumped the fence
  // and landed exactly on the blade. That was EVERY stumble in the sims
  // (seeds 3, 6, 7, 9, 10 — always a just-passed fence/hay/oven at
  // x~220 plus a stuck knife at x~320-360). A jump covers 252px of road
  // (332px while boosted), so a blade closer than ~230px behind the
  // hazard ahead of it — or ahead of the one behind it — is a trap the
  // player cannot escape. 380px of clear road on both sides leaves a
  // real margin at every speed; if the road is busy the throw waits.
  // The check compares positions at the SAME moment: a hazard and the
  // knife scroll together, so their separation never changes — a hazard
  // within 380px of the knife's throw point (x=1020) will be within
  // 380px of the blade wherever it lands. (First version of this check
  // compared the hazard's position now with the blade's landing spot
  // later and missed by the 370px the road scrolls during the fall —
  // the sims caught it: Giblet jumped the blade and clipped the fence
  // arriving 113px behind it.)
  function trySpawnKnife() {
    const vy = random.range(280, 360);
    const throwX = 1020;
    const clear = 380;
    const blocked = spawned.some((o) => (o.kind === 'fence' || o.kind === 'hay'
        || o.kind === 'pumpkin' || o.kind === 'barrel' || o.kind === 'oven' || o.kind === 'knife')
      && o.x > turkey.x && Math.abs(o.x - throwX) < clear);
    if (blocked) return false;
    spawnHazard('knife', throwX, vy);
    return true;
  }

  function addFloater(x, y, text) {
    floaters.push({ x, y, text, seconds: 1.1 });
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x
      && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function stumble(reason) {
    if (invincibleSeconds > 0 || turkey.hiding) return false;
    lives -= 1;
    combo = 0;
    comboTimer = 0;
    score = Math.max(0, score + SCORE.stumble);
    stumbleSeconds = 0.9;
    invincibleSeconds = 1.6;
    gap = Math.max(FARMER.catchGap + 60, gap - 90);
    addFloater(turkey.x, turkey.y - 20, reason);
    if (farmerState !== 'sprint') { farmerState = 'sprint'; farmerStateSeconds = 0; }
    return true;
  }

  function update(dt, input, events) {
    elapsed += dt;
    const st = stage();
    const speed = (boostSeconds > 0 ? TURKEY.boostSpeed : TURKEY.runSpeed) * st.speed;
    const slowing = turkey.hiding || stumbleSeconds > 0;

    // --- Turkey movement -------------------------------------------------
    let move = 0;
    if (input.left) move -= 1;
    if (input.right) move += 1;
    turkey.vx = move * 130;
    // Giblet stays left of centre: the farm scrolls past him, and the
    // arrow keys only nudge him a little to dodge.
    turkey.x = Math.max(120, Math.min(320, turkey.x + turkey.vx * dt));
    if (input.jumpPressed() && turkey.onGround && !turkey.hiding) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.onGround = false;
      events.onJump();
    }
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= VIEW.groundY - turkey.height) {
      turkey.y = VIEW.groundY - turkey.height;
      turkey.vy = 0;
      turkey.onGround = true;
    }
    turkey.runPhase += dt * (slowing ? 4 : 11);
    if (move !== 0) turkey.facing = move;

    // Dust puffs at Giblet's feet while he runs on the ground.
    if (turkey.onGround && !slowing) {
      dustTimer += dt;
      if (dustTimer > 0.13) {
        dustTimer = 0;
        dust.push({
          x: turkey.x + random.range(-6, 26), y: VIEW.groundY - random.range(2, 10),
          seconds: 0.5, size: random.range(4, 8),
        });
      }
    }

    // Hide in a haystack: hold Down beside hay and Bram loses the trail.
    const nearHay = spawned.some((o) => o.kind === 'hay'
      && Math.abs(o.x - turkey.x) < 70 && turkey.onGround);
    turkey.hiding = Boolean(input.down && nearHay && turkey.onGround);
    if (turkey.hiding) {
      hideSeconds += dt;
      if (hideSeconds > TURKEY.hideSeconds && farmerState !== 'search') {
        farmerState = 'search';
        farmerStateSeconds = 0;
        events.onHidden();
      }
    } else {
      hideSeconds = 0;
    }

    // --- Distance, score and the road ------------------------------------
    const runRate = slowing ? speed * 0.35 : speed;
    const metres = (runRate * dt) / 14;
    distance += metres;
    totalDistance += metres;
    score += metres * SCORE.metre;
    groundOffset += runRate * dt;
    if (boostSeconds > 0) boostSeconds -= dt;
    if (stumbleSeconds > 0) stumbleSeconds -= dt;
    if (invincibleSeconds > 0) invincibleSeconds -= dt;
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 0;
    }

    // --- Farmer Bram ------------------------------------------------------
    farmerStateSeconds += dt;
    if (farmerState === 'search' && farmerStateSeconds > 2.2) {
      farmerState = 'chase';
      farmerStateSeconds = 0;
      gap = Math.min(FARMER.startGap, gap + 170);
      events.onSearchEnd();
    }
    if (farmerState === 'sprint' && farmerStateSeconds > 1.4) {
      farmerState = 'chase';
      farmerStateSeconds = 0;
    }
    const farmerSpeed = (farmerState === 'search'
      ? FARMER.searchSpeed
      : farmerState === 'sprint' ? FARMER.sprintSpeed : FARMER.baseSpeed) * st.speed;
    // Bram gains when Giblet dawdles, loses ground when Giblet runs clean:
    // the gap grows with (turkey speed - farmer speed), and stumbling or
    // hiding shrinks it faster still.
    const drift = slowing ? 46 : -9;
    gap = Math.max(FARMER.catchGap, Math.min(560, gap + (runRate - farmerSpeed - drift) * dt * 0.55));
    farmer.x = turkey.x - gap - FARMER.width + 40;
    farmer.y = VIEW.groundY - FARMER.height;
    farmer.runPhase += dt * (farmerState === 'search' ? 2 : 9);
    if (gap < 150 && !alarmPlayed) { alarmPlayed = true; events.onAlarm(); }
    if (gap > 260) alarmPlayed = false;

    // --- Hazards and pickups ----------------------------------------------
    planAhead();
    if (st.knifeEvery && distance >= nextKnifeAt) {
      if (trySpawnKnife()) {
        nextKnifeAt = distance + random.range(st.knifeEvery[0], st.knifeEvery[1]);
      } else {
        nextKnifeAt = distance + 25; // road busy — try again shortly
      }
    }
    const scroll = runRate * dt;
    for (const o of spawned) {
      o.x -= scroll;
      if (o.kind === 'pumpkin' || o.kind === 'barrel') o.roll += scroll / 22;
      if (o.kind === 'barrel') o.x -= o.vx * dt;
      if (o.kind === 'knife') {
        o.y += o.vy * dt;
        o.angle += o.spin * dt;
        if (o.vy > 0) {
          // Where this knife will hit the ground, for the warning marker:
          // its canvas-x when it lands, tracked live as the road scrolls
          // (the marker is only meaningful now that knives are thrown
          // from just off-screen, so the fall is actually visible).
          o.landX = o.x - runRate * ((VIEW.groundY - o.height - o.y) / o.vy);
        }
        if (o.y > VIEW.groundY - o.height) {
          o.y = VIEW.groundY - o.height;
          const wasFalling = o.vy > 0;
          o.vy = 0;
          o.landX = o.x;
          // A knife only hurts the moment it lands on Giblet: while it
          // is still falling it cannot catch a jumping turkey mid-air.
          if (wasFalling) {
            const body = { x: turkey.x + 8, y: turkey.y + 6, width: turkey.width - 16, height: turkey.height - 6 };
            if (overlaps(body, { x: o.x, y: o.y, width: o.width, height: o.height })) {
              o.passed = true;
              if (stumble('OUCH! KNIFE!')) events.onStumble();
            }
          }
        }
      }
      if (o.kind === 'oven') o.heat += dt;
    }
    spawned = spawned.filter((o) => o.x > -260);

    for (const o of spawned) {
      if (o.passed) continue;
      // A stuck knife is a thin blade: its hitbox is only the buried
      // bottom of the blade, so clearing it with any real jump is a
      // graze, not a stumble — while running into it on the ground, or
      // having one land on you, still hurts.
      const box = o.kind === 'knife'
        ? { x: o.x + 4, y: o.y + 40, width: 8, height: o.height - 40 }
        : { x: o.x, y: o.y, width: o.width, height: o.height };
      if (o.kind === 'corn' || o.kind === 'feather' || o.kind === 'chilli') {
        if (overlaps(turkey, box)) {
          o.passed = true;
          combo += 1;
          comboTimer = 4;
          const mult = comboMult();
          const multTag = mult > 1 ? ` x${mult}` : '';
          if (o.kind === 'corn') { score += SCORE.corn * mult; addFloater(o.x, o.y - 10, `+${SCORE.corn}${multTag}`); events.onPickup(mult); }
          if (o.kind === 'feather') { lives = Math.min(TURKEY.maxLives, lives + 1); score += SCORE.feather * mult; addFloater(o.x, o.y - 10, `+1 LIFE${multTag}`); events.onFeather(); }
          if (o.kind === 'chilli') { boostSeconds = 3; score += SCORE.chilli * mult; addFloater(o.x, o.y - 10, `ZOOM!${multTag}`); events.onPickup(mult); }
        }
        continue;
      }
      if (o.kind === 'puddle') {
        if (overlaps(turkey, box) && turkey.onGround) {
          // A puddle does not hurt, it just slows the escape down.
          distance -= metres * 0.6;
        }
        continue;
      }
      if (o.kind === 'oven') {
        const hot = { x: o.x + 8, y: o.y - 26, width: o.width - 16, height: 30 };
        if (overlaps(turkey, hot) && turkey.onGround) stumble('TOO HOT!');
        continue;
      }
      // Solid obstacles: jumping clean over them is the safe line. The
      // hitbox is a little smaller than the drawing, so a graze is a
      // graze, not a stumble. A knife still in the air never collides:
      // it only hurts the moment it lands (see above) or as a stuck
      // obstacle once it has landed.
      if (o.kind === 'knife' && o.vy > 0) continue;
      const body = { x: turkey.x + 8, y: turkey.y + 6, width: turkey.width - 16, height: turkey.height - 6 };
      const feetClear = body.y + body.height < box.y + 12;
      if (!feetClear && overlaps(body, box)) {
        if (o.kind === 'hay' && turkey.hiding) continue;
        o.passed = true;
        // Only sound the stumble when a life was actually lost: while
        // invincible the same hit must not replay the sound or the floater.
        if (stumble(o.kind === 'knife' ? 'OUCH! KNIFE!' : 'STUMBLE!')) events.onStumble();
      }
    }
    spawned = spawned.filter((o) => !(o.passed && (o.kind === 'corn' || o.kind === 'feather' || o.kind === 'chilli')));

    for (const f of floaters) { f.y -= 34 * dt; f.seconds -= dt; }
    floaters = floaters.filter((f) => f.seconds > 0);
    for (const d of dust) { d.x -= scroll; d.y -= 14 * dt; d.seconds -= dt; }
    dust = dust.filter((d) => d.seconds > 0);

    // --- Stage clear / caught ----------------------------------------------
    if (distance >= st.length) {
      score += SCORE.stageClear;
      if (stageIndex >= STAGES.length - 1) return 'escaped';
      stageIndex += 1;
      distance = 0;
      // The road ahead is empty: the next hazard must arrive off the
      // right edge, never on top of Giblet (the old value spawned one
      // at his exact x the moment a stage changed).
      nextHazardAt = 1100;
      nextKnifeAt = 60;
      spawned = [];
      gap = Math.min(560, gap + 120);
      events.onStage(stage());
      return 'stage';
    }
    if (gap <= FARMER.catchGap + 2 || lives <= 0) return 'caught';
    return 'playing';
  }

  function snapshot() {
    return {
      stage: stage(), stageIndex, distance, totalDistance, score: Math.floor(score),
      lives, gap, turkey, farmer, spawned, floaters, dust, groundOffset,
      boostSeconds, stumbleSeconds, invincibleSeconds, farmerState, elapsed,
      combo, comboMult: comboMult(),
    };
  }

  return {
    update, snapshot, stage, turkey, farmer,
    // Test hook the screenshot setups use to frame the chase.
    setGap(v) { gap = v; },
  };
}
