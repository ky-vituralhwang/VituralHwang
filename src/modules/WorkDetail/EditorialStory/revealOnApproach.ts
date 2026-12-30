/**
 * Reveal a gallery once, when its summary reaches the same 75% viewport
 * threshold as the About qualifications. Keep native details/summary controls.
 */
export function observeRevealOnApproach(details: HTMLDetailsElement): () => void {
  const summary = details.querySelector("summary");
  if (!summary || details.open) return () => {};

  let stopped = false;

  function stop() {
    if (stopped) return;
    stopped = true;
    window.removeEventListener("scroll", reveal);
    window.removeEventListener("resize", reveal);
    summary?.removeEventListener("click", stop);
  }

  function reveal() {
    if (stopped) return;
    if (details.open) {
      stop();
      return;
    }
    const rect = summary!.getBoundingClientRect();
    // Do not insert content above the viewport after restoring a scroll position.
    if (rect.bottom > 0 && rect.top <= window.innerHeight * 0.75) {
      stop();
      details.open = true;
    }
  }

  // Clicking or keyboard-activating the native summary always takes precedence.
  summary.addEventListener("click", stop);
  window.addEventListener("scroll", reveal, { passive: true });
  window.addEventListener("resize", reveal);
  reveal();

  return stop;
}
