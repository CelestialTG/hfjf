import { useMemo } from 'react';

/* Static CSS winter scene — used only when WebGL is unavailable.
   Keeps the atmosphere (night sky, aurora bands, moon, layered
   voxel-style silhouettes, falling CSS snow) without any 3D. */

export default function FallbackScene() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => {
        const seed = (i * 48271) % 2147483647;
        const rnd = (seed / 2147483647) * 100;
        const size = 2 + (rnd % 4);
        return {
          left: `${rnd}%`,
          size,
          delay: `${-(rnd % 14)}s`,
          duration: `${9 + (rnd % 12)}s`,
          drift: `${(rnd % 9) - 4}vw`,
          opacity: 0.35 + ((rnd % 50) / 100),
        };
      }),
    [],
  );

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* sky */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#081426_0%,#0c1d36_42%,#12263f_68%,#0a1a2e_100%)]" />
      {/* aurora bands */}
      <div
        className="absolute -top-[8%] left-[8%] right-[-10%] h-[42%] rotate-[-4deg] opacity-60 blur-2xl"
        style={{
          background:
            'linear-gradient(100deg, transparent 0%, rgba(58,255,160,0.28) 22%, rgba(32,200,190,0.22) 48%, rgba(58,120,255,0.18) 74%, transparent 100%)',
        }}
      />
      <div
        className="absolute top-[4%] left-[30%] right-[2%] h-[30%] rotate-[3deg] opacity-40 blur-3xl"
        style={{
          background:
            'linear-gradient(100deg, transparent 0%, rgba(122,92,255,0.16) 40%, rgba(58,255,160,0.14) 70%, transparent 100%)',
        }}
      />
      {/* moon */}
      <div className="absolute top-[9%] left-[16%] h-16 w-16 rounded-full bg-[#eaf4ff] shadow-[0_0_60px_18px_rgba(188,217,255,0.35)]" />
      {/* stars */}
      {Array.from({ length: 60 }, (_, i) => {
        const r = ((i * 48271) % 2147483647) / 2147483647;
        const r2 = ((i * 69621) % 2147483647) / 2147483647;
        return (
          <span
            key={i}
            className="absolute rounded-full bg-white"
            style={{ left: `${r * 100}%`, top: `${r2 * 34}%`, width: 2, height: 2, opacity: 0.35 + r2 * 0.5 }}
          />
        );
      })}
      {/* distant peaks */}
      <svg className="absolute bottom-[26%] left-0 w-full" viewBox="0 0 1440 220" preserveAspectRatio="none" style={{ height: '26%' }}>
        <path d="M0,220 L180,60 L330,150 L520,30 L700,140 L900,50 L1080,160 L1260,70 L1440,180 L1440,220 Z" fill="#2a415f" />
      </svg>
      {/* forest + village silhouette */}
      <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 1440 420" preserveAspectRatio="none" style={{ height: '52%' }}>
        <path d="M0,420 L0,300 L200,260 L420,300 L640,250 L900,300 L1150,260 L1440,310 L1440,420 Z" fill="#0e1e33" />
        {/* pines */}
        {[60, 140, 230, 320, 1080, 1180, 1280, 1370].map((x, i) => (
          <path key={i} d={`M${x},${300 - (i % 3) * 18} l26,-88 l26,88 Z`} fill="#0a1830" />
        ))}
        {/* snowy ground */}
        <path d="M0,420 L0,360 L480,335 L960,352 L1440,340 L1440,420 Z" fill="#c9ddef" />
        {/* houses with warm windows */}
        {[250, 380, 960, 1080].map((x, i) => (
          <g key={i}>
            <rect x={x} y={278} width={70} height={52} fill="#16283f" />
            <path d={`M${x - 8},280 L${x + 35},252 L${x + 78},280 Z`} fill="#e8f1f9" />
            <rect x={x + 14} y={296} width={12} height={14} fill="#ffb45e" />
            <rect x={x + 42} y={296} width={12} height={14} fill="#ffb45e" opacity={0.8} />
          </g>
        ))}
        {/* the great tree */}
        <g>
          <rect x={706} y={300} width={16} height={42} fill="#2c1e12" />
          <path d="M714,120 L770,300 L658,300 Z" fill="#12291d" />
          <path d="M714,170 L756,290 L672,290 Z" fill="#173525" />
          <circle cx="714" cy="112" r="9" fill="#ffcf7a" />
          <circle cx="714" cy="112" r="20" fill="#ffcf7a" opacity={0.25} />
          {[[694, 250], [706, 215], [728, 240], [714, 195], [688, 275], [740, 265]].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={5} fill={i % 2 ? '#c2435c' : '#ffcf7a'} />
          ))}
          <rect x={660} y={320} width={18} height={15} fill="#8e2f45" />
          <rect x={752} y={322} width={15} height={13} fill="#2e6b4f" />
        </g>
      </svg>
      {/* CSS snowfall */}
      {flakes.map((f, i) => (
        <span
          key={i}
          className="css-flake"
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: f.duration,
            animationDelay: f.delay,
            ['--flake-drift' as string]: f.drift,
            ['--flake-opacity' as string]: f.opacity,
          }}
        />
      ))}
    </div>
  );
}
