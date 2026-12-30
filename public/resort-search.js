// Filterrutan på kartan: medan man skriver visas bara de skidorter som matchar namn, by eller land.
// Returnerar { found }: en Set med skidorter, eller null när rutan är tom. onChange(settled) anropas när
// urvalet ändras, och en gång till med settled = true när man slutat skriva.
function resortSearch(input, clear, resorts, onChange, onEnter) {
  // Skiljetecken räknas inte, och St., Saint och Sankt är samma sak.
  const simple = s => plain(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\b(saint|sankt|sainte|ste)\b/g, 'st');
  const items = resorts.map(r => ({
    r, name: simple(r.name), places: r.places.map(simple),
    joined: simple([r.name, ...r.places].join(' ')).replace(/ /g, ''),
    countries: simple(r.countries.flatMap(c => Object.keys(TEXT).map(l => countryName(c, l))).join(' ')),
  }));

  function matches(text) {
    const query = simple(text);
    if (!text.trim()) return null;
    if (!query) return new Set();
    const parts = query.split(' ');
    const all = words => parts.every(p => ` ${words}`.includes(` ${p}`));
    const pick = test => items.filter(test).map(i => i.r);
    // Namnet, en by eller landet. Annars namn, by och land blandat, och sist mitt i ett ord eller särskrivet.
    let found = pick(i => all(i.name) || i.places.some(all) || query.length > 2 && all(i.countries));
    if (!found.length) found = pick(i => all(`${i.name} ${i.places.join(' ')} ${i.countries}`));
    if (!found.length) found = pick(i => i.joined.includes(query.replace(/ /g, '')));
    return new Set(found);
  }

  const state = { found: matches(input.value) }; // webbläsaren kan minnas texten efter omladdning
  let touch = false, timer;
  function change(now) {
    clearTimeout(timer);
    state.found = matches(input.value);
    onChange(now);
    if (!now) timer = setTimeout(() => onChange(true), 450);
  }
  input.oninput = () => change(!input.value.trim());
  clear.onmousedown = e => e.preventDefault();
  clear.onclick = () => { input.value = ''; change(true); if (!touch) input.focus(); };
  document.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; }, true);
  input.onfocus = () => {
    if (touch) $('map').scrollIntoView({ block: 'start' }); // kartan ska synas ovanför tangentbordet
    input.select();
  };
  input.onkeydown = e => {
    if (e.key === 'Escape' && input.value) { input.value = ''; change(true); }
    if (e.key !== 'Enter') return;
    change(true);
    if (touch) input.blur(); // göm tangentbordet
    onEnter();
  };
  // Kartan under ska inte flyttas eller zoomas av det som händer i rutan.
  const box = input.closest('[role=search]');
  L.DomEvent.disableClickPropagation(box);
  L.DomEvent.disableScrollPropagation(box);
  box.addEventListener('keydown', e => e.stopPropagation());
  return state;
}
