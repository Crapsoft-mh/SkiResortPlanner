const tid = min => [Math.floor(min / 60) && `${Math.floor(min / 60)} ${t('hours')}`, min % 60 && `${min % 60} min`].filter(Boolean).join(' ') || '0 min';
const ca = min => t('about', tid(Math.max(5, Math.round(min / 5) * 5)));

const map = L.map('map', { zoomControl: false }).setView([46.5, 10.5], 7);
L.control.zoom({ position: 'topright' }).addTo(map); // sökrutan har vänstra hörnet

// Sol = ljust läge, måne = mörkt. Valet sparas i webbläsaren.
const root = document.documentElement;
const mapReady = addWinterMap(map, () => root.dataset.theme);
const showLamp = () => {
  const lit = root.dataset.theme === 'light';
  $('lamp').setAttribute('aria-checked', lit);
  $('lamp').title = t(lit ? 'toDark' : 'toLight');
};
showLamp();
$('lamp').onclick = () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const apply = () => {
    root.dataset.theme = theme;
    showLamp();
  };
  if (document.startViewTransition) document.startViewTransition(apply); else apply();
  try { localStorage.setItem('theme', theme); } catch { /* privat läge: valet gäller bara nu */ }
  mapReady.then(setMapTheme => setMapTheme(theme));
};

const layer = L.layerGroup().addTo(map);
const sizeIcons = () => $('map').classList.toggle('overview', map.getZoom() < 9);
map.on('zoomend', sizeIcons);
sizeIcons();

$('updated').textContent = DATA.updated;

const icon = (className, size, svg) => L.divIcon({ className, html: svg, iconSize: size, iconAnchor: [size[0] / 2, size[1] / 2], popupAnchor: [0, -size[1] / 2 + 2], tooltipAnchor: [size[0] / 2, 0] });
const cabin = cls => icon(`cabin ${cls}`, [28, 32], '<svg viewBox="0 0 28 32"><path class="arm" d="M14 2v8M8 2h12"/><rect class="body" x="2" y="9" width="24" height="21" rx="7"/><path class="glass" d="M6 14h4.5v7H6zM11.8 14h4.5v7h-4.5zM17.6 14H22v7h-4.4z"/></svg>');
const CABINS = { yellow: cabin('yellow'), red: cabin('red') };
const PLANE = icon('plane', [40, 40], '<svg viewBox="0 0 24 24"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>');
const color = r => r.drop >= 1000 ? 'red' : 'yellow';

// Snö från Open-Meteo: ett anrop per skidort och besök, med värden för dal och topp.
const PAST_DAYS = 7;
const snowCache = new Map();

function fetchSnow(r) {
  if (!snowCache.has(r.id)) {
    const query = new URLSearchParams({
      latitude: `${r.lat},${r.lat}`, longitude: `${r.lon},${r.lon}`, elevation: `${r.bottom},${r.top}`,
      current: 'snow_depth', daily: 'snowfall_sum', past_days: PAST_DAYS, forecast_days: 7, timezone: 'auto',
    });
    const request = fetch(`https://api.open-meteo.com/v1/forecast?${query}`, { signal: AbortSignal.timeout(10000) })
      .then(res => { if (!res.ok) throw new Error(`Open-Meteo svarade ${res.status}`); return res.json(); });
    request.catch(() => snowCache.delete(r.id));
    snowCache.set(r.id, request);
  }
  return snowCache.get(r.id);
}

// Snöfallet: lätt snö över skärmen när knappen är på, tätare när det snöar på riktigt på de orter som visas.
let shown = [];        // [{ r, marker, button }]
const LIGHT_SNOW = 0.15;
let snowOn = true;     // valet sparas i webbläsaren
try { snowOn = localStorage.getItem('snow') !== 'off'; } catch { /* privat läge */ }

function showSnow() {
  const snowy = shown.filter(({ r, marker, button }) => {
    const snowing = currentSnow(r) > 0;
    marker.getElement().classList.toggle('snowing', snowing);
    button.classList.toggle('snowing', snowing);
    return snowing;
  });
  $('snowing').hidden = !snowy.length;
  const text = !snowy.length ? '' : snowy.length === 1 ? t('snowingOne', snowy[0].r.name) : t('snowingMany', snowy.length);
  const label = text && TEST_SNOW !== null ? t('testMode') + text : text;
  if ($('snowingText').textContent !== label) $('snowingText').textContent = label;
  $('snowToggle').setAttribute('aria-checked', snowOn);
  $('snowToggle').title = t(snowOn ? 'snowOff' : 'snowOn');
  // 1 cm i timmen på den snöigaste orten räknas som tätt snöfall.
  setSnowfall(!snowOn ? 0 : Math.max(LIGHT_SNOW, ...snowy.map(({ r }) => currentSnow(r))));
}

