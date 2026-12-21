import { ReactNode, useCallback } from 'react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

/* ---------- small helpers ---------- */

export function copyText(text: string): Promise<boolean> {
  const done = async () => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
  };
  return done();
}

export function useCopyIP(notify: (msg: string) => void) {
  return useCallback(async (ip: string) => {
    const ok = await copyText(ip);
    notify(ok ? `Server IP copied: ${ip}` : `Copy this IP: ${ip}`);
    return ok;
  }, [notify]);
}

/* ---------- logo mark: voxel cube with a snow cap ---------- */

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      {/* left face */}
      <path d="M24 6 L8 15 L24 24 L24 6Z" fill="#2e6b4f" />
      <path d="M8 15 L8 32 L24 41 L24 24 Z" fill="#1d4633" />
      {/* right face */}
      <path d="M24 6 L40 15 L24 24 Z" fill="#3f8a66" />
      <path d="M24 24 L40 15 L40 32 L24 41 Z" fill="#26573f" />
      {/* snow cap */}
      <path d="M24 4 L41 13.5 L38 16 L24 8.5 L10 16 L7 13.5 Z" fill="#f5faff" />
      <rect x="21.6" y="14" width="4.8" height="4.8" fill="#ffcf7a" />
      <rect x="13" y="22" width="3.4" height="3.4" fill="#ffb45e" />
      <rect x="31" y="20" width="3.2" height="3.2" fill="#ffb45e" opacity={0.9} />
    </svg>
  );
}

/* ---------- icons (inline SVG, no emoji) ---------- */

export function IconCopy({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconCheck({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconSnowflake({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 2v20M4 6l16 12M20 6L4 18M12 2l-2.5 2.5M12 2l2.5 2.5M12 22l-2.5-2.5M12 22l2.5-2.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconSoundOn({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconSoundOff({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
      <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/* ---------- section heading ---------- */

export function SectionHeading({ eyebrow, title, lead, align = 'left' }: {
  eyebrow: string; title: string; lead?: string; align?: 'left' | 'center';
}) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
      <p className="font-pixel text-[10px] tracking-wider text-ice/80">{eyebrow}</p>
      <h2 className="mc-title mt-4 font-display text-4xl font-bold leading-[1.05] text-snow sm:text-5xl">
        {title}
      </h2>
      <div
        className={cn('mt-4 h-[7px] w-24 border-2 border-black', align === 'center' && 'mx-auto')}
        style={{ background: 'linear-gradient(180deg,#63a844 0 45%,#7a5a38 45%)' }}
        aria-hidden="true"
      />
      {lead && <p className="mt-4 text-base leading-relaxed text-frost/75">{lead}</p>}
    </div>
  );
}

/* ---------- reveal wrapper (varied entrances, tiered for reduced motion by MotionConfig) ---------- */

export function Reveal({ children, delay = 0, y = 28, className, once = true }: {
  children: ReactNode; delay?: number; y?: number; className?: string; once?: boolean;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: '-70px' }}
      transition={{ duration: 0.75, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ---------- demo chip (honesty about placeholders) ---------- */

export function DemoChip({ className }: { className?: string }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded-md border border-gold/40 bg-gold/10 px-1.5 py-0.5 font-pixel text-[8px] text-gold',
      className,
    )}>
      DEMO
    </span>
  );
}
