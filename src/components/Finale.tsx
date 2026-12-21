import { useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { SERVER_IP } from './Hero';
import { IconCheck, IconCopy, IconSnowflake, LogoMark, Reveal } from './ui';

export default function FinaleSection({ onPlay, onCopyIP }: {
  onPlay: () => void;
  onCopyIP: (ip: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    onCopyIP(SERVER_IP);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <section id="join" className="pointer-events-none relative flex min-h-[100svh] flex-col items-center justify-center px-4 py-32 text-center sm:px-6">
      <div className="bottom-scrim absolute inset-x-0 bottom-0 h-[60%]" aria-hidden="true" />
      <div className="relative w-full max-w-3xl">
        <Reveal>
          <span className="pointer-events-auto inline-flex items-center gap-2 rounded-md border-2 border-black bg-burgundy/90 px-3.5 py-1.5 shadow-[inset_2px_2px_0_rgba(255,255,255,0.18),inset_-2px_-2px_0_rgba(0,0,0,0.4)]">
            <IconSnowflake className="h-3.5 w-3.5 text-gold" />
            <span className="font-pixel text-[9px] tracking-wider text-white">WINTER EVENT 2026 · LIVE NOW</span>
          </span>
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="mc-title mt-8 font-display text-5xl font-bold leading-[1.02] text-snow sm:text-6xl lg:text-7xl">
            JOIN THE<br />ADVENTURE
          </h2>
        </Reveal>
        <Reveal delay={0.2}>
          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-frost/90 [text-shadow:1px_2px_0_rgba(4,8,14,0.7)] sm:text-lg">
            The aurora is bright, the square is lit, and seven gifts are waiting
            under the great tree. Your winter starts with one address.
          </p>
        </Reveal>

        <Reveal delay={0.3}>
          <div className="mc-field pointer-events-auto mx-auto mt-10 flex max-w-lg items-center gap-2 p-1.5">
            <span className="min-w-0 flex-1 truncate px-3 font-pixel text-xs text-[#e8e8e8] sm:text-sm">{SERVER_IP}</span>
            <button
              type="button"
              onClick={handleCopy}
              className={cn('mc-btn px-4 py-3 font-pixel text-[9px]', copied ? 'mc-btn-green' : '')}
            >
              {copied ? <IconCheck className="h-4 w-4" /> : <IconCopy className="h-4 w-4" />}
              {copied ? 'COPIED' : 'COPY IP'}
            </button>
          </div>
        </Reveal>

        <Reveal delay={0.4}>
          <button
            type="button"
            onClick={onPlay}
            className="mc-btn mc-btn-green pointer-events-auto mt-6 px-12 py-4 font-display text-2xl"
          >
            PLAY NOW
          </button>
        </Reveal>

        <Reveal delay={0.5}>
          <p className="mt-10 font-pixel text-[9px] leading-relaxed tracking-wider text-frost/60">
            JAVA &amp; BEDROCK · NO MODS REQUIRED
          </p>
        </Reveal>
      </div>

      <footer className="pointer-events-auto relative mt-28 w-full max-w-7xl border-t-2 border-black pt-8">
        <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
          <div className="flex items-center gap-3">
            <LogoMark className="h-8 w-8" />
            <span className="text-left leading-tight">
              <span className="block font-display text-lg font-bold text-snow">WINTER UNIVERSE</span>
              <span className="block text-[11px] text-frost/55">A cinematic Minecraft Christmas world</span>
            </span>
          </div>
          <nav className="flex flex-wrap justify-center gap-x-5 gap-y-2 font-display text-base text-frost/75" aria-label="Footer">
            <a href="#spawn" className="hover:text-snow">Spawn</a>
            <a href="#modes" className="hover:text-snow">Game Modes</a>
            <a href="#inventory" className="hover:text-snow">Inventory</a>
            <a href="#world" className="hover:text-snow">World</a>
            <a href="#community" className="hover:text-snow">Community</a>
            <a href="#store" className="hover:text-snow">Store</a>
          </nav>
        </div>
        <p className="mt-6 text-center text-[11px] leading-relaxed text-frost/40 sm:text-left">
          Concept demo experience. Online counts, prices and links are placeholders until the network services are connected.
          Not an official Minecraft product — not approved by or associated with Mojang or Microsoft.
        </p>
        <p className="mt-2 text-center text-[11px] text-frost/35 sm:text-left">
          Built with React Three Fiber · GSAP · Motion — fully procedural voxel world, no external assets.
        </p>
      </footer>
    </section>
  );
}