forecastReady.then(showSnow);
$('snowToggle').onclick = () => {
  snowOn = !snowOn;
  try { localStorage.setItem('snow', snowOn ? 'on' : 'off'); } catch { /* valet gäller bara nu */ }
  showSnow();
};
setInterval(showSnow, 10 * 60 * 1000); // nytt klockslag, nytt snöfall

// Resan från flygplatsen: bil (alltid med sträcka) och tåg/buss (bara där det finns en förbindelse).
function trips(r, airport) {
  const key = r.id.slice(0, 10);
  const car = DRIVE[airport.iata][key], train = TRAIN[airport.iata]?.[key];
  return {
    car: car && { km: car[0], min: car[1], lat: car[2], lon: car[3] },
    train: train && { min: train[0], changes: train[1], stop: train[2], lat: train[3], lon: train[4] },
  };
}

// Från en del flygplatser har Transitous inga resor alls; det säger inget om verkligheten.
const hasTrains = airport => Object.keys(TRAIN[airport.iata] || {}).length > 0;

const TIME_LIMIT = { car: { max: 210, value: 120 }, train: { max: 270, value: 180 } };
let mode = 'car';
function setMode(next) {
  TIME_LIMIT[mode].value = Number($('time').value); // varje färdsätt minns sin restid
  mode = next;
  $('time').max = TIME_LIMIT[mode].max;
  $('time').value = TIME_LIMIT[mode].value;
  $('distanceField').hidden = mode === 'train';
  update(true);
}

// Skidortens kabin på kartan, med kortet som öppnas vid klick.
function resortMarker(r, airport, trip) {
  let content = null; // byggs en gång per öppning; Leaflet anropar funktionen vid varje update()
  const marker = L.marker([r.lat, r.lon], { icon: CABINS[color(r)], alt: r.name, keyboard: false })
    .bindTooltip(r.name).bindPopup(m => content ??= popup(r, airport, trip, m), popupSize()).addTo(layer);
  marker.on('popupclose', () => { content = null; });
  marker.resort = r;
  return marker;
}
function openResort(r, marker) {
  map.setView([r.lat, r.lon], Math.max(map.getZoom(), 10), { animate: false });
  marker.openPopup();
  $('map').scrollIntoView({ block: 'nearest' });
}
// Öppnar en ort även om filtren döljer den; då får den en tillfällig kabin tills kortet stängs.
function showResort(r) {
  const hit = shown.find(s => s.r === r);
  if (hit) return openResort(r, hit.marker);
  const airport = DATA.airports.find(a => a.iata === airportChoice.value);
  const marker = resortMarker(r, airport, airport ? trips(r, airport) : {});
  marker.on('popupclose', () => setTimeout(() => marker.remove()));
  openResort(r, marker);
}

// Så mycket av kartans nederkant som mobilens tangentbord täcker.
function hiddenByKeyboard() {
  const view = window.visualViewport, box = $('map').getBoundingClientRect();
  return view && view.height < innerHeight - 100 ? Math.max(0, Math.min(box.height / 2, box.bottom - view.offsetTop - view.height)) : 0;
}

