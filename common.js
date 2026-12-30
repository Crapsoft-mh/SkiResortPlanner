// Små hjälpare som används av flera skript.
const $ = id => document.getElementById(id);
const COUNTRIES = { AT: 'Österrike', CH: 'Schweiz', DE: 'Tyskland', FR: 'Frankrike', IT: 'Italien', LI: 'Liechtenstein', SI: 'Slovenien' };

function el(tag, text, props = {}) {
  return Object.assign(document.createElement(tag), { textContent: text }, props);
}
