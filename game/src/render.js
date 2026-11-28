// The renderer: every pixel of Giblet's Great Escape is drawn here with the
// canvas 2D API — no image files, no fonts from the network. It draws the
// world, the HUD and the title / end screens, and reports the buttons it
// drew so the game can click them.

import { PALETTE, VIEW } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, snap) {
  const theme = snap.stage.theme;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  if (theme === 'barn') {
    grad.addColorStop(0, PALETTE.barnSkyTop);
    grad.addColorStop(1, PALETTE.barnSkyBottom);
  } else if (theme === 'kitchen') {
    grad.addColorStop(0, '#f2d7a7');
    grad.addColorStop(1, PALETTE.kitchenWall);
  } else {
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyBottom);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  if (theme === 'farmyard') {
    // Low autumn sun and a few drifting clouds.
    ctx.fillStyle = '#fff0b3';
    ctx.beginPath();
    ctx.arc(830, 84, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const off = (snap.groundOffset * 0.12) % 1100;
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 280 - off) % 1100 + 1100) % 1100 - 60;
      const cy = 66 + i * 26;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34, cy + 6, 38, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGround(ctx, snap) {
  const theme = snap.stage.theme;
  const gy = VIEW.groundY;
  if (theme === 'kitchen') {
    ctx.fillStyle = PALETTE.kitchenFloor;
    ctx.fillRect(0, gy, VIEW.width, VIEW.height - gy);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (let x = -((snap.groundOffset % 120) + 120); x < VIEW.width; x += 120) {
      ctx.fillRect(x, gy + 26, 116, 4);
    }
    return;
  }
  ctx.fillStyle = theme === 'barn' ? '#6b4423' : PALETTE.ground;
  ctx.fillRect(0, gy, VIEW.width, VIEW.height - gy);
  ctx.fillStyle = theme === 'barn' ? '#7d5a33' : PALETTE.grass;
  ctx.fillRect(0, gy, VIEW.width, 14);
  // Scuff marks rushing past sell the speed.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const off = snap.groundOffset % 90;
  for (let x = -off; x < VIEW.width; x += 90) {
    ctx.fillRect(x, gy + 34, 34, 4);
    ctx.fillRect(x + 48, gy + 62, 22, 4);
  }
}

function drawScenery(ctx, snap) {
  const theme = snap.stage.theme;
  const off = snap.groundOffset;
  ctx.save();
  if (theme === 'farmyard') {
    // Fence posts, a red barn in the distance and a pumpkin patch.
    ctx.fillStyle = '#a34d2d';
    for (let x = -((off * 0.6) % 160); x < VIEW.width; x += 160) {
      ctx.fillRect(x, 300, 14, 152);
      ctx.fillRect(x + 60, 300, 14, 152);
      ctx.fillRect(x - 20, 330, 180, 10);
      ctx.fillRect(x - 20, 380, 180, 10);
    }
    // A small red barn far down the field: roof, door and one window,
    // sitting on the horizon behind the fence — never a wall on the road.
    ctx.fillStyle = '#b03a2e';
    const bx = 700 - ((off * 0.25) % 1200);
    ctx.fillRect(bx, 268, 190, 132);
    ctx.fillStyle = '#7e2a20';
    ctx.beginPath();
    ctx.moveTo(bx - 14, 270);
    ctx.lineTo(bx + 95, 204);
    ctx.lineTo(bx + 204, 270);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(bx + 78, 330, 34, 70);
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(bx + 92, 360, 6, 40);
    ctx.fillStyle = '#f7e9c8';
    ctx.fillRect(bx + 30, 292, 26, 26);
    ctx.fillRect(bx + 134, 292, 26, 26);
  } else if (theme === 'barn') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = -((off * 0.5) % 200); x < VIEW.width; x += 200) {
      ctx.fillRect(x, 60, 26, 392);
    }
    ctx.fillStyle = PALETTE.hay;
    for (let x = -((off * 0.7) % 320); x < VIEW.width; x += 320) {
      ctx.beginPath();
      ctx.ellipse(x + 60, 430, 66, 34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Kitchen: checkered wall, a window, and the dreaded oven row.
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let row = 0; row < 5; row += 1) {
      for (let col = 0; col < 12; col += 1) {
        if ((row + col) % 2 === 0) ctx.fillRect(col * 84, row * 52, 84, 52);
      }
    }
    ctx.fillStyle = '#9fc3e8';
    ctx.fillRect(90, 80, 150, 120);
    ctx.fillStyle = '#fff';
    ctx.fillRect(160, 80, 8, 120);
    ctx.fillRect(90, 134, 150, 8);
  }
  ctx.restore();
}

