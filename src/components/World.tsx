import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAnimatedNumber, useInView } from '../lib/hooks';
import { cn } from '../lib/utils';
import { DemoChip, Reveal, SectionHeading } from './ui';

const LOCATIONS = [
  {
    id: 'square',
    name: 'Christmas Spawn',
    tag: 'The Village Square',
    desc: 'Timber houses, smoking chimneys and the great tree at the heart of the network. Every journey begins — and ends — here.',
  },
  {
    id: 'peaks',
    name: 'Aurora Peaks',
    tag: 'Survival SMP · North',
    desc: 'Jagged voxel mountains under the aurora curtain. Claim a cabin plot, mine packed ice, and mind the powder-snow slopes.',
  },
  {
    id: 'lake',
    name: 'Frozen Lake',
    tag: 'East of Spawn',
    desc: 'A sheet of clear lake ice ringed with lanterns. Ice-carving stations, fishing holes and the winter skating rink.',
  },
  {
    id: 'castle',
    name: 'Frost Castle',
    tag: 'West Highlands',
    desc: 'A lone stone keep above the pines. Its windows stay lit even in the deepest night — the raid dungeon sleeps below.',
  },
  {
    id: 'forest',
    name: 'Pine Wilds',
    tag: 'Survival SMP · South',
    desc: 'Four hundred years of spruce forest, snow-capped and silent. Trails connect every village cabin to the square.',
  },
] as const;

type LocId = (typeof LOCATIONS)[number]['id'];

function Stat({ value, suffix, label, start }: { value: number; suffix?: string; label: string; start: boolean }) {
  const n = useAnimatedNumber(value, start);
  return (
    <div>
      <p className="font-display text-3xl font-bold text-snow sm:text-4xl">
        {n.toLocaleString()}
        {suffix && <span className="text-ice">{suffix}</span>}
      </p>
      <p className="mt-1 text-xs uppercase tracking-[0.18em] text-frost/55">{label}</p>
    </div>
  );
}

export default function WorldSection({ online }: { online: number }) {
  const [loc, setLoc] = useState<LocId>('square');
  const { ref, inView } = useInView<HTMLDivElement>(0.3);
  const active = LOCATIONS.find((l) => l.id === loc) ?? LOCATIONS[0];

  return (
    <section id="world" className="pointer-events-none relative flex min-h-[100svh] items-end pb-28 pt-32">
      <div className="bottom-scrim absolute inset-x-0 bottom-0 h-[55%]" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6">
        <Reveal>
          <SectionHeading
            eyebrow="SCENE 05 — THE WORLD"
            title="One Universe, Six Winters"
            lead="The panorama behind this page is the world itself. Pick a place — the camera in the sky already knows the way."
          />
        </Reveal>

        <div className="mt-10 flex flex-wrap gap-2">
          {LOCATIONS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLoc(l.id)}
              aria-pressed={loc === l.id}
              className={cn(
                'pointer-events-auto rounded-full border px-4 py-2 text-sm font-semibold backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-ice',
                loc === l.id
                  ? 'border-ice/70 bg-ice/20 text-snow'
                  : 'border-white/15 bg-midnight/50 text-frost/80 hover:bg-midnight/70 hover:text-snow',
              )}
            >
              {l.name}
            </button>
          ))}
        </div>

        <Reveal delay={0.12}>
          <div className="glass-panel pointer-events-auto mt-6 max-w-2xl rounded-3xl p-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              >
                <p className="font-pixel text-[9px] tracking-wider text-ice/80">{active.tag.toUpperCase()}</p>
                <h3 className="mt-3 font-display text-3xl font-bold tracking-wide text-snow">{active.name}</h3>
                <p className="mt-3 leading-relaxed text-frost/80">{active.desc}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </Reveal>

        <Reveal delay={0.2}>
          <div ref={ref} className="pointer-events-auto mt-10 flex flex-wrap items-end gap-x-12 gap-y-6">
            <Stat value={online} label="Players online" start={inView} />
            <Stat value={6} label="Worlds" start={inView} />
            <Stat value={140} suffix="+" label="Quests" start={inView} />
            <Stat value={12} label="Gifts hidden" start={inView} />
            <span className="flex items-center gap-2 pb-1 text-xs text-frost/50">
              Network API coming soon <DemoChip />
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
