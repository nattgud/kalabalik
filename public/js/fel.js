// Felrapporter: kraschar något på en mobil eller TV får servern veta vad, i vilket minispel och på vilken sorts enhet. Aldrig namn, rumskod eller adress.
// Vanligt gammalt skript som laddas före allt annat, så att det fungerar även om resten av spelet inte går att starta på en gammal TV.
(function () {
  var TILL = '/fel', VERSION = 'lokal'; // byts av tools/build.mjs
  var n = 0, sett = {}, u = navigator.userAgent || '';
  function hit(re) { var m = u.match(re); return m ? m[1].replace(/_/g, '.') : ''; }
  function enhet() {
    var os = /CrKey/.test(u) ? 'Chromecast' : /Tizen/.test(u) ? 'Samsung-TV' : /Web0S/.test(u) ? 'LG-TV' : /iPhone|iPad/.test(u) ? 'iOS ' + hit(/OS (\d+_\d+)/) : /Android/.test(u) ? 'Android ' + hit(/Android (\d+)/) : /Windows/.test(u) ? 'Windows' : /Mac OS/.test(u) ? 'Mac' : 'annat';
    var b = /Firefox|FxiOS/.test(u) ? 'Firefox ' + hit(/(?:Firefox|FxiOS)\/(\d+)/) : /SamsungBrowser/.test(u) ? 'Samsung ' + hit(/SamsungBrowser\/(\d+)/) : /Chrome|CriOS/.test(u) ? 'Chrome ' + hit(/(?:Chrome|CriOS)\/(\d+)/) : 'Safari ' + hit(/Version\/(\d+)/);
    return os + ', ' + b;
  }
  function tvatta(s, max) {
    s = String(s || ''); var namn = window.fel.namn ? window.fel.namn() : [], i;
    for (i = 0; i < namn.length; i++) if (namn[i] && namn[i].length > 1) s = s.split(namn[i]).join('[namn]');
    return s.replace(/https?:\/\/[^\s/)]+/g, '').replace(/\?[^\s:)]*/g, '').slice(0, max); // adressen kan innehålla rumskoden
  }
  function skicka(e, vad) {
    try {
      var m = tvatta(e && e.message ? (e.name || 'Error') + ': ' + e.message : e, 300); if (!m || n >= 8 || sett[m] || /ResizeObserver loop|^Script error/.test(m)) return; sett[m] = 1; n++;
      var d = { m: m, st: tvatta(e && e.stack, 900), vad: vad, v: VERSION, enhet: enhet(), skarm: innerWidth + 'x' + innerHeight, tv: /[?&]tv\b/.test(location.search) }, l = window.fel.laget && window.fel.laget(), k; for (k in l || {}) d[k] = l[k];
      var x = new XMLHttpRequest(); x.open('POST', TILL); x.setRequestHeader('Content-Type', 'text/plain'); x.send(JSON.stringify(d));
    } catch (_) {}
  }
  window.fel = { skicka: skicka };
  window.addEventListener('error', function (e) { if (e.error || e.message) skicka(e.error || e.message + ' ' + String(e.filename || '').split('/').pop().split('?')[0] + ':' + e.lineno, 'krasch'); else if (e.target && e.target.tagName === 'SCRIPT') skicka('Filen gick inte att hämta: ' + String(e.target.src).split('/').pop().split('?')[0], 'laddning'); }, true);
  window.addEventListener('unhandledrejection', function (e) { skicka(e.reason, 'löfte'); });
  var ce = console.error; console.error = function () { ce.apply(console, arguments); for (var i = 0; i < arguments.length; i++) if (arguments[i] instanceof Error) skicka(arguments[i], 'fångat'); }; // fel som spelet fångar för att inte stanna
})();
