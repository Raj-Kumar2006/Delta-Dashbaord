import { useLayoutEffect, RefObject } from 'react';
import gsap from 'gsap';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Full-page GSAP choreography: animates text headings, KPI cards, charts,
 * tables, and progress bars cleanly in sequence using gsap.context().
 */
export function useGsapPage(
  containerRef: RefObject<HTMLElement | null>,
  deps: any[] = [],
  _options?: { y?: number; duration?: number; stagger?: number; delay?: number }
) {
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      const texts = el.querySelectorAll('[data-animate="text"]');
      const cards = el.querySelectorAll('[data-animate="card"]');
      const strips = el.querySelectorAll('[data-animate="strip"]');
      const charts = el.querySelectorAll('[data-animate="chart"]');
      const tables = el.querySelectorAll('[data-animate="table"]');
      const bars = el.querySelectorAll('[data-animate="bar"]');
      const rows = el.querySelectorAll('[data-animate="row"]');
      const footers = el.querySelectorAll('[data-animate="footer"]');

      if (texts.length > 0) {
        tl.fromTo(
          texts,
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.52,
            stagger: 0.045,
            clearProps: 'transform,opacity',
          },
          0
        );
      }

      if (cards.length > 0) {
        tl.fromTo(
          cards,
          { opacity: 0, y: 18, scale: 0.985 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.54,
            stagger: 0.038,
            clearProps: 'transform,opacity',
          },
          texts.length > 0 ? 0.06 : 0
        );
      }

      if (strips.length > 0) {
        tl.fromTo(
          strips,
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.48,
            clearProps: 'transform,opacity',
          },
          0.16
        );
      }

      if (charts.length > 0) {
        tl.fromTo(
          charts,
          { opacity: 0, y: 20, scale: 0.99 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.6,
            stagger: 0.075,
            clearProps: 'transform,opacity',
          },
          0.16
        );
      }

      if (tables.length > 0) {
        tl.fromTo(
          tables,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.54,
            stagger: 0.055,
            clearProps: 'transform,opacity',
          },
          0.2
        );
      }

      if (bars.length > 0) {
        tl.fromTo(
          bars,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: 'left center',
            duration: 0.8,
            stagger: 0.04,
            ease: 'expo.out',
            clearProps: 'transform',
          },
          0.24
        );
      }

      if (rows.length > 0) {
        tl.fromTo(
          rows,
          { opacity: 0, x: -8 },
          {
            opacity: 1,
            x: 0,
            duration: 0.36,
            stagger: 0.018,
            clearProps: 'transform,opacity',
          },
          0.22
        );
      }

      if (footers.length > 0) {
        tl.fromTo(
          footers,
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            clearProps: 'transform,opacity',
          },
          0.28
        );
      }
    }, el);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Legacy alias kept compatible if any component calls useGsapStagger.
 */
export const useGsapStagger = useGsapPage;

/**
 * Animates a single popover or dropdown surface smoothly.
 */
export function useGsapPopover(
  popoverRef: RefObject<HTMLElement | null>,
  isOpen: boolean
) {
  useLayoutEffect(() => {
    const el = popoverRef.current;
    if (!el || !isOpen || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y: -8, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.26,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );
    }, el);

    return () => ctx.revert();
  }, [isOpen]);
}