function update(refit) {
  const airport = DATA.airports.find(a => a.iata === airportChoice.value);
  const maxMil = Number($('distance').value);
  const maxMin = Number($('time').value);
  const minDrop = Number($('drop').value);
  $('distanceOut').textContent = t('limit', maxMil);
  $('timeOut').textContent = tid(maxMin);
  $('dropOut').textContent = `${nr(minDrop)} m`;

  // Det man skriver på kartan söker bland alla skidorter; de som ligger utanför övriga filter (far) kommer sist.
  const { found } = resortFilter;
  const reachable = (r, trip) => r.drop >= minDrop && trip[mode] && trip[mode].min <= maxMin && (mode === 'train' || trip.car.km <= maxMil * 10);
  const hits = DATA.resorts
    .filter(r => found ? found.has(r) : airport)
    .map(r => ({ r, trip: airport ? trips(r, airport) : {} }))
    .map(hit => ({ ...hit, far: Boolean(airport) && !reachable(hit.r, hit.trip) }))
    .filter(({ far }) => found || !far)
    .sort((a, b) => a.far - b.far || (a.trip[mode]?.min ?? 1e4) - (b.trip[mode]?.min ?? 1e4) || b.r.pisteKm - a.r.pisteKm);
  const farCount = hits.filter(h => h.far).length;
  $('resortCount').textContent = nr(hits.length);

  layer.clearLayers();
  if (airport) L.marker([airport.lat, airport.lon], { icon: PLANE, zIndexOffset: 1000, keyboard: false })
    .bindTooltip(`${airportName(airport)} (${airport.iata})`).addTo(layer);

  $('count').textContent = found ? (hits.length ? t('matching', hits.length, farCount) : t('noResort')) : !airport ? t('pickAirport') : t('count', hits.length, mode === 'train')
    + (hits.length ? '' : mode === 'train' && !hasTrains(airport) ? t('noTrips', airportName(airport)) : t('widen', mode === 'car'));
  shown = [];
  $('list').replaceChildren(...hits.map(({ r, trip, far }) => {
    const marker = resortMarker(r, airport, trip);
    marker.getElement().classList.toggle('far', far && farCount < hits.length); // bleka bara när det finns något att jämföra med
    const button = el('button', r.name, { type: 'button', className: far && farCount < hits.length ? `${color(r)} far` : color(r) });
    button.append(el('small', [far && t('outside'), ...(trip[mode] ? [ca(trip[mode].min), mode === 'car' ? t('distance', trip.car.km) : t('changes', trip.train.changes)] : []),
      t('dropOf', nr(r.drop)), r.pisteKm && t('pisteOf', nr(r.pisteKm))].filter(Boolean).join(' · ')));
    button.onclick = () => openResort(r, marker);
    const li = el('li', '');
    li.append(button);
    shown.push({ r, marker, button });
    return li;
  }));
  showSnow();
  const points = [!found && airport, ...hits.map(h => h.r)].filter(Boolean);
  if (refit && points.length) map.fitBounds(L.latLngBounds(points.map(p => [p.lat, p.lon])).pad(0.08), { maxZoom: 11, paddingTopLeft: [0, found ? 70 : 0], paddingBottomRight: [0, found ? hiddenByKeyboard() : 0] });
}

const resortFilter = resortSearch($('resort'), $('resortClear'), DATA.resorts, settled => update(settled), () => {
  if (shown.length === 1) openResort(shown[0].r, shown[0].marker);
});
map.on('popupopen popupclose', e => $('map').classList.toggle('card-open', e.type === 'popupopen')); // rutan krymper undan
const airportChoice = airportSearch($('airport'), $('airportClear'), $('airportList'), DATA.airports, 'INN', () => update(true));
for (const radio of document.querySelectorAll('[name=mode]')) radio.onchange = () => setMode(radio.value);
$('distance').oninput = () => update(false);
$('distance').onchange = () => update(true);
$('time').oninput = () => update(false);
$('time').onchange = () => update(true);
$('drop').oninput = () => update(false);
$('filters').onsubmit = e => e.preventDefault();
// Våffelmenyn: stäng först, annars tar menyknappen tillbaka fokus.
for (const item of $('menu').querySelectorAll('[data-go]')) item.onclick = () => {
  $('menu').hidePopover();
  const target = $(item.dataset.go);
  if (target === $('airport')) target.focus({ preventScroll: true });
  target.scrollIntoView({ block: target === $('airport') ? 'center' : 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
};

// Flaggan i headern byter språk.
for (const item of $('languages').querySelectorAll('[data-lang]')) item.onclick = () => {
  $('languages').hidePopover();
  setLanguage(item.dataset.lang);
};
function translateMap() {
  for (const [name, key] of [['in', 'zoomIn'], ['out', 'zoomOut']]) {
    const button = document.querySelector(`.leaflet-control-zoom-${name}`);
    button.title = t(key);
    button.setAttribute('aria-label', t(key));
  }
}
map.on('popupopen', e => e.popup.getElement().querySelector('.leaflet-popup-close-button')?.setAttribute('aria-label', t('close')));
translateMap();
document.addEventListener('translate', () => {
  const open = layer.getLayers().find(m => m.isPopupOpen())?.resort;
  showLamp();
  translateMap();
  mapReady.then(setMapTheme => setMapTheme(root.dataset.theme));
  update(false);
  if (open) showResort(open); // samma kort igen, på det nya språket
});

// Webbläsaren kan minnas valet efter omladdning.
const chosen = document.querySelector('[name=mode]:checked')?.value || 'car';
if (chosen === mode) update(true); else setMode(chosen);
