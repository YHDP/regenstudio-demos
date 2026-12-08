/* ssn-poort.js: the login, then the content. Every page of the online knowledge base loads this first.
   The page itself holds no content. Login per person (memo 2026-12-02_1431_mac M2): e-mail and password go to Supabase
   Auth, which gives an access token (about an hour) and a refresh token, kept in this tab's sessionStorage only. Every
   call to a function carries the access token; kb-inhoud then gives signed URLs, valid ten minutes, for this page's
   content and files. The page fetches the JSON, swaps every file path for its signed URL, renews those URLs every seven
   minutes, and only then starts the page's own app (kb-app.js or tl-app.js).
   Version pinning: a running review (the review layer of kb-app.js, localStorage ssn-review-v1 with its versie) keeps the
   version it began on; the page never refreshes by itself, the review layer shows a quiet notice when a newer version is out.
   Own moments (M3): the account's rolgroepen against each moment's rolgroepen, or every moment with alle_momenten. */
(function () {
  "use strict";
  var C = window.SSN_CONFIG, PAG = document.body.dataset.pagina;
  var SOORTEN = {
    index: ["meta", "verhaallijnen", "gebeurtenissen", "lessen", "tools", "leervragen", "antwoorden", "whitepapers", "personen", "geschiedenis", "review"],
    tijdlijn: ["meta", "tijdlijn", "geschiedenis"]
  }[PAG];
  var APP = { index: "kb-app.js", tijdlijn: "tl-app.js" }[PAG];
  var IN_FRAME = window.parent !== window;
  var SK = "ssn-kb-sessie", RK = "ssn-review-v1", FK = "ssn-kb-filter", MK = "ssn-kb-mijn";
  var VERNIEUW_MS = 7 * 60 * 1000;

  function opslag(naam) { try { var s = window[naam]; s.getItem("x"); return s; } catch (e) { return null; } }
  var ss = opslag("sessionStorage"), ls = opslag("localStorage");
  function lees(s, k) { if (!s) return null; try { return JSON.parse(s.getItem(k)); } catch (e) { return null; } }
  function zet(s, k, v) { if (!s) return false; try { s.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  /* the publishable key only: a service-role or secret key in config.js stops the page before anything is sent */
  function configFout() {
    var k = (C && C.anonKey) || "";
    if (!C || !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(C.supabase || "") || !k || /__/.test(k)) return "niet_ingesteld";
    if (/^sb_secret_/.test(k)) return "geheime_sleutel";
    if (k.indexOf(".") > 0) {
      try { var p = JSON.parse(atob(k.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); if (p.role && p.role !== "anon") return "geheime_sleutel"; } catch (e) {}
    }
    return "";
  }

  /* ---------- the session ---------- */
  var geheugen = null;  // the session when this browser keeps nothing
  function sessie() { return lees(ss, SK) || geheugen; }
  function bewaarSessie(d) {
    geheugen = { token: d.access_token, vernieuw: d.refresh_token, verloopt: Date.now() + Number(d.expires_in || 3600) * 1000 };
    zet(ss, SK, geheugen);
  }
  function vergeetSessie() { geheugen = null; if (ss) try { ss.removeItem(SK); } catch (e) {} }
  function auth(pad, body, token) {
    var h = { "Content-Type": "application/json", apikey: C.anonKey };
    if (token) h.Authorization = "Bearer " + token;
    return fetch(C.supabase + "/auth/v1/" + pad, { method: "POST", headers: h, body: JSON.stringify(body || {}), credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer" })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; }); },
        function () { return { status: 0, j: {} }; });
  }
  function vernieuwSessie() {
    var s = sessie();
    if (!s || !s.vernieuw) return Promise.resolve(false);
    return auth("token?grant_type=refresh_token", { refresh_token: s.vernieuw }).then(function (r) {
      if (r.status === 200 && r.j.access_token) { bewaarSessie(r.j); return true; }
      vergeetSessie(); return false;
    });
  }
  // a token with at least a minute left, renewed first when it is about to run out
  function token() {
    var s = sessie();
    if (!s) return Promise.resolve(null);
    if (s.verloopt > Date.now() + 60000) return Promise.resolve(s.token);
    return vernieuwSessie().then(function (ok) { return ok ? sessie().token : null; });
  }

  function roep(fn, body, t) {
    return fetch(C.functies + "/" + fn, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify(body),
      credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer"
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; });
    }, function () { return { status: 0, j: {} }; });
  }
  // every function call: with the token; a 401 renews once and tries again
  function post(fn, body) {
    return token().then(function (t) {
      if (!t) return { status: 401, j: { fout: "login" } };
      return roep(fn, body, t).then(function (r) {
        if (r.status !== 401) return r;
        return vernieuwSessie().then(function (ok) { return ok ? roep(fn, body, sessie().token) : r; });
      });
    });
  }
  function uitloggen() {
    var s = sessie();
    vergeetSessie();
    if (s && s.token) auth("logout", {}, s.token);
    location.reload();
  }

  var el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  /* ---------- the gate ---------- */
  var laag = null;
  function toonLaag(html) {
    if (!laag) { laag = el("div", "ssn-poort"); document.body.appendChild(laag); }
    document.body.classList.add("ssn-dicht");
    laag.innerHTML = '<div class="ssn-poort-vak" role="dialog" aria-modal="true" aria-labelledby="ssn-poort-kop">' + html + "</div>";
  }
  function sluitLaag() { if (laag) { laag.remove(); laag = null; } document.body.classList.remove("ssn-dicht"); }
  var privacyLink = function () { return '<p class="ssn-poort-privacy"><a href="' + esc(C && C.privacy || "privacy.html") + '">Hoe we met je gegevens omgaan</a></p>'; };
  function melding(tekst) {
    toonLaag('<i class="ssn-logo" aria-hidden="true"></i><h1 id="ssn-poort-kop">Kennisbank Slim Strandnet</h1><p>' + esc(tekst) + "</p>");
  }
  function toonPoort(boodschap) {
    if (IN_FRAME) { melding("Open de kennisbank opnieuw via de link en log in."); return; }
    toonLaag('<i class="ssn-logo" aria-hidden="true"></i><h1 id="ssn-poort-kop">Kennisbank Slim Strandnet</h1>' +
      "<p>Deze beta van de kennisbank is er om te toetsen vóór publicatie. Log in met het e-mailadres en wachtwoord van je account.</p>" +
      '<form class="ssn-poort-form" novalidate><label for="ssn-email">E-mailadres</label>' +
      '<input id="ssn-email" name="email" type="email" autocomplete="username" maxlength="200" required>' +
      '<label for="ssn-ww">Wachtwoord</label>' +
      '<input id="ssn-ww" name="wachtwoord" type="password" autocomplete="current-password" maxlength="200" required>' +
      '<button type="submit" class="ssn-knop">Inloggen</button><p class="ssn-fout" role="alert">' + esc(boodschap || "") + "</p></form>" + privacyLink());
    var f = laag.querySelector("form"), m = f.querySelector("#ssn-email"), i = f.querySelector("#ssn-ww"), fout = f.querySelector(".ssn-fout"), knop = f.querySelector("button");
    m.focus();
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!m.value.trim() || !i.value) { fout.textContent = "Vul je e-mailadres en wachtwoord in."; return; }
      knop.disabled = true; fout.textContent = "";
      auth("token?grant_type=password", { email: m.value.trim(), password: i.value }).then(function (r) {
        knop.disabled = false;
        if (r.status === 200 && r.j.access_token) { bewaarSessie(r.j); i.value = ""; laad(true); }
        else if (r.status === 400 || r.status === 401) { fout.textContent = "Dat e-mailadres of wachtwoord klopt niet."; i.select(); }
        else if (r.status === 429) fout.textContent = "Te veel pogingen. Probeer het over een paar minuten opnieuw.";
        else fout.textContent = "De kennisbank is nu niet bereikbaar. Probeer het later opnieuw.";
      });
    });
  }

  /* ---------- content ---------- */
  var BESTAND = {}, TERUG = {}, PLEKKEN = [], D = null;
  function vervangPaden(x) {  // every string that is a file path of this version becomes its signed URL, in place
    if (Array.isArray(x)) { for (var i = 0; i < x.length; i++) stap(x, i); }
    else if (x && typeof x === "object") { for (var k in x) if (Object.prototype.hasOwnProperty.call(x, k)) stap(x, k); }
    function stap(o, k) {
      var v = o[k];
      if (typeof v === "string") { if (BESTAND[v]) { PLEKKEN.push([o, k, v]); o[k] = BESTAND[v]; } }
      else if (v && typeof v === "object") vervangPaden(v);
    }
  }
  function zetBestanden(b) {
    BESTAND = b || {};
    for (var p in BESTAND) TERUG[BESTAND[p]] = p;
    PLEKKEN.forEach(function (x) { if (BESTAND[x[2]]) x[0][x[1]] = BESTAND[x[2]]; });
  }
  // an image or link made before the last renewal: point it at the current URL
  document.addEventListener("error", function (ev) {
    var t = ev.target;
    if (t && t.tagName === "IMG" && TERUG[t.src] && BESTAND[TERUG[t.src]] && BESTAND[TERUG[t.src]] !== t.src) t.src = BESTAND[TERUG[t.src]];
  }, true);
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest("a[href]");
    if (a && TERUG[a.href] && BESTAND[TERUG[a.href]]) a.href = BESTAND[TERUG[a.href]];
  }, true);

  function vulTeksten(t) {
    document.querySelectorAll("[data-inhoud]").forEach(function (e) { e.textContent = t[e.dataset.inhoud] || ""; });
  }

  // the version a review with comments began on (the review layer sets versie at its first verdict)
  var reviewVersie = function () { var r = lees(ls, RK); return r && r.versie && r.o && Object.keys(r.o).length ? r.versie : null; };

  function haal(versie) {
    var body = { soorten: SOORTEN, bestanden: true };
    if (versie) body.versie = versie;
    return post("kb-inhoud", body);
  }

  function laad(netIngelogd) {
    var cf = configFout();
    if (cf) { melding(cf === "geheime_sleutel" ? "Deze pagina is verkeerd ingesteld en start niet. Meld het aan Regen Studio." : "De kennisbank is nog niet ingesteld."); return; }
    if (!sessie()) { toonPoort(); return; }
    melding("De kennisbank wordt geladen.");
    var gevraagd = reviewVersie();
    haal(gevraagd).then(function (r) {
      if (r.status === 410 && gevraagd) {
        window.SSN_VERSIE_WEG = gevraagd;  // the review layer says so; the review goes on on the newest version
        return haal(null);
      }
      return r;
    }).then(function (r) {
      if (r.status === 401) {
        vergeetSessie();
        toonPoort(netIngelogd ? "Dit account heeft geen toegang tot de kennisbank." : "Je sessie is verlopen. Log opnieuw in.");
        return;
      }
      if (r.status === 404) { melding("Er staat nog geen inhoud klaar."); return; }
      if (r.status !== 200) { melding("De kennisbank is nu niet bereikbaar. Probeer het later opnieuw."); return; }
      D = r.j;
      var namen = SOORTEN.filter(function (k) { return D.inhoud[k]; });
      return Promise.all(namen.map(function (k) {
        return fetch(D.inhoud[k], { credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer" })
          .then(function (x) { if (!x.ok) throw new Error(k); return x.json(); });
      })).then(function (delen) {
        var I = {};
        namen.forEach(function (k, i) { I[k] = delen[i]; });
        zetBestanden(D.bestanden);
        vervangPaden(I);
        start(I);
      });
    }).catch(function () { melding("De kennisbank is nu niet bereikbaar. Probeer het later opnieuw."); });
  }

  function start(I) {
    var meta = I.meta || {};
    window.SSN_TEKSTEN = meta.teksten || {};
    vulTeksten(window.SSN_TEKSTEN);
    if (meta.publiek) document.body.classList.add("ssn-publiek");
    var momenten;
    if (PAG === "index") {
      window.KB = {
        families: I.verhaallijnen.families, sporen: I.verhaallijnen.sporen, clusters: I.verhaallijnen.clusters,
        gebeurtenissen: I.gebeurtenissen, lessen: I.lessen, tools: I.tools.tools, categorieen: I.tools.categorieen,
        leeragenda: I.leervragen, leervragen: I.antwoorden || [], whitepapers: I.whitepapers, personen: I.personen || [], held: meta.held || [],
        kb_url: meta.kb_url || "", review: I.review || null, netnamen: meta.netnamen || null
      };
      momenten = I.gebeurtenissen;
    } else if (PAG === "tijdlijn") {
      var data = I.tijdlijn.data; data.indeling = meta.indeling;
      window.SSN_TIJDLIJN = { data: data, fotos: I.tijdlijn.fotos };
      momenten = data.gebeurtenissen;
    }
    SSN.versie = D.versie; SSN.nieuwste = D.nieuwste; SSN.publiek = !!meta.publiek;
    SSN.account = D.account || null; SSN.mijnOpen = D.mijn_open || []; SSN.mijnVerwerkt = D.mijn_verwerkt || [];
    zetMijn(momenten || []);
    SSN.inhoud = I;
    SSN.zetGeschiedenis((I.geschiedenis || {}).items || {}, D.geschiedenis_live || []);
    sluitLaag();
    var s = document.createElement("script");
    s.src = APP;
    s.onload = function () { SSN.zetFilter(SSN.filterAan()); document.dispatchEvent(new CustomEvent("ssn-klaar")); };
    document.body.appendChild(s);
    if (D.nieuwste > D.versie) document.dispatchEvent(new CustomEvent("ssn-nieuwe-versie", { detail: D.nieuwste }));
    setInterval(vernieuw, VERNIEUW_MS);
  }

  // renew the signed URLs before they run out, and hear whether a newer version is out
  function vernieuw() {
    post("kb-inhoud", { versie: D.versie, soorten: [], bestanden: true }).then(function (r) {
      if (r.status === 401) { vergeetSessie(); toonPoort("Je sessie is verlopen. Log opnieuw in. Wat je typte, blijft bewaard."); return; }
      if (r.status !== 200) return;
      if (r.j.bestanden) zetBestanden(r.j.bestanden);
      if (r.j.nieuwste > SSN.versie && r.j.nieuwste !== SSN.nieuwste) {
        SSN.nieuwste = r.j.nieuwste;
        document.dispatchEvent(new CustomEvent("ssn-nieuwe-versie", { detail: r.j.nieuwste }));
      }
    });
  }

  /* ---------- own moments (M3) ---------- */
  var MIJN = {};
  function zetMijn(momenten) {
    var a = SSN.account || {}, groepen = a.rolgroepen || [];
    MIJN = {};
    document.body.classList.toggle("ssn-mijnmark", !a.alle_momenten);
    momenten.forEach(function (e) {
      if (a.alle_momenten || (e.rolgroepen || []).some(function (g) { return groepen.indexOf(g) >= 0; })) MIJN[e.id] = 1;
    });
  }
  function verberg() {  // the timeline's filter: both switches together
    var mens = SSN.filterAan(), mijn = SSN.mijnFilterAan();
    window.ssnVerberg = mens || mijn ? function (id) { return (mens && SSN.status("moment", id).stand === "mens") || (mijn && !MIJN[id]); } : null;
    if (window.ssnHerfilter) window.ssnHerfilter();
  }

  /* ---------- review status per item: read by the review layer of kb-app.js (status line, filter, #/reviewstand) ---------- */
  var ITEMS = {}, LIVE = {};
  // THE ONE MAPPING TABLE: the kind a comment is stored under -> the kind the version keys it under. Equal to VERSIE_SOORT in
  // supabase/functions/_shared/kb.ts and publiceer/publiceer.py (test/publiceer_test.py checks the three).
  var VERSIE_SOORT = { leeragenda: "leervraag", leervraag: "antwoord", sjabloon: "tool" };
  var vk = function (soort, id) { return (VERSIE_SOORT[soort] || soort) + ":" + id; };
  var mensRegels = function (soort, id) {
    var regels = ((ITEMS[vk(soort, id)] || {}).h || []).filter(function (r) { return r.wat === "review"; }).concat(LIVE[soort + ":" + id] || []);
    return regels.filter(function (r) { return r.door === "mens"; });
  };
  // who reviewed: the name of the account when the row came in through a comment, the role otherwise (an interview, a report)
  var wieVan = function (r) { return r.naam ? r.naam + (r.rol ? " (" + r.rol + ")" : "") : r.rol || ""; };
  var SSN = window.SSN = {
    post: post, sessie: sessie, uitloggen: uitloggen, esc: esc, opslag: { ls: ls, ss: ss, lees: lees, zet: zet }, IN_FRAME: IN_FRAME, PAGINA: PAG,
    zetGeschiedenis: function (items, live) {
      ITEMS = items; LIVE = {};
      live.forEach(function (r) { var k = r.soort + ":" + r.item_id; (LIVE[k] = LIVE[k] || []).push(r); });
    },
    /* stand: "mens" (a human review on or after the item's last change), "opnieuw" (only before it), "geen" */
    status: function (soort, id) {
      var it = ITEMS[vk(soort, id)] || {}, g = it.g || 1;
      var regels = (it.h || []).filter(function (r) { return r.wat === "review"; }).concat(LIVE[soort + ":" + id] || []);
      var mens = regels.filter(function (r) { return r.door === "mens"; });
      var geldig = mens.filter(function (r) { return r.versie >= g; });
      var wie = [];
      geldig.forEach(function (r) { var w = wieVan(r); if (w && wie.indexOf(w) < 0) wie.push(w); });
      return {
        stand: geldig.length ? "mens" : mens.length ? "opnieuw" : "geen", wie: wie, gewijzigd: g,
        claude: regels.some(function (r) { return r.door === "claude" && r.versie >= g; })
      };
    },
    geschiedenis: function (soort, id) { return (ITEMS[vk(soort, id)] || {}).h || []; },
    /* per person (review round of 6 December): an own comment that the round processed on the item's current state; the
       task list does not offer that item to this reviewer again. Another reviewer still has it. */
    doorMij: function (soort, id) {
      var g = (ITEMS[vk(soort, id)] || {}).g || 1;
      return (SSN.mijnVerwerkt || []).some(function (x) { return x.soort === soort && x.item_id === id && (x.vlag_versie || x.versie) >= g; });
    },
    /* everyone who contributed over every round, with the versions: for the beheerder's admin page */
    bijdragers: function (soort, id) {
      var per = {}, volg = [];
      mensRegels(soort, id).forEach(function (r) {
        var w = wieVan(r); if (!w) return;
        if (!per[w]) { per[w] = []; volg.push(w); }
        if (per[w].indexOf(r.versie) < 0) per[w].push(r.versie);
      });
      return volg.map(function (w) { return { wie: w, versies: per[w].sort(function (a, b) { return a - b; }) }; });
    },
    /* the filter "nog geen menselijke review": per tab, shared by the knowledge base and its embedded timeline */
    filterAan: function () { return !!lees(ss, FK); },
    zetFilter: function (aan) {
      zet(ss, FK, !!aan);
      document.body.classList.toggle("ssn-filter", !!aan);
      verberg();
    },
    /* own moments: marked in every view; the filter "alleen jouw momenten" hides the others */
    mijn: function (id) { return !!MIJN[id]; },
    aantalMijn: function () { return Object.keys(MIJN).length; },
    mijnFilterAan: function () { return !!lees(ss, MK); },
    zetMijnFilter: function (aan) {
      zet(ss, MK, !!aan);
      document.body.classList.toggle("ssn-mijnfilter", !!aan);
      verberg();
    },
    /* every human review row in the store, for the admin page (#/reviewstand): kind, id, who, verdict, and whether it
       was given on the item's current version */
    alleReviews: function () {
      var uit = [], k;
      var neem = function (k, r) {
        if (r.door !== "mens") return;
        var g = (ITEMS[k] || {}).g || 1;
        uit.push({ soort: k.split(":")[0], id: k.slice(k.indexOf(":") + 1), rol: r.rol || "", wie: wieVan(r), naam: r.naam || null, verwerkt_door: r.verwerkt_door || null,
          oordeel: r.oordeel || null, actueel: r.versie >= g, gemaakt: r.gemaakt_op || r.datum || null });
      };
      for (k in ITEMS) (ITEMS[k].h || []).forEach(function (r) { if (r.wat === "review") neem(k, r); });
      for (k in LIVE) LIVE[k].forEach(function (r) { neem(k, r); });
      return uit;
    }
  };
  document.body.classList.toggle("ssn-mijnfilter", SSN.mijnFilterAan());

  // the timeline's search box (its inline handler is gone: the CSP allows no inline script)
  document.addEventListener("submit", function (ev) {
    var f = ev.target;
    if (!f.classList || !f.classList.contains("kb-zoek")) return;
    ev.preventDefault();
    var q = f.q.value.trim();
    if (q) location.href = "index.html#/zoek?q=" + encodeURIComponent(q);
  });

  laad(false);
})();
