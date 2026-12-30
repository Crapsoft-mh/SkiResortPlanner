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
  let touch = false;    // senaste trycket kom från ett finger
  let pressing = false; // senaste trycket var i listan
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
    if (li) {
      input.setAttribute('aria-activedescendant', li.id); 
      // Bara listan rullar, inte sidan.
      list.scrollTop = Math.min(li.offsetTop, Math.max(list.scrollTop, li.offsetTop + li.offsetHeight - list.clientHeight));
    } else input.removeAttribute('aria-activedescendant');
  }

  function open(text) {
    options = matches(text);
    list.replaceChildren(...options.map(({ a, label, country }, i) => {
      const li = el('li', '', { id: `airport-${a.iata}` });
      li.setAttribute('role', 'option');
      const name = el('span', label);
      name.append(el('small', country));
      li.append(name, el('b', a.iata));
      li.onmousedown = e => e.preventDefault(); // behåll fokus i fältet
      li.onclick = () => pick(i);
      return li;
    }));
    if (!options.length) list.append(el('li', t('noAirport'), { className: 'empty' }));
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    fit();
    highlight(text ? (options.length ? 0 : -1) : options.findIndex(o => o.a.iata === state.value));
  }

  // På mobil täcker tangentbordet halva skärmen: låt listan sluta där den synliga ytan slutar.
  function fit() {
    if (list.hidden) return;
    const view = window.visualViewport;
    const room = touch && view ? view.offsetTop + view.height - list.getBoundingClientRect().top - 10 : Infinity;
    list.style.maxHeight = `${Math.max(150, Math.min(340, room))}px`;
  }
  window.visualViewport?.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('scroll', fit);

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
    if (touch) input.blur(); else input.select(); // på mobil: göm tangentbordet
    if (changed) onPick();
  }

  input.onfocus = () => {
    if (touch) input.closest('.field').scrollIntoView({ block: 'start' }); // plats för listan ovanför tangentbordet
    input.select();
    open('');
  };
  input.onclick = () => {
    if (list.hidden) open('');
    // Webbläsaren sätter markören efter trycket, så markera texten först därefter.
    setTimeout(() => { if (input.value === label(state.value)) input.select(); });
  };
  input.oninput = () => {
    // Hamnade texten ändå efter den valda flygplatsen: behåll bara det nyskrivna.
    const before = label(state.value);
    if (before && input.value.length > before.length && input.value.startsWith(before)) input.value = input.value.slice(before.length);
    open(input.value);
  };
  function leave() {
    const emptied = !input.value.trim() && state.value;
    if (emptied) state.value = null; // den som suddar texten och går vidare har också rensat
    close();
    if (emptied) onPick();
  }
  // Med finger tappar fältet fokus redan innan trycket på en flygplats räknas, och när tangentbordet göms.
  // Då ska listan vara kvar; den stängs i stället av ett tryck utanför.
  input.onblur = () => { if (!touch && !pressing) leave(); };
  document.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; pressing = list.contains(e.target); }, true);
  document.addEventListener('pointerup', e => { if (!list.hidden && !input.parentElement.contains(e.target)) leave(); }, true);
  clear.onmousedown = e => e.preventDefault();
  clear.onclick = () => {
    const had = state.value;
    state.value = null;
    input.value = '';
    input.focus();
    open('');
    if (had) onPick();
  };
  input.onkeydown = e => {
    if (e.key === 'Tab') touch = pressing = false;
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
