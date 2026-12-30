// Headern: orter där det väntas mest snö, en i taget.
(async () => {
  const ticker = $('ticker');
  await forecastReady;
  if (!forecast) return;
  const updated = new Date(forecast.updated);
  const rows = forecast.resorts.map(({ id, cm }) => ({ cm, r: DATA.resorts.find(r => r.id.startsWith(id)) })).filter(row => row.r);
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
