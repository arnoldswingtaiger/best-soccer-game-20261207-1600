// The scoreboard, banners and screens, all drawn on the canvas.
//
// A dusk sky strip holds the scoreboard: both club names, the score,
// the match clock and a stamina bar for the controlled player. Big
// centre banners announce goals and full time, and the title and
// full-time screens explain the controls and offer a restart.

import { AWAY, HOME } from './config.js';
import { formatClock } from './match.js';

function drawSky(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 108);
  gradient.addColorStop(0, '#2b1a4d');
  gradient.addColorStop(0.6, '#7b2d5e');
  gradient.addColorStop(1, '#e2603f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 108);
  // A low sun, setting behind the top stand on the right.
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(1060, 70, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 14; i++) {
    const x = (i * 173 + 41) % 1280;
    const y = 12 + ((i * 37) % 42);
    const twinkle = 0.4 + Math.abs(Math.sin(time + i)) * 0.6;
    ctx.globalAlpha = twinkle;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

export function drawScoreboard(ctx, match) {
  drawSky(ctx, 0);
  const barX = 330;
  const barW = 620;
  const barY = 14;
  const barH = 62;

  // Board panel.
  ctx.fillStyle = 'rgba(10, 14, 30, 0.88)';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(HOME.name, barX + 110, barY + 22);
  ctx.fillText(AWAY.name, barX + barW - 140, barY + 22);

  // Score in the middle, big enough to read when shrunk.
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`${match.scoreHome}  -  ${match.scoreAway}`, barX + barW / 2, barY + 26);

  // Clock under the score, with a small "MATCH" label.
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = match.clock <= 30 && match.state === 'play' ? '#ff6b6b' : '#ffd23f';
  ctx.fillText(formatClock(match.clock), barX + barW / 2, barY + 52);

  // Team colour chips.
  ctx.fillStyle = HOME.shirt;
  ctx.fillRect(barX + 14, barY + 12, 22, 14);
  ctx.fillStyle = AWAY.shirt;
  ctx.fillRect(barX + barW - 36, barY + 12, 22, 14);

  // Stamina bar for the controlled player, bottom-left of the board.
  const stamina = match.controlled ? match.controlled.stamina : 100;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('STAMINA', 24, 30);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fillRect(24, 38, 130, 10);
  ctx.fillStyle = stamina < 18 ? '#ff6b6b' : '#7ee787';
  ctx.fillRect(24, 38, (130 * stamina) / 100, 10);

  // Controls hint, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '13px sans-serif';
  ctx.fillText('WASD move · Shift sprint · Click pass · Space shoot', 1256, 30);
  ctx.fillText('R restart · P pause', 1256, 50);
}

function drawBanner(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(10, 14, 30, 0.82)';
  ctx.fillRect(340, 280, 600, 130);
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.strokeRect(340, 280, 600, 130);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(title, 640, 322);
  if (subtitle) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(subtitle, 640, 372);
  }
}

export function drawTitleScreen(ctx) {
  ctx.fillStyle = 'rgba(10, 14, 30, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('SENJA KICKOFF', 640, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Senja FC  vs  Purnama United — five-a-side at dusk', 640, 262);
  ctx.font = '20px sans-serif';
  ctx.fillText('You are Senja FC, in orange. Control the ringed player.', 640, 330);
  ctx.fillText('WASD / arrows to move · hold Shift to sprint (watch stamina)', 640, 362);
  ctx.fillText('Click to pass toward your mouse · Space or right-click to shoot', 640, 394);
  ctx.fillText('First to 3 goals, or the best score when the 3:00 clock ends.', 640, 426);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Press Enter or click to kick off', 640, 500);
}

export function drawGoalBanner(ctx, match) {
  const scorer = match.lastGoalTeam;
  const subtitle = scorer
    ? `${scorer.name}  ${match.scoreHome} - ${match.scoreAway}`
    : `${match.scoreHome} - ${match.scoreAway}`;
  drawBanner(ctx, 'GOAL!', subtitle);
}

export function drawFullTimeScreen(ctx, match) {
  const winner =
    match.scoreHome > match.scoreAway ? HOME.name : match.scoreAway > match.scoreHome ? AWAY.name : null;
  const result = winner ? `${winner} win!` : 'A draw under the lights.';
  drawBanner(ctx, 'FULL TIME', `${HOME.short} ${match.scoreHome} - ${match.scoreAway} ${AWAY.short}   ·   ${result}`);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press R to play again', 640, 446);
}

export function drawPausedNote(ctx) {
  ctx.fillStyle = 'rgba(10, 14, 30, 0.6)';
  ctx.fillRect(520, 330, 240, 60);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('PAUSED', 640, 360);
}

export function drawAim(ctx, aim, hasBall) {
  if (!hasBall) return;
  ctx.strokeStyle = 'rgba(255, 210, 63, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(aim.x, aim.y, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(aim.x - 15, aim.y);
  ctx.lineTo(aim.x - 5, aim.y);
  ctx.moveTo(aim.x + 5, aim.y);
  ctx.lineTo(aim.x + 15, aim.y);
  ctx.moveTo(aim.x, aim.y - 15);
  ctx.lineTo(aim.x, aim.y - 5);
  ctx.moveTo(aim.x, aim.y + 5);
  ctx.lineTo(aim.x, aim.y + 15);
  ctx.stroke();
}
