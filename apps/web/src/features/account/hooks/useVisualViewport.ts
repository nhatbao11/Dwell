'use client';

import { useEffect, useState } from 'react';

export interface VisualViewportState {
  height: number;
  top: number;
  isKeyboardOpen: boolean;
}

/**
 * Tracks the mobile visual viewport (accounting for iOS Safari & Android virtual keyboards).
 * Ensures fixed full-screen overlays stay properly docked to the visible area above the keyboard.
 */
export function useVisualViewport(active = true): VisualViewportState {
  const [state, setState] = useState<VisualViewportState>({
    height: 0,
    top: 0,
    isKeyboardOpen: false,
  });

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;

    const vv = window.visualViewport;

    const update = () => {
      const height = vv ? Math.round(vv.height) : window.innerHeight;
      const top = vv ? Math.round(vv.offsetTop) : 0;
      // When visual viewport height is noticeably smaller than window.innerHeight, virtual keyboard is active
      const isKeyboardOpen = window.innerHeight - height > 100;

      setState({
        height,
        top,
        isKeyboardOpen,
      });

      // Keep window scroll pinned at 0 to prevent iOS Safari from shifting the page underneath
      if (window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
    };

    update();

    if (vv) {
      vv.addEventListener('resize', update);
      vv.addEventListener('scroll', update);
    } else {
      window.addEventListener('resize', update);
    }

    return () => {
      if (vv) {
        vv.removeEventListener('resize', update);
        vv.removeEventListener('scroll', update);
      } else {
        window.removeEventListener('resize', update);
      }
    };
  }, [active]);

  return state;
}
