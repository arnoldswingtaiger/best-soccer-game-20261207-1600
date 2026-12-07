// The ball: rolling, friction, kicks, bounces and goals.
//
// The ball is a point with velocity. It rolls with friction, bounces
// off the pitch edges (except inside a goal mouth, where it crosses the
// line), and reports a goal when it fully crosses a goal line between
// the posts. A kicked ball rises: its drawn size grows with its height
// and its shadow stays on the grass, so a shot reads as rising.

import { BALL, BALL_RADIUS, PITCH } from './config.js';
import { goalMouth } from './pitch.js';

export function createBall(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    height: 0, // visual height above the grass, in px
    vz: 0, // vertical speed of the rise
    owner: null, // the player currently dribbling it, if any
    lastTouch: null,
  };
}

export function kickBall(ball, fromX, fromY, angle, speed, lift = 0) {
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.vz = lift;
  ball.owner = null;
}

export function placeBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.height = 0;
  ball.owner = null;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

export function stepBall(ball, dt) {
  if (ball.owner) {
    // Dribbling: the ball rides just ahead of its owner's feet.
    const owner = ball.owner;
    ball.x = owner.x + owner.facing * (BALL_RADIUS + 12);
    ball.y = owner.y + 4;
    ball.vx = owner.vx;
    ball.vy = owner.vy;
    ball.height = 0;
    ball.vz = 0;
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= Math.pow(BALL.friction, dt * 60);
  ball.vy *= Math.pow(BALL.friction, dt * 60);
  if (ballSpeed(ball) < BALL.stopBelow) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // The rise: gravity pulls the ball back to the grass.
  if (ball.height > 0 || ball.vz !== 0) {
    ball.height += ball.vz * dt;
    ball.vz -= 520 * dt;
    if (ball.height <= 0) {
      ball.height = 0;
      ball.vz = 0;
    }
  }

  // Goal detection first: fully across the line inside the mouth.
  for (const side of [-1, 1]) {
    const mouth = goalMouth(side);
    if (ball.y > mouth.top && ball.y < mouth.bottom) {
      if (side === -1 && ball.x - BALL_RADIUS <= PITCH.left - PITCH.goalDepth) return 'left';
      if (side === 1 && ball.x + BALL_RADIUS >= PITCH.right + PITCH.goalDepth) return 'right';
    }
  }

  // Bounce off the touchlines and the goal lines outside the mouth.
  const inMouth =
    ball.y > goalMouth(-1).top && ball.y < goalMouth(-1).bottom;
  if (ball.y - BALL_RADIUS < PITCH.top) {
    ball.y = PITCH.top + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.6;
  }
  if (ball.y + BALL_RADIUS > PITCH.bottom) {
    ball.y = PITCH.bottom - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.6;
  }
  if (!inMouth) {
    if (ball.x - BALL_RADIUS < PITCH.left) {
      ball.x = PITCH.left + BALL_RADIUS;
      ball.vx = Math.abs(ball.vx) * 0.6;
    }
    if (ball.x + BALL_RADIUS > PITCH.right) {
      ball.x = PITCH.right - BALL_RADIUS;
      ball.vx = -Math.abs(ball.vx) * 0.6;
    }
  } else {
    // Inside the mouth the ball may roll into the net; stop it there.
    if (ball.x - BALL_RADIUS < PITCH.left - PITCH.goalDepth + 2) {
      ball.x = PITCH.left - PITCH.goalDepth + 2 + BALL_RADIUS;
      ball.vx = 0;
    }
    if (ball.x + BALL_RADIUS > PITCH.right + PITCH.goalDepth - 2) {
      ball.x = PITCH.right + PITCH.goalDepth - 2 - BALL_RADIUS;
      ball.vx = 0;
    }
  }
  return null;
}

export function drawBall(ctx, ball) {
  // Shadow on the grass, shrinking as the ball rises.
  const shadowScale = Math.max(0.4, 1 - ball.height / 120);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_RADIUS, 9 * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // A white ball with black patches; it grows slightly with height.
  const drawY = ball.y - ball.height;
  const radius = BALL_RADIUS + ball.height * 0.05;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, drawY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x, drawY, radius * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - radius * 0.7, drawY - radius * 0.5, radius * 0.2, 0, Math.PI * 2);
  ctx.arc(ball.x + radius * 0.7, drawY + radius * 0.4, radius * 0.2, 0, Math.PI * 2);
  ctx.fill();

  // A short motion trail when the ball is travelling fast.
  const speed = ballSpeed(ball);
  if (speed > 260) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x, drawY);
    ctx.lineTo(ball.x - (ball.vx / speed) * 26, drawY - (ball.vy / speed) * 26);
    ctx.stroke();
  }
}
