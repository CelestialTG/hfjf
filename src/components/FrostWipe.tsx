import { forwardRef, useImperativeHandle, useRef } from 'react';
import gsap from 'gsap';
import { IconSnowflake } from './ui';

export interface FrostWipeHandle {
  wipe: (midAction?: () => void) => void;
}

/* Snowfall page transition: two frosted veils close over the scene,
   the action runs at the covered midpoint, then they part again. */
const FrostWipe = forwardRef<FrostWipeHandle>(function FrostWipe(_, ref) {
  const root = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  useImperativeHandle(ref, () => ({
    wipe(midAction) {
      if (busy.current || !root.current) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) { midAction?.(); return; }
      busy.current = true;
      const tl = gsap.timeline({
        onComplete: () => { busy.current = false; },
      });
      const top = root.current.querySelector('[data-veil="top"]');
      const bottom = root.current.querySelector('[data-veil="bottom"]');
      const badge = root.current.querySelector('[data-frost-badge]');
      tl.set(root.current, { autoAlpha: 1 })
        .fromTo(top, { yPercent: -101 }, { yPercent: 0, duration: 0.5, ease: 'power3.inOut' }, 0)
        .fromTo(bottom, { yPercent: 101 }, { yPercent: 0, duration: 0.5, ease: 'power3.inOut' }, 0)
        .fromTo(badge, { scale: 0.6, opacity: 0, rotate: -30 }, { scale: 1, opacity: 1, rotate: 0, duration: 0.35, ease: 'back.out(1.6)' }, '-=0.12')
        .add(() => midAction?.())
        .to(badge, { opacity: 0, scale: 0.8, duration: 0.2, ease: 'power2.in' }, '+=0.22')
        .to(top, { yPercent: -101, duration: 0.55, ease: 'power3.inOut' }, '<')
        .to(bottom, { yPercent: 101, duration: 0.55, ease: 'power3.inOut' }, '<')
        .set(root.current, { autoAlpha: 0 });
    },
  }));

  const frostBg =
    'linear-gradient(180deg, rgba(214,236,255,0.92), rgba(168,216,255,0.88) 55%, rgba(190,226,255,0.94))';

  return (
    <div ref={root} className="pointer-events-none fixed inset-0 z-[80] opacity-0" style={{ visibility: 'hidden' }} aria-hidden="true">
      <div data-veil="top" className="absolute inset-x-0 top-0 h-1/2" style={{ background: frostBg, backdropFilter: 'blur(6px)' }}>
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-transparent to-white/50" />
      </div>
      <div data-veil="bottom" className="absolute inset-x-0 bottom-0 h-1/2" style={{ background: frostBg, backdropFilter: 'blur(6px)' }}>
        <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-transparent to-white/50" />
      </div>
      <div data-frost-badge className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[#2c5a86]">
        <IconSnowflake className="h-14 w-14 drop-shadow-[0_2px_14px_rgba(120,190,255,0.8)]" />
      </div>
    </div>
  );
});

export default FrostWipe;
