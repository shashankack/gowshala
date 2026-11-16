"use client";

import { useEffect } from "react";

/** Runs before paint so the tab bar is not covered on the first frame. */
export const dockInsetBootScript = `(function(){try{if(!/Android/i.test(navigator.userAgent))return;var standalone=matchMedia("(display-mode: standalone),(display-mode: fullscreen)").matches;if(standalone)document.documentElement.style.setProperty("--dock-bottom","48px");}catch(e){}})();`;

function measuredBottomGap() {
  const viewport = window.visualViewport;
  if (!viewport) return 0;
  const gap = window.innerHeight - viewport.height - viewport.offsetTop;
  if (gap < 16 || gap > 80) return 0;
  return Math.round(gap);
}

function reportedSafeArea() {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;padding-bottom:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none";
  document.body.appendChild(probe);
  const safe = Number.parseFloat(getComputedStyle(probe).paddingBottom) || 0;
  probe.remove();
  return safe;
}

/** Lift the bottom tab bar above Android's 3-button navigation bar. */
export function DockInset() {
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      if (!/Android/i.test(navigator.userAgent)) {
        root.style.setProperty("--dock-bottom", "0px");
        return;
      }
      if (reportedSafeArea() >= 20) {
        root.style.setProperty("--dock-bottom", "0px");
        return;
      }
      const standalone = window.matchMedia(
        "(display-mode: standalone), (display-mode: fullscreen)",
      ).matches;
      const gap = measuredBottomGap();
      const overlap = window.innerHeight - window.screen.availHeight;
      const bar = overlap >= 16 && overlap <= 80 ? Math.round(overlap) : 0;
      const bottom = standalone ? Math.max(gap, bar, 48) : Math.max(gap, bar);
      root.style.setProperty("--dock-bottom", `${bottom}px`);
    };

    apply();
    window.addEventListener("resize", apply);
    window.visualViewport?.addEventListener("resize", apply);
    window.visualViewport?.addEventListener("scroll", apply);
    return () => {
      window.removeEventListener("resize", apply);
      window.visualViewport?.removeEventListener("resize", apply);
      window.visualViewport?.removeEventListener("scroll", apply);
    };
  }, []);

  return null;
}
