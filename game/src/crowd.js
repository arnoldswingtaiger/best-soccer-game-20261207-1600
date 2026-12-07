// The crowd and the goal celebration.
//
// Two stands of tiny supporters ring the pitch above and below it. Each
// supporter is a coloured dot with a head; when a goal goes in they
// jump in a wave that travels along the stand, and confetti falls over
// the pitch. All of it is drawn from a seeded layout, so a screenshot
// staged at a goal looks the same every time it is taken.

import { PITCH } from './config.js';

const STAND_COLOURS = ['#ff5d8f', '#ffd23f', '#4cc9f0', '#f8f9fa', '#ff8c42', '#b388eb'];

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function createCrowd() {
  const random = seededRandom(20261207);
  const fans = [];
  // Top stand sits between the scoreboard strip and the pitch; the
  // bottom stand fills the strip below the pitch. One fan every ~14 px.
  for (const y of [88, 101, 684, 704]) {
    for (let x = 30; x < 1250; x += 14) {
      fans.push({
        x: x + random() * 8,
        y,
        colour: STAND_COLOURS[Math.floor(random() * STAND_COLOURS.length)],
        phase: random() * Math.PI * 2,
        height: 5 + random() * 3,
      });
    }
  }

  let wave = -1; // x position of the travelling wave, -1 when idle
  const confetti = [];

  return {
    startWave() {
      wave = 0;
      // A burst of confetti over the pitch.
      const burst = seededRandom(77);
      for (let i = 0; i < 160; i++) {
        confetti.push({
          x: PITCH.left + burst() * (PITCH.right - PITCH.left),
          y: PITCH.top + burst() * 120,
          vx: (burst() - 0.5) * 40,
          vy: 40 + burst() * 90,
          colour: STAND_COLOURS[Math.floor(burst() * STAND_COLOURS.length)],
          size: 3 + burst() * 4,
          spin: burst() * Math.PI * 2,
        });
      }
    },

    update(dt) {
      if (wave >= 0) {
        wave += dt * 520;
        if (wave > 1300) wave = -1;
      }
      for (const piece of confetti) {
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        piece.spin += dt * 6;
      }
      // Drop finished pieces.
      for (let i = confetti.length - 1; i >= 0; i--) {
        if (confetti[i].y > PITCH.bottom + 30) confetti.splice(i, 1);
      }
    },

    draw(ctx, time) {
      // Stands: dark bands behind the fans. The top band sits below
      // the scoreboard strip (which ends at y 76) and above the pitch.
      ctx.fillStyle = '#1b2a4a';
      ctx.fillRect(0, 78, 1280, 30);
      ctx.fillRect(0, 672, 1280, 48);

      for (const fan of fans) {
        let lift = Math.sin(time * 2 + fan.phase) * 1.5;
        if (wave >= 0) {
          const distance = Math.abs(fan.x - wave);
          if (distance < 90) lift -= Math.cos((distance / 90) * (Math.PI / 2)) * 14;
        }
        ctx.fillStyle = fan.colour;
        ctx.beginPath();
        ctx.arc(fan.x, fan.y + lift, fan.height, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const piece of confetti) {
        ctx.save();
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.spin);
        ctx.fillStyle = piece.colour;
        ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
        ctx.restore();
      }
    },

    celebrating() {
      return wave >= 0 || confetti.length > 0;
    },
  };
}
