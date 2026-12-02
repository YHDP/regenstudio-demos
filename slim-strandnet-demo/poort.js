/* Slot van de afgesloten demo: leidt een sleutel af uit het wachtwoord (PBKDF2-SHA256, rondes en salt uit poort.json),
   ontsleutelt inhoud/<pagina>.bin (AES-GCM) en zet die pagina in de plaats van het slot. De sleutel blijft voor dit
   tabblad in sessionStorage, zodat de overstap naar de tijdlijn niet opnieuw om het wachtwoord vraagt. Geen netwerk
   buiten deze map. */
(function () {
  var pagina = document.documentElement.getAttribute("data-pagina");
  var form = document.getElementById("slot"), veld = document.getElementById("ww"), melding = document.getElementById("melding");
  var SLEUTEL = "ssn-demo-sleutel";

  function b64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function laad(pad) { return fetch(pad, {cache: "no-store"}).then(function (r) { if (!r.ok) throw new Error(pad); return r; }); }

  function toon(sleutelBytes) {
    return Promise.all([
      crypto.subtle.importKey("raw", sleutelBytes, "AES-GCM", false, ["decrypt"]),
      laad("inhoud/" + pagina + ".bin").then(function (r) { return r.arrayBuffer(); })
    ]).then(function (x) {
      var blob = new Uint8Array(x[1]);
      return crypto.subtle.decrypt({name: "AES-GCM", iv: blob.subarray(0, 12)}, x[0], blob.subarray(12));
    }).then(function (pt) {
      var html = new TextDecoder().decode(pt);
      document.open(); document.write(html); document.close();
    });
  }

  function afleiden(ww) {
    return laad("poort.json").then(function (r) { return r.json(); }).then(function (p) {
      return crypto.subtle.importKey("raw", new TextEncoder().encode(ww), "PBKDF2", false, ["deriveBits"]).then(function (basis) {
        return crypto.subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt: b64(p.salt), iterations: p.rondes}, basis, 256);
      });
    });
  }

  var bewaard = null;
  try { bewaard = sessionStorage.getItem(SLEUTEL); } catch (e) { /* private window: ask again */ }
  if (bewaard) {
    toon(b64(bewaard)).catch(function () { try { sessionStorage.removeItem(SLEUTEL); } catch (e) {} form.hidden = false; });
  } else {
    form.hidden = false;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    melding.textContent = "Even openen...";
    var knop = form.querySelector("button"); knop.disabled = true;
    afleiden(veld.value).then(function (bits) {
      var bytes = new Uint8Array(bits);
      return toon(bytes).then(function () {
        try { sessionStorage.setItem(SLEUTEL, btoa(String.fromCharCode.apply(null, bytes))); } catch (e) {}
      });
    }).catch(function () {
      melding.textContent = "Dat wachtwoord klopt niet.";
      knop.disabled = false; veld.select();
    });
  });
})();
