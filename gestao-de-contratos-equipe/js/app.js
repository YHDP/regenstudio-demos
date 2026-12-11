// Copyright 2024-2026 Regen Studio B.V.
// Licensed under PolyForm Noncommercial 1.0.0 — see LICENSE
/* Gestão de Contratos (equipe): login e carregador das telas.
 *
 * A pessoa entra com e-mail e senha (Supabase Auth; não há cadastro e nenhum e-mail sai). A senha ela mesma cria
 * num link de uso único que a Regen Studio gera e entrega: "#definir-senha=<token_hash>". O token fica no
 * fragmento (não vai a servidor nem a quem gera a prévia do link) e só é trocado por uma sessão quando ela salva
 * a senha nova (POST /auth/v1/verify, tipo recovery; depois PUT /auth/v1/user). Depois, cada
 * tela vem do armazenamento PRIVADO do Supabase com o token dela: o Storage entrega HTML como texto, então
 * esta página busca o texto, limpa e põe a tela no lugar. Os links entre telas viram "?p=<tela>.html" e
 * são abertos aqui mesmo, sem recarregar. Nada de tela fica no código do site: só este carregador.
 * Um link pode levar parâmetros que a tela aplica no navegador (o filtro da Caixa, o evento já escolhido,
 * a busca de eventos): só os de PARAMETROS passam, e só com valor no formato esperado.
 * O login vale enquanto a aba estiver aberta (sessionStorage): fechar a aba encerra a sessão.
 */
