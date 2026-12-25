import type { EscapingAnimal, FloatingText, Particle, ThemeId } from '../types/game';

const RAINBOW = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff66c4'];

export class ParticleSystem {
  particles: Particle[] = [];
  floatingTexts: FloatingText[] = [];
  escapingAnimals: EscapingAnimal[] = [];
  private textSeq = 0;

  clear(): void {
    this.particles = [];
    this.floatingTexts = [];
    this.escapingAnimals = [];
  }

  spawnHitBurst(
    x: number,
    y: number,
    colors: string[],
    themeId: ThemeId,
    big = false,
    spriteId?: string,
  ): void {
    const count = big ? 28 : 16;

    // Expanding shockwave ring
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: big ? 22 : 14,
      color: colors[0] ?? '#ffd43b',
      alpha: 0.9,
      life: 0,
      maxLife: big ? 0.45 : 0.32,
      gravity: 0,
      shape: 'ring',
      rotation: 0,
      vRot: 0,
    });

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = (big ? 160 : 110) + Math.random() * (big ? 220 : 150);
      const color = colors[Math.floor(Math.random() * colors.length)] ?? '#ffd43b';
      let shape: Particle['shape'] = 'circle';

      if (themeId === 'fruit') {
        shape = i % 4 === 0 ? 'seed' : i % 3 === 0 ? 'star' : 'circle';
      } else if (themeId === 'animal' || themeId === 'ocean') {
        shape = i % 2 === 0 ? 'bubble' : 'star';
      } else if (themeId === 'space') {
        shape = i % 2 === 0 ? 'star' : 'confetti';
      } else {
        shape = i % 3 === 0 ? 'star' : i % 3 === 1 ? 'confetti' : 'circle';
      }

      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (themeId === 'ocean' ? 60 : 40),
        size: (big ? 7 : 5) + Math.random() * (big ? 8 : 6),
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        gravity: shape === 'bubble' ? -90 : 380,
        shape,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
      });
    }

    // Wholesome animal balloon-pop escape!
    if (themeId === 'animal' && spriteId && !spriteId.startsWith('boss_')) {
      this.escapingAnimals.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 90,
        vy: -130 - Math.random() * 50,
        spriteId,
        life: 0,
        maxLife: 1.25,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  spawnRainbowNova(x: number, y: number): void {
    for (let ring = 0; ring < 3; ring++) {
      this.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        size: 28 + ring * 26,
        color: RAINBOW[ring * 2 % RAINBOW.length],
        alpha: 0.95,
        life: -ring * 0.06,
        maxLife: 0.65,
        gravity: 0,
        shape: 'ring',
        rotation: 0,
        vRot: 0,
      });
    }
    for (let i = 0; i < 42; i++) {
      const angle = (Math.PI * 2 * i) / 42 + Math.random() * 0.2;
      const speed = 160 + Math.random() * 280;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: 7 + Math.random() * 8,
        color: RAINBOW[i % RAINBOW.length],
        alpha: 1,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.45,
        gravity: 240,
        shape: i % 2 === 0 ? 'star' : 'confetti',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 12,
      });
    }
  }

  spawnFreezeSparkles(width: number, height: number): void {
    for (let i = 0; i < 36; i++) {
      this.particles.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.85,
        vx: (Math.random() - 0.5) * 50,
        vy: 30 + Math.random() * 60,
        size: 6 + Math.random() * 7,
        color: i % 2 === 0 ? '#a5f3fc' : '#ffffff',
        alpha: 0.95,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.5,
        gravity: 20,
        shape: 'star',
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 4,
      });
    }
  }

  spawnHeartBurst(x: number, y: number): void {
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16;
      const speed = 80 + Math.random() * 120;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 50,
        size: 8 + Math.random() * 5,
        color: i % 2 === 0 ? '#ff4d6d' : '#ff8fa3',
        alpha: 1,
        life: 0,
        maxLife: 0.75,
        gravity: 120,
        shape: 'heart',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  spawnMuzzleFlash(x: number, y: number, angle: number, color: string): void {
    for (let i = 0; i < 6; i++) {
      const spread = angle + (Math.random() - 0.5) * 0.7;
      const speed = 90 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx: Math.cos(spread) * speed,
        vy: Math.sin(spread) * speed,
        size: 4 + Math.random() * 4,
        color: i % 2 === 0 ? '#ffffff' : color,
        alpha: 0.95,
        life: 0,
        maxLife: 0.22,
        gravity: 0,
        shape: 'star',
        rotation: Math.random() * Math.PI,
        vRot: 8,
      });
    }
  }

  spawnText(
    x: number,
    y: number,
    text: string,
    color = '#ffb703',
    scale = 1,
    subText?: string,
  ): void {
    this.floatingTexts.push({
      id: `ft_${++this.textSeq}`,
      x,
      y,
      vy: -68,
      text,
      subText,
      color,
      scale,
      life: 0,
      maxLife: 0.92,
    });
  }

  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.life < 0) continue;
      if (p.shape === 'ring') {
        p.size += dt * 360;
        p.alpha = Math.max(0, 1 - p.life / p.maxLife);
      } else {
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
        p.alpha = Math.max(0, 1 - p.life / p.maxLife);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
    }

    for (let i = this.escapingAnimals.length - 1; i >= 0; i--) {
      const a = this.escapingAnimals[i];
      a.life += dt;
      if (a.life >= a.maxLife) {
        this.escapingAnimals.splice(i, 1);
        continue;
      }
      a.phase += dt * 7;
      a.x += (a.vx + Math.sin(a.phase) * 35) * dt;
      a.y += a.vy * dt;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    // Particles
    for (const p of this.particles) {
      if (p.life < 0 || p.alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(2, 8 * p.alpha);
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'circle') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(-p.size * 0.28, -p.size * 0.28, p.size * 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'seed') {
        ctx.fillStyle = '#3b2820';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.45, p.size * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'bubble') {
        ctx.strokeStyle = p.color;
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-p.size * 0.3, -p.size * 0.3, p.size * 0.26, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'confetti') {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
      } else if (p.shape === 'star') {
        ctx.fillStyle = p.color;
        drawStarPath(ctx, 0, 0, 5, p.size, p.size * 0.45);
        ctx.fill();
      } else if (p.shape === 'heart') {
        ctx.fillStyle = p.color;
        const s = p.size * 0.75;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.4);
        ctx.bezierCurveTo(-s, -s * 0.4, -s * 0.8, -s * 1.1, 0, -s * 0.35);
        ctx.bezierCurveTo(s * 0.8, -s * 1.1, s, -s * 0.4, 0, s * 0.4);
        ctx.fill();
      }

      ctx.restore();
    }

    // Floating score / combo popups
    for (const ft of this.floatingTexts) {
      const progress = ft.life / ft.maxLife;
      const pop = progress < 0.18 ? 0.7 + (progress / 0.18) * 0.45 : 1.15 - (progress - 0.18) * 0.25;
      const alpha = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ft.x, ft.y);
      ctx.scale(ft.scale * pop, ft.scale * pop);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 24px Fredoka, "Noto Sans SC", sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(42, 36, 56, 0.82)';
      ctx.lineJoin = 'round';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);

      if (ft.subText) {
        ctx.font = '700 15px "Noto Sans SC", Fredoka, sans-serif';
        ctx.lineWidth = 3.5;
        ctx.strokeText(ft.subText, 0, 24);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(ft.subText, 0, 24);
      }
      ctx.restore();
    }
  }
}

export function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerRadius: number,
  innerRadius: number,
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerRadius, cy + Math.sin(rot) * outerRadius);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerRadius, cy + Math.sin(rot) * innerRadius);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerRadius);
  ctx.closePath();
}
