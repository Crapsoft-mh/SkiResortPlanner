// Språk: all text på sidan. Nytt språk: lägg till ett block i TEXT, en flagga i index.html och en knapp i #languages.
// Körs i <head>. Fast text i index.html märks med data-i18n (text), data-i18n-html, -title, -label eller -placeholder.
const OSM = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';

const TEXT = {
  sv: {
    locale: 'sv-SE',
    menu: 'Meny', language: 'Språk', airport: 'Flygplats', resorts: 'Skidorter',
    snowfall: 'Snöfall', snowOff: 'Stäng av snöfallet', snowOn: 'Låt det snöa',
    lightMode: 'Ljust läge', toDark: 'Byt till mörkt läge', toLight: 'Byt till ljust läge',
    landingAt: 'Jag landar på', searchAirport: 'Sök stad, land eller kod', clearAirport: 'Rensa vald flygplats', airports: 'Flygplatser', noAirport: 'Ingen flygplats matchar',
    searchResort: 'Filtrera på ort eller land', clearSearch: 'Rensa sökningen', noResort: 'Ingen skidort matchar', outside: 'Utanför filtren',
    matching: (n, far) => `${n === 1 ? '1 skidort' : `${nr(n)} skidorter`} matchar${far ? `, ${far === n ? 'men' : 'varav'} ${n === 1 ? 'den ligger' : far === n ? 'alla ligger' : `${nr(far)} ligger`} utanför dina filter` : ''}`,
    travelBy: 'Jag reser vidare med', car: 'Bil', train: 'Tåg & buss',
    maxDistance: 'Max bilväg', maxTime: 'Max restid', minDrop: 'Minsta fallhöjd',
    under1000: 'Under 1 000 m fallhöjd', over1000: '1 000 m eller mer',
    pickAirport: 'Välj en flygplats för att se skidorter',
    count: (n, train) => (n === 1 ? '1 skidort' : `${n ? nr(n) : 'Inga'} skidorter`) + (train ? ' med tåg och buss' : ''),
    noTrips: airport => `. Vi hittar inga resor från ${airport} i tidtabellerna, men det kan ändå gå bussar. Prova bil eller en annan flygplats.`,
    widen: car => `. Öka ${car ? 'bilvägen eller ' : ''}restiden, eller sänk fallhöjden.`,
    snowingOne: name => `Det snöar just nu i ${name}`, snowingMany: n => `Det snöar just nu på ${n} av skidorterna`, testMode: 'Testläge: ',
    distance: km => `${(km / 10).toLocaleString('sv-SE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mil`, limit: mil => `${mil} mil`,
    hours: 'tim', about: time => `ca ${time}`,
    changes: n => n === 0 ? 'utan byte' : n === 1 ? '1 byte' : `${n} byten`,
    dropOf: m => `${m} m fallhöjd`, pisteOf: km => `${km} km pist`,
    and: ' och ', snowingNow: 'Snöar just nu',
    carFrom: iata => `Bil från ${iata}`, tooFar: 'för långt', notFound: 'hittades inte', toStop: (changes, stop) => `${changes}, till ${stop}`, within: time => `inom ${time}`, noTimetable: 'tidtabell saknas',
    piste: 'Pist', unknown: 'okänt', lifts: 'Liftar', drop: 'Fallhöjd', elevation: 'Höjd',
    loadingSnow: 'Hämtar snöläget …', snowFailed: 'Snöläget kunde inte hämtas just nu.',
    depthTop: 'Snödjup topp', depthValley: 'Snödjup dal', lastWeek: 'Nysnö förra 7 dygnen',
    perDay: 'Nysnö på toppen, cm per dag', nextWeek: cm => `${cm} på 7 dygn`, today: 'idag',
    modelled: 'Beräknat av vädermodell, inte uppmätt.', weatherData: 'Väderdata: Open-Meteo.com',
    website: 'Webbplats', pisteMap: 'Pistkarta', route: 'Körväg', trainTrip: 'Tågresa',
    expected: 'väntas på 3 dagar', tickerTitle: (name, when) => `Visa ${name}. Prognos för toppen de närmaste 3 dygnen, uppdaterad ${when}. Väderdata: Open-Meteo.com`,
    zoomIn: 'Zooma in', zoomOut: 'Zooma ut', close: 'Stäng', heights: 'Höjder',
    services: 'Data och API:er', liveData: 'Hämtas när du använder sidan', savedData: 'Beräknat i förväg, hämtat', builtWith: 'Byggt med',
    useSnow: 'Snödjup, snöfall och prognos', useMap: 'Kartan', useHeights: 'Bergen på kartan', useSki: 'Skidorter, pister och liftar', useAirports: 'Flygplatser', useRoads: 'Bilväg och restid', useTransit: 'Resor med tåg och buss', useMapView: 'Visar kartan', useFont: 'Typsnitt',
    contact: 'Kontakt', contactText: 'Frågor, fel eller förslag? Skriv till', privacy: 'Integritet',
    privacyStored: 'Sidan har inga kakor, ingen inloggning och ingen besöksstatistik. Språk, ljust eller mörkt läge och snöfall av eller på sparas bara i din webbläsare.',
    privacyShared: 'När sidan laddas får de tjänster som levererar den din IP-adress, som på alla webbplatser: Cloudflare (sidan), unpkg (programkod och typsnitt), OpenFreeMap (kartan) och Amazon Web Services (höjddata). Öppnar du en skidorts kort hämtas vädret från Open-Meteo.',
    privacyLinks: 'Länkar till skidorter, kartor och reseplanerare leder till andra webbplatser med egna villkor. Länken till tågresan öppnar Google Maps med din valda flygplats och skidort.',
    osmCredit: `Kartan, skidorterna och bilvägarna bygger på data från ${OSM} och dess bidragsgivare.`,
    calculated: 'Bilrestiden är ungefärlig, utan köer och vinterväglag, och räknas till närmaste lift i dalen. Pass som brukar vara vinterstängda undviks. Tåg och buss gäller snabbaste resan en vanlig lördag mitt på dagen, till en hållplats högst 800 m från en lift. Snöprognosen överst gäller toppen på orter med minst 40 km pist och uppdateras två gånger om dagen. Källor, kontakt och integritet finns i menyn uppe till vänster.',
  },
  en: {
    locale: 'en-GB',
    menu: 'Menu', language: 'Language', airport: 'Airport', resorts: 'Resorts',
    snowfall: 'Snowfall', snowOff: 'Turn off the snowfall', snowOn: 'Let it snow',
    lightMode: 'Light mode', toDark: 'Switch to dark mode', toLight: 'Switch to light mode',
    landingAt: 'I’m landing at', searchAirport: 'Search city, country or code', clearAirport: 'Clear selected airport', airports: 'Airports', noAirport: 'No matching airport',
    searchResort: 'Filter by place or country', clearSearch: 'Clear search', noResort: 'No matching ski resort', outside: 'Outside your filters',
    matching: (n, far) => `${n === 1 ? '1 ski resort matches' : `${nr(n)} ski resorts match`}${far ? `, ${n === 1 ? 'but it is' : far === n ? 'but all are' : `${nr(far)} of them`} outside your filters` : ''}`,
    travelBy: 'Then I travel by', car: 'Car', train: 'Train & bus',
    maxDistance: 'Max driving distance', maxTime: 'Max travel time', minDrop: 'Min vertical drop',
    under1000: 'Under 1,000 m vertical drop', over1000: '1,000 m or more',
    pickAirport: 'Choose an airport to see ski resorts',
    count: (n, train) => (n === 1 ? '1 ski resort' : `${n ? nr(n) : 'No'} ski resorts`) + (train ? ' by train and bus' : ''),
    noTrips: airport => `. We can’t find any trips from ${airport} in the timetables, but there may still be buses. Try car or another airport.`,
    widen: car => `. Increase the ${car ? 'driving distance or ' : ''}travel time, or lower the vertical drop.`,
    snowingOne: name => `It’s snowing in ${name} right now`, snowingMany: n => `It’s snowing at ${n} of the resorts right now`, testMode: 'Test mode: ',
    distance: km => `${nr(Math.round(km))} km`, limit: mil => `${mil * 10} km`,
    hours: 'h', about: time => `about ${time}`,
    changes: n => n === 0 ? 'direct' : n === 1 ? '1 change' : `${n} changes`,
    dropOf: m => `${m} m drop`, pisteOf: km => `${km} km of pistes`,
    and: ' and ', snowingNow: 'Snowing now',
    carFrom: iata => `Car from ${iata}`, tooFar: 'too far', notFound: 'not found', toStop: (changes, stop) => `${changes}, to ${stop}`, within: time => `within ${time}`, noTimetable: 'no timetable',
    piste: 'Pistes', unknown: 'unknown', lifts: 'Lifts', drop: 'Vertical drop', elevation: 'Elevation',
    loadingSnow: 'Loading snow conditions …', snowFailed: 'Snow conditions are unavailable right now.',
    depthTop: 'Snow depth, top', depthValley: 'Snow depth, valley', lastWeek: 'New snow, last 7 days',
    perDay: 'New snow at the top, cm per day', nextWeek: cm => `${cm} in 7 days`, today: 'today',
    modelled: 'Calculated by a weather model, not measured.', weatherData: 'Weather data: Open-Meteo.com',
    website: 'Website', pisteMap: 'Piste map', route: 'Directions', trainTrip: 'Train trip',
    expected: 'expected over 3 days', tickerTitle: (name, when) => `Show ${name}. Forecast for the top over the next 3 days, updated ${when}. Weather data: Open-Meteo.com`,
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', close: 'Close', heights: 'Elevation',
    services: 'Data and APIs', liveData: 'Fetched as you use the site', savedData: 'Calculated in advance, retrieved', builtWith: 'Built with',
    useSnow: 'Snow depth, snowfall and forecast', useMap: 'The map', useHeights: 'The mountains on the map', useSki: 'Ski resorts, pistes and lifts', useAirports: 'Airports', useRoads: 'Driving routes and times', useTransit: 'Train and bus trips', useMapView: 'Displays the map', useFont: 'Typeface',
    contact: 'Contact', contactText: 'Questions, errors or suggestions? Write to', privacy: 'Privacy',
    privacyStored: 'This site has no cookies, no login and no visitor statistics. Your language, light or dark mode and snowfall setting are stored only in your browser.',
    privacyShared: 'When the site loads, the services that deliver it receive your IP address, as on any website: Cloudflare (the site), unpkg (program code and typeface), OpenFreeMap (the map) and Amazon Web Services (elevation data). When you open a resort’s card, the weather is fetched from Open-Meteo.',
    privacyLinks: 'Links to resorts, maps and trip planners lead to other websites with their own terms. The train trip link opens Google Maps with your chosen airport and resort.',
    osmCredit: `The map, ski resorts and driving routes are based on data from ${OSM} and its contributors.`,
    calculated: 'Driving times are approximate, without traffic or winter road conditions, and are measured to the nearest lift in the valley. Passes that usually close in winter are avoided. Train and bus times are for the fastest trip around midday on an ordinary Saturday, to a stop within 800 m of a lift. The snow forecast at the top of the page is for the summit of resorts with at least 40 km of pistes and is updated twice a day. Sources, contact and privacy are in the menu at the top left.',
  },
  fr: {
    locale: 'fr-FR',
    menu: 'Menu', language: 'Langue', airport: 'Aéroport', resorts: 'Stations',
    snowfall: 'Chute de neige', snowOff: 'Arrêter la neige', snowOn: 'Faire tomber la neige',
    lightMode: 'Mode clair', toDark: 'Passer en mode sombre', toLight: 'Passer en mode clair',
    landingAt: 'J’atterris à', searchAirport: 'Ville, pays ou code', clearAirport: 'Effacer l’aéroport choisi', airports: 'Aéroports', noAirport: 'Aucun aéroport trouvé',
    searchResort: 'Filtrer par lieu ou pays', clearSearch: 'Effacer la recherche', noResort: 'Aucune station trouvée', outside: 'Hors de vos filtres',
    matching: (n, far) => `${n === 1 ? '1 station trouvée' : `${nr(n)} stations trouvées`}${far ? `, ${n === 1 ? 'mais' : far === n ? 'toutes' : `dont ${nr(far)}`} hors de vos filtres` : ''}`,
    travelBy: 'Je continue en', car: 'Voiture', train: 'Train et bus',
    maxDistance: 'Distance max. en voiture', maxTime: 'Durée max. du trajet', minDrop: 'Dénivelé minimum',
    under1000: 'Moins de 1 000 m de dénivelé', over1000: '1 000 m ou plus',
    pickAirport: 'Choisissez un aéroport pour voir les stations',
    count: (n, train) => (n === 0 ? 'Aucune station' : n === 1 ? '1 station de ski' : `${nr(n)} stations de ski`) + (train ? ' en train et bus' : ''),
    noTrips: airport => `. Aucun trajet au départ de ${airport} dans les horaires, mais il existe peut-être des bus. Essayez la voiture ou un autre aéroport.`,
    widen: car => `. Augmentez la ${car ? 'distance ou la ' : ''}durée du trajet, ou réduisez le dénivelé.`,
    snowingOne: name => `Il neige en ce moment : ${name}`, snowingMany: n => `Il neige en ce moment dans ${n} des stations`, testMode: 'Mode test : ',
    distance: km => `${nr(Math.round(km))} km`, limit: mil => `${mil * 10} km`,
    hours: 'h', about: time => `env. ${time}`,
    changes: n => n === 0 ? 'direct' : n === 1 ? '1 correspondance' : `${n} correspondances`,
    dropOf: m => `${m} m de dénivelé`, pisteOf: km => `${km} km de pistes`,
    and: ' et ', snowingNow: 'Il neige en ce moment',
    carFrom: iata => `Voiture depuis ${iata}`, tooFar: 'trop loin', notFound: 'aucun trajet', toStop: (changes, stop) => `${changes}, arrêt ${stop}`, within: time => `en moins de ${time}`, noTimetable: 'horaires indisponibles',
    piste: 'Pistes', unknown: 'inconnu', lifts: 'Remontées', drop: 'Dénivelé', elevation: 'Altitude',
    loadingSnow: 'Chargement de l’enneigement …', snowFailed: 'L’enneigement n’est pas disponible pour le moment.',
    depthTop: 'Neige au sommet', depthValley: 'Neige en vallée', lastWeek: 'Neige fraîche, 7 derniers jours',
    perDay: 'Neige fraîche au sommet, cm par jour', nextWeek: cm => `${cm} en 7 jours`, today: 'auj.',
    modelled: 'Calculé par un modèle météo, non mesuré.', weatherData: 'Données météo : Open-Meteo.com',
    website: 'Site web', pisteMap: 'Plan des pistes', route: 'Itinéraire', trainTrip: 'En train',
    expected: 'attendus en 3 jours', tickerTitle: (name, when) => `Afficher ${name}. Prévisions au sommet pour les 3 prochains jours, mises à jour ${when}. Données météo : Open-Meteo.com`,
    zoomIn: 'Zoom avant', zoomOut: 'Zoom arrière', close: 'Fermer', heights: 'Altitudes',
    services: 'Données et API', liveData: 'Chargé pendant votre visite', savedData: 'Calculé à l’avance, données du', builtWith: 'Réalisé avec',
    useSnow: 'Enneigement, chutes de neige et prévisions', useMap: 'La carte', useHeights: 'Le relief de la carte', useSki: 'Stations, pistes et remontées', useAirports: 'Aéroports', useRoads: 'Itinéraires et temps de route', useTransit: 'Trajets en train et bus', useMapView: 'Affichage de la carte', useFont: 'Police de caractères',
    contact: 'Contact', contactText: 'Une question, une erreur, une idée ? Écrivez à', privacy: 'Confidentialité',
    privacyStored: 'Ce site n’utilise ni cookies, ni compte, ni statistiques de visite. La langue, le mode clair ou sombre et le réglage de la neige sont enregistrés uniquement dans votre navigateur.',
    privacyShared: 'Au chargement, les services qui fournissent le site reçoivent votre adresse IP, comme sur tout site web : Cloudflare (le site), unpkg (code et police de caractères), OpenFreeMap (la carte) et Amazon Web Services (altitudes). Lorsque vous ouvrez la fiche d’une station, la météo est chargée depuis Open-Meteo.',
    privacyLinks: 'Les liens vers les stations, les cartes et les calculateurs d’itinéraires mènent à d’autres sites, qui ont leurs propres conditions. Le lien du trajet en train ouvre Google Maps avec l’aéroport et la station choisis.',
    osmCredit: `La carte, les stations et les itinéraires reposent sur les données d’${OSM} et de ses contributeurs.`,
    calculated: 'Les temps de route sont approximatifs, sans bouchons ni conditions hivernales, et calculés jusqu’à la remontée la plus proche dans la vallée. Les cols habituellement fermés en hiver sont évités. En train et bus, il s’agit du trajet le plus rapide un samedi ordinaire en milieu de journée, jusqu’à un arrêt à 800 m maximum d’une remontée. Les prévisions de neige en haut de la page concernent le sommet des stations d’au moins 40 km de pistes et sont mises à jour deux fois par jour. Les sources, le contact et la confidentialité se trouvent dans le menu en haut à gauche.',
  },
};

