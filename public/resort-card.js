// Skidortens kort: innehållet i rutan som öppnas på kartan. Brett på dator, staplat på mobil (se @container i style.css).

// Berget ritas efter ortens fallhöjd: ju mer fallhöjd, desto högre topp. Kabinen åker från dalen till toppen.
function mountainScene(r) {
  const base = 196, peakX = 420;
  const peak = Math.round(base - 62 - 88 * Math.min(r.drop / 2300, 1));
  const cap = (base - peak) * 0.32;
  const slope = 190 / (base - peak); // sidled per höjdenhet
  const left = peakX - cap * slope, right = peakX + cap * slope * 0.75, capY = peak + cap;
  const from = [226, base - 22], to = [peakX - 16, peak - 8];
  const place = ([x, y]) => `translate(${x}px, ${y}px)`;
  const box = el('div', '', { className: 'scene' });
  box.innerHTML = `<svg viewBox="0 0 600 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="card-sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="sky-a"/><stop offset=".6" class="sky-b"/><stop offset="1" class="sky-c"/></linearGradient>
      <linearGradient id="card-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="rock-a"/><stop offset="1" class="rock-b"/></linearGradient>
    </defs>
    <path fill="url(#card-sky)" d="M0 0h600v220H0z"/>
    <g class="stars"><circle cx="350" cy="24" r="1.5"/><circle cx="310" cy="58" r="1"/><circle cx="505" cy="38" r="1.3"/><circle cx="470" cy="18" r="1"/><circle cx="560" cy="86" r="1.2"/><circle cx="285" cy="20" r="1.2"/><circle cx="24" cy="120" r="1.2"/><circle cx="540" cy="22" r="1"/></g>
    <path class="far" d="M-20 210 70 138l52 42 60-34 90 64ZM470 210l92-88 70 88Z"/>
    <path fill="url(#card-rock)" d="M${peakX - 190} ${base + 6} ${peakX} ${peak} ${peakX + 146} ${base + 6}Z"/>
    <path class="white" d="M${peakX} ${peak} ${left} ${capY}l${cap * slope * 0.34}-5 ${cap * slope * 0.3} 13 ${cap * slope * 0.32}-14 ${cap * slope * 0.3} 15 ${cap * slope * 0.25}-11L${right} ${capY}Z"/>
    <path class="cable" d="M${from}L${to}"/>
    <path class="white" d="M0 204q130-26 300-8 170 14 300-10v40H0Z"/>
    <g class="tree"><path d="M168 158l-15 26h5l-10 18h40l-10-18h5ZM36 176l-11 19h4l-7 13h28l-7-13h4ZM196 172l-10 18h4l-7 12h26l-7-12h4Z"/></g>
    <path class="station" d="M206 ${base - 22}h38v24h-38z"/><path class="white" d="M200 ${base - 20}l6-9h38l6 9z"/>
    <g class="ride" style="transform:${place(to)}">
      <path class="cable" d="M0 0v7"/><rect class="car ${color(r)}" x="-12" y="7" width="24" height="19" rx="6"/><path class="pane" d="M-8 11h4.5v7H-8zM-2.2 11h4.5v7h-4.5zM3.6 11H8v7H3.6z"/>
    </g>
  </svg>`;
  // Körs från skriptet: Safari fryser CSS-animationer som startar i en ruta med container-type.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    box.querySelector('.ride').animate([{ transform: place(from) }, { transform: place(to) }],
      { duration: 8000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  }
  const at = (cls, text, x, y) => {
    const tag = el('span', text, { className: `alt ${cls}` });
    tag.style.left = `${x / 6}%`;
    tag.style.top = `${y / 2.2}%`;
    box.append(tag);
  };
  at('peak', `${nr(r.top)} m`, peakX, peak - 6);
  at('valley', `${nr(r.bottom)} m`, 225, base + 12);
  at('drop', `${nr(r.drop)} m fallhöjd`, peakX - 8, (peak + base) / 2 + 22);
  return box;
}

const tile = (label, value, cls = '', note = '') => {
  const t = el('div', '', { className: cls });
  t.append(el('dt', label), el('dd', value));
  if (note) t.append(el('dd', note, { className: 'tile-note' }));
  return t;
};

