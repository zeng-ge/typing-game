import { SPRITE_MAP } from '../data/themes';
import type { BossEntity, FallingTarget, PowerUpType, SpriteDefinition } from '../types/game';
import { drawStarPath } from './ParticleSystem';

const OUTLINE = '#2a2438';

function drawCuteFace(
  ctx: CanvasRenderingContext2D,
  r: number,
  expression: 'happy' | 'blink' | 'surprised' | 'dizzy',
  yOffset = 0,
): void {
  const eyeX = r * 0.28;
  const eyeY = -r * 0.08 + yOffset;

  // Rosy cheeks
  ctx.fillStyle = 'rgba(255, 105, 145, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.44, eyeY + r * 0.16, r * 0.14, r * 0.09, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.44, eyeY + r * 0.16, r * 0.14, r * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = OUTLINE;
  ctx.fillStyle = OUTLINE;
  ctx.lineWidth = Math.max(2, r * 0.075);
  ctx.lineCap = 'round';

  if (expression === 'blink') {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * eyeX, eyeY, r * 0.11, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
    }
  } else if (expression === 'dizzy') {
    for (const dir of [-1, 1]) {
      const cx = dir * eyeX;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.09, eyeY - r * 0.09);
      ctx.lineTo(cx + r * 0.09, eyeY + r * 0.09);
      ctx.moveTo(cx + r * 0.09, eyeY - r * 0.09);
      ctx.lineTo(cx - r * 0.09, eyeY + r * 0.09);
      ctx.stroke();
    }
  } else {
    const eyeR = expression === 'surprised' ? r * 0.14 : r * 0.115;
    for (const dir of [-1, 1]) {
      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(dir * eyeX, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dir * eyeX - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Mouth
  const mouthY = eyeY + r * 0.22;
  if (expression === 'surprised') {
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(0, mouthY, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'dizzy') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, mouthY);
    ctx.quadraticCurveTo(-r * 0.08, mouthY - r * 0.1, 0, mouthY);
    ctx.quadraticCurveTo(r * 0.08, mouthY + r * 0.1, r * 0.16, mouthY);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, mouthY - r * 0.04, r * 0.15, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  }
}

/**
 * Draws the illustrated cartoon character body at (0, 0) with radius `r`.
 */
export function drawCartoonBody(
  ctx: CanvasRenderingContext2D,
  sprite: SpriteDefinition,
  r: number,
  expression: 'happy' | 'blink' | 'surprised' | 'dizzy',
  time: number,
): void {
  const { primaryColor, secondaryColor, accentColor, shape } = sprite;
  ctx.lineWidth = Math.max(2.5, r * 0.09);
  ctx.strokeStyle = OUTLINE;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Animal theme: cute floating balloon above animal head!
  if (sprite.themeId === 'animal' && !sprite.isBoss) {
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.85);
    ctx.quadraticCurveTo(Math.sin(time * 4) * 5, -r * 1.15, 0, -r * 1.42);
    ctx.stroke();
    const balloonColor = accentColor === '#3e2723' || accentColor === '#5c3d2e' ? '#ff6b8b' : accentColor;
    ctx.fillStyle = balloonColor;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -r * 1.72, r * 0.34, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.11, -r * 1.84, r * 0.08, r * 0.13, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  switch (shape) {
    case 'apple':
    case 'peach':
    case 'tomato': {
      // Plump double-lobe fruit
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.arc(-r * 0.18, r * 0.04, r * 0.78, 0, Math.PI * 2);
      ctx.arc(r * 0.18, r * 0.04, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.65);
      ctx.bezierCurveTo(r * 0.72, -r * 0.98, r * 1.05, -r * 0.1, r * 0.78, r * 0.6);
      ctx.bezierCurveTo(r * 0.45, r * 1.02, 0, r * 0.82, 0, r * 0.74);
      ctx.bezierCurveTo(0, r * 0.82, -r * 0.45, r * 1.02, -r * 0.78, r * 0.6);
      ctx.bezierCurveTo(-r * 1.05, -r * 0.1, -r * 0.72, -r * 0.98, 0, -r * 0.65);
      ctx.fill();
      ctx.stroke();

      // Gloss
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.36, -r * 0.25, r * 0.16, r * 0.28, 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Leaf & Stem
      ctx.strokeStyle = '#7c4a1e';
      ctx.lineWidth = Math.max(3, r * 0.1);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.66);
      ctx.quadraticCurveTo(r * 0.05, -r * 0.95, r * 0.14, -r * 1.04);
      ctx.stroke();
      ctx.fillStyle = accentColor;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = Math.max(2, r * 0.07);
      ctx.beginPath();
      ctx.ellipse(r * 0.32, -r * 0.84, r * 0.28, r * 0.14, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, r, expression, r * 0.08);
      break;
    }

    case 'strawberry': {
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.95);
      ctx.bezierCurveTo(r * 0.92, r * 0.45, r * 0.95, -r * 0.62, 0, -r * 0.68);
      ctx.bezierCurveTo(-r * 0.95, -r * 0.62, -r * 0.92, r * 0.45, 0, r * 0.95);
      ctx.fill();
      ctx.stroke();
      // Cute seeds
      ctx.fillStyle = '#fff3bf';
      for (const [sx, sy] of [[-0.4, 0.2], [0.42, 0.22], [-0.25, 0.55], [0.25, 0.55], [0, 0.68]]) {
        ctx.beginPath();
        ctx.ellipse(sx * r, sy * r, r * 0.045, r * 0.075, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crown leaves
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.55);
      ctx.lineTo(-r * 0.2, -r * 0.92);
      ctx.lineTo(0, -r * 0.62);
      ctx.lineTo(r * 0.2, -r * 0.92);
      ctx.lineTo(r * 0.55, -r * 0.55);
      ctx.quadraticCurveTo(0, -r * 0.38, -r * 0.55, -r * 0.55);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, r * 0.88, expression, -r * 0.02);
      break;
    }

    case 'banana': {
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Inner crescent motif
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.arc(-r * 0.08, -r * 0.08, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.roundRect(-r * 0.14, -r * 1.04, r * 0.28, r * 0.2, 4);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, r, expression, 0);
      break;
    }

    case 'watermelon':
    case 'boss_watermelon': {
      // Rind + juicy center
      ctx.fillStyle = sprite.isBoss ? primaryColor : secondaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#d8f3dc';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = sprite.isBoss ? secondaryColor : primaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fill();

      // Seeds
      ctx.fillStyle = OUTLINE;
      for (const [sx, sy] of [[-0.45, -0.35], [0.45, -0.35], [-0.42, 0.35], [0.42, 0.35]]) {
        ctx.beginPath();
        ctx.ellipse(sx * r, sy * r, r * 0.05, r * 0.09, sx, 0, Math.PI * 2);
        ctx.fill();
      }
      if (sprite.isBoss) {
        drawCrown(ctx, 0, -r * 0.95, r * 0.55);
      }
      drawCuteFace(ctx, r * 0.9, expression, 0);
      break;
    }

    case 'carrot': {
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, -r * 0.55);
      ctx.quadraticCurveTo(0, -r * 0.82, r * 0.62, -r * 0.55);
      ctx.quadraticCurveTo(r * 0.74, r * 0.18, 0, r * 1.0);
      ctx.quadraticCurveTo(-r * 0.74, r * 0.18, -r * 0.62, -r * 0.55);
      ctx.fill();
      ctx.stroke();
      // Leafy top
      ctx.fillStyle = accentColor;
      for (const ang of [-0.45, 0, 0.45]) {
        ctx.save();
        ctx.translate(0, -r * 0.68);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.25, r * 0.16, r * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      drawCuteFace(ctx, r * 0.85, expression, -r * 0.04);
      break;
    }

    case 'pumpkin':
    case 'boss_pumpkin': {
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.ellipse(-r * 0.38, r * 0.06, r * 0.54, r * 0.74, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(r * 0.38, r * 0.06, r * 0.54, r * 0.74, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.06, r * 0.56, r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Stem
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.roundRect(-r * 0.14, -r * 0.96, r * 0.28, r * 0.32, 6);
      ctx.fill();
      ctx.stroke();
      if (sprite.isBoss) {
        drawCrown(ctx, 0, -r * 0.98, r * 0.52);
      }
      drawCuteFace(ctx, r * 0.92, expression, r * 0.04);
      break;
    }

    case 'broccoli': {
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.roundRect(-r * 0.28, r * 0.12, r * 0.56, r * 0.78, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = primaryColor;
      for (const [cx, cy, cr] of [[-0.45, -0.1, 0.44], [0.45, -0.1, 0.44], [0, -0.38, 0.52], [0, 0.02, 0.52]]) {
        ctx.beginPath();
        ctx.arc(cx * r, cy * r, cr * r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, -r * 0.12, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      drawCuteFace(ctx, r * 0.85, expression, -r * 0.06);
      break;
    }

    case 'mushroom': {
      // Stalk
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.roundRect(-r * 0.44, -r * 0.05, r * 0.88, r * 0.92, 16);
      ctx.fill();
      ctx.stroke();
      // Cap
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, Math.PI, 0);
      ctx.quadraticCurveTo(0, r * 0.18, -r * 0.92, 0);
      ctx.fill();
      ctx.stroke();
      // White spots
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-r * 0.42, -r * 0.42, r * 0.16, 0, Math.PI * 2);
      ctx.arc(r * 0.36, -r * 0.48, r * 0.14, 0, Math.PI * 2);
      ctx.arc(0, -r * 0.68, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      drawCuteFace(ctx, r * 0.78, expression, r * 0.34);
      break;
    }

    case 'panda':
    case 'boss_bear': {
      // Round ears
      ctx.fillStyle = sprite.isBoss ? primaryColor : secondaryColor;
      ctx.beginPath();
      ctx.arc(-r * 0.62, -r * 0.64, r * 0.32, 0, Math.PI * 2);
      ctx.arc(r * 0.62, -r * 0.64, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (shape === 'panda') {
        // Panda eye patches
        ctx.fillStyle = secondaryColor;
        ctx.beginPath();
        ctx.ellipse(-r * 0.3, -r * 0.08, r * 0.22, r * 0.26, -0.2, 0, Math.PI * 2);
        ctx.ellipse(r * 0.3, -r * 0.08, r * 0.22, r * 0.26, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-r * 0.28, -r * 0.1, r * 0.08, 0, Math.PI * 2);
        ctx.arc(r * 0.28, -r * 0.1, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = OUTLINE;
        ctx.beginPath();
        ctx.arc(0, r * 0.15, r * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      } else {
        // Bear snout
        ctx.fillStyle = secondaryColor;
        ctx.beginPath();
        ctx.ellipse(0, r * 0.18, r * 0.38, r * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        drawCrown(ctx, 0, -r * 0.92, r * 0.5);
        drawCuteFace(ctx, r * 0.92, expression, -r * 0.02);
      }
      break;
    }

    case 'cat':
    case 'fox': {
      // Pointy ears
      ctx.fillStyle = primaryColor;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.25, -r * 0.72);
        ctx.lineTo(dir * r * 0.78, -r * 1.05);
        ctx.lineTo(dir * r * 0.82, -r * 0.32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.25, r * 0.52, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCuteFace(ctx, r * 0.9, expression, 0);
      break;
    }

    case 'bunny': {
      // Long floppy ears
      ctx.fillStyle = primaryColor;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * r * 0.36, -r * 0.82);
        ctx.rotate(dir * 0.22);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.25, r * 0.22, r * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = secondaryColor;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.22, r * 0.11, r * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, r * 0.88, expression, 0);
      break;
    }

    case 'lion': {
      // Scalloped mane
      ctx.fillStyle = secondaryColor;
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * 2 * i) / 10;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, r * 0.85, expression, 0);
      break;
    }

    case 'frog': {
      // Pop-out frog eyes on top
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.arc(-r * 0.44, -r * 0.58, r * 0.32, 0, Math.PI * 2);
      ctx.arc(r * 0.44, -r * 0.58, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, r * 0.05, r * 0.92, r * 0.76, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.25, r * 0.62, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCuteFace(ctx, r * 0.9, expression, -r * 0.14);
      break;
    }

    case 'planet': {
      // Ring behind
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = Math.max(4, r * 0.18);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.28, r * 0.34, -0.25, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = Math.max(2.5, r * 0.08);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Ring front
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = Math.max(4, r * 0.18);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.28, r * 0.34, -0.25, 0, Math.PI);
      ctx.stroke();
      drawCuteFace(ctx, r * 0.85, expression, -r * 0.05);
      break;
    }

    case 'ufo':
    case 'boss_ufo': {
      // Glass dome
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.arc(0, -r * 0.12, r * 0.64, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      // Saucer rim
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.06, r * 1.04, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glowing rim lights
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#fee440' : accentColor;
        ctx.beginPath();
        ctx.arc(i * r * 0.34, r * 0.14, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      if (sprite.isBoss) {
        drawCrown(ctx, 0, -r * 0.82, r * 0.48);
      }
      drawCuteFace(ctx, r * 0.72, expression, -r * 0.25);
      break;
    }

    case 'star':
    case 'starfish': {
      ctx.fillStyle = primaryColor;
      drawStarPath(ctx, 0, 0, 5, r * 1.04, r * 0.54);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, r * 0.78, expression, r * 0.06);
      break;
    }

    case 'octopus':
    case 'boss_kraken': {
      // Cute wiggly tentacles
      ctx.fillStyle = primaryColor;
      for (let i = -2; i <= 2; i++) {
        const wag = Math.sin(time * 5 + i) * r * 0.1;
        ctx.beginPath();
        ctx.ellipse(i * r * 0.32 + wag, r * 0.62, r * 0.18, r * 0.36, i * 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, -r * 0.05, r * 0.84, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (sprite.isBoss) {
        drawCrown(ctx, 0, -r * 0.94, r * 0.5);
      }
      drawCuteFace(ctx, r * 0.88, expression, -r * 0.06);
      break;
    }

    case 'trex':
    case 'boss_rex':
    case 'trike':
    case 'bronto':
    case 'stego': {
      // Cute spikes/crest on head
      ctx.fillStyle = accentColor;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * r * 0.32 - r * 0.14, -r * 0.65);
        ctx.lineTo(i * r * 0.32, -r * 1.06);
        ctx.lineTo(i * r * 0.32 + r * 0.14, -r * 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Chubby dino head/body
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.roundRect(-r * 0.88, -r * 0.78, r * 1.76, r * 1.56, r * 0.68);
      ctx.fill();
      ctx.stroke();
      // Belly patch
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.36, r * 0.52, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      if (sprite.isBoss) {
        drawCrown(ctx, 0, -r * 0.98, r * 0.5);
      }
      drawCuteFace(ctx, r * 0.9, expression, -r * 0.08);
      break;
    }

    case 'dino_egg': {
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.78, r * 0.96, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.arc(-r * 0.35, -r * 0.32, r * 0.18, 0, Math.PI * 2);
      ctx.arc(r * 0.34, r * 0.25, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      drawCuteFace(ctx, r * 0.84, expression, 0);
      break;
    }

    default: {
      // Plump glossy cartoon mascot sphere with highlight & cute ear/leaf accent
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.26, r * 0.56, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.34, -r * 0.34, r * 0.18, r * 0.28, 0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(r * 0.45, -r * 0.68, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawCuteFace(ctx, r * 0.9, expression, -r * 0.02);
      break;
    }
  }
}

function drawCrown(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffd43b';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-w * 0.6, w * 0.35);
  ctx.lineTo(-w * 0.7, -w * 0.32);
  ctx.lineTo(-w * 0.22, w * 0.04);
  ctx.lineTo(0, -w * 0.45);
  ctx.lineTo(w * 0.22, w * 0.04);
  ctx.lineTo(w * 0.7, -w * 0.32);
  ctx.lineTo(w * 0.6, w * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff4d6d';
  ctx.beginPath();
  ctx.arc(0, w * 0.08, w * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPowerUpAura(
  ctx: CanvasRenderingContext2D,
  powerUp: PowerUpType,
  r: number,
  time: number,
): void {
  if (powerUp === 'none') return;
  ctx.save();
  if (powerUp === 'freeze') {
    ctx.strokeStyle = '#7dd3fc';
    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.24 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little snowflake tag top-right
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('❄️', r * 0.85, -r * 0.72);
  } else if (powerUp === 'rainbow_bomb') {
    const hue = (time * 160) % 360;
    ctx.strokeStyle = `hsl(${hue}, 95%, 60%)`;
    ctx.fillStyle = `hsla(${hue}, 95%, 70%, 0.25)`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.28 + Math.sin(time * 8) * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌈', r * 0.85, -r * 0.72);
  } else if (powerUp === 'heal') {
    ctx.strokeStyle = '#ff6b8b';
    ctx.fillStyle = 'rgba(255, 133, 162, 0.25)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.22 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('❤️', r * 0.85, -r * 0.72);
  } else if (powerUp === 'golden') {
    ctx.strokeStyle = '#ffd43b';
    ctx.fillStyle = 'rgba(255, 224, 102, 0.32)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.25 + Math.sin(time * 7) * 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCrown(ctx, 0, -r * 1.05, r * 0.56);
  }
  ctx.restore();
}

export function renderFallingTarget(
  ctx: CanvasRenderingContext2D,
  target: FallingTarget,
  time: number,
  isUrgent: boolean,
): void {
  const sprite = SPRITE_MAP[target.spriteId];
  if (!sprite) return;

  ctx.save();
  ctx.translate(target.x, target.y);

  // Pop-in spring scale
  const pop = target.spawnAnim < 1 ? Math.min(1.12, target.spawnAnim * 1.25) : 1;
  ctx.scale(target.scaleX * pop, target.scaleY * pop);

  // Power-up aura
  drawPowerUpAura(ctx, target.powerUp, target.radius, time);

  // Lock-on rotating targeting reticle
  if (target.locked || isUrgent) {
    ctx.save();
    ctx.rotate(time * (target.locked ? 2.4 : 1.1));
    ctx.strokeStyle = target.locked ? '#ff4d6d' : 'rgba(255, 183, 3, 0.85)';
    ctx.lineWidth = target.locked ? 4 : 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, target.radius * 1.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle wobble rotation for body
  ctx.save();
  ctx.rotate(target.rotation);
  const expr = target.hitFlash > 0 ? 'surprised' : target.locked ? 'surprised' : target.isBlinking ? 'blink' : 'happy';
  drawCartoonBody(ctx, sprite, target.radius, expr, time);
  ctx.restore();

  // Crisp, Ultra-Legible Letter / Word Pill Badge
  renderWordBadge(
    ctx,
    0,
    target.radius * 0.78,
    target.text,
    target.typedCount,
    target.locked,
    isUrgent,
    target.translationZh,
  );

  ctx.restore();
}

export function renderWordBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  typedCount: number,
  locked: boolean,
  highlightNext: boolean,
  translationZh?: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  const isSingle = text.length === 1;
  const fontSize = isSingle ? 25 : text.length >= 6 ? 20 : 22;
  ctx.font = `900 ${fontSize}px Fredoka, "Noto Sans SC", sans-serif`;
  const charWidths = text.split('').map((c) => Math.max(fontSize * 0.66, ctx.measureText(c).width + 2));
  const totalTextW = charWidths.reduce((a, b) => a + b, 0);
  const padX = isSingle ? 14 : 16;
  const boxW = Math.max(isSingle ? 40 : 66, totalTextW + padX * 2);
  const boxH = isSingle ? 38 : 36;

  // Shadow lip
  ctx.fillStyle = locked ? '#c92a49' : highlightNext ? '#d69300' : 'rgba(42, 36, 56, 0.28)';
  ctx.beginPath();
  ctx.roundRect(-boxW / 2, -boxH / 2 + 4, boxW, boxH, 14);
  ctx.fill();

  // Badge body
  ctx.fillStyle = locked ? '#fff0f3' : '#fffdf9';
  ctx.strokeStyle = locked ? '#ff4d6d' : highlightNext ? '#ffb703' : OUTLINE;
  ctx.lineWidth = locked || highlightNext ? 3.5 : 2.8;
  ctx.beginPath();
  ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 14);
  ctx.fill();
  ctx.stroke();

  // Draw each character with typed/next/remaining state
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let cursorX = -totalTextW / 2;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const cw = charWidths[i];
    const xPos = cursorX + cw / 2;

    if (i < typedCount) {
      ctx.fillStyle = '#2ec4b6';
    } else if (i === typedCount) {
      ctx.fillStyle = locked ? '#ff3b6b' : '#ff595e';
    } else {
      ctx.fillStyle = OUTLINE;
    }

    ctx.fillText(ch, xPos, 1);
    cursorX += cw;
  }

  // Optional Chinese word hint pill for vocabulary learning!
  if (translationZh) {
    ctx.font = '700 13px "Noto Sans SC", sans-serif';
    const zhW = Math.max(44, ctx.measureText(translationZh).width + 14);
    ctx.fillStyle = 'rgba(42, 36, 56, 0.82)';
    ctx.beginPath();
    ctx.roundRect(-zhW / 2, boxH / 2 + 4, zhW, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#fff9ec';
    ctx.fillText(translationZh, 0, boxH / 2 + 14.5);
  }

  ctx.restore();
}

export function renderBoss(
  ctx: CanvasRenderingContext2D,
  boss: BossEntity,
  time: number,
): void {
  if (!boss.active) return;
  const sprite = SPRITE_MAP[boss.spriteId];
  if (!sprite) return;

  ctx.save();
  const hoverY = Math.sin(boss.wobbleTime * 2.6) * 8;
  const shakeX = boss.hitTimer > 0 ? Math.sin(time * 60) * 7 : 0;
  ctx.translate(boss.x + shakeX, boss.y + hoverY);

  // Magical boss aura
  ctx.save();
  ctx.rotate(time * 0.8);
  ctx.strokeStyle = 'rgba(255, 212, 59, 0.65)';
  ctx.lineWidth = 5;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, boss.radius * 1.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const scaleBounce = boss.hitTimer > 0 ? 1.12 : 1;
  ctx.scale(scaleBounce, 2 - scaleBounce);
  const expr =
    boss.expression === 'dizzy' || boss.expression === 'defeated'
      ? 'dizzy'
      : boss.hitTimer > 0
        ? 'surprised'
        : 'happy';
  drawCartoonBody(ctx, sprite, boss.radius, expr, time);

  ctx.scale(1 / scaleBounce, 1 / (2 - scaleBounce));

  const currentWord = boss.phases[boss.currentPhaseIndex] ?? '';
  if (currentWord) {
    renderWordBadge(ctx, 0, boss.radius * 0.94, currentWord, boss.typedCount, true, true, `👑 ${boss.nameZh}`);
  }

  ctx.restore();
}

export function renderSpritePreview(
  ctx: CanvasRenderingContext2D,
  spriteId: string,
  cx: number,
  cy: number,
  radius: number,
  time: number,
): void {
  const sprite = SPRITE_MAP[spriteId];
  if (!sprite) return;
  ctx.save();
  ctx.translate(cx, cy);
  drawCartoonBody(ctx, sprite, radius, 'happy', time);
  ctx.restore();
}
