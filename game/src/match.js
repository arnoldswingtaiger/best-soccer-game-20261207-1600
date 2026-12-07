// The match: clock, score, kick-offs, goals and full time.
//
// The match is a small state machine: `title` (before kick-off),
// `play`, `goal` (a short celebration after the ball crosses the line),
// and `fulltime`. The clock counts down only while the ball is in play.
// A goal is credited to the side attacking the goal it went into, and
// the match ends at 0:00 or when a side reaches three goals.

import { MATCH_SECONDS, PITCH, WINNING_GOALS } from './config.js';
import { buildSide } from './players.js';
import { createBall, placeBall } from './ball.js';

export function createMatch(homeTeam, awayTeam) {
  const home = buildSide(homeTeam, false);
  const away = buildSide(awayTeam, true);
  const ball = createBall((PITCH.left + PITCH.right) / 2, (PITCH.top + PITCH.bottom) / 2);

  const match = {
    home,
    away,
    ball,
    state: 'title',
    scoreHome: 0,
    scoreAway: 0,
    clock: MATCH_SECONDS,
    goalTimer: 0,
    lastGoalTeam: null,
    message: '',
    controlled: null, // the home player the human drives
    kickoffTeam: homeTeam,
  };
  resetPositions(match, homeTeam);
  match.controlled = pickControlled(match);
  return match;
}

function resetPositions(match, kickoffTeam) {
  const { home, away, ball } = match;
  const cx = (PITCH.left + PITCH.right) / 2;
  const cy = (PITCH.top + PITCH.bottom) / 2;
  for (const player of [...home, ...away]) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.stamina = 100;
    player.kickCooldown = 0;
  }
  // The kick-off side's striker takes the ball at the centre spot.
  const kickoffSide = kickoffTeam === match.home[0].team ? home : away;
  const striker = kickoffSide.find((p) => p.role === 'striker');
  striker.x = cx - (kickoffTeam.attacksRight ? 18 : -18);
  striker.y = cy;
  placeBall(ball, cx, cy);
  ball.owner = striker;
  ball.lastTouch = striker;
}

// The home player nearest the ball becomes the controlled one.
export function pickControlled(match) {
  let best = match.home[0];
  let bestDistance = Infinity;
  for (const player of match.home) {
    if (player.role === 'keeper') continue;
    const distance = Math.hypot(player.x - match.ball.x, player.y - match.ball.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = player;
    }
  }
  return best;
}

export function startMatch(match) {
  match.state = 'play';
  match.message = '';
}

export function restartMatch(match) {
  match.scoreHome = 0;
  match.scoreAway = 0;
  match.clock = MATCH_SECONDS;
  match.goalTimer = 0;
  match.lastGoalTeam = null;
  match.kickoffTeam = match.home[0].team;
  resetPositions(match, match.kickoffTeam);
  match.controlled = pickControlled(match);
  match.state = 'play';
}

// Called when the ball crossed a goal line. `side` is 'left' or 'right'
// — the goal it went into. Returns the scoring team.
export function onGoal(match, side) {
  const homeConcededLeft = side === 'left';
  // The home side attacks right, so a goal in the right goal is theirs.
  const homeScored = side === 'right';
  if (homeScored) match.scoreHome += 1;
  else match.scoreAway += 1;
  match.lastGoalTeam = homeScored ? match.home[0].team : match.away[0].team;
  match.goalTimer = 3;
  match.state = 'goal';
  match.message = `GOAL! ${match.lastGoalTeam.name}`;
  // The conceding side kicks off again.
  match.kickoffTeam = homeConcededLeft ? match.home[0].team : match.away[0].team;
  return match.lastGoalTeam;
}

export function tickMatchClock(match, dt) {
  if (match.state !== 'play') return;
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    match.state = 'fulltime';
    match.message = 'FULL TIME';
  }
}

export function tickGoalCelebration(match, dt) {
  if (match.state !== 'goal') return false;
  match.goalTimer -= dt;
  if (match.goalTimer > 0) return false;
  // Celebration over: check for an early finish, else kick off again.
  if (match.scoreHome >= WINNING_GOALS || match.scoreAway >= WINNING_GOALS) {
    match.state = 'fulltime';
    match.message = 'FULL TIME';
    return true;
  }
  resetPositions(match, match.kickoffTeam);
  match.controlled = pickControlled(match);
  match.state = 'play';
  match.message = '';
  return true;
}

export function matchIsOver(match) {
  return match.state === 'fulltime';
}

export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
