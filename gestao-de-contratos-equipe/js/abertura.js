// Copyright 2024-2026 Regen Studio B.V.
// Licensed under PolyForm Noncommercial 1.0.0 — see LICENSE
// A abertura (logo da re.green, Regen Studio, botão) antes do login. Só na primeira entrada da aba;
// quem já está logado vai direto à ferramenta, e uma sessão que terminou vai direto ao login.
(function () {
  'use strict';
  var VISTA = 'gestao-abertura-vista';

  function jaVista() {
    try { return sessionStorage.getItem(VISTA) === '1'; } catch (e) { return false; }
  }

  // Mostra a abertura e chama `continuar` quando a pessoa clica no botão.
  // Devolve false quando não há abertura a mostrar (já vista nesta aba).
  function mostrar(continuar) {
    var a = document.getElementById('abertura');
    if (!a || jaVista()) return false;
    document.getElementById('carregando').hidden = true;
    document.title = 'Gestão de Contratos · re.green';
    a.hidden = false;
    var botao = document.getElementById('abertura-botao');
    var reduzido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    botao.addEventListener('click', function () {
      try { sessionStorage.setItem(VISTA, '1'); } catch (e) { /* sem sessionStorage a abertura volta; tudo bem */ }
      var fim = function () { a.hidden = true; a.classList.remove('abertura--saindo'); continuar(); };
      if (reduzido) { fim(); return; }
      a.classList.add('abertura--saindo');
      setTimeout(fim, 340);
    }, { once: true });
    return true;
  }

  window.GestaoAbertura = Object.freeze({ mostrar: mostrar });
})();
