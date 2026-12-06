// Počas testu nenecháme displej zhasnúť (ak to prehliadač podporuje).
let lock: WakeLockSentinel | null = null;
let want = false;
async function acquire() {
  try {
    if (want && 'wakeLock' in navigator && !lock) {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => (lock = null));
    }
  } catch { /* nepodporované alebo zamietnuté */ }
}
const onVis = () => { if (document.visibilityState === 'visible') void acquire(); };
export function keepAwake(on: boolean) {
  want = on;
  if (on) { document.addEventListener('visibilitychange', onVis); void acquire(); }
  else { document.removeEventListener('visibilitychange', onVis); void lock?.release(); lock = null; }
}
