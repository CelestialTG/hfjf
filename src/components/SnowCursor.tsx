import { useEffect, useRef } from 'react';

/* Delicate snow trail following the cursor — only inside the hero
   (the canvas lives in the hero section) and only for fine pointers
   without reduced-motion. Particle pool: zero per-frame allocations
   beyond a recycled ring buffer. */

interface P { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; }

export default function SnowCursor({ disabled }: { disabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fine = window.matchMedia('(pointer: fine)').matches;
    if (!fine) return;

    let raf = 0;
    let W = 0, H = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      W = rect.width; H = rect.height;
      canvas.width = Math.max(1, Math.floor(W * dpr));
      canvas.height = Math.max(1, Math.floor(H * dpr));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const POOL = 90;
    const particles: P[] = Array.from({ length: POOL }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0, size: 0 }));
    let cursor = 0;
    let lastX = -999, lastY = -999;

    const spawn = (x: number, y: number, spread: number) => {
      const p = particles[cursor];
      cursor = (cursor + 1) % POOL;
      p.x = x + (Math.random() - 0.5) * spread;
      p.y = y + (Math.random() - 0.5) * spread;
      p.vx = (Math.random() - 0.5) * 0.25;
      p.vy = 0.25 + Math.random() * 0.5;
      p.maxLife = 50 + Math.random() * 45;
      p.life = p.maxLife;
      p.size = 0.9 + Math.random() * 1.9;
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > W || y > H) { lastX = -999; return; }
      const dx = x - lastX, dy = y - lastY;
      const dist = Math.hypot(dx, dy);
      const steps = Math.min(3, Math.floor(dist / 9));
      for (let i = 0; i <= steps; i++) {
        const f = steps === 0 ? 1 : i / steps;
        spawn(lastX === -999 ? x : lastX + dx * f, lastY === -999 ? y : lastY + dy * f, 7);
      }
      lastX = x; lastY = y;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const loop = () => {
      raf = requestAnimationFrame(loop);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      let alive = false;
      for (const p of particles) {
        if (p.life <= 0) continue;
        alive = true;
        p.life -= 1;
        p.x += p.vx + Math.sin((p.maxLife - p.life) * 0.08) * 0.25;
        p.y += p.vy;
        p.vy += 0.004;
        const alpha = Math.max(0, p.life / p.maxLife) * 0.85;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      void alive;
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
    };
  }, [disabled]);

  if (disabled) return null;
  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />;
}
