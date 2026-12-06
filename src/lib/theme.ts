export type Theme = 'auto' | 'light' | 'dark';
const KEY = 'pm_theme';
export const getTheme = (): Theme => (localStorage.getItem(KEY) as Theme) || 'auto';
export function applyTheme(t: Theme = getTheme()) {
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0b1730' : '#1e3a5f');
}
export function setTheme(t: Theme) {
  localStorage.setItem(KEY, t);
  applyTheme(t);
}
export const nextTheme = (t: Theme): Theme => (t === 'auto' ? 'dark' : t === 'dark' ? 'light' : 'auto');
export const themeLabel = (t: Theme) => (t === 'auto' ? '🌓 Auto' : t === 'dark' ? '🌙 Tmavý' : '☀️ Svetlý');