// Flygplatser som heter något annat på engelska och franska. Övriga visas som i data.js.
const AIRPORT_NAMES = {
  en: { BRN: 'Bern', FDH: 'Friedrichshafen (Lake Constance)', GOA: 'Genoa', GVA: 'Geneva', BGY: 'Milan Bergamo', LIN: 'Milan Linate', MXP: 'Milan Malpensa', MUC: 'Munich', NUE: 'Nuremberg', ACH: 'St. Gallen Altenrhein', VCE: 'Venice Marco Polo', VIE: 'Vienna', ZRH: 'Zurich' },
  fr: { BSL: 'Bâle-Mulhouse', BRN: 'Berne', BLQ: 'Bologne', FDH: 'Friedrichshafen (lac de Constance)', GOA: 'Gênes', BGY: 'Milan Bergame', LIN: 'Milan Linate', MXP: 'Milan Malpensa', MUC: 'Munich', NUE: 'Nuremberg', PMF: 'Parme', SZG: 'Salzbourg', ACH: 'Saint-Gall Altenrhein', TSF: 'Trévise', VCE: 'Venise Marco Polo', VRN: 'Vérone', VIE: 'Vienne', ZRH: 'Zurich' },
};

// Sparat val först, sedan webbläsarens språk, annars engelska.
let lang = 'en';
{
  let saved = null;
  try { saved = localStorage.getItem('lang'); } catch { /* privat läge */ }
  const wanted = [saved, ...navigator.languages.map(l => l.slice(0, 2).toLowerCase())];
  lang = wanted.find(l => Object.hasOwn(TEXT, l)) || 'en';
}

