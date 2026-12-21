import { useEffect, useRef, useState } from 'react';

/** Live prefers-reduced-motion (listens for OS toggles). */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** Coarse pointer (touch) detection. */
export function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: coarse)').matches
      : false,
  );
  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const on = () => setCoarse(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return coarse;
}

export type QualityTier = 'high' | 'medium' | 'low';

/** Adaptive quality tier — drives pixel ratio, particle counts, shadows. */
export function detectQuality(coarse: boolean): QualityTier {
  if (typeof window === 'undefined') return 'medium';
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = navigator.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 8;
  const small = Math.min(window.screen.width, window.screen.height) < 500;
  if (coarse && (cores <= 4 || mem <= 3 || small)) return 'low';
  if (coarse || cores <= 6 || mem <= 4) return 'medium';
  return 'high';
}

export function useInView<T extends HTMLElement>(threshold = 0.35) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => setInView(e.isIntersecting)),
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, inView };
}

/** Countdown to the next January 1st (local time). */
export function useNewYearCountdown() {
  const calc = () => {
    const now = new Date();
    let target = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0);
    if (target.getTime() <= now.getTime()) target = new Date(now.getFullYear() + 1, 0, 1);
    const diff = Math.max(0, target.getTime() - now.getTime());
    return {
      days: Math.floor(diff / 86400000),
      hours: Math.floor(diff / 3600000) % 24,
      minutes: Math.floor(diff / 60000) % 60,
      seconds: Math.floor(diff / 1000) % 60,
      year: target.getFullYear(),
    };
  };
  const [t, setT] = useState(calc);
  useEffect(() => {
    const id = window.setInterval(() => setT(calc()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return t;
}

/** Gentle random-walk "online" number (DEMO data, labelled in UI). */
export function useOnlineDemo(base = 1284) {
  const [online, setOnline] = useState(base);
  useEffect(() => {
    const id = window.setInterval(() => {
      setOnline((v) => {
        const next = v + Math.round((Math.random() - 0.48) * 14);
        return Math.max(1050, Math.min(1560, next));
      });
    }, 3200);
    return () => window.clearInterval(id);
  }, []);
  return online;
}

/** Animated counter that eases to `target` when `start` becomes true. */
export function useAnimatedNumber(target: number, start: boolean, duration = 1600) {
  const [value, setValue] = useState(0);
  const raf = useRef<number | null>(null);
  useEffect(() => {
    if (!start) return;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(target * eased));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [start, target, duration]);
  return value;
}
