import { useState } from 'react';
import { motion } from 'motion/react';
import { getItemDataURL } from '../lib/pixel';
import { cn } from '../lib/utils';
import { DemoChip, IconCheck, Reveal, SectionHeading } from './ui';

interface Rank {
  name: string;
  price: string;
  tag: string;
  popular?: boolean;
  accent: string;
  perks: string[];
}

const RANKS: Rank[] = [
  {
    name: 'Frost',
    price: '$4.99',
    tag: 'For wanderers of the Pine Wilds',
    accent: 'text-ice',
    perks: ['Frost chat prefix', 'Flight in the lobby', '3 homes', '1 Winter Crate Key monthly'],
  },
  {
    name: 'Glacier',
    price: '$9.99',
    tag: 'For builders of ice kingdoms',
    popular: true,
    accent: 'text-gold',
    perks: ['Everything in Frost', '6 homes', '3 Winter Crate Keys monthly', 'Colored nickname'],
  },
  {
    name: 'Aurora',
    price: '$19.99',
    tag: 'For legends under the northern lights',
    accent: 'text-[#c9a7ff]',
    perks: ['Everything in Glacier', 'Aurora particle trail', 'Priority queue', '6 keys + exclusive cape'],
  },
];

const EXTRAS = [
  { name: 'Winter Crate Key', price: '$1.99', item: 'winter_key', note: 'Opens the crate beneath the great tree' },
  { name: 'Packed Ice Bundle', price: '$2.49', item: 'packed_ice', note: '64× packed ice for builders' },
  { name: 'Enchanted Apple', price: '$3.99', item: 'enchanted_apple', note: 'A golden bite of pure winter magic' },
];

export default function StoreSection({ notify }: { notify: (m: string) => void }) {
  const [cart, setCart] = useState(0);
  const add = (name: string) => {
    setCart((c) => c + 1);
    notify(`${name} added to cart — demo store, checkout not connected yet.`);
  };

  return (
    <section id="store" className="pointer-events-none relative flex min-h-[100svh] items-center py-32">
      <div className="bottom-scrim absolute inset-x-0 bottom-0 h-[45%]" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading
              eyebrow="SCENE 07 — WINTER STORE"
              title="The Winter Store"
              lead="Seasonal ranks and curiosities, priced in demo gold until the store panel is connected."
            />
            <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/12 bg-midnight/60 px-4 py-3 backdrop-blur-md" aria-live="polite">
              <span className="font-pixel text-[9px] text-frost/70">CART</span>
              <motion.span
                key={cart}
                initial={{ scale: 1.4 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                className="flex h-7 min-w-7 items-center justify-center rounded-full bg-gold px-1.5 font-pixel text-[10px] text-[#241203]"
              >
                {cart}
              </motion.span>
              <DemoChip />
            </div>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {RANKS.map((r, i) => (
            <Reveal key={r.name} delay={0.08 * i} y={36}>
              <motion.article
                whileHover={{ y: -6 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className={cn(
                  'glass-panel pointer-events-auto relative flex h-full flex-col rounded-3xl p-7',
                  r.popular && 'border-gold/45 shadow-[0_0_44px_rgba(255,207,122,0.16)]',
                )}
              >
                {r.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-b from-gold to-ember px-3.5 py-1 font-pixel text-[8px] text-[#241203] shadow-lg">
                    MOST LOVED
                  </span>
                )}
                <p className={cn('font-display text-2xl font-bold tracking-[0.14em]', r.accent)}>{r.name.toUpperCase()}</p>
                <p className="mt-1.5 text-sm text-frost/60">{r.tag}</p>
                <p className="mt-5 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-bold text-snow">{r.price}</span>
                  <span className="text-sm text-frost/55">/ month</span>
                  <DemoChip />
                </p>
                <ul className="mt-6 flex-1 space-y-3 border-t border-white/[0.07] pt-6">
                  {r.perks.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-sm text-frost/80">
                      <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-ice" />
                      {p}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => add(`${r.name} rank`)}
                  className={cn(
                    'mt-7 w-full rounded-2xl py-3.5 font-display text-sm font-bold tracking-[0.2em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice',
                    r.popular
                      ? 'bg-gradient-to-b from-gold to-ember text-[#241203] hover:brightness-110'
                      : 'border border-ice/40 bg-ice/10 text-frost hover:bg-ice/20 hover:text-snow',
                  )}
                >
                  ADD TO CART
                </button>
              </motion.article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.15}>
          <div className="pointer-events-auto mt-6 grid gap-4 rounded-3xl border border-white/[0.08] bg-midnight/55 p-5 backdrop-blur-xl sm:grid-cols-3 sm:p-6">
            {EXTRAS.map((e) => (
              <div key={e.name} className="flex items-center gap-4 rounded-2xl bg-white/[0.04] p-4">
                <img src={getItemDataURL(e.item)} alt="" aria-hidden="true" draggable={false} className="pixelated h-12 w-12 shrink-0 drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-snow">{e.name}</p>
                  <p className="truncate text-xs text-frost/60">{e.note}</p>
                  <p className="mt-0.5 text-xs font-bold text-gold">{e.price} <span className="font-normal text-frost/50">demo</span></p>
                </div>
                <button
                  type="button"
                  onClick={() => add(e.name)}
                  className="shrink-0 rounded-lg border border-ice/35 bg-ice/10 px-3 py-2 font-pixel text-[8px] text-ice transition-colors hover:bg-ice/20 focus-visible:outline-2 focus-visible:outline-ice"
                >
                  ADD
                </button>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
