// Headern: orter där det väntas mest snö, en i taget. forecast.json uppdateras två gånger om dagen av ett jobb på GitHub.
(async () => {
  const MAX_AGE = 36 * 3600 * 1000; // har jobbet slutat gå visas hellre ingenting än en gammal prognos
  const ticker = $('ticker');
  let rows, updated;
  try {
    const res = await fetch('forecast.json');
    const forecast = await res.json();
    updated = new Date(forecast.updated);
    if (!(Date.now() - updated < MAX_AGE)) return;
    rows = forecast.resorts.map(({ id, cm }) => ({ cm, r: DATA.resorts.find(r => r.id.startsWith(id)) })).filter(row => row.r);
  } catch { return; }
  if (!rows.length) return;

  let n = 0;
  const show = () => {
    const { r, cm } = rows[n];
    const when = updated.toLocaleString(t('locale'), { weekday: 'long', hour: '2-digit', minute: '2-digit' });
    const line = el('span', '', { className: 'line' });
    line.append(el('span', '❄\uFE0E', { className: 'flake' }), el('span', r.name, { className: 'place' }), el('b', `${cm} cm`), el('span', t('expected'), { className: 'when' }));
    ticker.replaceChildren(line);
    ticker.title = t('tickerTitle', r.name, when);
  };
  show();
  document.addEventListener('translate', show);
  ticker.hidden = false;
  ticker.onclick = () => showResort(rows[n].r);
  setInterval(() => {
    if (document.hidden || ticker.matches(':hover, :focus-visible')) return; // stannar medan man läser
    n = (n + 1) % rows.length;
    show();
  }, 4500);
})();
