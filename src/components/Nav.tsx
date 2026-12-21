import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ambience } from '../lib/audio';
import { cn } from '../lib/utils';
import { DemoChip, IconSoundOff, IconSoundOn, LogoMark } from './ui';

const LINKS = [
  { href: '#spawn', label: 'Spawn' },
  { href: '#modes', label: 'Game Modes' },
  { href: '#inventory', label: 'Inventory' },
  { href: '#world', label: 'World' },
  { href: '#community', label: 'Community' },
  { href: '#store', label: 'Store' },
];

function SoundToggle() {
  const [on, setOn] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => { void ambience.stop(); }, []);

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (on) {
        await ambience.stop();
        setOn(false);
      } else {
        await ambience.start(volume);
        setOn(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const changeVolume = (v: number) => {
    setVolume(v);
    if (on) ambience.setVolume(v);
  };

  return (
    <div className="flex items-center gap-2 rounded-md border-2 border-black bg-[#16233a] py-1 pl-1 pr-2 shadow-[inset_2px_2px_0_rgba(255,255,255,0.12),inset_-2px_-2px_0_rgba(0,0,0,0.5)]">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={on}
        aria-label={on ? 'Turn ambient sound off' : 'Turn ambient sound on'}
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-sm transition-colors',
          on ? 'bg-ice/25 text-ice' : 'bg-white/5 text-frost/70 hover:bg-white/10 hover:text-snow',
        )}
      >
        {on ? <IconSoundOn className="h-[18px] w-[18px]" /> : <IconSoundOff className="h-[18px] w-[18px]" />}
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={volume}
        onChange={(e) => changeVolume(parseFloat(e.target.value))}
        aria-label="Ambient volume"
        className="vol hidden w-16 sm:block"
      />
      <span className="hidden font-pixel text-[8px] text-frost/60 md:block" aria-hidden="true">
        {on ? 'SOUND ON' : 'SOUND OFF'}
      </span>
    </div>
  );
}

export default function Nav({ online }: { online: number }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-colors duration-300',
        scrolled
          ? 'border-b-2 border-black bg-[#0c1524]/95 shadow-[0_10px_30px_rgba(0,0,0,0.5)]'
          : 'border-b-2 border-transparent bg-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <a href="#top" className="flex items-center gap-3" aria-label="Winter Universe — home">
          <LogoMark className="h-9 w-9 shrink-0 drop-shadow-[0_2px_10px_rgba(90,180,255,0.35)]" />
          <span className="leading-none">
            <span className="mc-title block font-display text-xl font-bold text-snow">
              WINTER UNIVERSE
            </span>
            <span className="mt-1.5 block font-pixel text-[7px] tracking-wider text-ice/70">
              MINECRAFT NETWORK
            </span>
          </span>
        </a>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Sections">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-sm px-3.5 py-2 font-display text-base text-frost/85 transition-colors hover:bg-white/[0.08] hover:text-snow focus-visible:outline-2 focus-visible:outline-ice"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden items-center gap-2 rounded-md border-2 border-black bg-[#16233a] px-3 py-1.5 shadow-[inset_2px_2px_0_rgba(255,255,255,0.12),inset_-2px_-2px_0_rgba(0,0,0,0.5)] md:flex">
            <span className="dot-pulse h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
            <span className="text-xs font-bold text-snow">{online.toLocaleString()}</span>
            <span className="text-[11px] text-frost/60">online</span>
            <DemoChip />
          </span>
          <SoundToggle />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="flex h-10 w-10 items-center justify-center rounded-md border-2 border-black bg-[#16233a] text-snow lg:hidden"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
              {open
                ? <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                : <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
            </svg>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t-2 border-black bg-[#0c1524]/95 lg:hidden"
            aria-label="Sections (mobile)"
          >
            <div className="space-y-1 px-4 py-4">
              {LINKS.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-sm px-4 py-3 font-display text-lg text-frost transition-colors hover:bg-white/[0.06] hover:text-snow"
                >
                  {l.label}
                </a>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
