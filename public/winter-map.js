// Vinterkarta i samma stil som header.svg: platta pastellfält, blå berg med vita toppar, granar.
// Kartdata: OpenFreeMap (OpenStreetMap). Höjder: Tilezen/Mapzen.
const mapAttribution = () => `${t('heights')}: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Tilezen/Mapzen</a>`;

const MAP_IMAGES = {
  'peak-light': [44, 34, '<path fill="#6f9bcb" d="M2 32 20 4q2-3 4 0l18 28q0 1-2 1H4q-2 0-2-1Z"/><path fill="#8fb4db" d="M22 2q1 0 2 2l18 28q0 1-2 1H26Z"/><path fill="#fff" d="M20 4q2-3 4 0l7 11-4-1-4 4-4-4-6 1Z"/>'],
  'trees-light': [96, 96, [[20, 34, 1], [34, 40, .75], [70, 78, 1], [84, 84, .7], [66, 24, .7]].map(([x, y, s]) =>
    `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#6fb8ab" d="M0-20-7-8h2.5L-10 1h20L4.5-8H7Z"/><path fill="#fff" d="M0-20-4-13q2 2 4 0 2 2 4 0Z"/></g>`).join('')],
};

// Nattversioner: samma teckningar i dämpade färger.
const NIGHT = { '#6f9bcb': '#4b6c9e', '#8fb4db': '#6485b6', '#fff': '#dbe6f8', '#6fb8ab': '#2f7472' };
for (const id of ['peak', 'trees']) {
  const [w, h, body] = MAP_IMAGES[`${id}-light`];
  MAP_IMAGES[`${id}-dark`] = [w, h, body.replace(/#[0-9a-f]+/g, c => NIGHT[c] || c)];
}

const MAP_COLORS = {
  light: {
    relief: ['#f1f8fb', '#e1eef8', '#cfe2f3', '#b7d1ec', '#9dbfe3', '#ffffff'], water: '#8fd0f0', town: '#f9d3e2', townOpacity: 0.75,
    road: '#ffffff', motorway: ['#b4c8de', '#8aa6c6'], border: '#e58fb4', halo: 'rgba(255,255,255,.9)',
    peak: '#45658c', village: '#56708f', smallTown: '#3f5878', city: '#213d63', country: '#c0668f',
  },
  // Natt: mörka dalar, månljusa toppar och varmt lysande orter och motorvägar.
  dark: {
    relief: ['#16243f', '#1c2d4e', '#243960', '#2f4874', '#3c588a', '#8ba3cb'], water: '#2a6c9c', town: '#f3c469', townOpacity: 0.4,
    road: '#46608c', motorway: ['#6b6150', '#d0a253'], border: '#d583aa', halo: 'rgba(18,30,56,.9)',
    peak: '#c3d3ee', village: '#b4c6e4', smallTown: '#cbd9f0', city: '#f0f5ff', country: '#eda3c4',
  },
};

const winterStyle = theme => {
  const c = MAP_COLORS[theme];
  const zoom = (...stops) => ['interpolate', ['linear'], ['zoom'], ...stops];
  const name = ['coalesce', ['get', `name:${lang}`], ['get', 'name:latin'], ['get', 'name']];
  const vector = (id, type, layer, filter, paint, extra = {}) =>
    ({ id, type, source: 'osm', 'source-layer': layer, ...(filter && { filter }), paint, ...extra });
  const road = (id, classes, color, width, minzoom) => vector(id, 'line', 'transportation',
    ['in', ['get', 'class'], ['literal', classes]], { 'line-color': color, 'line-width': width },
    { minzoom, layout: { 'line-cap': 'round', 'line-join': 'round' } });
  const label = (id, layer, filter, size, color, extra = {}) => vector(id, 'symbol', layer, filter,
    { 'text-color': color, 'text-halo-color': c.halo, 'text-halo-width': 1.8 },
    { ...extra, layout: { 'text-field': name, 'text-font': ['Nunito Bold'], 'text-size': size, 'text-max-width': 8, ...extra.layout } });
  // Tydliga höjdsteg i stället för mjuk övertoning ger det platta, tecknade uttrycket.
  const colors = c.relief;
  const relief = (id, source, limits, extra) => ({ id, type: 'color-relief', source, ...extra, paint: { 'color-relief-color':
    ['interpolate', ['linear'], ['elevation'], -500, colors[0], ...limits.flatMap((m, i) => [m - 20, colors[i], m + 20, colors[i + 1]])] } });
  const dem = maxzoom => ({ type: 'raster-dem', encoding: 'terrarium', tileSize: 256, maxzoom, tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'] });

  return {
    version: 8,
    sources: {
      osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      // Låg maxzoom = rundade, förenklade bergsformer. Extra grovt i översikten.
      demFar: dem(5),
      dem: dem(8),
    },
    layers: [
      { id: 'snow', type: 'background', paint: { 'background-color': c.relief[0] } },
      relief('mountains-far', 'demFar', [600, 1050, 1500, 1900, 2350], { maxzoom: 8 }),
      relief('mountains', 'dem', [700, 1200, 1700, 2200, 2700], { minzoom: 8 }),
      vector('trees', 'fill', 'landcover', ['==', ['get', 'class'], 'wood'], { 'fill-pattern': `trees-${theme}`, 'fill-opacity': zoom(8.5, 0, 9.5, 0.8) }, { minzoom: 8.5 }),
      vector('town', 'fill', 'landuse', ['==', ['get', 'class'], 'residential'], { 'fill-color': c.town, 'fill-opacity': c.townOpacity }, { minzoom: 8 }),
      vector('water', 'fill', 'water', null, { 'fill-color': c.water }),
      vector('river', 'line', 'waterway', ['==', ['get', 'class'], 'river'], { 'line-color': c.water, 'line-width': zoom(8, 0.8, 13, 3) }, { minzoom: 8 }),
      road('road-small', ['minor', 'service'], c.road, zoom(12, 0.8, 16, 6), 12),
      road('road-mid', ['secondary', 'tertiary'], c.road, zoom(10, 0.8, 14, 4), 10),
      road('road-main', ['primary', 'trunk'], c.road, zoom(8, 1, 14, 5), 8),
      road('road-motorway-edge', ['motorway'], c.road, zoom(6, 2, 14, 9), 5),
      road('road-motorway', ['motorway'], zoom(6, c.motorway[0], 10, c.motorway[1]), zoom(6, 0.9, 14, 5), 5),
      vector('border', 'line', 'boundary', ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
        { 'line-color': c.border, 'line-width': zoom(4, 1.2, 10, 2.6), 'line-dasharray': [0.1, 2.2] }, { layout: { 'line-cap': 'round' } }),
      vector('peaks', 'symbol', 'mountain_peak', ['>', ['coalesce', ['get', 'ele'], 0], 1500], { 'icon-opacity': 0.95, 'text-color': c.peak, 'text-halo-color': c.halo, 'text-halo-width': 1.6 },
        { layout: { 'icon-image': `peak-${theme}`, 'icon-size': zoom(6, 0.55, 9, 0.8, 12, 1.1), 'icon-anchor': 'bottom', 'icon-padding': 22, 'symbol-sort-key': ['-', 0, ['coalesce', ['get', 'ele'], 0]],
          'text-field': ['step', ['zoom'], '', 10, name], 'text-font': ['Nunito Bold'], 'text-size': 11, 'text-anchor': 'top', 'text-offset': [0, 0.2], 'text-optional': true } }),
      label('villages', 'place', ['==', ['get', 'class'], 'village'], 12, c.village, { minzoom: 10 }),
      label('towns', 'place', ['==', ['get', 'class'], 'town'], zoom(7, 11.5, 12, 15), c.smallTown, { minzoom: 8 }),
      label('cities', 'place', ['==', ['get', 'class'], 'city'], zoom(5, 13, 11, 19), c.city),
      label('countries', 'place', ['==', ['get', 'class'], 'country'], 15, c.country, { maxzoom: 8 }),
    ],
  };
};

// Lägger vinterkartan på en Leaflet-karta. Typsnittet laddas först, eftersom kartan ritar text med det.
// Returnerar en funktion som ritar om kartan i 'light' eller 'dark', på det språk som är valt.
async function addWinterMap(map, getTheme) {
  await document.fonts.load("700 16px 'Nunito Bold'", 'aäšž').catch(() => {});
  const images = await Promise.all(Object.entries(MAP_IMAGES).map(async ([id, [w, h, body]]) => {
    const img = new Image(w * 2, h * 2);
    img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
    await img.decode();
    return [id, img];
  }));
  const layer = L.maplibreGL({ style: winterStyle(getTheme()) }).addTo(map);
  const gl = layer.getMaplibreMap();
  const add = () => { for (const [id, img] of images) if (!gl.hasImage(id)) gl.addImage(id, img, { pixelRatio: 2 }); };
  gl.on('styleimagemissing', add);
  let attribution = mapAttribution();
  map.attributionControl.addAttribution(attribution);
  return theme => {
    gl.setStyle(winterStyle(theme));
    map.attributionControl.removeAttribution(attribution);
    map.attributionControl.addAttribution(attribution = mapAttribution());
  };
}
