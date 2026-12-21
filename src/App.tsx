import { Component, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import WinterCanvas, { type GiftHover } from './three/WinterScene';
import FallbackScene from './three/FallbackScene';
import Nav from './components/Nav';
import Hero, { SERVER_IP } from './components/Hero';
import SnowCursor from './components/SnowCursor';
import { SpawnSection, ModesSection } from './components/SpawnModes';
import InventorySection from './components/Inventory';
import WorldSection from './components/World';
import CommunitySection from './components/Community';
import StoreSection from './components/Store';
import FinaleSection from './components/Finale';
import FrostWipe, { type FrostWipeHandle } from './components/FrostWipe';
import { IconSnowflake } from './components/ui';
import { useCoarsePointer, useOnlineDemo, useReducedMotion, detectQuality } from './lib/hooks';
import { copyText } from './components/ui';

/* If WebGL/context creation fails anywhere in the canvas, swap in the
   CSS winter scene instead of a black screen (spec §17 fallback). */
class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { /* silent — visual fallback takes over */ }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

interface Toast { id: number; msg: string; }
interface GiftTip { gift: GiftHover; x: number; y: number; }

const CHAPTER_IDS = ['top', 'spawn', 'modes', 'inventory', 'world', 'community', 'store', 'join'];

export default function App() {
  const reduced = useReducedMotion();
  const coarse = useCoarsePointer();
  const quality = useMemo(() => detectQuality(coarse), [coarse]);
  const online = useOnlineDemo(1284);

  const [chapter, setChapter] = useState(0);
  const [paused, setPaused] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [giftTip, setGiftTip] = useState<GiftTip | null>(null);
  const [selectedItem, setSelectedItem] = useState('diamond_sword');

  const frostRef = useRef<FrostWipeHandle>(null);
  const giftPosRef = useRef({ x: 0, y: 0 });

  const notify = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, msg }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  const copyIP = useCallback(async (ip: string) => {
    const ok = await copyText(ip);
    notify(ok ? `Server IP copied — see you in the snow, ${ip}` : `Copy this IP: ${ip}`);
  }, [notify]);

  const handlePlay = useCallback(() => {
    frostRef.current?.wipe(() => {
      void copyIP(SERVER_IP);
    });
  }, [copyIP]);

  /* pause rendering when the tab is hidden (spec §17) */
  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  /* chapter tracking: section whose centre is nearest the viewport centre */
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    let ticking = false;
    const measure = () => {
      ticking = false;
      const mid = window.innerHeight * 0.5;
      let best = 0;
      let bestDist = Infinity;
      CHAPTER_IDS.forEach((id, i) => {
        const el = document.getElementById(id);
        if (!el) return;
        const r = el.getBoundingClientRect();
        const centre = r.top + r.height / 2;
        const d = Math.abs(centre - mid);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      setChapter((c) => (c === best ? c : best));
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        raf = requestAnimationFrame(measure);
      }
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reduced]);

  const onGiftHover = useCallback((g: GiftHover | null, x: number, y: number) => {
    setGiftTip((prev) => {
      if (!g) return null;
      const last = giftPosRef.current;
      if (prev && prev.gift.name === g.name && Math.hypot(x - last.x, y - last.y) < 6) return prev;
      giftPosRef.current = { x, y };
      return { gift: g, x, y };
    });
  }, []);

  const onGiftClick = useCallback((g: GiftHover) => {
    notify(`${g.name} — ${g.sub} (demo gift)`);
  }, [notify]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-abyss text-snow">
        {/* skip link for keyboard users */}
        <a
          href="#spawn"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-ice focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-deepnight"
        >
          Skip to content
        </a>

        {/* persistent 3D world */}
        <div className="fixed inset-0 z-0" aria-hidden="true">
          <SceneBoundary fallback={<FallbackScene />}>
            <WinterCanvas
              chapter={chapter}
              reduced={reduced}
              quality={quality}
              paused={paused}
              onGiftHover={onGiftHover}
              onGiftClick={onGiftClick}
            />
          </SceneBoundary>
        </div>

        <Nav online={online} />

        <main className="relative z-10">
          <div id="top" className="relative">
            <SnowCursor disabled={reduced || coarse} />
            <Hero online={online} onPlay={handlePlay} onCopyIP={copyIP} />
          </div>
          <SpawnSection notify={notify} />
          <ModesSection />
          <InventorySection selected={selectedItem} onSelect={setSelectedItem} reduced={reduced} />
          <WorldSection online={online} />
          <CommunitySection reduced={reduced} notify={notify} />
          <StoreSection notify={notify} />
          <FinaleSection onPlay={handlePlay} onCopyIP={copyIP} />
        </main>

        {/* gift tooltip following the cursor */}
        <AnimatePresence>
          {giftTip && (
            <motion.div
              key={giftTip.gift.name}
              initial={{ opacity: 0, y: 6, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="mc-tooltip pointer-events-none fixed z-[60] w-52 rounded-xl p-3"
              style={{
                left: Math.min(Math.max(giftTip.x + 18, 8), window.innerWidth - 220),
                top: Math.max(giftTip.y - 14, 8),
              }}
            >
              <p className="flex items-center gap-1.5 text-sm font-bold text-[#ffd94d]">
                <IconSnowflake className="h-3.5 w-3.5 text-ice" />
                {giftTip.gift.name}
              </p>
              <p className="mt-1 text-xs leading-snug text-[#b9a5ff]">{giftTip.gift.sub}</p>
              <p className="mt-1.5 font-pixel text-[7px] text-[#8fd0ff]">CLICK TO OPEN</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* toasts */}
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[90] flex flex-col items-center gap-2 px-4" aria-live="polite">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.97 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="glass-panel flex max-w-md items-center gap-2.5 rounded-2xl px-4 py-3 text-sm text-frost shadow-2xl"
              >
                <IconSnowflake className="h-4 w-4 shrink-0 text-ice" />
                <span>{t.msg}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <FrostWipe ref={frostRef} />
      </div>
    </MotionConfig>
  );
}