function drawTurkey(ctx, t, snap) {
  const blink = snap.invincibleSeconds > 0 && Math.floor(snap.elapsed * 12) % 2 === 0;
  const x = t.x;
  const y = t.y;
  const bob = t.onGround ? Math.sin(t.runPhase) * 3 : 0;
  ctx.save();
  // Briefly invincible after a stumble: flash faintly, never vanish.
  if (blink) ctx.globalAlpha = 0.35;
  ctx.translate(x + t.width / 2, y + t.height);
  if (t.hiding) ctx.globalAlpha = 0.55;
  // Tail feathers, fanned.
  ctx.fillStyle = PALETTE.feather;
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ctx.beginPath();
    ctx.ellipse(0, -34, 9, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, -20 + bob, 26, 21, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.ellipse(-6, -20 + bob, 14, 10, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head and beak.
  const hx = 18 * t.facing;
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(hx, -46 + bob, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(hx + 4 * t.facing, -36 + bob, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(hx + 10 * t.facing, -48 + bob);
  ctx.lineTo(hx + 22 * t.facing, -44 + bob);
  ctx.lineTo(hx + 10 * t.facing, -41 + bob);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(hx + 4 * t.facing, -49 + bob, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Legs, mid-stride.
  ctx.strokeStyle = '#e8a13c';
  ctx.lineWidth = 4;
  const step = Math.sin(t.runPhase) * 8;
  ctx.beginPath();
  ctx.moveTo(-8, -4);
  ctx.lineTo(-8 + step, 0);
  ctx.moveTo(8, -4);
  ctx.lineTo(8 - step, 0);
  ctx.stroke();
  ctx.restore();
}

function drawFarmer(ctx, f, snap) {
  const x = f.x;
  const y = f.y;
  const bob = snap.farmerState === 'search' ? 0 : Math.abs(Math.sin(f.runPhase)) * 4;
  ctx.save();
  ctx.translate(x + f.width / 2, y + f.height);
  // Legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  const step = Math.sin(f.runPhase) * 12;
  ctx.beginPath();
  ctx.moveTo(-10, -34);
  ctx.lineTo(-10 + step, 0);
  ctx.moveTo(10, -34);
  ctx.lineTo(10 - step, 0);
  ctx.stroke();
  // Body: overalls and shirt.
  ctx.fillStyle = PALETTE.farmerOveralls;
  roundRect(ctx, -22, -78, 44, 48, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, -22, -78, 44, 22, 8);
  ctx.fill();
  // Arms reaching for the turkey.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(16, -66);
  ctx.lineTo(34, -52 + bob);
  ctx.moveTo(-16, -66);
  ctx.lineTo(-30, -48 + bob);
  ctx.stroke();
  // Head, moustache and straw hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(0, -88, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-10, -84, 20, 5);
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -100, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-14, -116, 28, 17);
  ctx.restore();
  // "!" when he is about to catch up.
  if (snap.gap < 150 && snap.farmerState !== 'search') {
    ctx.fillStyle = PALETTE.uiRed;
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x + f.width / 2, y - 18);
    ctx.textAlign = 'left';
  }
}

function drawObstacle(ctx, o, snap) {
  if (o.kind === 'fence') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(o.x, o.y, 8, o.height);
    ctx.fillRect(o.x + o.width - 8, o.y, 8, o.height);
    ctx.fillRect(o.x - 6, o.y + 10, o.width + 12, 8);
    ctx.fillRect(o.x - 6, o.y + 30, o.width + 12, 8);
  } else if (o.kind === 'hay') {
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b98f1d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2 - 8, o.height / 2 - 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#5a3a1a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDE ↓', o.x + o.width / 2, o.y + o.height / 2 + 4);
    ctx.textAlign = 'left';
  } else if (o.kind === 'puddle') {
    ctx.fillStyle = 'rgba(90,140,200,0.85)';
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + 6, o.width / 2, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (o.kind === 'pumpkin') {
    ctx.save();
    ctx.translate(o.x + o.width / 2, o.y + o.height / 2);
    ctx.rotate(o.roll || 0);
    ctx.fillStyle = '#e07820';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85c10';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 19, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#3d7a2e';
    ctx.fillRect(-3, -26, 6, 10);
    ctx.restore();
  } else if (o.kind === 'barrel') {
    // A wooden barrel rolling at Giblet: staves, two dark hoops and
    // rims, spinning as it rolls like the pumpkin.
    ctx.save();
    ctx.translate(o.x + o.width / 2, o.y + o.height / 2);
    ctx.rotate(o.roll || 0);
    ctx.fillStyle = '#a4713a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -12, 24, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 12, 24, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#4a2c08';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 26, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(-28, -4, 56, 3);
    ctx.restore();
  } else if (o.kind === 'knife') {
    // Warning marker on the ground where a falling knife will land.
    if (o.vy > 0 && o.landX != null) {
      const pulse = 0.35 + 0.25 * Math.sin(snap.elapsed * 9);
      ctx.fillStyle = `rgba(210, 60, 46, ${pulse})`;
      ctx.beginPath();
      ctx.ellipse(o.landX + o.width / 2, VIEW.groundY - 2, 30, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(210, 60, 46, ${Math.min(1, pulse + 0.3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(o.landX + o.width / 2, VIEW.groundY - 2, 30, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(210, 60, 46, ${Math.min(1, pulse + 0.35)})`;
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', o.landX + o.width / 2, VIEW.groundY - 16);
      ctx.textAlign = 'left';
    }
    ctx.save();
    ctx.translate(o.x + o.width / 2, o.y + o.height / 2);
    ctx.rotate(o.angle || 0);
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(7, -6);
    ctx.lineTo(7, 20);
    ctx.lineTo(-7, 20);
    ctx.lineTo(-7, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(-6, 20, 12, 12);
    ctx.restore();
  } else if (o.kind === 'oven') {
    ctx.fillStyle = PALETTE.oven;
    roundRect(ctx, o.x, o.y, o.width, o.height, 8);
    ctx.fill();
    const glow = 0.5 + 0.5 * Math.sin(o.heat * 6);
    ctx.fillStyle = `rgba(255, ${Math.floor(120 + 80 * glow)}, 40, ${0.55 + 0.4 * glow})`;
    ctx.fillRect(o.x + 14, o.y + 34, o.width - 28, 34);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVEN — HOT!', o.x + o.width / 2, o.y + 16);
    ctx.textAlign = 'left';
  } else if (o.kind === 'corn' || o.kind === 'feather' || o.kind === 'chilli') {
    const bobY = Math.sin(snap.elapsed * 4 + o.bob) * 5;
    if (o.kind === 'corn') {
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(o.x + 15, o.y + 15 + bobY, 13, 9, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3d7a2e';
      ctx.fillRect(o.x + 24, o.y + 4 + bobY, 8, 5);
    } else if (o.kind === 'feather') {
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.ellipse(o.x + 15, o.y + 15 + bobY, 7, 16, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(o.x + 15, o.y + 15 + bobY, 3, 10, 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#d23c2e';
      ctx.beginPath();
      ctx.moveTo(o.x + 15, o.y + 30 + bobY);
      ctx.quadraticCurveTo(o.x - 2, o.y + 12 + bobY, o.x + 12, o.y + 2 + bobY);
      ctx.quadraticCurveTo(o.x + 26, o.y + 12 + bobY, o.x + 15, o.y + 30 + bobY);
      ctx.fill();
      ctx.fillStyle = '#3d7a2e';
      ctx.fillRect(o.x + 11, o.y - 2 + bobY, 5, 7);
    }
  }
}

function drawHud(ctx, snap) {
  ctx.fillStyle = PALETTE.uiPanel;
  roundRect(ctx, 12, 10, 300, 64, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.uiCream;
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(`SCORE ${snap.score}`, 26, 36);
  ctx.font = '16px sans-serif';
  ctx.fillText(`${snap.stage.name} — ${Math.floor(snap.distance)}m / ${snap.stage.length}m`, 26, 60);

  // Pickup combo: gold badge under the score panel while it lasts.
  if (snap.comboMult > 1) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(`COMBO x${snap.comboMult}`, 26, 100);
    ctx.fillStyle = PALETTE.uiCream;
  }

  // Lives as hearts.
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < snap.lives ? '#ff5b4d' : 'rgba(255,255,255,0.25)';
    const hx = 340 + i * 32;
    ctx.beginPath();
    ctx.moveTo(hx, 44);
    ctx.bezierCurveTo(hx - 12, 30, hx - 26, 42, hx, 58);
    ctx.bezierCurveTo(hx + 26, 42, hx + 12, 30, hx, 44);
    ctx.fill();
  }

  // Farmer proximity: how close Bram is.
  const danger = 1 - Math.min(1, Math.max(0, (snap.gap - 26) / 400));
  ctx.fillStyle = PALETTE.uiPanel;
  roundRect(ctx, VIEW.width - 262, 10, 250, 64, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.uiCream;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('FARMER BRAM', VIEW.width - 248, 32);
  ctx.fillStyle = '#3a2415';
  ctx.fillRect(VIEW.width - 248, 42, 222, 14);
  ctx.fillStyle = danger > 0.66 ? PALETTE.uiRed : danger > 0.33 ? '#f2a541' : PALETTE.uiGreen;
  ctx.fillRect(VIEW.width - 248, 42, 222 * danger, 14);
  if (danger > 0.66) {
    ctx.fillStyle = PALETTE.uiRed;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('HE IS RIGHT BEHIND YOU!', VIEW.width - 248, 70);
  }

  // Stage progress bar along the bottom.
  const progress = Math.min(1, snap.distance / snap.stage.length);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, VIEW.height - 12, VIEW.width, 12);
  ctx.fillStyle = PALETTE.uiGreen;
  ctx.fillRect(0, VIEW.height - 12, VIEW.width * progress, 12);

  // Floating score text.
  ctx.font = 'bold 17px sans-serif';
  for (const f of snap.floaters) {
    ctx.fillStyle = `rgba(255, 243, 214, ${Math.min(1, f.seconds)})`;
    ctx.fillText(f.text, f.x, f.y);
  }

  if (snap.boostSeconds > 0) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('ZOOM! 🌶', 24, 126);
  }
  if (snap.turkey.hiding) {
    ctx.fillStyle = PALETTE.uiCream;
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Shhh… hiding in the hay', 24, 126);
  }
}

function drawButton(ctx, box, label, hover) {
  ctx.fillStyle = hover ? '#f2a541' : '#ffd23e';
  roundRect(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#7a4a12';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#4a2c08';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, box.x + box.w / 2, box.y + box.h / 2 + 8);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, snap, pointer, best = 0) {
  drawSky(ctx, snap);
  drawGround(ctx, snap);
  drawScenery(ctx, snap);
  // Giblet posing on the title screen.
  const pose = { ...snap.turkey, x: 620, y: VIEW.groundY - 46, runPhase: 0.6, hiding: false };
  drawTurkey(ctx, pose, snap);
  const farmerPose = { ...snap.farmer, x: 120, y: VIEW.groundY - 96, runPhase: 0.4 };
  drawFarmer(ctx, farmerPose, snap);

  ctx.fillStyle = 'rgba(46, 26, 12, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText("GIBLET'S GREAT", VIEW.width / 2, 128);
  ctx.fillText('ESCAPE', VIEW.width / 2, 190);
  ctx.fillStyle = PALETTE.uiCream;
  ctx.font = '22px sans-serif';
  ctx.fillText('A turkey, a farmer, and one Thanksgiving to dodge.', VIEW.width / 2, 232);
  ctx.font = '17px sans-serif';
  ctx.fillText('Run the farmyard, sneak through the barn, survive the kitchen —', VIEW.width / 2, 264);
  ctx.fillText('and slip out the back door before Bram catches you.', VIEW.width / 2, 288);
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('← → run   •   SPACE jump   •   ↓ hide in hay   •   M mute', VIEW.width / 2, 330);
  ctx.textAlign = 'left';

  const playBox = { x: VIEW.width / 2 - 130, y: 366, w: 260, h: 58 };
  const hover = pointer.inside
    && pointer.x >= playBox.x && pointer.x <= playBox.x + playBox.w
    && pointer.y >= playBox.y && pointer.y <= playBox.y + playBox.h;
  drawButton(ctx, playBox, '▶  START THE RUN', hover);
  ctx.fillStyle = PALETTE.uiCream;
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('or press ENTER', VIEW.width / 2, 452);
  if (best > 0) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`BEST SCORE: ${best}`, VIEW.width / 2, 482);
  }
  ctx.textAlign = 'left';
  return { playBox };
}

export function drawEnd(ctx, snap, pointer, outcome, finalScore, isNewBest = false) {
  drawSky(ctx, snap);
  drawGround(ctx, snap);
  const escaped = outcome === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(38, 90, 40, 0.6)' : 'rgba(90, 20, 12, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW.width / 2, 150);
  ctx.fillStyle = PALETTE.uiCream;
  ctx.font = '22px sans-serif';
  ctx.fillText(
    escaped
      ? 'Giblet slips out the back door and into the woods — Thanksgiving is cancelled!'
      : 'Bram grabs Giblet by the wing… the oven was already warm.',
    VIEW.width / 2, 196,
  );
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`Final score: ${finalScore}`, VIEW.width / 2, 252);
  ctx.font = '17px sans-serif';
  ctx.fillText(`You ran ${Math.floor(snap.totalDistance)}m in total — all the way from the farmyard.`, VIEW.width / 2, 286);
  if (isNewBest) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('★ NEW BEST SCORE! ★', VIEW.width / 2, 314);
  }
  ctx.textAlign = 'left';
  const againBox = { x: VIEW.width / 2 - 130, y: 330, w: 260, h: 58 };
  const hover = pointer.inside
    && pointer.x >= againBox.x && pointer.x <= againBox.x + againBox.w
    && pointer.y >= againBox.y && pointer.y <= againBox.y + againBox.h;
  drawButton(ctx, againBox, '↻  RUN AGAIN', hover);
  ctx.fillStyle = PALETTE.uiCream;
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('or press R', VIEW.width / 2, 420);
  ctx.textAlign = 'left';
  return { againBox };
}

export function drawWorld(ctx, snap) {
  drawSky(ctx, snap);
  drawScenery(ctx, snap);
  drawGround(ctx, snap);
  for (const d of snap.dust || []) {
    ctx.fillStyle = `rgba(214, 186, 140, ${(d.seconds / 0.5) * 0.45})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const o of snap.spawned) drawObstacle(ctx, o, snap);
  drawFarmer(ctx, snap.farmer, snap);
  drawTurkey(ctx, snap.turkey, snap);
  drawHud(ctx, snap);
}
