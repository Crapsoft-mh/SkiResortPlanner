// Små hjälpare som används av flera skript.
const $ = id => document.getElementById(id);

function el(tag, text, props = {}) {
  return Object.assign(document.createElement(tag), { textContent: text }, props);
}

translatePage(); // före kartbiblioteken, så att texten syns direkt
