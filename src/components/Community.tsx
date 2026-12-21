import { useNewYearCountdown } from '../lib/hooks';
import { cn } from '../lib/utils';
import SnowGlobe from './SnowGlobe';
import { DemoChip, IconCheck, Reveal, SectionHeading } from './ui';

export default function CommunitySection({ reduced, notify }: {
  reduced: boolean;
  notify: (m: string) => void;
}) {
  const t = useNewYearCountdown();
  const units = [
    { v: t.days, label: 'DAYS' },
    { v: t.hours, label: 'HRS' },
    { v: t.minutes, label: 'MIN' },
    { v: t.seconds, label: 'SEC' },
  ];

  return (
    <section id="community" className="pointer-events-none relative flex min-h-[100svh] items-center py-32">
      <div className="bottom-scrim absolute inset-x-0 bottom-0 h-[45%]" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6">
        <Reveal>
          <SectionHeading
            eyebrow="SCENE 06 — COMMUNITY"
            title="Gather Round the Fire"
            lead="The square is warm, the cocoa is hot, and the New Year drop is counting down. Come and say hello."
            align="center"
          />
        </Reveal>

        <div className="mt-14 grid items-start gap-8 lg:grid-cols-3">
          {/* countdown card */}
          <Reveal delay={0.1}>
            <div className="glass-panel pointer-events-auto rounded-3xl p-7 text-center">
              <p className="font-pixel text-[9px] tracking-wider text-gold">WINTER EVENT 2026</p>
              <h3 className="mt-3 font-display text-2xl font-bold tracking-wide text-snow">New Year Drop</h3>
              <p className="mt-2 text-sm text-frost/65">Gifts rain over the great tree at midnight, January 1, {t.year}.</p>
              <div className="mt-6 grid grid-cols-4 gap-2" role="timer" aria-label={`${t.days} days, ${t.hours} hours, ${t.minutes} minutes until the New Year drop`}>
                {units.map((u) => (
                  <div key={u.label} className="rounded-2xl border border-white/10 bg-[#0a1a2e]/80 px-1 py-3.5">
                    <p className="font-pixel text-base text-snow sm:text-lg">
                      {String(u.v).padStart(2, '0')}
                    </p>
                    <p className="mt-1.5 font-pixel text-[7px] text-ice/70">{u.label}</p>
                  </div>
                ))}
              </div>
              <ul className="mt-6 space-y-2.5 text-left text-sm text-frost/75">
                {['Frost Raid — Dec 25, 18:00 UTC', 'Gift Hunt finals — Dec 28', 'Aurora cosmetics vault opens — Dec 30'].map((s) => (
                  <li key={s} className="flex items-center gap-2.5">
                    <IconCheck className="h-4 w-4 shrink-0 text-emerald-300/80" />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          {/* snow globe */}
          <Reveal delay={0.18}>
            <SnowGlobe reduced={reduced} notify={notify} />
          </Reveal>

          {/* discord card */}
          <Reveal delay={0.26}>
            <div className="glass-panel pointer-events-auto rounded-3xl p-7">
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#5865F2]/25 text-[#aab4ff]">
                  <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true">
                    <path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.2.4a18 18 0 0 1 1.9.9 15.6 15.6 0 0 0-14.2 0c.6-.3 1.2-.6 1.9-.9L4.6 3a19.7 19.7 0 0 0-4.9 1.5C-.5 9.4-.1 14.3.2 17.6c2 1.5 4 2.4 5.9 3l.5-.7c-1-.4-2-.8-2.9-1.4l.7-.5a14 14 0 0 0 13.2 0l.7.5c-.9.6-1.9 1-2.9 1.4l.5.7c1.9-.6 3.9-1.5 5.9-3 .4-3.9-.7-8.8-1.5-13.2ZM8.7 15.3c-1.2 0-2.1-1-2.1-2.3s.9-2.3 2.1-2.3 2.1 1 2.1 2.3c0 1.2-.9 2.3-2.1 2.3Zm6.6 0c-1.2 0-2.1-1-2.1-2.3s.9-2.3 2.1-2.3 2.1 1 2.1 2.3c0 1.2-.9 2.3-2.1 2.3Z" transform="translate(0.6 1.6) scale(0.95)" />
                  </svg>
                </span>
                <div>
                  <h3 className="font-display text-xl font-bold tracking-wide text-snow">Discord Community</h3>
                  <p className="mt-0.5 flex items-center gap-2 text-sm text-frost/65">
                    <span className="dot-pulse h-2 w-2 rounded-full bg-[#8ea0ff]" aria-hidden="true" />
                    8,412 members online <DemoChip />
                  </p>
                </div>
              </div>
              <p className="mt-5 text-sm leading-relaxed text-frost/75">
                News is posted straight here first — event announcements, frost-raid
                sign-ups and the latest from the build team. Staff applications and
                ban appeals live here too.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-frost/75">
                {['Event news straight from Discord', 'Creator corner & screenshot nights', 'Support & appeals in one place'].map((s) => (
                  <li key={s} className="flex items-center gap-2.5">
                    <IconCheck className="h-4 w-4 shrink-0 text-ice" />
                    {s}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => notify('Discord invite is a demo placeholder: discord.gg/winteruniverse')}
                className={cn(
                  'mt-7 w-full rounded-2xl bg-[#5865F2] py-3.5 font-display text-sm font-bold tracking-[0.2em] text-white',
                  'shadow-[0_12px_30px_rgba(88,101,242,0.4)] transition-all hover:bg-[#4752d8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8ea0ff]',
                )}
              >
                JOIN THE DISCORD
              </button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