(function () {
  'use strict';

  var C = window.GESTAO_CONFIG || {};
  var CHAVE = 'gestao-equipe-sessao';
  var NOME_DA_TELA = /^[a-z0-9][a-z0-9-]{0,150}\.html$/;
  var INICIO = 'caixa-de-entrada.html';
  var sessao = null;
  var membro = null;
  var vez = 0;
  var ultima = null; // a última tela mostrada, {html, nome}: redesenhar sem buscar de novo
  var PARAMETROS = {
    sentido: /^(devemos|nos_devem)$/,
    categoria: /^(contratual|evento|solicitacao)$/,
    contrato: /^[a-z0-9][a-z0-9-]{0,79}$/,
    evento: /^[^\u0000-\u001f]{1,200}$/,
    q: /^[^\u0000-\u001f]{1,200}$/
  };

  var $ = function (id) { return document.getElementById(id); };

  /* ---------- configuração ---------- */

  function payloadDoJwt(chave) {
    try {
      var p = chave.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(p + '==='.slice((p.length + 3) % 4)));
    } catch (e) { return null; }
  }

  function problemaDaConfiguracao() {
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(C.url || '') || /__/.test(C.url)) return 'nao-configurado';
    var k = C.anonKey || '';
    if (!k || /__/.test(k)) return 'nao-configurado';
    if (/^sb_secret_/.test(k)) return 'chave-de-servico';
    var p = k.indexOf('.') > 0 ? payloadDoJwt(k) : null;
    if (p && p.role && p.role !== 'anon') return 'chave-de-servico';
    if (!/^[a-z0-9-]{3,63}$/.test(C.bucket || '')) return 'nao-configurado';
    return '';
  }

  /* ---------- sessão ---------- */

  var guardar = {
    ler: function () { try { return JSON.parse(sessionStorage.getItem(CHAVE) || 'null'); } catch (e) { return null; } },
    por: function (v) {
      try { if (v) sessionStorage.setItem(CHAVE, JSON.stringify(v)); else sessionStorage.removeItem(CHAVE); } catch (e) { /* aba sem gravação: vale até recarregar */ }
    }
  };

  function sessaoDe(dados) {
    return {
      token: dados.access_token, renovar: dados.refresh_token,
      expira: Date.now() + Number(dados.expires_in || 3600) * 1000,
      id: dados.user && dados.user.id, email: dados.user && dados.user.email
    };
  }

  function cabecalhos(extra) {
    var h = { apikey: C.anonKey };
    if (sessao) h.Authorization = 'Bearer ' + sessao.token;
    for (var k in extra || {}) h[k] = extra[k];
    return h;
  }

  function renovar() {
    if (!sessao || !sessao.renovar) return Promise.resolve(false);
    return fetch(C.url + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: { apikey: C.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: sessao.renovar })
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.access_token) return false;
      sessao = sessaoDe(d);
      guardar.por(sessao);
      return true;
    }).catch(function () { return false; });
  }

  // Toda chamada ao Supabase passa por aqui: renova o token perto do fim e encerra a sessão num 401.
  function chamar(caminho, opcoes) {
    opcoes = opcoes || {};
    var antes = sessao && sessao.expira < Date.now() + 60000 ? renovar() : Promise.resolve(true);
    return antes.then(function () {
      if (!sessao || sessao.expira < Date.now()) { sair(true); throw new Error('sessao'); }
      return fetch(C.url + caminho, {
        method: opcoes.method || 'GET', headers: cabecalhos(opcoes.headers), body: opcoes.body,
        cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer'
      });
    }).then(function (r) {
      if (r.status === 401) { sair(true); throw new Error('sessao'); }
      return r;
    });
  }

  function entrar(email, senha) {
    return fetch(C.url + '/auth/v1/token?grant_type=password', {
      method: 'POST', headers: { apikey: C.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: senha })
    }).then(function (r) {
      if (r.status === 400 || r.status === 401) return { erro: 'credenciais' };
      if (r.status === 429) return { erro: 'muitas' };
      if (!r.ok) return { erro: 'servico' };
      return r.json().then(function (d) {
        sessao = sessaoDe(d);
        guardar.por(sessao);
        return {};
      });
    }).catch(function () { return { erro: 'rede' }; });
  }

  function sair(expirou) {
    var token = sessao && sessao.token;
    sessao = null;
    membro = null;
    ultima = null;
    guardar.por(null);
    if (token && !expirou) {
      fetch(C.url + '/auth/v1/logout', { method: 'POST', headers: { apikey: C.anonKey, Authorization: 'Bearer ' + token } })
        .catch(function () { /* o token some do navegador de qualquer jeito */ });
    }
    limparTela();
    history.replaceState(null, '', location.pathname);
    mostrarEntrada(expirou ? 'Sua sessão terminou. Entre de novo.' : '');
  }

  function carregarMembro() {
    return chamar('/rest/v1/gestao_membros?select=nome&user_id=eq.' + encodeURIComponent(sessao.id))
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (linhas) {
        membro = linhas.length ? { id: sessao.id, nome: linhas[0].nome || sessao.email, email: sessao.email } : null;
        return !!membro;
      });
  }

  /* ---------- telas ---------- */

  function limparTela() {
    Array.prototype.slice.call(document.body.childNodes).forEach(function (n) {
      if (!(n.nodeType === 1 && n.hasAttribute('data-carregador'))) n.remove();
    });
    document.querySelectorAll('style[data-tela]').forEach(function (s) { s.remove(); });
    document.body.className = '';
  }

  function mostrarEntrada(mensagem) {
    if (!mensagem && window.GestaoAbertura && window.GestaoAbertura.mostrar(function () { abrirEntrada(''); })) return;
    abrirEntrada(mensagem);
  }

  function abrirEntrada(mensagem) {
    $('carregando').hidden = true;
    $('entrada').hidden = false;
    document.title = 'Entrar · Gestão de Contratos';
    $('entrada-mensagem').textContent = mensagem || '';
    $('entrada-senha').value = '';
    $('entrada-email').focus();
  }

  function mensagemNaTela(texto, comLinkDeInicio) {
    limparTela();
    $('carregando').hidden = true;
    var m = document.createElement('main');
    m.className = 'entrada';
    var cartao = document.createElement('div');
    cartao.className = 'entrada__cartao';
    var p = document.createElement('p');
    p.textContent = texto;
    cartao.appendChild(p);
    if (comLinkDeInicio) {
      var a = document.createElement('a');
      a.href = '?p=' + INICIO;
      a.textContent = 'Voltar ao início';
      cartao.appendChild(a);
    }
    m.appendChild(cartao);
    document.body.appendChild(m);
  }

  var PROIBIDOS = 'script, iframe, frame, frameset, object, embed, base, meta, link, template, portal';

  // As telas são nossas, mas o carregador não confia nelas: nada que execute código entra na página.
  function limpar(doc) {
    doc.querySelectorAll(PROIBIDOS).forEach(function (e) { e.remove(); });
    doc.querySelectorAll('*').forEach(function (e) {
      Array.prototype.slice.call(e.attributes).forEach(function (a) {
        var n = a.name.toLowerCase();
        var v = a.value.replace(/[\s\u0000-\u001f]/g, '').toLowerCase();
        if (/^on/.test(n) || n === 'srcdoc' || n === 'formaction' || /^hx-|^data-hx/.test(n)) e.removeAttribute(a.name);
        else if (/^(href|src|action|xlink:href|poster|data|background|srcset)$/.test(n) &&
                 (/^(javascript|vbscript):/.test(v) || (/^data:/.test(v) && !(e.tagName === 'IMG' && /^data:image\/(png|jpe?g|gif|webp);/.test(v))))) e.removeAttribute(a.name);
      });
    });
  }

  // Os parâmetros conhecidos de uma consulta, só os de valor válido; o resto é ignorado.
  function parametrosLimpos(consulta) {
    var e = new URLSearchParams(consulta || '');
    var limpos = {};
    Object.keys(PARAMETROS).forEach(function (k) {
      var v = e.get(k);
      if (v !== null && PARAMETROS[k].test(v)) limpos[k] = v;
    });
    return limpos;
  }

  function enderecoDe(nome, parametros, fragmento) {
    var u = new URLSearchParams();
    u.set('p', nome);
    Object.keys(PARAMETROS).forEach(function (k) {
      if (parametros && parametros[k] && PARAMETROS[k].test(parametros[k])) u.set(k, parametros[k]);
    });
    return '?' + u.toString() + (fragmento || '');
  }

  function reescreverLinks(raiz) {
    raiz.querySelectorAll('a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      var m = /^([a-z0-9][a-z0-9-]*\.html)(\?[^#]*)?(#[A-Za-z0-9_-]*)?$/.exec(href);
      if (m && NOME_DA_TELA.test(m[1])) {
        a.setAttribute('href', enderecoDe(m[1], parametrosLimpos(m[2]), m[3]));
        a.removeAttribute('target');
      } else if (/^https?:/i.test(href)) {
        a.setAttribute('rel', 'noopener noreferrer');
        a.setAttribute('target', '_blank');
      } else if (!/^#/.test(href) && !/^mailto:/i.test(href)) {
        // Um link para fora da cópia (o site de demonstrações, uma pasta) não leva a lugar nenhum aqui.
        // Dentro de um SVG ele vira <g>: um <span> ali quebra o desenho (auditoria de 02/12/2026).
        var svg = a.namespaceURI === 'http://www.w3.org/2000/svg';
        var s = svg ? document.createElementNS(a.namespaceURI, 'g') : document.createElement('span');
        s.setAttribute('class', a.getAttribute('class') || '');
        while (a.firstChild) s.appendChild(a.firstChild);
        a.replaceWith(s);
      }
    });
  }

  function telaDaUrl() {
    var p = new URLSearchParams(location.search).get('p') || INICIO;
    return NOME_DA_TELA.test(p) ? p : INICIO;
  }

  // O texto de uma tela do armazenamento privado; null quando a cópia não a tem.
  function texto(nome) {
    if (!NOME_DA_TELA.test(nome || '')) return Promise.resolve(null);
    return chamar('/storage/v1/object/authenticated/' + encodeURIComponent(C.bucket) + '/' + encodeURIComponent(nome))
      .then(function (r) {
        if (r.status === 400 || r.status === 404) return null;
        if (!r.ok) throw new Error('tela ' + r.status);
        return r.text();
      });
  }

  function abrir(nome, fragmento) {
    var minha = ++vez;
    if (!NOME_DA_TELA.test(nome)) nome = INICIO;
    return texto(nome)
      .then(function (html) {
        if (minha !== vez) return;
        if (html === null) { ultima = null; mensagemNaTela('Esta tela não faz parte da cópia.', true); return; }
        ultima = { html: html, nome: nome };
        mostrarTela(html, nome, fragmento);
      })
      .catch(function (e) {
        if (minha !== vez || e.message === 'sessao') return;
        mensagemNaTela('A tela não pôde ser carregada. Confira a conexão e tente de novo.', true);
      });
  }

  function mostrarTela(html, nome, fragmento) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    limpar(doc);
    reescreverLinks(doc.body);
    limparTela();
    $('entrada').hidden = true;
    $('senha-nova').hidden = true;
    $('carregando').hidden = true;
    doc.querySelectorAll('head style').forEach(function (s) {
      var novo = document.createElement('style');
      novo.setAttribute('data-tela', '');
      novo.textContent = s.textContent;
      document.head.appendChild(novo);
    });
    document.body.className = doc.body.className;
    Array.prototype.slice.call(doc.body.childNodes).forEach(function (n) {
      document.body.appendChild(document.adoptNode(n));
    });
    document.title = (doc.title || 'Gestão de Contratos').trim();
    if (membro) document.querySelectorAll('.pessoa__nome').forEach(function (n) { n.textContent = membro.nome; });
    if (window.GestaoAcoes) window.GestaoAcoes.iniciar(nome);
    /* Depois de iniciar: acoes.js reescreve a faixa da cópia, que no celular ganha uma linha. A faixa fica presa no
       alto, então o começo do alvo desce para baixo dela. */
    var alvo = fragmento && document.getElementById(fragmento.slice(1));
    if (alvo) {
      alvo.scrollIntoView();
      var faixa = document.querySelector('.clicavel-faixa');
      if (faixa) window.scrollBy(0, -(faixa.offsetHeight + 12));
    } else window.scrollTo(0, 0);
  }

  function navegar(nome, fragmento, empilhar, parametros) {
    if (empilhar) history.pushState(null, '', enderecoDe(nome, parametros, fragmento));
    return abrir(nome, fragmento);
  }

  // A mesma tela de novo, do HTML guardado, no mesmo ponto da rolagem: depois de desfazer uma ação ou de trocar
  // um filtro que a tela aplica no navegador. As ações são lidas de novo do servidor (GestaoAcoes.iniciar).
  function redesenhar() {
    if (!ultima || !sessao) return;
    var y = window.scrollY;
    mostrarTela(ultima.html, ultima.nome, '');
    window.scrollTo(0, y);
  }

  // Abre `nome` com `parametros` no endereço; a mesma tela só é redesenhada.
  function ir(nome, parametros, opcoes) {
    if (!sessao || !NOME_DA_TELA.test(nome || '')) return;
    var endereco = enderecoDe(nome, parametros, '');
    if (opcoes && opcoes.substituir) history.replaceState(null, '', endereco);
    else history.pushState(null, '', endereco);
    if (ultima && ultima.nome === nome) redesenhar();
    else abrir(nome, '');
  }

  document.addEventListener('click', function (ev) {
    if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    var a = ev.target.closest && ev.target.closest('a[href^="?p="]');
    if (!a || !sessao) return;
    var m = /^\?p=([a-z0-9][a-z0-9-]*\.html)(&[^#]*)?(#[A-Za-z0-9_-]*)?$/.exec(a.getAttribute('href'));
    if (!m) return;
    ev.preventDefault();
    navegar(m[1], m[3] || '', true, parametrosLimpos(m[2]));
  });

  // Nenhum formulário da cópia vai a lugar nenhum; o de entrada e as ações tratam o próprio envio.
  document.addEventListener('submit', function (ev) { ev.preventDefault(); }, true);

  window.addEventListener('popstate', function () {
    if (sessao && membro) abrir(telaDaUrl(), location.hash);
  });

  /* ---------- entrada ---------- */

  var MENSAGEM = {
    credenciais: 'E-mail ou senha não conferem.',
    muitas: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
    servico: 'O serviço não respondeu. Tente de novo em instantes.',
    rede: 'Sem conexão com o serviço. Confira a internet e tente de novo.'
  };

  function depoisDeEntrar() {
    return carregarMembro().then(function (ok) {
      if (!ok) {
        sair(false);
        $('entrada-mensagem').textContent = 'Esta conta não tem acesso a esta plataforma.';
        return;
      }
      $('entrada').hidden = true;
      return abrir(telaDaUrl(), location.hash);
    }).catch(function (e) {
      if (e.message !== 'sessao') mostrarEntrada(MENSAGEM.rede);
    });
  }

  /* ---------- senha nova pelo link de uso único ---------- */

  var SENHA_MINIMA = 12;
  var MENSAGEM_SENHA = {
    curta: 'A senha precisa ter pelo menos ' + SENHA_MINIMA + ' caracteres.',
    diferentes: 'As duas senhas não são iguais.',
    link: 'Este link já foi usado ou passou do prazo. Escreva para info@regenstudio.world e você recebe um novo.',
    fraca: 'O serviço recusou esta senha. Escolha outra, mais longa.',
    mesma: 'Esta é a senha que você já tinha. Escolha uma nova.',
    muitas: MENSAGEM.muitas,
    servico: MENSAGEM.servico,
    rede: MENSAGEM.rede
  };

  // O token do link vira sessão só no envio do formulário, uma vez; uma senha recusada depois disso usa a mesma sessão.
  function salvarSenhaNova(tokenHash, senha, sessaoDoLink) {
    var comSessao = sessaoDoLink ? Promise.resolve({ sessao: sessaoDoLink }) :
      fetch(C.url + '/auth/v1/verify', {
        method: 'POST', headers: { apikey: C.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'recovery', token_hash: tokenHash })
      }).then(function (r) {
        if (r.status === 429) return { erro: 'muitas' };
        if (r.status >= 400 && r.status < 500) return { erro: 'link' };
        if (!r.ok) return { erro: 'servico' };
        return r.json().then(function (d) { return d.access_token ? { sessao: sessaoDe(d) } : { erro: 'link' }; });
      });
    return comSessao.then(function (v) {
      if (v.erro) return v;
      return fetch(C.url + '/auth/v1/user', {
        method: 'PUT', headers: { apikey: C.anonKey, Authorization: 'Bearer ' + v.sessao.token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: senha })
      }).then(function (r) {
        if (r.ok) return { sessao: v.sessao, ok: true };
        return r.json().catch(function () { return {}; }).then(function (d) {
          var codigo = d.error_code || d.code;
          return { sessao: v.sessao, erro: codigo === 'same_password' ? 'mesma' : r.status === 422 ? 'fraca' : r.status === 429 ? 'muitas' : 'servico' };
        });
      });
    }).catch(function () { return { erro: 'rede' }; });
  }

  function mostrarSenhaNova(tokenHash) {
    var sessaoDoLink = null;
    $('carregando').hidden = true;
    $('entrada').hidden = true;
    $('senha-nova').hidden = false;
    document.title = 'Crie a sua senha · Gestão de Contratos';
    $('senha-nova-1').focus();
    $('senha-nova-mostrar').addEventListener('change', function (ev) {
      $('senha-nova-1').type = $('senha-nova-2').type = ev.target.checked ? 'text' : 'password';
    });
    $('senha-nova-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var senha = $('senha-nova-1').value;
      var msg = $('senha-nova-mensagem');
      msg.textContent = '';
      if (senha.length < SENHA_MINIMA) { msg.textContent = MENSAGEM_SENHA.curta; return; }
      if (senha !== $('senha-nova-2').value) { msg.textContent = MENSAGEM_SENHA.diferentes; return; }
      $('senha-nova-botao').disabled = true;
      salvarSenhaNova(tokenHash, senha, sessaoDoLink).then(function (r) {
        $('senha-nova-botao').disabled = false;
        if (r.sessao) sessaoDoLink = r.sessao;
        if (r.erro) { msg.textContent = MENSAGEM_SENHA[r.erro]; return; }
        $('senha-nova-1').value = $('senha-nova-2').value = '';
        sessao = r.sessao;
        guardar.por(sessao);
        $('senha-nova').hidden = true;
        return depoisDeEntrar();
      });
    });
  }

  function iniciar() {
    var problema = problemaDaConfiguracao();
    if (problema) {
      $('carregando').hidden = true;
      mensagemNaTela(problema === 'chave-de-servico'
        ? 'Configuração recusada: esta página só aceita a chave pública do Supabase.'
        : 'Esta página ainda não foi configurada.', false);
      return;
    }
    $('entrada-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var email = $('entrada-email').value.trim().toLowerCase();
      var senha = $('entrada-senha').value;
      $('entrada-mensagem').textContent = '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !senha) {
        $('entrada-mensagem').textContent = 'Preencha o e-mail e a senha.';
        return;
      }
      $('entrada-botao').disabled = true;
      entrar(email, senha).then(function (r) {
        $('entrada-botao').disabled = false;
        if (r.erro) {
          $('entrada-mensagem').textContent = MENSAGEM[r.erro];
          $('entrada-senha').value = '';
          return;
        }
        return depoisDeEntrar();
      });
    });
    var link = /^#definir-senha=([a-f0-9]{20,128})$/.exec(location.hash);
    if (link) {
      // O token sai do endereço e do histórico antes de qualquer outra coisa; quem estava logado nesta aba sai.
      history.replaceState(null, '', location.pathname);
      sessao = null;
      guardar.por(null);
      mostrarSenhaNova(link[1]);
      return;
    }
    sessao = guardar.ler();
    if (!sessao) { mostrarEntrada(''); return; }
    (sessao.expira > Date.now() + 60000 ? Promise.resolve(true) : renovar()).then(function (ok) {
      if (!ok) { sessao = null; guardar.por(null); mostrarEntrada(''); return; }
      depoisDeEntrar();
    });
  }

  window.GestaoEquipe = Object.freeze({
    chamar: chamar,
    // Só o texto, sem pôr na página e sem limpar: quem chama lê dele dados, nunca HTML (acoes.js: ids-anteriores.html).
    texto: texto,
    membro: function () { return membro; },
    sair: function () { sair(false); },
    inicio: function () { return '?p=' + INICIO; },
    parametro: function (k) { return parametrosLimpos(location.search)[k] || ''; },
    ir: ir,
    redesenhar: redesenhar,
    // Põe no endereço os parâmetros de um filtro aplicado na tela, sem abrir de novo (recarregar o mantém).
    marcar: function (parametros) {
      if (ultima) history.replaceState(null, '', enderecoDe(ultima.nome, parametros, ''));
    }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
