// Návod na inštaláciu (pridanie na plochu) – zobrazí sa pri otvorení, kým ho používateľ neskryje.
const KEY = 'pm_install_hidden';

export const install = $state({
  open: localStorage.getItem(KEY) !== '1',
  deferred: null as null | { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
});

export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

export const detectPlatform = (): 'ios' | 'android' => {
  const ua = navigator.userAgent;
  const iPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  return /iPhone|iPad|iPod/.test(ua) || iPadOS ? 'ios' : 'android';
};

export function hideInstall() {
  install.open = false;
  localStorage.setItem(KEY, '1');
}
export function showInstall() {
  install.open = true;
  localStorage.removeItem(KEY);
}

addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  install.deferred = e as never;
});
addEventListener('appinstalled', () => {
  install.deferred = null;
  hideInstall();
});
