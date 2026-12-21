import { useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { DemoChip, IconCheck, IconCopy, IconSnowflake } from './ui';

export const SERVER_IP = 'play.winteruniverse.net';

const ease = [0.16, 1, 0.3, 1] as const;

export default function Hero({ online, onPlay, onCopyIP }: {
  online: number;
  onPlay: () => void;
  onCopyIP: (ip: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopyIP(SERVER_IP);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const scrollToSpawn = () => {
    document.getElementById('spawn')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="pointer-events-none relative flex min-h-[100svh] items-center">
      {/* left-side scrim so copy stays readable over the lit village */}
      <div className="hero-scrim absolute inset-0" aria-hidden="true" />

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-28 pt-28 sm:px-6">
        <div className="max-w-[620px]">
          {/* seasonal badge */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease }}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-md border-2 border-black bg-burgundy/90 px-3.5 py-1.5 shadow-[inset_2px_2px_0_rgba(255,255,255,0.18),inset_-2px_-2px_0_rgba(0,0,0,0.4)]"
          >
            <IconSnowflake className="h-3.5 w-3.5 text-gold" />
            <span className="font-pixel text-[9px] tracking-wider text-white">WINTER EVENT 2026</span>
            <span className="dot-pulse h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />
          </motion.div>

          {/* title — staggered line reveal, pixel display type with hard MC shadow */}
          <h1 className="mc-title mt-6 font-display font-bold leading-[0.98] text-snow">
            {['THE MAGIC', 'OF WINTER'].map((line, li) => (
              <span key={line} className="block overflow-hidden pb-1">
                <motion.span
                  className={cn('block text-[48px] sm:text-[72px] lg:text-[88px]', li === 1 && 'text-ice')}
                  initial={{ y: '110%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.9, delay: 0.35 + li * 0.16, ease }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.75, ease }}
            className="mc-title mt-3 font-pixel text-[10px] leading-relaxed tracking-[0.24em] text-ice sm:text-xs"
          >
            A NEW ADVENTURE BEGINS HERE.
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.88, ease }}
            className="mt-5 max-w-[480px] text-[15px] leading-relaxed text-frost/90 [text-shadow:1px_2px_0_rgba(4,8,14,0.7)] sm:text-base"
          >
            Step into a hand-built winter spawn beneath the aurora — a living village
            under the great tree, with new-year quests, gifts and snowfall that never
            quite settles.
          </motion.p>

          {/* CTAs — classic Minecraft menu buttons */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 1.02, ease }}
            className="pointer-events-auto mt-8 flex flex-wrap items-center gap-3.5"
          >
            <button
              type="button"
              onClick={onPlay}
              className="mc-btn mc-btn-green px-9 py-3.5 font-display text-xl"
            >
              PLAY NOW
            </button>
            <button
              type="button"
              onClick={scrollToSpawn}
              className="mc-btn px-9 py-3.5 font-display text-xl"
            >
              EXPLORE WORLD
            </button>
          </motion.div>

          {/* IP copy bar — Minecraft text-field look */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 1.16, ease }}
            className="mc-field pointer-events-auto mt-6 flex max-w-[480px] items-center gap-2 p-1.5"
          >
            <span className="hidden px-2 font-pixel text-[8px] text-[#8a8a8a] sm:block">SERVER&nbsp;IP</span>
            <span className="min-w-0 flex-1 truncate px-2 font-pixel text-[11px] text-[#e8e8e8] sm:text-xs">
              {SERVER_IP}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              aria-live="polite"
              className={cn('mc-btn px-4 py-2.5 font-pixel text-[9px]', copied ? 'mc-btn-green' : '')}
            >
              {copied ? <IconCheck className="h-4 w-4" /> : <IconCopy className="h-4 w-4" />}
              {copied ? 'COPIED' : 'COPY IP'}
            </button>
          </motion.div>

          {/* live status (demo data) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.32 }}
            className="mt-5 flex flex-wrap items-center gap-2.5"
          >
            <span className="inline-flex items-center gap-2 rounded-md border-2 border-black bg-[#16233a]/90 px-3.5 py-1.5 text-xs shadow-[inset_2px_2px_0_rgba(255,255,255,0.12),inset_-2px_-2px_0_rgba(0,0,0,0.5)]">
              <span className="dot-pulse h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
              <strong className="font-bold text-snow">{online.toLocaleString()}</strong>
              <span className="text-frost/70">players online</span>
              <DemoChip />
            </span>
            <span className="inline-flex items-center gap-2 rounded-md border-2 border-black bg-[#16233a]/90 px-3.5 py-1.5 text-xs shadow-[inset_2px_2px_0_rgba(255,255,255,0.12),inset_-2px_-2px_0_rgba(0,0,0,0.5)]">
              <span className="text-frost/70">Status</span>
              <strong className="font-bold text-emerald-300">Online</strong>
              <DemoChip />
            </span>
          </motion.div>
        </div>
      </div>

      {/* scroll hint */}
      <motion.button
        type="button"
        onClick={scrollToSpawn}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8, duration: 0.8 }}
        className="pointer-events-auto absolute bottom-24 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-frost/70 transition-colors hover:text-snow sm:flex"
        aria-label="Scroll to explore the winter spawn"
      >
        <span className="font-pixel text-[8px] tracking-widest">DIVE INTO&nbsp;WINTER</span>
        <span className="flex h-9 w-[22px] items-start justify-center rounded-full border border-frost/40 p-1.5">
          <span className="hint-drop h-1.5 w-1.5 rounded-full bg-ice" />
        </span>
      </motion.button>
    </div>
  );
}
