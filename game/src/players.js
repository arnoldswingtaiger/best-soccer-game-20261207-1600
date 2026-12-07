// Players: bodies, kits, stamina and the controlled-player ring.
//
// A player is a plain object: position, velocity, team, role, stamina
// and a short kick cooldown. This module builds a side from the
// formation in config.js, moves a player toward a target at a capped
// speed, and draws the whole side — shirt, shorts, number and, for the
// player the human controls, a bright ring and a small arrow.

import { FORMATION, PITCH, PLAYER_RADIUS, SPEEDS, STAMINA } from './config.js';

let nextNumber = 1;

export function buildSide(team, mirror) {
  nextNumber = 1;
  return FORMATION.map((spot) => {
    const fx = mirror ? 1 - spot.x : spot.x;
    return {
      team,
      role: spot.role,
      number: nextNumber++,
      x: PITCH.left + fx * (PITCH.right - PITCH.left),
      y: PITCH.top + spot.y * (PITCH.bottom - PITCH.top),
      vx: 0,
      vy: 0,
      stamina: STAMINA.max,
      kickCooldown: 0,
      facing: team.attacksRight ? 1 : -1,
      homeX: PITCH.left + fx * (PITCH.right - PITCH.left),
      homeY: PITCH.top + spot.y * (PITCH.bottom - PITCH.top),
    };
  });
}

export function clampToPitch(player) {
  const margin = PLAYER_RADIUS + 2;
  player.x = Math.max(PITCH.left + margin, Math.min(PITCH.right - margin, player.x));
  player.y = Math.max(PITCH.top + margin, Math.min(PITCH.bottom - margin, player.y));
}

function moveToward(player, targetX, targetY, speed, dt) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 2) {
    player.vx *= 0.8;
    player.vy *= 0.8;
    return;
  }
  const step = Math.min(distance, speed * dt);
  player.vx = (dx / distance) * step / dt;
  player.vy = (dy / distance) * step / dt;
  player.x += (dx / distance) * step;
  player.y += (dy / distance) * step;
  player.facing = dx >= 0 ? 1 : -1;
}

// Move the human-controlled player by the input vector, spending
// stamina while sprinting and recovering it while easing off.
export function moveControlled(player, move, sprinting, dt) {
  const tired = player.stamina < STAMINA.tiredBelow;
  const sprint = sprinting && !tired && (move.x !== 0 || move.y !== 0);
  const speed = sprint ? SPEEDS.sprint : SPEEDS.walk;
  if (sprint) player.stamina = Math.max(0, player.stamina - STAMINA.sprintDrain * dt);
  else player.stamina = Math.min(STAMINA.max, player.stamina + STAMINA.restGain * dt);
  player.vx = move.x * speed;
  player.vy = move.y * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (move.x !== 0) player.facing = move.x > 0 ? 1 : -1;
  clampToPitch(player);
  return sprint;
}

export function moveAiPlayer(player, targetX, targetY, dt) {
  const speed = player.role === 'keeper' ? SPEEDS.keeper : SPEEDS.ai;
  moveToward(player, targetX, targetY, speed, dt);
  clampToPitch(player);
}

export function tickCooldowns(players, dt) {
  for (const player of players) {
    if (player.kickCooldown > 0) player.kickCooldown -= dt;
  }
}

function drawPlayer(ctx, player, controlled, time) {
  const team = player.team;
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + PLAYER_RADIUS - 2, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (controlled) {
    // Pulsing ring and a small direction arrow above the player.
    const pulse = 3 + Math.sin(time * 5) * 1.5;
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 6 + pulse * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - PLAYER_RADIUS - 14);
    ctx.lineTo(player.x - 6, player.y - PLAYER_RADIUS - 24);
    ctx.lineTo(player.x + 6, player.y - PLAYER_RADIUS - 24);
    ctx.closePath();
    ctx.fill();
  }

  // Legs (shorts) and body (shirt).
  ctx.fillStyle = team.shorts;
  ctx.fillRect(player.x - 6, player.y + 2, 5, 10);
  ctx.fillRect(player.x + 1, player.y + 2, 5, 10);
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  // Trim stripe across the shirt.
  ctx.strokeStyle = team.shirtTrim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(player.x - PLAYER_RADIUS + 2, player.y - 2);
  ctx.lineTo(player.x + PLAYER_RADIUS - 2, player.y - 2);
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(player.x, player.y - PLAYER_RADIUS - 2, 6, 0, Math.PI * 2);
  ctx.fill();
  // Number on the shirt.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 1);
}

export function drawSide(ctx, players, controlledPlayer, time) {
  // Draw the controlled player last so its ring sits on top.
  const ordered = [...players].sort((a, b) => (a === controlledPlayer ? 1 : 0) - (b === controlledPlayer ? 1 : 0));
  for (const player of ordered) drawPlayer(ctx, player, player === controlledPlayer, time);
}
