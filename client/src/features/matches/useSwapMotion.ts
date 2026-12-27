import { useLayoutEffect, useRef } from 'react';
import { prefersReducedMotion } from '../../lib/prefersReducedMotion.ts';

const TIMING = { duration: 280, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' };

/**
 * Makes two elements trade places on screen. Put the refs on both, call `start` just before their
 * contents are exchanged, and each one travels over from where the other was.
 */
export function useSwapMotion() {
  const white = useRef<HTMLSpanElement>(null);
  const black = useRef<HTMLSpanElement>(null);
  const before = useRef<{ white: DOMRect; black: DOMRect } | null>(null);
  const running = useRef<Animation[]>([]);

  const start = () => {
    if (!white.current || !black.current || prefersReducedMotion()) return;
    // Measured where they are now, which is somewhere in between when swapping twice quickly.
    before.current = { white: white.current.getBoundingClientRect(), black: black.current.getBoundingClientRect() };
  };

  useLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    if (!from || !white.current || !black.current) return;
    running.current.forEach((animation) => animation.cancel());
    running.current = [travel(white.current, from.black), travel(black.current, from.white)];
  });

  return { white, black, start };
}

function travel(element: HTMLElement, from: DOMRect): Animation {
  const to = element.getBoundingClientRect();
  const offset = `translate(${from.left - to.left}px, ${from.top - to.top}px)`;
  return element.animate([{ transform: offset }, { transform: 'none' }], TIMING);
}
