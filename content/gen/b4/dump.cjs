// kompaktný výpis na kontrolu: dávky v argumentoch
for (const b of process.argv.slice(2)) {
  const d = require(`../../raw/${b}.json`);
  console.log('#' + b);
  for (const q of d.questions) console.log(`${+q.id.slice(-3)}.${q.diff} ${q.q} [${q.opts[q.a]}] / ${q.opts.filter((_, i) => i !== q.a).join(' | ')}`);
}
