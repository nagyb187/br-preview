/* ELŐNÉZET CSAK — nagyb187/br-preview (GitHub Pages).
 * NE másold a balatonrouting.hu / nagyb187/balatonroute kódjába, és ne tedd
 * a feature/meander-wind produkciós útvonalára.
 *
 * A statikus meander.json futása a 90 perces frissesség-ellenőrzés miatt
 * hamar elavulna, és a MEANDER opció szürke maradna. Ez a szkript a
 * meander.json letöltésekor a futás időbélyegeit a jelenlegi időhöz
 * igazítja, hogy a funkció kipróbálható legyen. Az u/v/lökés mezők a
 * valódi HungaroMet-futás értékei; csak az időbélyegek mozdulnak el.
 */
(function (global) {
  'use strict';
  // A „most” 10 perccel a futás kezdete után legyen, így ~80 percig használható frissítés nélkül.
  var ANCHOR_MS = 10 * 60 * 1000;

  function rebase(doc) {
    if (!doc || !doc.run || !Array.isArray(doc.steps)) return doc;
    var oldRun = Date.parse(doc.run);
    if (!isFinite(oldRun)) return doc;
    var targetRun = Date.now() - ANCHOR_MS;
    var delta = targetRun - oldRun;
    if (Math.abs(delta) < 1000) return doc;
    var out = {};
    for (var k in doc) if (Object.prototype.hasOwnProperty.call(doc, k)) out[k] = doc[k];
    out.run = new Date(oldRun + delta).toISOString();
    if (doc.generatedAt) {
      var g = Date.parse(doc.generatedAt);
      out.generatedAt = isFinite(g) ? new Date(g + delta).toISOString() : doc.generatedAt;
    }
    var t = new Date(oldRun + delta);
    function pad(n) { return String(n).padStart(2, '0'); }
    out.runId = t.getUTCFullYear() + pad(t.getUTCMonth() + 1) + pad(t.getUTCDate())
      + '_' + pad(t.getUTCHours()) + pad(t.getUTCMinutes());
    out.steps = doc.steps.map(function (st) {
      var s = {};
      for (var j in st) if (Object.prototype.hasOwnProperty.call(st, j)) s[j] = st[j];
      if (st.time) {
        var ts = Date.parse(st.time);
        if (isFinite(ts)) s.time = new Date(ts + delta).toISOString();
      }
      return s;
    });
    return out;
  }

  function isMeanderUrl(u) {
    if (!u) return false;
    var s = String(u);
    return /meander\.json(\?|$)/.test(s);
  }

  var origFetch = global.fetch;
  if (typeof origFetch === 'function') {
    global.fetch = function (url, init) {
      var reqUrl = (url && typeof url === 'object' && url.url) ? url.url : url;
      var p = origFetch.apply(this, arguments);
      if (!isMeanderUrl(reqUrl)) return p;
      return p.then(function (res) {
        if (!res || !res.ok) return res;
        return res.json().then(function (doc) {
          var body = JSON.stringify(rebase(doc));
          return new Response(body, {
            status: res.status,
            statusText: res.statusText,
            headers: { 'Content-Type': 'application/json' }
          });
        });
      });
    };
  }
})(typeof window !== 'undefined' ? window : this);
