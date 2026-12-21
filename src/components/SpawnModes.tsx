import { motion } from 'motion/react';
import { getItemDataURL } from '../lib/pixel';
import { cn } from '../lib/utils';
import { DemoChip, Reveal, SectionHeading } from './ui';

/* ---------------- S2 · Christmas Spawn ---------------- */

const SPAWN_FEATURES = [
  { title: 'The Great Tree', text: 'Seven tiers of spruce, garland light and a golden star. Gifts hide at its roots — hover them in the scene.' },
  { title: 'Winter Market', text: 'Stalls around the square trade event curiosities until January 7.' },
  { title: 'Frozen Lake', text: 'Skate, fish through the ice, or just watch the lantern light on the surface.' },
];

export function SpawnSection({ notify }: { notify: (m: string) => void }) {
  return (
    <section id="spawn" className="pointer-events-none relative flex min-h-[100svh] items-end pb-24 pt-32">
      <div className="bottom-scrim absolute inset-x-0 bottom-0 h-[45%]" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="flex justify-end">
          <Reveal className="pointer-events-auto w-full max-w-[520px]">
            <div className="glass-panel rounded-md p-7 sm:p-8">
              <p className="font-pixel text-[10px] tracking-wider text-ice/80">SCENE 02 — CHRISTMAS SPAWN</p>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-wide text-snow sm:text-4xl">
                The Village Square
              </h2>
              <p className="mt-4 leading-relaxed text-frost/80">
                Every arrival lands here: chimney smoke over timber houses, the market
                waking up, and the great tree watching over the square. Look closely —
                seven gifts are hidden among its roots.
              </p>
              <ul className="mt-6 space-y-4">
                {SPAWN_FEATURES.map((f, i) => (
                  <Reveal key={f.title} delay={0.1 + i * 0.08} y={14}>
                    <li className="flex gap-3.5">
                      <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-ice/25 bg-ice/10 font-pixel text-[9px] text-ice">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span>
                        <strong className="block text-[15px] font-bold text-snow">{f.title}</strong>
                        <span className="mt-0.5 block text-sm leading-relaxed text-frost/70">{f.text}</span>
                      </span>
                    </li>
                  </Reveal>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => notify('The gifts at the tree roots are interactive — hover and click one in the scene.')}
                className="mc-btn mc-btn-gold mt-7 px-5 py-3 font-display text-base"
              >
                HINT: GIFTS ARE CLICKABLE
              </button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ---------------- S3 · Game Modes ---------------- */

interface Mode {
  name: string;
  territory: string;
  desc: string;
  players: number;
  live?: boolean;
  item: string;
  accent: string;
  glow: string;
}

const MODES: Mode[] = [
  {
    name: 'Winter Survival SMP',
    territory: 'Pine Wilds',
    desc: 'A hand-built snowy survival world: aurora peaks, frozen lakes and villages waiting to be claimed.',
    players: 642,
    item: 'snow_block',
    accent: 'from-[#1d3a5c] to-[#0d2138]',
    glow: 'hover:border-ice/50',
  },
  {
    name: 'SkyBlock Isles',
    territory: 'Aurora Sea',
    desc: 'Floating islands drift above a sea of clouds. Grow frost-melons, trade with wandering traders.',
    players: 388,
    item: 'blue_ice',
    accent: 'from-[#274b73] to-[#12283f]',
    glow: 'hover:border-ice/50',
  },
  {
    name: 'Frost Minigames',
    territory: 'Ice Gardens',
    desc: 'Snowball arenas, frozen parkour and ice-boat time trials forged for the holidays.',
    players: 174,
    item: 'snowball',
    accent: 'from-[#33506e] to-[#16283f]',
    glow: 'hover:border-ice/50',
  },
  {
    name: 'Holiday Events',
    territory: 'The Great Tree',
    desc: 'The Frost Raid, the gift hunt and the New Year drop — seasonal events with exclusive cosmetics.',
    players: 80,
    live: true,
    item: 'enchanted_apple',
    accent: 'from-[#5c2434] to-[#2b1420]',
    glow: 'hover:border-gold/60',
  },
];

export function ModesSection() {
  return (
    <section id="modes" className="pointer-events-none relative flex min-h-[100svh] items-center py-32">
      <div className="bottom-scrim absolute inset-x-0 bottom-0 h-[40%]" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6">
        <Reveal>
          <SectionHeading
            eyebrow="SCENE 03 — GAME MODES"
            title="Territories of Winter"
            lead="Each mode lives in its own corner of the universe — drift between them as you scroll, the world turns with you."
          />
        </Reveal>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {MODES.map((m, i) => (
            <Reveal key={m.name} delay={0.08 * i} y={36}>
              <motion.article
                whileHover={{ y: -6 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className={cn(
                  'glass-panel pointer-events-auto group flex h-full flex-col overflow-hidden rounded-md border-white/10 transition-colors',
                  m.glow,
                )}
              >
                <div
                  className="relative h-36 overflow-hidden border-b-2 border-black"
                  style={{ backgroundImage: 'url(/textures/blocks/snow.png)', backgroundSize: '72px', imageRendering: 'pixelated' }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b1728]/85 via-[#0b1728]/10 to-transparent" aria-hidden="true" />
                  <img
                    src={getItemDataURL(m.item)}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="pixelated absolute -right-2 bottom-3 h-24 w-24 rotate-6 drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)] transition-transform duration-500 group-hover:rotate-2 group-hover:scale-110"
                  />
                  <span className="absolute left-4 top-4 border-2 border-black rounded-sm border border-white/15 bg-midnight/50 px-2.5 py-1 font-pixel text-[8px] text-frost/90 ">
                    {m.territory.toUpperCase()}
                  </span>
                  {m.live && (
                    <span className="absolute right-4 top-4 flex items-center gap-1.5 border-2 border-black rounded-sm bg-burgundy/80 px-2.5 py-1 font-pixel text-[8px] text-white ">
                      <span className="dot-pulse h-1.5 w-1.5 border-2 border-black rounded-sm bg-white" aria-hidden="true" />
                      LIVE EVENT
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-display text-xl font-bold tracking-wide text-snow">{m.name}</h3>
                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-frost/70">{m.desc}</p>
                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4">
                    <span className="text-xs text-frost/60">
                      <strong className="text-sm font-bold text-snow">{m.players}</strong> playing
                    </span>
                    <DemoChip />
                  </div>
                </div>
              </motion.article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