const t = (key, ...args) => typeof TEXT[lang][key] === 'function' ? TEXT[lang][key](...args) : TEXT[lang][key];
const nr = n => n.toLocaleString(t('locale'));
const countryName = (code, language = lang) => new Intl.DisplayNames(language, { type: 'region' }).of(code);
const airportName = (a, language = lang) => AIRPORT_NAMES[language]?.[a.iata] || a.name;

function translatePage() {
  document.documentElement.lang = lang;
  const each = (attribute, apply) => { for (const node of document.querySelectorAll(`[${attribute}]`)) apply(node, t(node.getAttribute(attribute))); };
  each('data-i18n', (node, text) => { node.textContent = text; });
  each('data-i18n-html', (node, html) => { node.innerHTML = html; });
  each('data-i18n-title', (node, text) => { node.title = text; });
  each('data-i18n-label', (node, text) => { node.setAttribute('aria-label', text); });
  each('data-i18n-placeholder', (node, text) => { node.placeholder = text; });
  document.querySelector('#language use').setAttribute('href', `#flag-${lang}`);
  for (const button of document.querySelectorAll('#languages [data-lang]')) button.setAttribute('aria-current', button.dataset.lang === lang);
}

// Skript som själva skriver text lyssnar på 'translate' och skriver om den.
function setLanguage(next) {
  if (next === lang) return;
  lang = next;
  try { localStorage.setItem('lang', lang); } catch { /* valet gäller bara nu */ }
  translatePage();
  document.dispatchEvent(new Event('translate'));
}
