// Drawing the pitch: mown stripes, chalk lines, boxes and the two goals.
//
// Everything is painted on the canvas at draw time — no image assets.
// The dusk palette is one warm gradient for the sky strip above the
// pitch and alternating green stripes on the grass.

import { PITCH } from './config.js';

const STRIPE_A = '#3f9e4d';
const STRIPE_B = '#379245';
const LINE = 'rgba(255, 255, 255, 0.92)';

function pitchWidth() {
  return PITCH.right - PITCH.left;
}

function pitchHeight() {
  return PITCH.bottom - PITCH.top;
}

function drawStripes(ctx) {
  const stripes = 10;
  const width = pitchWidth() / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? STRIPE_A : STRIPE_B;
    ctx.fillRect(PITCH.left + i * width, PITCH.top, width + 1, pitchHeight());
  }
}

function drawChalkLines(ctx) {
  const w = pitchWidth();
  const h = pitchHeight();
  const cx = PITCH.left + w / 2;
  const cy = PITCH.top + h / 2;

  ctx.strokeStyle = LINE;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, w, h);

  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(cx, PITCH.top);
  ctx.lineTo(cx, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  // Penalty and six-yard boxes on both ends.
  for (const side of [-1, 1]) {
    const boxX = side === -1 ? PITCH.left : PITCH.right - 150;
    const sixX = side === -1 ? PITCH.left : PITCH.right - 64;
    ctx.strokeRect(boxX, PITCH.top + 92, 150, h - 184);
    ctx.strokeRect(sixX, PITCH.top + 168, 64, h - 336);
    const spotX = side === -1 ? PITCH.left + 108 : PITCH.right - 108;
    ctx.beginPath();
    ctx.arc(spotX, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc, clipped by the box edge.
    ctx.beginPath();
    ctx.arc(spotX, cy, 62, side === -1 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === -1 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
  }

  // Corner arcs.
  for (const [x, y, start] of [
    [PITCH.left, PITCH.top, 0],
    [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI],
    [PITCH.left, PITCH.bottom, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 16, start, start + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of [-1, 1]) {
    const mouthX = side === -1 ? PITCH.left : PITCH.right;
    const outerX = side === -1 ? PITCH.left - PITCH.goalDepth : PITCH.right + PITCH.goalDepth;
    const top = (PITCH.top + PITCH.bottom) / 2 - PITCH.goalHalf;
    const bottom = (PITCH.top + PITCH.bottom) / 2 + PITCH.goalHalf;

    // Net: a pale mesh inside the goal frame.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    const netLeft = Math.min(mouthX, outerX);
    ctx.fillRect(netLeft, top, PITCH.goalDepth, bottom - top);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    for (let y = top + 8; y < bottom; y += 12) {
      ctx.beginPath();
      ctx.moveTo(netLeft, y);
      ctx.lineTo(netLeft + PITCH.goalDepth, y);
      ctx.stroke();
    }
    for (let x = netLeft + 8; x < netLeft + PITCH.goalDepth; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
      ctx.stroke();
    }

    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(mouthX, top);
    ctx.lineTo(outerX, top);
    ctx.lineTo(outerX, bottom);
    ctx.lineTo(mouthX, bottom);
    ctx.stroke();
  }
}

export function drawPitch(ctx) {
  drawStripes(ctx);
  drawChalkLines(ctx);
  drawGoals(ctx);
}

// The goal mouth a side defends: `side` is -1 for the left goal, +1
// for the right one. Used by the ball for goal detection.
export function goalMouth(side) {
  const cy = (PITCH.top + PITCH.bottom) / 2;
  return {
    x: side === -1 ? PITCH.left : PITCH.right,
    top: cy - PITCH.goalHalf,
    bottom: cy + PITCH.goalHalf,
  };
}
