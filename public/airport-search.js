// Sökbart flygplatsval: skriv stad, land eller flygplatskod. Tangentbord: pilar, Enter, Esc.
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').replace(/ß/g, 'ss').replace(/ø/g, 'o');

// Andra namn som folk kan söka på.
const AIRPORT_ALIASES = {
  BGY: 'Orio al Serio Bergamo', BLQ: 'Bologna', BRQ: 'Brünn', BSL: 'Basel Mulhouse', BTS: 'Wien', BZO: 'Bozen', FDH: 'Bodensjön', FKB: 'Baden-Baden',
  FMM: 'München West Allgäu', GOA: 'Genova Genoa', GVA: 'Geneva Genf', JCL: 'Budweis', KLU: 'Celovec Wörthersee', LIN: 'Milan', MUC: 'Munich', MXP: 'Milan',
  NCE: 'Nizza', NUE: 'Nuremberg', SOB: 'Balaton', SZG: 'Salzburg', TRN: 'Torino Caselle', TSF: 'Venedig Venice Venezia', VCE: 'Venice Venezia',
  VBS: 'Brescia', VIE: 'Vienna', VRN: 'Verona', ZRH: 'Zurich Kloten',
};

// Returnerar { value } med vald flygplatskod, eller null när valet är rensat. onPick anropas när valet ändras.
function airportSearch(input, clear, list, airports, first, onPick) {
  // Sökningen förstår namnen på alla språk, oavsett vilket som visas.
  const languages = Object.keys(TEXT);
  let items;
  const build = () => {
    items = airports.map(a => {
      const label = airportName(a);
      const names = languages.flatMap(l => [airportName(a, l), countryName(a.country, l)]).join(' ');
      return { a, label, country: countryName(a.country), names: languages.map(l => plain(airportName(a, l))), alias: plain(AIRPORT_ALIASES[a.iata] || ''), words: plain(`${a.name} ${AIRPORT_ALIASES[a.iata] || ''} ${names} ${a.iata}`) };
    }).sort((x, y) => x.label.localeCompare(y.label, lang));
  };
  build();
  const state = { value: first };
  let options = [], active = -1;
  const label = iata => { if (!iata) return ''; const a = airports.find(x => x.iata === iata); return `${airportName(a)} (${a.iata})`; };

  function matches(text) {
    const parts = plain(text).split(/[\s()]+/).filter(Boolean);
    if (!parts.length) return items;
    // Bäst först: exakt kod, namnet börjar så, smeknamnet börjar så, något annat ord börjar så.
    const rank = i => i.a.iata.toLowerCase() === parts[0] ? 0 : i.names.some(n => n.startsWith(parts[0])) ? 1 : i.alias.startsWith(parts[0]) ? 2 : 3;
    const starts = (i, p) => ` ${i.words}`.split(/(?=[\s\-–(])/).some(w => w.replace(/^[\s\-–(]+/, '').startsWith(p));
    const found = items.filter(i => parts.every(p => starts(i, p)));
    // Ingen ordbörjan stämmer: leta mitt i orden.
    return (found.length ? found : items.filter(i => parts.every(p => i.words.includes(p)))).sort((x, y) => rank(x) - rank(y));
  }

  function highlight(n) {
    active = n;
    [...list.children].forEach((li, i) => li.setAttribute('aria-selected', i === n));
    const li = options.length && list.children[n];
    if (li) { input.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
  }

  function open(text) {
    options = matches(text);
    list.replaceChildren(...options.map(({ a, label, country }, i) => {
      const li = el('li', '', { id: `airport-${a.iata}` });
      li.setAttribute('role', 'option');
      const name = el('span', label);
      name.append(el('small', country));
      li.append(name, el('b', a.iata));
      li.onpointerdown = e => e.preventDefault(); // behåll fokus i fältet
      li.onclick = () => pick(i);
      return li;
    }));
    if (!options.length) list.append(el('li', t('noAirport'), { className: 'empty' }));
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    highlight(text ? (options.length ? 0 : -1) : options.findIndex(o => o.a.iata === state.value));
  }

  function close() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    input.value = label(state.value); // ofullständig text ersätts med det som är valt
  }

  function pick(i) {
    const changed = options[i].a.iata !== state.value;
    state.value = options[i].a.iata;
    close();
    input.select();
    if (changed) onPick();
  }

  input.onfocus = () => { input.select(); open(''); };
  input.onclick = () => { if (list.hidden) { input.select(); open(''); } };
  input.oninput = () => open(input.value);
  input.onblur = () => {
    const emptied = !input.value.trim() && state.value;
    if (emptied) state.value = null; // den som suddar texten och går vidare har också rensat
    close();
    if (emptied) onPick();
  };
  clear.onpointerdown = e => e.preventDefault();
  clear.onclick = () => {
    const had = state.value;
    state.value = null;
    input.value = '';
    input.focus();
    open('');
    if (had) onPick();
  };
  input.onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (list.hidden) open('');
      else if (options.length) highlight((active + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (list.hidden) open(''); else if (active >= 0) pick(active);
    } else if (e.key === 'Escape' && !list.hidden) { close(); input.select(); }
  };
  document.addEventListener('translate', () => { build(); close(); });
  close();
  return state;
}
