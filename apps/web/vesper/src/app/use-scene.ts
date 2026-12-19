import { useEffect, useRef, useState } from 'react';

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

/**
 * Marks a section as in view so scroll can trigger the lighting reveal.
 * With reduced motion, everything is simply visible — scroll keeps its
 * normal meaning and nothing is hidden behind animation state.
 */
export function useReveal<T extends HTMLElement>(disabled: boolean) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(
    () => disabled || typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (disabled || typeof IntersectionObserver === 'undefined') return;
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [disabled]);

  return { ref, inView: disabled || inView };
}
