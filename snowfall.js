// Snöfall över skärmen när det snöar just nu på någon av de visade skidorterna.

// --- Väder: aktuellt snöfall (cm) på toppen, från Open-Meteo ---
const SNOW_MAX_AGE = 30 * 60 * 1000;
const SNOW_CODES = [71, 73, 75, 77, 85, 86]; // WMO-koder för snö, kornsnö och snöbyar
const snowNow = (() => { // skidort-id -> [hämtad (ms), cm]; sparas så att omladdning inte ger nya anrop
  try { return new Map(JSON.parse(localStorage.getItem('snowNow')) || []); } catch { return new Map(); }
})();

// Testläge: ?testsno i adressen låtsas att det snöar på var sjunde ort. ?testsno=0.2 ger glesare snö (0-1).
const testSnow = new URLSearchParams(location.search).get('testsno');
const TEST_SNOW = testSnow === null ? null : Number(testSnow) || 0.7;

function currentSnow(r) {
  if (TEST_SNOW !== null) return parseInt(r.id.slice(0, 6), 16) % 7 === 0 ? TEST_SNOW : 0;
  const hit = snowNow.get(r.id);
  return hit && Date.now() - hit[0] < SNOW_MAX_AGE ? hit[1] : undefined;
}

async function loadCurrentSnow(resorts) {
  const missing = resorts.filter(r => currentSnow(r) === undefined);
  for (let i = 0; i < missing.length; i += 100) {
    const part = missing.slice(i, i + 100);
    const query = new URLSearchParams({
      latitude: part.map(r => r.lat), longitude: part.map(r => r.lon), elevation: part.map(r => r.top),
      current: 'snowfall,weather_code',
    });
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`Open-Meteo svarade ${res.status}`);
    [await res.json()].flat().forEach(({ current }, n) => {
      const cm = SNOW_CODES.includes(current.weather_code) ? Math.max(current.snowfall, 0.05) : current.snowfall || 0;
      snowNow.set(part[n].id, [Date.now(), cm]);
    });
  }
  if (missing.length) try { localStorage.setItem('snowNow', JSON.stringify([...snowNow])); } catch { /* går bra utan */ }
}

// --- Flingor: setSnowfall(0) = uppehåll, 1 = tätt ---
const setSnowfall = (() => {
  const canvas = Object.assign(document.createElement('canvas'), { id: 'snowfall' });
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let flakes = [], target = 0, fade = 0, frame = 0, last = 0;

  // Förritade flingor: mjuk prick (långt bort) och iskristall (nära). Blåtonade i ljust läge så att de syns.
  const sprite = paint => {
    const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
    const g = c.getContext('2d');
    g.translate(32, 32);
    paint(g);
    return c;
  };
  const sprites = Object.fromEntries([['light', '110,163,214'], ['dark', '255,255,255']].map(([theme, rgb]) => [theme, {
    dot: sprite(g => {
      const soft = g.createRadialGradient(0, 0, 0, 0, 0, 30);
      soft.addColorStop(0, `rgba(${rgb},1)`);
      soft.addColorStop(0.45, `rgba(${rgb},.85)`);
      soft.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = soft;
      g.fillRect(-32, -32, 64, 64);
    }),
    crystal: sprite(g => {
      g.strokeStyle = `rgb(${rgb})`;
      g.lineWidth = 5;
      g.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        g.rotate(Math.PI / 3);
        g.stroke(new Path2D('M0 0V-27M0-15l-8-8M0-15l8-8'));
      }
    }),
  }]));

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  const flake = () => {
    const depth = Math.random(); // små och långsamma långt bort, stora och snabba nära
    return { x: Math.random() * innerWidth, y: Math.random() * innerHeight, kind: depth > 0.6 ? 'crystal' : 'dot', size: depth > 0.6 ? 7 + depth * 9 : 5 + depth * 7,
      spin: (Math.random() - 0.5) * 1.2, speed: 28 + depth * 52,
      sway: 8 + Math.random() * 18, phase: Math.random() * 6.3, alpha: 0.55 + depth * 0.4 };
  };

  function draw(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const look = sprites[document.documentElement.dataset.theme] || sprites.light;
    fade = target ? Math.min(1, fade + dt / 2) : Math.max(0, fade - dt / 0.8); // tonar in på 2 s, ut på 0,8 s
    for (const f of flakes) {
      f.y += f.speed * dt;
      f.phase += dt;
      if (f.y > innerHeight + 16) Object.assign(f, flake(), { y: -16 });
      ctx.globalAlpha = f.alpha * fade;
      ctx.save();
      ctx.translate(f.x + Math.sin(f.phase) * f.sway, f.y);
      ctx.rotate(f.phase * f.spin);
      ctx.drawImage(look[f.kind], -f.size / 2, -f.size / 2, f.size, f.size);
      ctx.restore();
    }
    if (target || fade) frame = requestAnimationFrame(draw);
    else { frame = 0; flakes = []; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  addEventListener('resize', resize);
  resize();
  return amount => {
    target = calm.matches || amount <= 0 ? 0 : Math.round((40 + 140 * Math.min(amount, 1)) * Math.min(1, innerWidth / 1200 + 0.25));
    if (target) flakes.length = Math.min(flakes.length, target);
    while (flakes.length < target) flakes.push(flake());
    if (target && !frame) { last = performance.now(); frame = requestAnimationFrame(draw); }
  };
})();
