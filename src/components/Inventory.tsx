import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ITEMS, getItemDataURL, getItemDef } from '../lib/pixel';
import { cn } from '../lib/utils';
import { useInView } from '../lib/hooks';
import { IconSnowflake, Reveal, SectionHeading } from './ui';

const ItemShowcase = lazy(() => import('../three/ItemShowcase'));

interface SlotDef { itemId?: string; count?: number; enchanted?: boolean; }

const GRID: SlotDef[] = [
  { itemId: 'diamond_sword' },
  { itemId: 'enchanted_apple', enchanted: true },
  { itemId: 'snowball', count: 16 },
  { itemId: 'powder_bucket' },
  { itemId: 'winter_key' },
  {},
  { itemId: 'ice', count: 3 },
  { itemId: 'packed_ice', count: 7 },
  {},
  { itemId: 'blue_ice', count: 2 },
  { itemId: 'snow_block', count: 12 },
  {},
  {},
  { itemId: 'snowball', count: 64 },
  {},
  {},
  {},
  {},
  { itemId: 'enchanted_apple', count: 2, enchanted: true },
  {},
  {},
  {},
  {},
  {},
  {},
  {},
  {},
];
const HOTBAR: SlotDef[] = [
  { itemId: 'diamond_sword' },
  { itemId: 'snowball', count: 32 },
  { itemId: 'powder_bucket' },
  { itemId: 'winter_key' },
  {},
  {},
  { itemId: 'enchanted_apple', enchanted: true },
  {},
  {},
];

