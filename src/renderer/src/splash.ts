/** The splash stays at least this long, so it reads as a little hello rather than a flicker. */
const MIN_SHOW_MS = 1100

/** Fades the loading splash (from index.html) away once Firefly is ready, then removes it. */
export function hideSplash(): void {
  const splash = document.getElementById('splash')
  if (!splash) return
  const wait = Math.max(0, MIN_SHOW_MS - performance.now())
  window.setTimeout(() => {
    splash.classList.add('splash--out')
    window.setTimeout(() => splash.remove(), 600)
  }, wait)
}
