// Senja Kickoff — the game loop and its wiring.
//
// This module owns the frame: it reads input, moves the controlled
// player, runs the AI sides, resolves possession, passes, shots and
// tackles, steps the ball and the clock, and draws everything in order:
// sky and scoreboard, pitch, crowd, players, ball, banners. It also
// stages the four screenshot states the maker takes through a URL
// query (?shot=start|play|shot|goal|end) and raises window.__shotReady
// once a staged frame is painted.

import { AWAY, BALL, BALL_RADIUS, CANVAS_H, CANVAS_W, HOME, PITCH, PLAYER_RADIUS } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawPitch } from './pitch.js';
import { createCrowd } from './crowd.js';
import { drawSide, moveControlled, tickCooldowns } from './players.js';
import { ballSpeed, drawBall, kickBall, placeBall, stepBall } from './ball.js';
import { nearestTo, runAiCarrier, runAiSide } from './ai.js';
import {
  createMatch,
  matchIsOver,
  onGoal,
  pickControlled,
  restartMatch,
  startMatch,
  tickGoalCelebration,
  tickMatchClock,
} from './match.js';
import {
  drawAim,
  drawFullTimeScreen,
  drawGoalBanner,
  drawPausedNote,
  drawScoreboard,
  drawTitleScreen,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const input = createInput(canvas);
const audio = createAudio();
const crowd = createCrowd();
const match = createMatch(HOME, AWAY);

let paused = false;
let time = 0;
let shotStaged = null;

// ---------- possession, passing and shooting ----------

function nearestTeammateInDirection(from, aim, team) {
  const side = team === HOME ? match.home : match.away;
  let best = null;
  let bestScore = Infinity;
  const aimAngle = Math.atan2(aim.y - from.y, aim.x - from.x);
  for (const mate of side) {
    if (mate === from || mate.role === 'keeper') continue;
    const angle = Math.atan2(mate.y - from.y, mate.x - from.x);
    let diff = Math.abs(angle - aimAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const distance = Math.hypot(mate.x - from.x, mate.y - from.y);
    const score = diff * 220 + distance * 0.4;
    if (score < bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function doPass(from) {
  const aim = input.aim();
  const target = nearestTeammateInDirection(from, aim, from.team);
  if (!target) return;
  const angle = Math.atan2(target.y - from.y, target.x - from.x);
  kickBall(match.ball, from.x, from.y, angle, BALL.passSpeed, 26);
  match.ball.lastTouch = from;
  from.kickCooldown = 0.35;
  audio.pass();
}

function doShoot(from) {
  const team = from.team;
  const goalX = team.attacksRight ? PITCH.right : PITCH.left;
  const goalY = (PITCH.top + PITCH.bottom) / 2;
  // Aim at the goal mouth, biased by the mouse's height for placement.
  const aim = input.aim();
  const mouthY = goalY + Math.max(-44, Math.min(44, (aim.y - goalY) * 0.5));
  const angle = Math.atan2(mouthY - from.y, goalX - from.x);
  kickBall(match.ball, from.x, from.y, angle, BALL.shotSpeed, 95);
  match.ball.lastTouch = from;
  from.kickCooldown = 0.5;
  audio.kick();
}

function tryTakeBall(taker) {
  const ball = match.ball;
  if (ball.owner) return;
  const distance = Math.hypot(taker.x - ball.x, taker.y - ball.y);
  if (distance < PLAYER_RADIUS + BALL_RADIUS + 6 && ballSpeed(ball) < 420) {
    ball.owner = taker;
    ball.lastTouch = taker;
  }
}

function tryTackle(defender) {
  const ball = match.ball;
  if (!ball.owner || ball.owner.team === defender.team) return;
  if (defender.kickCooldown > 0) return;
  const distance = Math.hypot(defender.x - ball.x, defender.y - ball.y);
  if (distance < PLAYER_RADIUS + BALL_RADIUS + 8) {
    const carrier = ball.owner;
    ball.owner = defender;
    ball.lastTouch = defender;
    defender.kickCooldown = 0.4;
    carrier.kickCooldown = 0.6;
    audio.kick();
  }
}

// ---------- the frame ----------

function update(dt) {
  time += dt;
  crowd.update(dt);

  if (match.state === 'title') {
    if (input.takeStart() || input.takePass()) {
      audio.unlock();
      audio.whistle();
      startMatch(match);
    }
    return;
  }

  if (match.state === 'fulltime') {
    if (input.takeRestart()) restartMatch(match);
    return;
  }

  if (input.takePause()) paused = !paused;
  if (paused) return;

  if (match.state === 'goal') {
    if (tickGoalCelebration(match, dt)) {
      // A kick-off reset happened; nothing else this frame.
    }
    return;
  }

  // Play: the clock runs and the world moves.
  tickMatchClock(match, dt);
  if (matchIsOver(match)) {
    audio.whistle(true);
    return;
  }

  const allPlayers = [...match.home, ...match.away];
  tickCooldowns(allPlayers, dt);

  // The human drives the controlled player.
  const controlled = match.controlled;
  moveControlled(controlled, input.moveVector(), input.sprinting(), dt);

  // Human actions with the ball.
  const ball = match.ball;
  if (ball.owner === controlled) {
    if (input.takePass()) doPass(controlled);
    else if (input.takeShoot()) doShoot(controlled);
  } else {
    input.takePass();
    input.takeShoot();
  }

  // AI: the away side always, and the home side's other four players.
  const homeAi = match.home.filter((p) => p !== controlled);
  runAiSide(homeAi, ball.owner && ball.owner.team === HOME, ball, match.away, dt);
  runAiSide(match.away, ball.owner && ball.owner.team === AWAY, ball, match.home, dt);

  // The AI carrier dribbles and shoots.
  if (ball.owner && ball.owner.team === AWAY) {
    runAiCarrier(ball.owner, ball, dt, (carrier, gx, gy) => {
      const angle = Math.atan2(gy + (Math.random() - 0.5) * 60 - carrier.y, gx - carrier.x);
      kickBall(ball, carrier.x, carrier.y, angle, BALL.shotSpeed, 90);
      ball.lastTouch = carrier;
      carrier.kickCooldown = 0.5;
      audio.kick();
    });
  }

  // Possession and tackles.
  for (const player of allPlayers) {
    tryTakeBall(player);
    tryTackle(player);
  }

  // The controlled player follows the ball when the other side has it.
  if (!ball.owner || ball.owner.team !== HOME) {
    const next = pickControlled(match);
    if (next !== controlled) match.controlled = next;
  }

  const goalSide = stepBall(ball, dt);
  if (goalSide) {
    const scorer = onGoal(match, goalSide);
    crowd.startWave();
    audio.goalCheer();
    audio.whistle();
    if (matchIsOver(match)) audio.whistle(true);
    void scorer;
  }
}

function draw() {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  // Dusk sky behind the scoreboard strip.
  drawScoreboard(ctx, match);
  drawPitch(ctx);
  crowd.draw(ctx, time);
  drawSide(ctx, match.away, null, time);
  drawSide(ctx, match.home, match.state === 'play' ? match.controlled : null, time);
  drawBall(ctx, match.ball);

  const hasBall = match.ball.owner === match.controlled && match.state === 'play';
  if (input.aimActive()) drawAim(ctx, input.aim(), hasBall);

  if (match.state === 'title') drawTitleScreen(ctx);
  if (match.state === 'goal') drawGoalBanner(ctx, match);
  if (match.state === 'fulltime') drawFullTimeScreen(ctx, match);
  if (paused && match.state === 'play') drawPausedNote(ctx);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// ---------- staged screenshots ----------

// Each shot freezes the match in a readable moment so the screenshot
// tool can capture it: kick-off, open play, a shot rising at goal, a
// goal celebration, and full time. All positions are fixed, so the
// renders are deterministic.
function stageShot(name) {
  shotStaged = name;
  const cx = (PITCH.left + PITCH.right) / 2;
  const cy = (PITCH.top + PITCH.bottom) / 2;
  match.state = 'play';
  match.message = '';
  if (name === 'start') {
    match.scoreHome = 0;
    match.scoreAway = 0;
    match.clock = 180;
    restartMatch(match);
    match.state = 'play';
  } else if (name === 'play') {
    match.scoreHome = 1;
    match.scoreAway = 0;
    match.clock = 107;
    restartMatch(match);
    match.scoreHome = 1;
    match.clock = 107;
    match.state = 'play';
    // Open play: the ball with the home striker, midfield pushing up.
    const striker = match.home.find((p) => p.role === 'striker');
    striker.x = cx + 190;
    striker.y = cy - 60;
    placeBall(match.ball, striker.x + 24, striker.y + 4);
    match.ball.owner = striker;
    const mid = match.home.find((p) => p.role === 'midfield');
    mid.x = cx + 60;
    mid.y = cy + 90;
    const awayMid = match.away.find((p) => p.role === 'midfield');
    awayMid.x = cx + 130;
    awayMid.y = cy - 110;
    const awayDef = match.away.find((p) => p.role === 'defender');
    awayDef.x = cx + 300;
    awayDef.y = cy + 40;
    match.controlled = striker;
  } else if (name === 'shot') {
    match.scoreHome = 1;
    match.scoreAway = 1;
    match.clock = 58;
    restartMatch(match);
    match.scoreHome = 1;
    match.scoreAway = 1;
    match.clock = 58;
    match.state = 'play';
    // A shot rising toward the right goal from the edge of the box.
    const striker = match.home.find((p) => p.role === 'striker');
    striker.x = PITCH.right - 260;
    striker.y = cy + 30;
    placeBall(match.ball, PITCH.right - 150, cy - 24);
    match.ball.vx = 640;
    match.ball.vy = -60;
    match.ball.vz = 210;
    match.ball.height = 26;
    match.ball.lastTouch = striker;
    const keeper = match.away.find((p) => p.role === 'keeper');
    keeper.x = PITCH.right - 40;
    keeper.y = cy - 60;
    const awayDef = match.away.find((p) => p.role === 'defender');
    awayDef.x = PITCH.right - 190;
    awayDef.y = cy + 80;
    match.controlled = striker;
  } else if (name === 'goal') {
    match.scoreHome = 2;
    match.scoreAway = 1;
    match.clock = 32;
    restartMatch(match);
    match.scoreHome = 2;
    match.scoreAway = 1;
    match.clock = 32;
    match.state = 'goal';
    match.goalTimer = 2.5;
    match.lastGoalTeam = HOME;
    match.message = 'GOAL! SENJA FC';
    const striker = match.home.find((p) => p.role === 'striker');
    striker.x = PITCH.right - 130;
    striker.y = cy - 40;
    placeBall(match.ball, PITCH.right + 12, cy);
    crowd.startWave();
  } else if (name === 'end') {
    match.scoreHome = 2;
    match.scoreAway = 1;
    match.clock = 0;
    restartMatch(match);
    match.scoreHome = 2;
    match.scoreAway = 1;
    match.clock = 0;
    match.state = 'fulltime';
    match.message = 'FULL TIME';
    const striker = match.home.find((p) => p.role === 'striker');
    striker.x = cx + 120;
    striker.y = cy - 40;
    placeBall(match.ball, cx + 160, cy - 30);
  }
  // Paint the staged frame a few times, then signal readiness.
  for (let i = 0; i < 3; i++) draw();
  window.__shotReady = true;
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // Freeze the simulation for staged shots: draw once, no loop.
  stageShot(shot);
} else {
  requestAnimationFrame(frame);
}
