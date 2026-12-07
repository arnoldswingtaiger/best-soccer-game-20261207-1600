// Team intelligence: pressing, support runs and goalkeeper play.
//
// Every outfield player that is not human-controlled gets a target
// each frame from this module. The side without the ball presses: its
// nearest player chases the carrier while the rest fall back toward
// their own goal. The side with the ball spreads out: teammates push
// into space ahead of the ball and the nearest one offers a passing
// lane. Goalkeepers track the ball along their line and rush out only
// when it comes close.

import { PITCH } from './config.js';
import { moveAiPlayer } from './players.js';

function nearestTo(players, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const player of players) {
    const distance = Math.hypot(player.x - x, player.y - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = player;
    }
  }
  return best;
}

function goalX(team) {
  // The goal the team defends.
  return team.attacksRight ? PITCH.left : PITCH.right;
}

function attackX(team) {
  return team.attacksRight ? PITCH.right : PITCH.left;
}

export function runAiSide(players, ownBall, ball, opponents, dt) {
  const team = players[0].team;
  const defendX = goalX(team);
  const attackDirection = team.attacksRight ? 1 : -1;

  for (const player of players) {
    if (player.role === 'keeper') {
      // Track the ball's height on the line, staying a step out.
      const guardX = defendX + (team.attacksRight ? 26 : -26);
      const targetY = PITCH.top + (PITCH.bottom - PITCH.top) / 2
        + (ball.y - (PITCH.top + PITCH.bottom) / 2) * 0.45;
      const ballClose = Math.abs(ball.x - defendX) < 260;
      moveAiPlayer(player, ballClose ? ball.x + (team.attacksRight ? 14 : -14) : guardX, targetY, dt);
      continue;
    }

    if (ownBall) {
      // With the ball: spread into space ahead of it.
      const ahead = ball.x + attackDirection * 130;
      const laneY = player.homeY + (ball.y - player.homeY) * 0.3;
      const spreadX = Math.max(PITCH.left + 40, Math.min(PITCH.right - 40, ahead + (player.homeX - ball.x) * 0.35));
      moveAiPlayer(player, spreadX, laneY, dt);
    } else if (ball.owner && ball.owner.team === team) {
      // A teammate carries it: make a run ahead of the carrier.
      const ahead = ball.x + attackDirection * 150;
      moveAiPlayer(
        player,
        Math.max(PITCH.left + 40, Math.min(PITCH.right - 40, ahead)),
        player.homeY + (ball.y - player.homeY) * 0.25,
        dt,
      );
    } else {
      // Without the ball: the nearest player presses the carrier,
      // the rest drop between the ball and their own goal.
      const chaser = nearestTo(players.filter((p) => p.role !== 'keeper'), ball.x, ball.y);
      if (player === chaser) {
        moveAiPlayer(player, ball.x, ball.y, dt);
      } else {
        const dropX = player.homeX * 0.55 + ball.x * 0.45;
        const dropY = player.homeY * 0.7 + ball.y * 0.3;
        // Stay goal-side of the ball.
        const goalSideX = team.attacksRight
          ? Math.min(dropX, ball.x - 30)
          : Math.max(dropX, ball.x + 30);
        moveAiPlayer(player, goalSideX, dropY, dt);
      }
    }
  }
}

// When the AI side has the ball, its carrier dribbles toward goal and
// shoots once inside range. Returns 'shoot' when a shot was taken, so
// the match can play its sound.
export function runAiCarrier(carrier, ball, dt, tryShoot) {
  const team = carrier.team;
  const targetGoalX = attackX(team);
  const goalY = (PITCH.top + PITCH.bottom) / 2;
  const distanceToGoal = Math.hypot(targetGoalX - ball.x, goalY - ball.y);
  if (distanceToGoal < 210 && carrier.kickCooldown <= 0) {
    tryShoot(carrier, targetGoalX, goalY);
    return 'shoot';
  }
  // Dribble: drift toward goal, steering around the nearest opponent.
  const dx = targetGoalX - carrier.x;
  const dy = goalY - carrier.y;
  const length = Math.hypot(dx, dy) || 1;
  carrier.x += (dx / length) * 175 * dt;
  carrier.y += (dy / length) * 175 * dt;
  carrier.facing = dx >= 0 ? 1 : -1;
  if (carrier.x < PITCH.left + 14) carrier.x = PITCH.left + 14;
  if (carrier.x > PITCH.right - 14) carrier.x = PITCH.right - 14;
  if (carrier.y < PITCH.top + 14) carrier.y = PITCH.top + 14;
  if (carrier.y > PITCH.bottom - 14) carrier.y = PITCH.bottom - 14;
  return 'dribble';
}

export { nearestTo };
