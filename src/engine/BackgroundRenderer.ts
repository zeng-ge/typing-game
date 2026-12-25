import { getThemeConfig } from '../data/themes';
import type { ThemeId } from '../types/game';

interface AmbientItem {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  color: string;
}

export class BackgroundRenderer {
  private time = 0;
  private clouds: AmbientItem[] = [];
  private stars: AmbientItem[] = [];
  private ambientBits: AmbientItem[] = [];
  private shootingStar = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, cooldown: 2.5 };

  constructor() {
    for (let i = 0; i < 6; i++) {
      this.clouds.push({
        x: (i / 6) * 1.2,
        y: 0.08 + (i % 3) * 0.1 + Math.random() * 0.04,
        size: 0.75 + Math.random() * 0.65,
        speed: 0.012 + Math.random() * 0.012,
        phase: Math.random() * Math.PI * 2,
        color: '#ffffff',
      });
    }
    for (let i = 0; i < 55; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.78,
        size: 1.2 + Math.random() * 2.6,
        speed: 1.5 + Math.random() * 3.5,
        phase: Math.random() * Math.PI * 2,
        color: i % 5 === 0 ? '#ffe066' : i % 7 === 0 ? '#90e0ef' : '#ffffff',
      });
    }
    for (let i = 0; i < 20; i++) {
      this.ambientBits.push({
        x: Math.random(),
        y: Math.random() * 0.85,
        size: 4 + Math.random() * 7,
        speed: 0.02 + Math.random() * 0.04,
        phase: Math.random() * Math.PI * 2,
        color: ['#ffd43b', '#ff87ab', '#74c0fc', '#a9e34b', '#ffffff'][i % 5],
      });
    }
  }

  update(dt: number): void {
    this.time += dt;
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > 1.22) c.x = -0.22;
    }
    for (const b of this.ambientBits) {
      b.phase += dt * 2.4;
      b.y -= b.speed * dt;
      if (b.y < -0.05) {
        b.y = 0.95;
        b.x = Math.random();
      }
    }

    if (this.shootingStar.active) {
      this.shootingStar.x += this.shootingStar.vx * dt;
      this.shootingStar.y += this.shootingStar.vy * dt;
      this.shootingStar.life -= dt;
      if (this.shootingStar.life <= 0) {
        this.shootingStar.active = false;
        this.shootingStar.cooldown = 3 + Math.random() * 4;
      }
    } else {
      this.shootingStar.cooldown -= dt;
      if (this.shootingStar.cooldown <= 0) {
        this.shootingStar.active = true;
        this.shootingStar.x = 0.2 + Math.random() * 0.7;
        this.shootingStar.y = 0.05 + Math.random() * 0.22;
        this.shootingStar.vx = -0.45 - Math.random() * 0.25;
        this.shootingStar.vy = 0.22 + Math.random() * 0.14;
        this.shootingStar.life = 0.9;
      }
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    themeId: ThemeId,
    feverActive: boolean,
    freezeActive: boolean,
  ): void {
    const theme = getThemeConfig(themeId);

    // 1. Base Sky Gradient
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(0.58, theme.skyMid);
    sky.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // 2. Fever Rainbow Party Overlay (subtle, joyful, non-strobing)
    if (feverActive) {
      ctx.save();
      const hueShift = (this.time * 42) % 360;
      const feverGrad = ctx.createLinearGradient(0, 0, width, height);
      feverGrad.addColorStop(0, `hsla(${hueShift}, 95%, 68%, 0.22)`);
      feverGrad.addColorStop(0.5, `hsla(${(hueShift + 90) % 360}, 95%, 70%, 0.16)`);
      feverGrad.addColorStop(1, `hsla(${(hueShift + 180) % 360}, 95%, 68%, 0.22)`);
      ctx.fillStyle = feverGrad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // 3. Theme-specific Parallax World Layers
    switch (themeId) {
      case 'fruit':
        this.renderOrchard(ctx, width, height);
        break;
      case 'veggie':
        this.renderFarm(ctx, width, height);
        break;
      case 'animal':
        this.renderZoo(ctx, width, height);
        break;
      case 'space':
        this.renderSpace(ctx, width, height);
        break;
      case 'ocean':
        this.renderOcean(ctx, width, height);
        break;
      case 'dino':
        this.renderDinoValley(ctx, width, height);
        break;
    }

    // 4. Fever twinkling sparkles
    if (feverActive) {
      ctx.save();
      for (let i = 0; i < 16; i++) {
        const sx = ((i * 97 + this.time * 28) % (width + 40)) - 20;
        const sy = ((i * 61 + Math.sin(this.time * 2 + i) * 35) % (height * 0.72)) + 20;
        const r = 4 + Math.sin(this.time * 4 + i) * 2.5;
        ctx.fillStyle = `hsla(${(i * 40 + this.time * 80) % 360}, 95%, 72%, 0.75)`;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.5, r), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. Freeze Frost Border Effect
    if (freezeActive) {
      ctx.save();
      const grad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.34,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.72,
      );
      grad.addColorStop(0, 'rgba(186, 230, 253, 0)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0.38)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Crystalline corners
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, width - 8, height - 8);
      ctx.restore();
    }
  }

  private drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, tint = 'rgba(255,255,255,0.9)'): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.arc(24, -8, 28, 0, Math.PI * 2);
    ctx.arc(52, -2, 22, 0, Math.PI * 2);
    ctx.arc(24, 8, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawSmilingSun(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number): void {
    ctx.save();
    ctx.translate(cx, cy);

    // Slowly rotating sunbeams
    ctx.save();
    ctx.rotate(this.time * 0.14);
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      ctx.fillStyle = 'rgba(255, 235, 130, 0.24)';
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(12, 0);
      ctx.lineTo(28, -radius * 3.6);
      ctx.lineTo(-28, -radius * 3.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Sun body
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Cute sleepy smile
    ctx.fillStyle = '#7c4a03';
    ctx.beginPath();
    ctx.arc(-radius * 0.28, -radius * 0.08, 3.2, 0, Math.PI * 2);
    ctx.arc(radius * 0.28, -radius * 0.08, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7c4a03';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, radius * 0.05, radius * 0.26, 0.2, Math.PI - 0.2);
    ctx.stroke();

    ctx.restore();
  }

  private renderOrchard(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.drawSmilingSun(ctx, w * 0.86, h * 0.15, 38);

    // Clouds
    for (const c of this.clouds) {
      this.drawCloud(ctx, c.x * w, c.y * h, c.size);
    }

    // Back rolling hills
    ctx.fillStyle = '#a3e675';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.quadraticCurveTo(w * 0.25, h * 0.68, w * 0.55, h * 0.82);
    ctx.quadraticCurveTo(w * 0.82, h * 0.92, w, h * 0.74);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Stylized fruit trees on hills
    const treePositions = [
      { x: w * 0.12, y: h * 0.78, s: 0.95 },
      { x: w * 0.24, y: h * 0.81, s: 0.75 },
      { x: w * 0.86, y: h * 0.79, s: 1.0 },
    ];
    for (const tp of treePositions) {
      const sway = Math.sin(this.time * 1.5 + tp.x * 0.01) * 3;
      ctx.save();
      ctx.translate(tp.x, tp.y);
      ctx.scale(tp.s, tp.s);
      ctx.fillStyle = '#a46b39';
      ctx.fillRect(-7, 0, 14, 42);
      ctx.fillStyle = '#52b788';
      ctx.beginPath();
      ctx.arc(sway, -10, 32, 0, Math.PI * 2);
      ctx.arc(-20 + sway, 4, 22, 0, Math.PI * 2);
      ctx.arc(20 + sway, 4, 22, 0, Math.PI * 2);
      ctx.fill();
      // Little apples in canopy
      ctx.fillStyle = '#ff595e';
      ctx.beginPath();
      ctx.arc(-10 + sway, -12, 5, 0, Math.PI * 2);
      ctx.arc(14 + sway, -4, 5, 0, Math.PI * 2);
      ctx.arc(0 + sway, 8, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Foreground meadow
    const gGrad = ctx.createLinearGradient(0, h * 0.84, 0, h);
    gGrad.addColorStop(0, '#7ed957');
    gGrad.addColorStop(1, '#43aa4f');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.88);
    ctx.quadraticCurveTo(w * 0.5, h * 0.81, w, h * 0.89);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Cute white wooden orchard fence
    ctx.fillStyle = 'rgba(255, 250, 240, 0.75)';
    const fenceY = h * 0.89;
    ctx.fillRect(0, fenceY + 8, w, 5);
    ctx.fillRect(0, fenceY + 22, w, 5);
    for (let fx = 16; fx < w; fx += 44) {
      ctx.beginPath();
      ctx.roundRect(fx, fenceY - 2, 12, 38, [6, 6, 0, 0]);
      ctx.fill();
    }

    // Floating butterflies & pollen
    for (let i = 0; i < 6; i++) {
      const b = this.ambientBits[i];
      const bx = (b.x * w + Math.sin(this.time * 1.4 + i) * 38 + w) % w;
      const by = b.y * h * 0.82;
      const wing = Math.abs(Math.sin(this.time * 9 + i)) * 7 + 2;
      ctx.save();
      ctx.translate(bx, by);
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.ellipse(-5, 0, wing, 5, -0.3, 0, Math.PI * 2);
      ctx.ellipse(5, 0, wing, 5, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private renderFarm(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    // Warm sunset sun
    this.drawSmilingSun(ctx, w * 0.16, h * 0.18, 42);

    for (const c of this.clouds) {
      this.drawCloud(ctx, c.x * w, c.y * h, c.size, 'rgba(255, 245, 224, 0.85)');
    }

    // Distant warm hills
    ctx.fillStyle = '#c0db69';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.8);
    ctx.quadraticCurveTo(w * 0.35, h * 0.66, w * 0.7, h * 0.78);
    ctx.quadraticCurveTo(w * 0.88, h * 0.84, w, h * 0.74);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Cute cartoon barn on left hill
    ctx.save();
    ctx.translate(w * 0.18, h * 0.75);
    ctx.fillStyle = '#e05347';
    ctx.fillRect(-34, -26, 68, 44);
    ctx.fillStyle = '#9c2d24';
    ctx.beginPath();
    ctx.moveTo(-40, -24);
    ctx.lineTo(0, -52);
    ctx.lineTo(40, -24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff5e4';
    ctx.fillRect(-12, -8, 24, 26);
    ctx.strokeStyle = '#e05347';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-12, -8, 24, 26);
    ctx.restore();

    // Animated spinning windmill on right hill
    ctx.save();
    ctx.translate(w * 0.82, h * 0.73);
    ctx.fillStyle = '#f4d9b5';
    ctx.beginPath();
    ctx.moveTo(-22, 34);
    ctx.lineTo(-14, -40);
    ctx.lineTo(14, -40);
    ctx.lineTo(22, 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c8553d';
    ctx.beginPath();
    ctx.arc(0, -40, 15, Math.PI, 0);
    ctx.fill();

    // Spinning windmill sails
    ctx.save();
    ctx.translate(0, -34);
    ctx.rotate(this.time * 0.9);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#8d5524';
      ctx.fillRect(-2.5, 0, 5, 48);
      ctx.fillStyle = 'rgba(255, 251, 235, 0.9)';
      ctx.fillRect(2.5, 10, 13, 34);
    }
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();

    // Foreground meadow
    const gGrad = ctx.createLinearGradient(0, h * 0.85, 0, h);
    gGrad.addColorStop(0, '#8fd14f');
    gGrad.addColorStop(1, '#5a9e33');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.87);
    ctx.quadraticCurveTo(w * 0.5, h * 0.82, w, h * 0.88);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Glowing fireflies
    for (let i = 0; i < 12; i++) {
      const b = this.ambientBits[i];
      const glow = 0.4 + 0.6 * Math.abs(Math.sin(this.time * 2.5 + i));
      const fx = b.x * w + Math.sin(this.time + i) * 20;
      const fy = b.y * h * 0.82;
      ctx.fillStyle = `rgba(255, 240, 140, ${glow})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderZoo(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    // Pastel rainbow arch
    const rainbowColors = ['#ff8fa3', '#ffb366', '#ffe066', '#8ce99a', '#74c0fc', '#b197fc'];
    ctx.save();
    ctx.globalAlpha = 0.36;
    rainbowColors.forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.85, Math.min(w, h) * 0.68 - i * 13, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    });
    ctx.restore();

    for (const c of this.clouds) {
      this.drawCloud(ctx, c.x * w, c.y * h, c.size);
    }

    // Drifting hot-air balloons
    const balloons = [
      { x: ((0.22 + this.time * 0.008) % 1.15) * w - 40, y: h * 0.25 + Math.sin(this.time * 1.3) * 10, c1: '#ff6b8b', c2: '#ffd43b', s: 0.85 },
      { x: ((0.76 + this.time * 0.006) % 1.15) * w - 40, y: h * 0.19 + Math.cos(this.time * 1.1) * 12, c1: '#4dabf7', c2: '#ffffff', s: 0.68 },
    ];
    for (const bl of balloons) {
      ctx.save();
      ctx.translate(bl.x, bl.y);
      ctx.scale(bl.s, bl.s);
      ctx.fillStyle = bl.c1;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bl.c2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7c5c3e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-7, 20);
      ctx.lineTo(-5, 31);
      ctx.moveTo(7, 20);
      ctx.lineTo(5, 31);
      ctx.stroke();
      ctx.fillStyle = '#c58940';
      ctx.fillRect(-7, 30, 14, 10);
      ctx.restore();
    }

    // Distant jungle hills + animated waterfall
    ctx.fillStyle = '#74c69d';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.82);
    ctx.quadraticCurveTo(w * 0.25, h * 0.65, w * 0.55, h * 0.78);
    ctx.quadraticCurveTo(w * 0.85, h * 0.62, w, h * 0.75);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Shimmering cartoon waterfall on right hill
    const wfX = w * 0.84;
    const wfY = h * 0.71;
    ctx.fillStyle = '#74c0fc';
    ctx.beginPath();
    ctx.roundRect(wfX - 18, wfY, 36, h * 0.22, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 4; i++) {
      const ry = wfY + ((this.time * 65 + i * 28) % (h * 0.2));
      ctx.fillRect(wfX - 10 + (i % 2) * 10, ry, 6, 14);
    }

    // Lush foreground grass
    const gGrad = ctx.createLinearGradient(0, h * 0.85, 0, h);
    gGrad.addColorStop(0, '#63d471');
    gGrad.addColorStop(1, '#2d936c');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.88);
    ctx.quadraticCurveTo(w * 0.5, h * 0.82, w, h * 0.88);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  }

  private renderSpace(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    // Twinkling stars
    for (const s of this.stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(this.time * s.speed + s.phase));
      ctx.fillStyle = s.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Gentle aurora ribbon
    ctx.save();
    const auroraGrad = ctx.createLinearGradient(0, h * 0.12, w, h * 0.35);
    auroraGrad.addColorStop(0, 'rgba(0, 245, 212, 0.16)');
    auroraGrad.addColorStop(0.5, 'rgba(76, 201, 240, 0.18)');
    auroraGrad.addColorStop(1, 'rgba(255, 97, 166, 0.14)');
    ctx.fillStyle = auroraGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.28);
    for (let x = 0; x <= w; x += 60) {
      const y = h * 0.2 + Math.sin(x * 0.008 + this.time * 0.9) * 28;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h * 0.36);
    for (let x = w; x >= 0; x -= 60) {
      const y = h * 0.32 + Math.sin(x * 0.008 + this.time * 0.9 + 1.2) * 24;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Shooting star
    if (this.shootingStar.active) {
      const sx = this.shootingStar.x * w;
      const sy = this.shootingStar.y * h;
      ctx.save();
      const grad = ctx.createLinearGradient(sx, sy, sx - this.shootingStar.vx * 180, sy - this.shootingStar.vy * 180);
      grad.addColorStop(0, 'rgba(255, 250, 200, 0.95)');
      grad.addColorStop(1, 'rgba(255, 250, 200, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - this.shootingStar.vx * 180, sy - this.shootingStar.vy * 180);
      ctx.stroke();
      ctx.restore();
    }

    // Ringed cartoon Saturn
    ctx.save();
    ctx.translate(w * 0.82, h * 0.22 + Math.sin(this.time * 0.9) * 8);
    ctx.rotate(-0.22);
    ctx.strokeStyle = 'rgba(255, 214, 102, 0.72)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 15, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(-8, -8, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 15, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();

    // Cratered moon surface
    const mGrad = ctx.createLinearGradient(0, h * 0.85, 0, h);
    mGrad.addColorStop(0, '#5b6ea8');
    mGrad.addColorStop(1, '#34416d');
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.89);
    ctx.quadraticCurveTo(w * 0.5, h * 0.82, w, h * 0.89);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(30, 40, 75, 0.35)';
    ctx.beginPath();
    ctx.ellipse(w * 0.18, h * 0.93, 28, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.76, h * 0.92, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private renderOcean(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    // Dancing caustic light shafts
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const rx = w * (0.1 + i * 0.17) + Math.sin(this.time * 0.8 + i) * 28;
      const grad = ctx.createLinearGradient(rx, 0, rx + 50, h * 0.75);
      grad.addColorStop(0, 'rgba(202, 240, 248, 0.28)');
      grad.addColorStop(1, 'rgba(202, 240, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(rx - 22, 0);
      ctx.lineTo(rx + 28, 0);
      ctx.lineTo(rx + 90, h * 0.78);
      ctx.lineTo(rx - 40, h * 0.78);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Rising bubbles
    for (const b of this.ambientBits) {
      const bx = b.x * w + Math.sin(b.phase) * 14;
      const by = b.y * h;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, by, b.size * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Swaying seaweed kelp
    const kelpX = [w * 0.08, w * 0.14, w * 0.86, w * 0.92];
    for (let i = 0; i < kelpX.length; i++) {
      const kx = kelpX[i];
      ctx.strokeStyle = i % 2 === 0 ? '#2ec4b6' : '#52b788';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(kx, h * 0.94);
      const sway = Math.sin(this.time * 2 + i) * 18;
      ctx.quadraticCurveTo(kx + sway, h * 0.82, kx - sway * 0.5, h * 0.72);
      ctx.stroke();
    }

    // Sandy seabed
    const sGrad = ctx.createLinearGradient(0, h * 0.86, 0, h);
    sGrad.addColorStop(0, '#f4d35e');
    sGrad.addColorStop(1, '#e0a938');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.89);
    ctx.quadraticCurveTo(w * 0.5, h * 0.83, w, h * 0.89);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Cute pastel corals
    ctx.fillStyle = '#ff70a6';
    ctx.beginPath();
    ctx.arc(w * 0.22, h * 0.89, 18, Math.PI, 0);
    ctx.arc(w * 0.25, h * 0.88, 14, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.arc(w * 0.77, h * 0.89, 17, Math.PI, 0);
    ctx.arc(w * 0.74, h * 0.89, 12, Math.PI, 0);
    ctx.fill();
  }

  private renderDinoValley(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.drawSmilingSun(ctx, w * 0.84, h * 0.16, 36);

    for (const c of this.clouds) {
      this.drawCloud(ctx, c.x * w, c.y * h, c.size, 'rgba(255, 252, 240, 0.88)');
    }

    // Cartoon Bubble Volcano on left
    const vx = w * 0.18;
    const vy = h * 0.86;
    ctx.fillStyle = '#9c6644';
    ctx.beginPath();
    ctx.moveTo(vx - 72, vy);
    ctx.lineTo(vx - 24, vy - 110);
    ctx.lineTo(vx + 24, vy - 110);
    ctx.lineTo(vx + 72, vy);
    ctx.closePath();
    ctx.fill();
    // Friendly bubble-lava rim
    ctx.fillStyle = '#ff7b00';
    ctx.beginPath();
    ctx.ellipse(vx, vy - 110, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Playful pastel bubbles rising from volcano!
    for (let i = 0; i < 4; i++) {
      const p = ((this.time * 0.45 + i * 0.25) % 1);
      const bx = vx + Math.sin(this.time * 3 + i * 2) * 16;
      const by = vy - 118 - p * 95;
      ctx.fillStyle = ['#ff8fa3', '#ffd43b', '#74c0fc', '#a9e34b'][i];
      ctx.globalAlpha = 1 - p;
      ctx.beginPath();
      ctx.arc(bx, by, 7 + p * 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Distant lush hill
    ctx.fillStyle = '#95d5b2';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.85);
    ctx.quadraticCurveTo(w * 0.65, h * 0.68, w, h * 0.82);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Foreground valley grass
    const gGrad = ctx.createLinearGradient(0, h * 0.86, 0, h);
    gGrad.addColorStop(0, '#80ed99');
    gGrad.addColorStop(1, '#38a3a5');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.88);
    ctx.quadraticCurveTo(w * 0.5, h * 0.83, w, h * 0.88);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  }
}
