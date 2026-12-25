import { useEffect, useRef } from 'react';
import { renderSpritePreview } from '../engine/SpriteRenderer';

interface SpriteAvatarProps {
  spriteId: string;
  size?: number;
  locked?: boolean;
}

export function SpriteAvatar({ spriteId, size = 76, locked = false }: SpriteAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    if (locked) {
      ctx.filter = 'brightness(0.15) contrast(0.9) opacity(0.35)';
    }
    renderSpritePreview(ctx, spriteId, size / 2, size * 0.56, size * 0.34, 0.4);
  }, [spriteId, size, locked]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size, display: 'block' }}
      aria-hidden="true"
    />
  );
}
