export type Theme = 'auto' | 'light' | 'dark' | 'soft';
const KEY = 'pm_theme';
export const getTheme = (): Theme => (localStorage.getItem(KEY) as Theme) || 'dark';
export function applyTheme(t: Theme = getTheme()) {
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'soft' ? '#e6e5e2' : dark ? '#050814' : '#eef2fb');
}
export function setTheme(t: Theme) {
  localStorage.setItem(KEY, t);
  applyTheme(t);
}
export const nextTheme = (t: Theme): Theme => (t === 'auto' ? 'dark' : t === 'dark' ? 'light' : t === 'light' ? 'soft' : 'auto');
export const themeLabel = (t: Theme) => (t === 'auto' ? '🌓 Auto' : t === 'dark' ? '🌙 Tmavý' : t === 'light' ? '☀️ Svetlý' : '⚪ Reliéf');
