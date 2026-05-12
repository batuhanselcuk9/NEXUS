import { useEffect, useRef, RefObject } from 'react';

/**
 * Auto-scroll hook - scrolls to bottom when dependencies change.
 * Used in chat windows to auto-scroll to newest messages via useRef DOM access.
 */
export function useAutoScroll<T extends HTMLElement>(
  deps: unknown[]
): RefObject<T | null> {
  const ref = useRef<T>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.scrollIntoView({
        behavior: 'smooth',
        block: 'end',
      });
    }
  }, deps);

  return ref;
}

/**
 * Scroll container hook - scrolls a container element to the bottom.
 */
export function useScrollToBottom<T extends HTMLElement>(
  deps: unknown[]
): RefObject<T | null> {
  const containerRef = useRef<T>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, deps);

  return containerRef;
}