function Slot({ slot, selected, onSelect, index }: {
  slot: SlotDef; selected: boolean; onSelect: (id: string) => void; index: number;
}) {
  if (!slot.itemId) {
    return <div className="mc-slot aspect-square w-full" aria-hidden="true" />;
  }
  const def = getItemDef(slot.itemId);
  return (
    <div className="group relative">
      <button
        type="button"
        onClick={() => onSelect(slot.itemId!)}
        aria-label={`${def.name}${slot.count ? `, ${slot.count} in stack` : ''}`}
        aria-pressed={selected}
        className={cn(
          'mc-slot relative flex aspect-square w-full items-center justify-center p-[9%] transition-transform duration-150 hover:scale-[1.06] focus-visible:outline-2 focus-visible:outline-white',
          selected && 'mc-slot-selected',
        )}
      >
        <img
          src={getItemDataURL(slot.itemId)}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={cn('pixelated h-full w-full object-contain drop-shadow-[0_3px_5px_rgba(0,0,0,0.6)]', slot.enchanted && 'brightness-110 saturate-150')}
        />
        {slot.enchanted && (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-purple-300/0 via-purple-300/25 to-cyan-300/0"
            animate={{ opacity: [0.25, 0.75, 0.25] }}
            transition={{ duration: 2.4 + (index % 3) * 0.4, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}
        {slot.count !== undefined && (
          <span className="absolute bottom-0.5 right-1 font-pixel text-[9px] text-white [text-shadow:1px_1px_0_#1c2a3a]" aria-hidden="true">
            {slot.count}
          </span>
        )}
      </button>
      {/* Minecraft tooltip (opens downward for the first row, so it never covers the panel header) */}
      <div
        role="tooltip"
        className={cn(
          'mc-tooltip pointer-events-none absolute left-1/2 z-30 hidden w-56 -translate-x-1/2 rounded-sm p-3 group-hover:block group-focus-within:block',
          index < 9 ? 'top-full mt-2' : 'bottom-full mb-2',
        )}
      >
        <p className="text-sm font-bold text-[#ffd94d]">{def.name}</p>
        <p className="mt-1 text-xs italic leading-snug text-[#b9a5ff]">{def.lore}</p>
        <p className="mt-1.5 text-[11px] text-[#8fd0ff]">{def.obtained}</p>
      </div>
    </div>
  );
}

export default function InventorySection({ selected, onSelect, reduced }: {
  selected: string;
  onSelect: (id: string) => void;
  reduced: boolean;
}) {
  const def = getItemDef(selected);
  const [autoRotate, setAutoRotate] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const showcaseWrap = useRef<HTMLDivElement>(null);
  const { ref: showRef, inView: showInView } = useInView<HTMLDivElement>(0.25);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (showInView) setMounted(true);
  }, [showInView]);

  const scrollToShowcase = () => {
    showcaseWrap.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  };

  return (
    <section id="inventory" className="pointer-events-none relative flex min-h-[100svh] items-center py-32">
      <div className="bottom-scrim absolute inset-x-0 bottom-0 h-[40%]" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6">
        <Reveal>
          <SectionHeading
            eyebrow="SCENE 04 — WINTER INVENTORY"
            title="The Winter Inventory"
            lead="Original winter items with real Minecraft textures. Hover a slot — click one to inspect it in 3D."
          />
        </Reveal>

        <div className="mt-12 grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          {/* authentic light-gray Minecraft inventory GUI */}
          <Reveal delay={0.1}>
            <div className="mc-panel pointer-events-auto p-5 sm:p-7">
              <div className="mb-4 flex items-center justify-between">
                <p className="font-display text-lg font-bold text-[#383838]">WINTER INVENTORY</p>
                <span className="bg-[#3f3f3f] px-2 py-1 font-pixel text-[8px] text-white" aria-hidden="true">
                  EVENT 2026
                </span>
              </div>
              <div className="grid grid-cols-9 gap-1.5 sm:gap-2">
                {GRID.map((slot, i) => (
                  <Slot key={`g${i}`} slot={slot} index={i} selected={slot.itemId === selected} onSelect={onSelect} />
                ))}
              </div>
              <div className="mx-auto mt-4 grid max-w-[640px] grid-cols-9 gap-1.5 sm:gap-2" aria-label="Hotbar">
                {HOTBAR.map((slot, i) => (
                  <Slot key={`h${i}`} slot={slot} index={i + 20} selected={slot.itemId === selected} onSelect={onSelect} />
                ))}
              </div>
              <p className="mt-5 text-center font-display text-base text-[#5a5a5a]">
                Hover for lore · Click a slot to load it into the showcase
              </p>
            </div>
          </Reveal>

          {/* detail + showcase */}
          <div className="space-y-6">
            <Reveal delay={0.18}>
              <div className="glass-panel pointer-events-auto flex items-start gap-5 p-6">
                <img
                  src={getItemDataURL(def.id)}
                  alt={def.name}
                  draggable={false}
                  className="pixelated h-20 w-20 shrink-0 drop-shadow-[0_10px_16px_rgba(0,0,0,0.55)] sm:h-24 sm:w-24"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="mc-title font-display text-2xl font-bold text-snow">{def.name}</h3>
                    <span className={cn(
                      'rounded-sm px-2 py-0.5 font-pixel text-[8px]',
                      def.kind === 'block' ? 'bg-ice/15 text-ice' : 'bg-gold/15 text-gold',
                    )}>
                      {def.kind === 'block' ? 'BLOCK' : 'ITEM'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-frost/75">{def.lore}</p>
                  <p className="mt-2 text-xs text-ice/80">
                    <span className="text-frost/50">Obtained: </span>{def.obtained}
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.26}>
              <div ref={showRef} className="glass-panel pointer-events-auto relative overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b-2 border-black px-5 py-3">
                  <p className="flex items-center gap-2 font-display text-base font-bold text-frost">
                    <IconSnowflake className="h-4 w-4 text-ice" />
                    3D SHOWCASE
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAutoRotate((v) => !v)}
                      aria-pressed={autoRotate}
                      disabled={reduced}
                      className={cn('mc-btn px-3 py-1.5 font-pixel text-[8px]', autoRotate && 'mc-btn-gold')}
                    >
                      AUTO-ROTATE
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetKey((k) => k + 1)}
                      className="mc-btn px-3 py-1.5 font-pixel text-[8px]"
                    >
                      RESET VIEW
                    </button>
                  </div>
                </div>
                <div ref={showcaseWrap} className="relative h-[300px] cursor-grab active:cursor-grabbing sm:h-[340px]">
                  <div className="absolute inset-0 bg-[radial-gradient(70%_80%_at_50%_30%,rgba(58,110,170,0.28),transparent_75%)]" aria-hidden="true" />
                  {mounted ? (
                    <Suspense fallback={<div className="flex h-full items-center justify-center font-pixel text-[10px] text-ice/70">SUMMONING ITEM…</div>}>
                      <ItemShowcase key={`${selected}:${resetKey}`} itemId={selected} autoRotate={autoRotate} reduced={reduced} />
                    </Suspense>
                  ) : (
                    <div className="flex h-full items-center justify-center font-pixel text-[10px] text-ice/70">SCROLL TO LOAD SHOWCASE</div>
                  )}
                  <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-sm border border-black bg-black/70 px-3.5 py-1.5 text-[11px] text-frost/85">
                    Drag to rotate · Scroll or pinch to zoom
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.3}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-frost/60">Quick pick:</span>
                {ITEMS.slice(0, 5).map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => { onSelect(it.id); scrollToShowcase(); }}
                    className={cn(
                      'mc-btn pointer-events-auto px-3 py-1.5 font-display text-sm',
                      it.id === selected && 'mc-btn-gold',
                    )}
                  >
                    <img src={getItemDataURL(it.id)} alt="" aria-hidden="true" draggable={false} className="pixelated h-4 w-4" />
                    {it.name}
                  </button>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
