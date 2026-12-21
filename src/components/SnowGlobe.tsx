import { useEffect, useRef } from 'react';

/* Interactive snow globe: a miniature voxel village drawn on canvas.
   Click / press SHAKE and the snow inside swirls, then settles. */

interface Flake { x: number; y: number; vx: number; vy: number; r: number; }

export default function SnowGlobe({ reduced, notify }: { reduced: boolean; notify: (m: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flakesRef = useRef<Flake[]>([]);
  const energyRef = useRef(0);
  const visibleRef = useRef(false);

  const shake = (power = 1) => {
    energyRef.current = Math.min(1.6, energyRef.current + power);
    if (reduced) notify('Motion is reduced on this device — the globe stays calm.');
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 340, H = 400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    if (flakesRef.current.length === 0) {
      flakesRef.current = Array.from({ length: 170 }, () => ({
        x: 30 + Math.random() * (W - 60),
        y: 20 + Math.random() * (H - 120),
        vx: 0, vy: 0,
        r: 0.8 + Math.random() * 1.7,
      }));
    }
    const flakes = flakesRef.current;

    const drawHouse = (x: number, y: number, w: number, h: number, roof: string) => {
      ctx.fillStyle = '#1c3050';
      ctx.fillRect(x, y - h, w, h);
      ctx.fillStyle = roof;
      ctx.beginPath();
      ctx.moveTo(x - 4, y - h);
      ctx.lineTo(x + w / 2, y - h - w * 0.42);
      ctx.lineTo(x + w + 4, y - h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f5faff';
      ctx.fillRect(x - 4, y - h - 2, w + 8, 3);
      ctx.fillStyle = '#ffb45e';
      ctx.fillRect(x + w * 0.22, y - h * 0.62, w * 0.2, h * 0.3);
      ctx.fillRect(x + w * 0.6, y - h * 0.62, w * 0.2, h * 0.3);
    };

    const drawTree = (x: number, yBase: number, s: number) => {
      ctx.fillStyle = '#3a2a18';
      ctx.fillRect(x - 2 * s, yBase - 8 * s, 4 * s, 8 * s);
      const tiers: Array<[number, number]> = [[30, 14], [23, 12], [16, 10], [9, 8]];
      tiers.forEach(([half, th], i) => {
        ctx.fillStyle = i % 2 ? '#1d4633' : '#173b2a';
        const ty = yBase - 8 * s - i * 11 * s;
        ctx.beginPath();
        ctx.moveTo(x, ty - th * s * 1.9);
        ctx.lineTo(x + half * s, ty);
        ctx.lineTo(x - half * s, ty);
        ctx.closePath();
        ctx.fill();
      });
      // star + lights
      ctx.fillStyle = '#ffcf7a';
      ctx.beginPath();
      ctx.arc(x, yBase - 8 * s - 4 * 11 * s - 6 * s, 3.2 * s, 0, Math.PI * 2);
      ctx.fill();
      const glow = ctx.createRadialGradient(x, yBase - 8 * s - 4 * 11 * s - 6 * s, 1, x, yBase - 8 * s - 4 * 11 * s - 6 * s, 14 * s);
      glow.addColorStop(0, 'rgba(255,207,122,0.55)');
      glow.addColorStop(1, 'rgba(255,207,122,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 16 * s, yBase - 8 * s - 4 * 11 * s - 22 * s, 32 * s, 32 * s);
      const dots: Array<[number, number, string]> = [
        [-14, -16, '#c2435c'], [10, -20, '#ffcf7a'], [-6, -30, '#a8dcff'], [16, -34, '#ffb45e'],
        [-18, -38, '#ffe9b0'], [4, -44, '#c2435c'], [-10, -52, '#ffcf7a'], [8, -58, '#a8dcff'],
      ];
      dots.forEach(([dx, dy, c]) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x + dx * s, yBase + dy * s, 1.8 * s, 0, Math.PI * 2);
        ctx.fill();
      });
      // snow caps
      ctx.fillStyle = '#f5faff';
      [-20, -32, -44].forEach((dy) => ctx.fillRect(x - 10 * s, yBase + dy * s, 20 * s, 2.4 * s));
    };

    const drawScene = () => {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0a1830');
      sky.addColorStop(0.55, '#12283f');
      sky.addColorStop(1, '#1d3a5c');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      // aurora whisper
      const aur = ctx.createLinearGradient(0, 0, W, 90);
      aur.addColorStop(0, 'rgba(58,255,160,0)');
      aur.addColorStop(0.45, 'rgba(58,255,160,0.13)');
      aur.addColorStop(0.75, 'rgba(58,140,255,0.10)');
      aur.addColorStop(1, 'rgba(58,140,255,0)');
      ctx.fillStyle = aur;
      ctx.fillRect(0, 0, W, 110);
      // moon
      ctx.fillStyle = '#eaf4ff';
      ctx.beginPath(); ctx.arc(52, 48, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(234,244,255,0.25)';
      ctx.beginPath(); ctx.arc(52, 48, 22, 0, Math.PI * 2); ctx.fill();
      // distant peaks
      ctx.fillStyle = '#33506e';
      ctx.beginPath();
      ctx.moveTo(0, 300); ctx.lineTo(70, 210); ctx.lineTo(140, 280); ctx.lineTo(215, 200);
      ctx.lineTo(285, 275); ctx.lineTo(340, 230); ctx.lineTo(340, 400); ctx.lineTo(0, 400);
      ctx.closePath(); ctx.fill();
      // ground
      ctx.fillStyle = '#e9f1f9';
      ctx.beginPath();
      ctx.ellipse(W / 2, H - 26, 190, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      // lamplight pools
      ctx.fillStyle = 'rgba(255,180,94,0.18)';
      ctx.beginPath(); ctx.ellipse(96, H - 58, 46, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(248, H - 58, 46, 10, 0, 0, Math.PI * 2); ctx.fill();
      // houses
      drawHouse(58, H - 56, 44, 34, '#9b3348');
      drawHouse(238, H - 58, 50, 38, '#274b73');
      drawHouse(126, H - 44, 34, 26, '#9b3348');
      // mini tree center
      drawTree(170, H - 42, 1.15);
      // gifts
      ctx.fillStyle = '#8e2f45'; ctx.fillRect(112, H - 58, 14, 12);
      ctx.fillStyle = '#ffcf7a'; ctx.fillRect(118, H - 58, 3, 12);
      ctx.fillStyle = '#2e6b4f'; ctx.fillRect(216, H - 56, 13, 11);
      ctx.fillStyle = '#f5faff'; ctx.fillRect(221, H - 56, 3, 11);
      // snowman
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(298, H - 66, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(298, H - 82, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e06a1e';
      ctx.beginPath(); ctx.moveTo(298, H - 82); ctx.lineTo(308, H - 80); ctx.lineTo(298, H - 78); ctx.closePath(); ctx.fill();
      // lanterns
      [96, 248].forEach((lx) => {
        ctx.fillStyle = '#2c1e12';
        ctx.fillRect(lx - 1.5, H - 96, 3, 40);
        ctx.fillStyle = '#ffb45e';
        ctx.fillRect(lx - 4, H - 106, 8, 10);
        const g = ctx.createRadialGradient(lx, H - 101, 1, lx, H - 101, 18);
        g.addColorStop(0, 'rgba(255,180,94,0.5)');
        g.addColorStop(1, 'rgba(255,180,94,0)');
        ctx.fillStyle = g;
        ctx.fillRect(lx - 18, H - 119, 36, 36);
      });
    };

    const step = () => {
      const cx = W / 2, cy = H * 0.52;
      const energy = energyRef.current;
      for (const f of flakes) {
        if (reduced) {
          f.vy += 0.004;
          f.vy *= 0.96; f.vx *= 0.96;
        } else {
          const dx = f.x - cx, dy = f.y - cy;
          const d = Math.hypot(dx, dy) || 1;
          const swirl = energy * 0.5;
          f.vx += (-dy / d) * swirl * 0.22 + Math.sin(f.y * 0.05 + f.x * 0.02) * 0.003;
          f.vy += (dx / d) * swirl * 0.22 + 0.012 * (1 + f.r * 0.4) - energy * dy * 0.0006;
          f.vx *= 0.965; f.vy *= 0.985;
        }
        f.x += f.vx; f.y += f.vy;
        // dome bounds (ellipse-ish clamp)
        const nx = (f.x - cx) / (W / 2 - 14);
        const ny = (f.y - cy) / (H / 2 - 22);
        if (nx * nx + ny * ny > 1) {
          f.x = cx + Math.max(-1, Math.min(1, nx)) * (W / 2 - 16) * 0.98;
          f.y = cy + Math.max(-1, Math.min(1, ny)) * (H / 2 - 24) * 0.98;
          f.vx *= -0.3; f.vy *= -0.2;
        }
        if (f.y > H - 40) { f.y = H - 40 - Math.random() * 6; f.x = 30 + Math.random() * (W - 60); f.vx = 0; f.vy = 0; }
      }
      energyRef.current *= 0.985;
      if (energyRef.current < 0.002) energyRef.current = 0;
    };

    const render = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawScene();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (const f of flakes) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visibleRef.current) return;
      step();
      render();
    };

    if (reduced) {
      render();
    } else {
      loop();
    }

    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { visibleRef.current = e.isIntersecting; }),
      { threshold: 0.15 },
    );
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [reduced]);

  return (
    <div className="pointer-events-auto mx-auto w-full max-w-[330px]">
      <button
        type="button"
        onClick={() => shake(1)}
        aria-label="Shake the snow globe"
        className="group relative block w-full cursor-pointer overflow-hidden rounded-t-[999px] rounded-b-[36px] border border-ice/25 shadow-[inset_0_2px_18px_rgba(216,240,255,0.25),0_24px_50px_rgba(2,6,14,0.5)] focus-visible:outline-2 focus-visible:outline-ice"
        style={{ aspectRatio: '340 / 400' }}
      >
        <canvas ref={canvasRef} className="h-full w-full" style={{ width: 340, height: 400 }} aria-hidden="true" />
        {/* glass shine */}
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.16)_0%,transparent_28%)]" aria-hidden="true" />
        <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_100%_at_50%_0%,transparent_62%,rgba(10,24,44,0.45)_100%)]" aria-hidden="true" />
      </button>
      {/* wooden base */}
      <div className="relative mx-auto -mt-1 w-[86%]">
        <div className="h-4 rounded-t-lg bg-gradient-to-b from-[#5a3d24] to-[#3d2817] shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]" />
        <div className="flex h-11 items-center justify-center gap-2 rounded-b-xl bg-gradient-to-b from-[#6e4a2b] to-[#4a3120] shadow-[0_14px_28px_rgba(2,6,14,0.55)]">
          <span className="font-pixel text-[8px] tracking-wider text-[#ffcf7a]">WINTER UNIVERSE · 2026</span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => { shake(1.25); }}
        className="mx-auto mt-5 block rounded-xl border border-ice/40 bg-ice/10 px-6 py-3 font-display text-xs font-bold tracking-[0.22em] text-frost transition-colors hover:bg-ice/20 hover:text-snow focus-visible:outline-2 focus-visible:outline-ice"
      >
        SHAKE THE GLOBE
      </button>
      <p className="mt-3 text-center text-xs text-frost/55">Click the globe, or shake it — watch the village snow swirl.</p>
    </div>
  );
}
