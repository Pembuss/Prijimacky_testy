// Pomocník pre Supabase Management API. Token sa číta z .secrets/supabase-token.txt (nikdy sa nevypisuje).
import fs from 'node:fs';
const T = fs.readFileSync('.secrets/supabase-token.txt', 'utf8').trim();
export const REF = 'rvzpfucfjrhnlnhscqxh';
export async function api(method, path, body) {
  const r = await fetch('https://api.supabase.com/v1' + path, {
    method, headers: { Authorization: `Bearer ${T}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined
  });
  const txt = await r.text();
  let j; try { j = JSON.parse(txt); } catch { j = txt; }
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${typeof j === 'string' ? j.slice(0, 300) : JSON.stringify(j).slice(0, 300)}`);
  return j;
}
export const query = (sql) => api('POST', `/projects/${REF}/database/query`, { query: sql });
