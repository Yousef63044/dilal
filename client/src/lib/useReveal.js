import { useEffect } from 'react';

/**
 * Progressive enhancement for the fade-up reveal.
 *
 * The hidden state only applies when JavaScript is running (html.js, set in
 * main.jsx), so without JS every section is visible by default. Inside JS we
 * still guarantee content never stays invisible: if IntersectionObserver is
 * missing, or nothing has been revealed after a few seconds, everything is
 * shown. A blank section is never an acceptable outcome.
 */
const SAFETY_MS = 2500;

export function useReveal() {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll('[data-reveal]:not(.is-visible)'));
    if (nodes.length === 0) return undefined;

    const revealAll = () => nodes.forEach((node) => node.classList.add('is-visible'));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced || !('IntersectionObserver' in window)) {
      revealAll();
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 }
    );
    nodes.forEach((node) => observer.observe(node));

    // Safety net: a screenshot tool, a print, or an unusual viewport should
    // never leave a section invisible.
    const timer = setTimeout(revealAll, SAFETY_MS);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  });
}

export function useScrollTop(dependency) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [dependency]);
}
