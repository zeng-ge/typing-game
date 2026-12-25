import type { Projectile, TurretSkinId } from '../types/game';
import { drawStarPath } from './ParticleSystem';

const OUTLINE = '#2a2438';
const RAINBOW = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#1982c4', '#9775fa'];

export function renderTurret(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  recoil: number,
  skin: TurretSkinId,
  accentColor: string,
  fever: boolean,
  time: number,
): void {
  ctx.save();
  ctx.translate(x, y);

  // Soft shadow pad
  ctx.fillStyle = 'rgba(42, 36, 56, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 22, 46, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fever rainbow halo under turret
  if (fever) {
    ctx.save();
    ctx.strokeStyle = RAINBOW[Math.floor(time * 8) % RAINBOW.length];
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 18, 52 + Math.sin(time * 10) * 4, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Barrel rotating toward aim angle (-PI/2 is straight up)
  ctx.save();
  ctx.translate(0, -6);
  ctx.rotate(angle + Math.PI / 2);
  const squishY = 1 - recoil * 0.24;
  const squishX = 1 + recoil * 0.16;
  ctx.scale(squishX, squishY);
  ctx.translate(0, recoil * 10);

  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.5;

  if (skin === 'unicorn_horn') {
    // Golden spiral unicorn horn barrel
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(0, -56);
    ctx.lineTo(14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ff85c0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-9, -14);
    ctx.lineTo(9, -20);
    ctx.moveTo(-6, -30);
    ctx.lineTo(6, -34);
    ctx.stroke();
  } else if (skin === 'star_wand') {
    ctx.fillStyle = '#ff85c0';
    ctx.beginPath();
    ctx.roundRect(-8, -44, 16, 46, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd43b';
    drawStarPath(ctx, 0, -48, 5, 20, 9);
    ctx.fill();
    ctx.stroke();
  } else if (skin === 'dino_blaster') {
    ctx.fillStyle = '#52b788';
    ctx.beginPath();
    ctx.roundRect(-16, -46, 32, 46, [16, 16, 8, 8]);
    ctx.fill();
    ctx.stroke();
    // Cute yellow ridges
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(0, -24, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === 'astro_cat') {
    ctx.fillStyle = '#4cc9f0';
    ctx.beginPath();
    ctx.roundRect(-13, -50, 26, 50, [12, 12, 6, 6]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-5, -42, 10, 28);
  } else if (skin === 'pirate_octo') {
    ctx.fillStyle = '#495057';
    ctx.beginPath();
    ctx.roundRect(-16, -46, 32, 46, [10, 10, 8, 8]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-17, -45, 34, 9);
    ctx.strokeRect(-17, -45, 34, 9);
  } else {
    // Classic Juice Cannon
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.roundRect(-15, -48, 30, 48, [12, 12, 6, 6]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff9ec';
    ctx.fillRect(-15, -34, 30, 10);
    ctx.strokeRect(-15, -34, 30, 10);
  }
  ctx.restore();

  // Turret Cute Character Base
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.5;

  if (skin === 'unicorn_horn') {
    ctx.fillStyle = '#fff0f6';
    ctx.beginPath();
    ctx.arc(0, 6, 30, Math.PI, 0);
    ctx.lineTo(30, 20);
    ctx.quadraticCurveTo(0, 28, -30, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cute ears
    ctx.fillStyle = '#ff85c0';
    ctx.beginPath();
    ctx.ellipse(-24, -10, 8, 13, -0.4, 0, Math.PI * 2);
    ctx.ellipse(24, -10, 8, 13, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (skin === 'dino_blaster') {
    ctx.fillStyle = '#74c69d';
    ctx.beginPath();
    ctx.arc(0, 6, 31, Math.PI, 0);
    ctx.lineTo(31, 20);
    ctx.quadraticCurveTo(0, 28, -31, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (skin === 'astro_cat') {
    ctx.fillStyle = '#ffaa4c';
    ctx.beginPath();
    ctx.arc(0, 6, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glass helmet shine
    ctx.strokeStyle = '#90e0ef';
    ctx.fillStyle = 'rgba(202, 240, 248, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 4, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (skin === 'star_wand') {
    // Dreamy cloud pedestal
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-18, 12, 16, 0, Math.PI * 2);
    ctx.arc(18, 12, 16, 0, Math.PI * 2);
    ctx.arc(0, 8, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (skin === 'pirate_octo') {
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath();
    ctx.arc(0, 6, 30, Math.PI, 0);
    ctx.lineTo(30, 20);
    ctx.quadraticCurveTo(0, 28, -30, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cute pirate hat cap
    ctx.fillStyle = '#2a2438';
    ctx.beginPath();
    ctx.moveTo(-24, -14);
    ctx.quadraticCurveTo(0, -34, 24, -14);
    ctx.quadraticCurveTo(0, -8, -24, -14);
    ctx.fill();
    ctx.fillStyle = '#ffd43b';
    drawStarPath(ctx, 0, -18, 5, 6, 2.8);
    ctx.fill();
  } else {
    ctx.fillStyle = '#fff5e4';
    ctx.beginPath();
    ctx.arc(0, 8, 30, Math.PI, 0);
    ctx.lineTo(30, 20);
    ctx.quadraticCurveTo(0, 28, -30, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accentColor;
    ctx.fillRect(-30, 12, 60, 8);
  }

  // Cute turret eyes on base
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(-10, 4, 3.6, 0, Math.PI * 2);
  ctx.arc(10, 4, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-11, 3, 1.3, 0, Math.PI * 2);
  ctx.arc(9, 3, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 8, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

export function renderProjectiles(ctx: CanvasRenderingContext2D, projectiles: Projectile[]): void {
  for (const proj of projectiles) {
    ctx.save();

    // Render trail based on equipped BulletTrailId (or Fever rainbow override!)
    const style = proj.fever ? 'rainbow_ribbon' : proj.trailStyle;

    if (proj.trail.length > 1) {
      if (style === 'rainbow_ribbon') {
        for (let i = 1; i < proj.trail.length; i++) {
          const p0 = proj.trail[i - 1];
          const p1 = proj.trail[i];
          ctx.strokeStyle = RAINBOW[i % RAINBOW.length];
          ctx.lineWidth = 4 + (i / proj.trail.length) * 10;
          ctx.lineCap = 'round';
          ctx.globalAlpha = (i / proj.trail.length) * 0.9;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      } else if (style === 'lightning_bolt') {
        ctx.strokeStyle = '#00f5d4';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        proj.trail.forEach((pt, idx) => {
          const jx = idx === proj.trail.length - 1 ? 0 : (idx % 2 === 0 ? -7 : 7);
          if (idx === 0) ctx.moveTo(pt.x + jx, pt.y);
          else ctx.lineTo(pt.x + jx, pt.y);
        });
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (style === 'star_sparkle') {
        proj.trail.forEach((pt, idx) => {
          const frac = (idx + 1) / proj.trail.length;
          ctx.fillStyle = idx % 2 === 0 ? '#ffd43b' : '#ffffff';
          ctx.globalAlpha = frac * 0.9;
          drawStarPath(ctx, pt.x, pt.y, 5, 4 + frac * 6, 2 + frac * 2.5);
          ctx.fill();
        });
      } else if (style === 'heart_burst') {
        proj.trail.forEach((pt, idx) => {
          const frac = (idx + 1) / proj.trail.length;
          const s = 4 + frac * 5;
          ctx.fillStyle = idx % 2 === 0 ? '#ff5d8f' : '#ffadd2';
          ctx.globalAlpha = frac * 0.85;
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y + s * 0.4);
          ctx.bezierCurveTo(pt.x - s, pt.y - s * 0.4, pt.x - s * 0.8, pt.y - s * 1.1, pt.x, pt.y - s * 0.35);
          ctx.bezierCurveTo(pt.x + s * 0.8, pt.y - s * 1.1, pt.x + s, pt.y - s * 0.4, pt.x, pt.y + s * 0.4);
          ctx.fill();
        });
      } else {
        // bubble_pop
        proj.trail.forEach((pt, idx) => {
          const frac = (idx + 1) / proj.trail.length;
          ctx.fillStyle = proj.color;
          ctx.globalAlpha = frac * 0.55;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 3 + frac * 6, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    // Glowing projectile head
    ctx.globalAlpha = 1;
    ctx.fillStyle = proj.fever ? '#ffd43b' : proj.color;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.fever ? 11 : 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(proj.x - 3, proj.y - 3, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
