// Körs i <head>, före första ritningen, så att sidan inte blinkar till i fel läge.
try { document.documentElement.dataset.theme = localStorage.getItem('theme') || 'dark'; }
catch { document.documentElement.dataset.theme = 'dark'; }