function snowPanel([bottom, top]) {
  const cm = v => v == null ? '–' : `${nr(Math.round(v))} cm`;
  const depth = p => p.current.snow_depth == null ? '–' : cm(p.current.snow_depth * 100);
  const { time, snowfall_sum: fall } = top.daily;
  const sum = list => list.every(v => v == null) ? null : list.reduce((a, b) => a + (b ?? 0), 0);
  const next = fall.slice(PAST_DAYS);

  const facts = el('dl', '', { className: 'depths' });
  facts.append(tile('Snödjup topp', depth(top)), tile('Snödjup dal', depth(bottom)), tile('Nysnö förra 7 dygnen', cm(sum(fall.slice(0, PAST_DAYS)))));

  // Stapelgraf med fast lägsta skala (10 cm), så att en centimeter inte ser ut som ett snökaos.
  const chart = el('div', '', { className: 'forecast' });
  const head = el('p', 'Nysnö på toppen, cm per dag');
  head.append(el('b', `${cm(sum(next))} på 7 dygn`));
  const bars = el('ol', '', { className: 'days' });
  const max = Math.max(10, ...next.map(v => v ?? 0));
  next.forEach((v, i) => {
    const date = new Date(`${time[PAST_DAYS + i]}T12:00`);
    const li = el('li', '');
    const bar = el('i', '');
    bar.style.height = `${Math.round((v ?? 0) / max * 54)}px`;
    li.append(el('b', v == null ? '–' : nr(Math.round(v))), bar, el('span', i === 0 ? 'idag' : date.toLocaleDateString('sv-SE', { weekday: 'short' })));
    bars.append(li);
  });
  chart.append(head, bars);

  const source = el('p', 'Beräknat av vädermodell, inte uppmätt. ', { className: 'source' });
  source.append(el('a', 'Väderdata: Open-Meteo.com', { href: 'https://open-meteo.com/', target: '_blank', rel: 'noopener' }));
  return [facts, chart, source];
}

function popup(r, airport, { car, train }, marker) {
  const card = el('article', '', { className: 'resort' });

  const hero = el('header', '', { className: 'hero' });
  const title = el('div', '', { className: 'title' });
  title.append(el('h2', r.name.replace(/\//g, '/\u200B'), { className: r.name.length > 45 ? 'long' : '' }), el('p', r.countries.map(c => COUNTRIES[c] || c).join(' och ')));
  if (currentSnow(r) > 0) title.append(el('span', '❄\uFE0E Snöar just nu', { className: 'now' }));
  hero.append(mountainScene(r), title);

  const facts = el('dl', '', { className: 'facts' });
  if (airport) facts.append(
    tile(`Bil från ${airport.iata}`, car ? ca(car.min) : 'för långt', mode === 'car' ? 'chosen' : '', car && mil(car.km)),
    tile('Tåg & buss', train ? ca(train.min) : 'hittades inte', mode === 'train' ? 'chosen' : '',
      train ? `${byten(train.changes)}, till ${train.stop}` : hasTrains(airport) ? `inom ${tid(TIME_LIMIT.train.max)}` : 'tidtabell saknas'),
  );
  facts.append(
    tile('Pist', r.pisteKm ? `${nr(r.pisteKm)} km` : 'okänt'),
    tile('Liftar', nr(r.lifts)),
    tile('Fallhöjd', `${nr(r.drop)} m`, 'narrow-only'),
    tile('Höjd', `${nr(r.bottom)}–${nr(r.top)} m`, 'narrow-only'),
  );

  const snow = el('section', 'Hämtar snöläget …', { className: 'snow' });
  fetchSnow(r)
    .then(data => snow.replaceChildren(...snowPanel(data)))
    .catch(() => { snow.textContent = 'Snöläget kunde inte hämtas just nu.'; })
    .finally(() => { if (marker.isPopupOpen()) marker.getPopup().update(); });

  const links = el('nav', '', { className: 'links' });
  const link = (text, href) => links.append(el('a', text, { href, target: '_blank', rel: 'noopener' }));
  if (r.web) link('Webbplats', r.web);
  link('Pistkarta', `https://openskimap.org/?obj=${r.id}#12/${r.lat}/${r.lon}`);
  if (car) link('Körväg', `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${airport.lat},${airport.lon};${car.lat},${car.lon}`);
  if (train) link('Tågresa', `https://www.google.com/maps/dir/?api=1&travelmode=transit&origin=${encodeURIComponent(`${airport.name} Airport ${airport.iata}`)}&destination=${train.lat},${train.lon}`);

  card.append(hero, facts, snow, links);
  return card;
}

// Brett kort när kartan har plats, annars ett smalt.
function popupSize() {
  const { x, y } = map.getSize();
  const width = x >= 560 ? Math.min(600, x - 70) : Math.min(300, x - 40);
  return { minWidth: width, maxWidth: width, maxHeight: Math.max(200, y - 60) };
}
