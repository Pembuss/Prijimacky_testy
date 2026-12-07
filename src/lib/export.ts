import type { Attempt, Profile } from './types';
import { CAT_NAMES, CAT_ORDER, KIND_NAMES } from './types';

function save(buf: ArrayBuffer, name: string) {
  const url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Excel s prehľadom žiakov a so všetkými pokusmi (ExcelJS sa načíta až pri exporte). */
export async function exportProgress(users: Profile[], attempts: Attempt[]) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.created = new Date();
  const byId = new Map(users.map((u) => [u.id, u]));

  const s1 = wb.addWorksheet('Prehľad žiakov');
  s1.columns = [
    { header: 'Meno', key: 'u', width: 18 }, { header: 'Zobrazené meno', key: 'd', width: 22 }, { header: 'Pokusov', key: 'n', width: 10 },
    { header: 'Priemer %', key: 'avg', width: 11 }, { header: 'Najlepší %', key: 'best', width: 11 }, { header: 'Posledný pokus', key: 'last', width: 18 },
    { header: 'Čas spolu (h)', key: 'h', width: 13 },
    ...CAT_ORDER.map((c) => ({ header: CAT_NAMES[c] + ' %', key: c, width: 16 }))
  ];
  for (const u of users.filter((x) => x.role === 'user')) {
    const at = attempts.filter((a) => a.user_id === u.id && !a.excluded);
    const pct = at.map((a) => (a.max_score ? (a.score / a.max_score) * 100 : 0));
    const row: Record<string, unknown> = {
      u: u.username, d: u.display_name ?? '', n: at.length,
      h: Math.round(at.reduce((s, a) => s + (a.duration_sec || 0), 0) / 36) / 100,
      avg: pct.length ? Math.round(pct.reduce((s, v) => s + v, 0) / pct.length) : '', best: pct.length ? Math.round(Math.max(...pct)) : '',
      last: at[0] ? new Date(at[0].started_at) : ''
    };
    for (const c of CAT_ORDER) {
      let ok = 0, n = 0;
      at.forEach((a) => { const v = a.cat_scores?.[c]; if (v) { ok += v[0]; n += v[1]; } });
      row[c] = n ? Math.round((ok / n) * 100) : '';
    }
    s1.addRow(row);
  }
  s1.getColumn('last').numFmt = 'dd.mm.yyyy hh:mm';

  const s2 = wb.addWorksheet('Všetky pokusy');
  s2.columns = [
    { header: 'Žiak', key: 'u', width: 18 }, { header: 'Začiatok', key: 's', width: 18 }, { header: 'Druh', key: 'k', width: 22 },
    { header: 'Test (min)', key: 'm', width: 10 }, { header: 'Body', key: 'p', width: 8 }, { header: 'Max', key: 'x', width: 8 },
    { header: '%', key: 'pc', width: 8 }, { header: 'Čas (min:s)', key: 't', width: 12 }, { header: 'Automaticky', key: 'au', width: 12 }, { header: 'Vyradený', key: 'ex', width: 10 },
    ...CAT_ORDER.map((c) => ({ header: CAT_NAMES[c], key: c, width: 14 }))
  ];
  for (const a of attempts) {
    const row: Record<string, unknown> = {
      u: byId.get(a.user_id ?? '')?.username ?? '', s: new Date(a.started_at), k: KIND_NAMES[a.kind ?? 'test'],
      m: a.mode || '', p: a.score, x: a.max_score, pc: a.max_score ? Math.round((a.score / a.max_score) * 100) : 0,
      t: `${Math.floor(a.duration_sec / 60)}:${String(a.duration_sec % 60).padStart(2, '0')}`, au: a.auto_submitted ? 'áno' : '', ex: a.excluded ? 'áno' : ''
    };
    for (const c of CAT_ORDER) { const v = a.cat_scores?.[c]; row[c] = v ? `${v[0]}/${v[1]}` : ''; }
    s2.addRow(row);
  }
  s2.getColumn('s').numFmt = 'dd.mm.yyyy hh:mm';
  for (const ws of [s1, s2]) { ws.getRow(1).font = { bold: true }; ws.views = [{ state: 'frozen', ySplit: 1 }]; }
  save(await wb.xlsx.writeBuffer(), `prijimacky-pokrok-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/** Kalendárový súbor s opakovanými pripomienkami na učenie. */
export function buildIcs(opts: { days: number[]; time: string; minutes: number; until?: string; title: string; alarmMin: number }): string {
  const code = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const [hh, mm] = opts.time.split(':').map(Number);
  const start = new Date(); start.setHours(hh, mm, 0, 0);
  if (start.getTime() < Date.now()) start.setDate(start.getDate() + 1);
  // prvá udalosť musí padnúť na vybraný deň v týždni
  for (let i = 0; i < 7 && !opts.days.includes((start.getDay() + 6) % 7); i++) start.setDate(start.getDate() + 1);
  const end = new Date(start.getTime() + opts.minutes * 60000);
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Prijimacky//SK', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:prijimacky-${Date.now()}@prijimacky`, `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${opts.days.map((d) => code[d]).join(',')}${opts.until ? `;UNTIL=${opts.until.replace(/-/g, '')}T235959` : ''}`,
    `SUMMARY:${opts.title.replace(/[,;\n]/g, ' ')}`, 'DESCRIPTION:Cas na pripravu na prijimacky.',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Čas na učenie', `TRIGGER:-PT${opts.alarmMin}M`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'
  ];
  return lines.join('\r\n');
}
