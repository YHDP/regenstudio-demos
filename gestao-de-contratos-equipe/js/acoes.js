// Copyright 2024-2026 Regen Studio B.V.
// Licensed under PolyForm Noncommercial 1.0.0 — see LICENSE
/* Gestão de Contratos (equipe): as ações nas telas.
 *
 * As telas são cópias da plataforma (ver app.js). Este arquivo liga um conjunto de ações (mudar a
 * situação de um vencimento, registrar aviso, criar tarefa, comentar, anexar link, atribuir responsável,
 * conferir campos, responder a revisão da leitura, tirar da agenda, registrar entrada e evento, ligar
 * risco) e grava cada uma na tabela gestao_acoes do Supabase, que só pessoas da lista de membros leem e
 * escrevem (RLS). Toda a equipe vê o que cada pessoa fez, com o nome dela e a hora do servidor.
 * O que a pessoa digita entra na tela sempre como texto (textContent), nunca como HTML.
 */
(function () {
  'use strict';

  var MAXIMO = 1000;
  var acoes = [];
  var pagina = 'index.html';
  var vez = 0;
  var api = function () { return window.GestaoEquipe; };

  var ROTULO_SITUACAO = {
    nao_iniciada: 'Não iniciada', em_andamento: 'Em andamento', entregue: 'Entregue',
    verificada: 'Verificada', descumprida: 'Descumprida', sanada: 'Sanada', dispensada: 'Dispensada',
    aguardando_terceiro: 'Aguardando terceiro', prazo_renegociado: 'Prazo renegociado'
  };
  var VERBO_SITUACAO = {
    em_andamento: 'Iniciou', entregue: 'Marcou como entregue', descumprida: 'Marcou como descumprida',
    dispensada: 'Dispensou', verificada: 'Verificou', sanada: 'Marcou como sanada',
    aguardando_terceiro: 'Pôs em aguardando terceiro', prazo_renegociado: 'Renegociou'
  };

  /* ---------- gravação ---------- */

  function ler() {
    return acoes;
  }

  var HORA = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  // Uma linha da tabela vira a ação que o resto do arquivo conhece. Autor e hora vêm do servidor.
  function daLinha(l) {
    var a = (l.dados && typeof l.dados === 'object') ? l.dados : {};
    a.tipo = l.tipo;
    a.pagina = l.pagina;
    a.id = l.id;
    a.criadoPor = l.criado_por;
    a.autor = (l.autor && l.autor.nome) || 'Pessoa da equipe';
    a.quando = HORA.format(new Date(l.criado_em)).replace(', ', ' às ');
    return a;
  }

  function carregar() {
    return api().chamar('/rest/v1/gestao_acoes?select=id,pagina,tipo,dados,criado_em,criado_por,autor:gestao_membros(nome)' +
      '&order=criado_em.desc&limit=' + MAXIMO)
      .then(function (r) {
        if (!r.ok) throw new Error('ler ' + r.status);
        return r.json();
      })
      .then(function (linhas) { acoes = linhas.reverse().map(daLinha); });
  }

  function novaAcao(acao) {
    var dados = {};
    for (var k in acao) if (k !== 'tipo') dados[k] = acao[k];
    dados.titulo = tituloDaPagina();
    return api().chamar('/rest/v1/gestao_acoes?select=id,pagina,tipo,dados,criado_em,criado_por,autor:gestao_membros(nome)', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({ pagina: pagina, tipo: acao.tipo, dados: dados })
    }).then(function (r) {
      if (!r.ok) throw new Error('gravar ' + r.status);
      return r.json();
    }).then(function (linhas) {
      var a = daLinha(linhas[0]);
      acoes.push(a);
      return a;
    });
  }

  /* ---------- ajudantes ---------- */

  function el(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto != null) n.textContent = texto;
    return n;
  }

  function campo(form, nome) {
    var c = form.querySelector('[name="' + nome + '"]');
    if (!c) return '';
    if (c.type === 'radio') {
      var marcado = form.querySelector('[name="' + nome + '"]:checked');
      return marcado ? marcado.value : '';
    }
    return (c.value || '').trim();
  }

  function rotuloDaOpcao(form, nome) {
    var c = form.querySelector('select[name="' + nome + '"]');
    if (!c || c.selectedIndex < 0) return '';
    return c.options[c.selectedIndex].text.trim();
  }

  var autorAtual = '';

  // Quem fez a ação que está sendo posta na tela (o nome da lista de membros, vindo do servidor).
  function quem() {
    return autorAtual || 'Pessoa da equipe';
  }

  function tituloDaPagina() {
    var h = document.querySelector('main h1');
    return h ? h.textContent.trim().replace(/\s+/g, ' ') : document.title;
  }

  function dataBR(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
  }

  function linkSeguro(url) {
    try {
      var u = new URL(url);
      return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
    } catch (e) {
      return '';
    }
  }

  function alvoDe(form) {
    return {
      contrato_id: campo(form, 'contrato_id'), obrigacao_id: campo(form, 'obrigacao_id'),
      marco_id: campo(form, 'marco_id'), ocorrencia_id: campo(form, 'ocorrencia_id'),
      tarefa_id: campo(form, 'tarefa_id')
    };
  }

  function mesmoAlvo(a, b) {
    return ['contrato_id', 'obrigacao_id', 'marco_id', 'ocorrencia_id', 'tarefa_id'].every(function (k) {
      return (a[k] || '') === (b[k] || '');
    });
  }

  function anunciar(texto) {
    var r = document.getElementById('demo-anuncio');
    if (!r) return;
    r.textContent = '';
    window.setTimeout(function () { r.textContent = texto; }, 30);
    r.classList.add('demo-anuncio--visivel');
    window.clearTimeout(anunciar.t);
    anunciar.t = window.setTimeout(function () { r.classList.remove('demo-anuncio--visivel'); }, 3200);
  }

  function erroNoForm(form, texto) {
    var p = form.querySelector('.demo-erro');
    if (!p) {
      p = el('p', 'aviso aviso--erro demo-erro');
      p.setAttribute('role', 'alert');
      form.appendChild(p);
    }
    p.textContent = texto;
  }

  function limparErro(form) {
    var p = form.querySelector('.demo-erro');
    if (p) p.remove();
  }

  function obrigatoriosVazios(form) {
    var faltam = [];
    form.querySelectorAll('[required], [aria-required="true"]').forEach(function (c) {
      if (c.disabled || c.type === 'hidden' || c.type === 'file') return;
      if (c.type === 'radio') {
        if (!form.querySelector('[name="' + c.name + '"]:checked')) faltam.push(c);
        return;
      }
      if (!(c.value || '').trim()) faltam.push(c);
    });
    return faltam;
  }

  function ocorrenciaDaPagina() {
    var m = /^ocorrencias-([0-9a-f-]{36})\.html$/.exec(pagina);
    return m ? m[1] : '';
  }

  function ocorrenciaDoForm(form) {
    // A escolha de situação da linha da Caixa (02/12/2026) mora no popover oc-<id>-situacao.
    var pop = form.closest('[id^="oc-"][id$="-situacao"]');
    if (pop) return pop.id.slice(3, -'-situacao'.length);
    var p = ocorrenciaDaPagina();
    if (p && form.closest('#acoes, #avisos')) return p;
    var b = form.querySelector('button[id^="oc-"]');
    var m = b && /^oc-([0-9a-f-]{36})-acao$/.exec(b.id);
    if (m) return m[1];
    var linha = form.closest('tr, li, article');
    var a = linha && linha.querySelector('a[href^="ocorrencias-"]');
    m = a && /ocorrencias-([0-9a-f-]{36})\.html/.exec(a.getAttribute('href'));
    return m ? m[1] : p;
  }

  function botaoPrincipal(form) {
    var bs = form.querySelectorAll('button');
    return bs.length ? bs[bs.length - 1] : null;
  }

  function ligar(botao) {
    if (!botao) return;
    botao.disabled = false;
    botao.removeAttribute('disabled');
    botao.removeAttribute('title');
  }

  function nota(depoisDe, chave, texto) {
    var id = 'demo-nota-' + chave;
    var n = document.getElementById(id);
    if (!n) {
      n = el('p', 'campo__nota demo-nota');
      n.id = id;
      depoisDe.insertAdjacentElement('afterend', n);
    }
    n.textContent = texto;
    return n;
  }

  /* ---------- tipos de ação: reconhecer o formulário ---------- */

  function tipoDoForm(form) {
    var c = form.classList;
    if (c.contains('tarefas__nova')) return 'tarefa';
    if (c.contains('comentarios__form')) return 'comentario';
    if (c.contains('evidencias__form')) return 'evidencia';
    if (c.contains('atribuicao__formulario')) return 'atribuicao';
    if (c.contains('riscos__form')) return 'risco';
    if (c.contains('evidencias__form-retirar') && form.querySelector('[name="chave"]')) return 'risco-desligar';
    if (c.contains('campo__form') && campo(form, 'acao') === 'confirmar') return 'conferir';
    if (c.contains('painel-resumo__form')) return 'conferir-todos';
    if (c.contains('caixa__formulario')) return 'caixa';
    if (form.id === 'aviso') return 'aviso';
    if (form.id === 'revisao-lote') return 'revisao-lote';
    if (c.contains('revisao-form') && form.querySelector('[name="ativa"]')) return 'agenda';
    if (c.contains('revisao-form') && form.querySelector('[name="resposta"]')) return 'revisao-resposta';
    if (c.contains('revisao-form') && form.querySelector('[name="campo"]') && form.closest('.revisao-item')) return 'revisao-item';
    if (form.querySelector('[name="para"]') && form.querySelector('[name="de"]')) return 'situacao';
    if (form.querySelector('[name="evento"]') && form.querySelector('[name="data"]')) return 'evento';
    return null;
  }

  /* ---------- montar a ação a partir do formulário ---------- */

  function montar(tipo, form, botao) {
    var a = { tipo: tipo };
    switch (tipo) {
      case 'situacao':
        a.ocorrencia = ocorrenciaDoForm(form);
        // Na escolha da linha, cada situação é um botão com name="para"; no detalhe, um campo oculto.
        a.para = (botao && botao.name === 'para' && botao.value) || campo(form, 'para');
        a.motivo = campo(form, 'motivo');
        a.comQuem = campo(form, 'com_quem');
        a.prazoAcordado = campo(form, 'prazo_acordado');
        a.resumo = (VERBO_SITUACAO[a.para] || 'Mudou a situação') + ' o vencimento' +
          (a.comQuem ? ', com ' + a.comQuem : '') +
          (a.prazoAcordado ? ', nova data ' + dataBR(a.prazoAcordado) : '') +
          (a.motivo ? '. ' + (form.closest('[id$="-situacao"]') ? 'Nota: ' : 'Motivo: ') + a.motivo : '');
        a.ocorrenciaTitulo = ocorrenciaDaPagina() ? tituloDaPagina() : textoDaLinha(form);
        break;
      case 'aviso':
        a.ocorrencia = ocorrenciaDoForm(form);
        a.direcao = campo(form, 'direcao');
        a.data = campo(form, 'data');
        a.contraparte = campo(form, 'contraparte');
        a.cura = campo(form, 'cura_n') ? campo(form, 'cura_n') + ' ' + rotuloDaOpcao(form, 'cura_unidade') : '';
        a.nota = campo(form, 'nota');
        a.resumo = 'Registrou um aviso de descumprimento ' + (a.direcao === 'enviado' ? 'enviado a ' : 'recebido de ') + a.contraparte;
        break;
      case 'tarefa':
        a.alvo = alvoDe(form);
        a.titulo_tarefa = campo(form, 'titulo');
        a.prazo = campo(form, 'prazo');
        a.descricao = campo(form, 'descricao');
        a.sobre = rotuloDaOpcao(form, 'sobre');
        a.resumo = 'Criou a tarefa "' + a.titulo_tarefa + '"';
        break;
      case 'comentario':
        a.alvo = alvoDe(form);
        a.texto = campo(form, 'texto');
        a.sobre = rotuloDaOpcao(form, 'sobre');
        a.resumo = 'Comentou: "' + a.texto.slice(0, 80) + (a.texto.length > 80 ? '…' : '') + '"';
        break;
      case 'evidencia':
        a.alvo = alvoDe(form);
        a.link = linkSeguro(campo(form, 'link'));
        a.arquivo = '';
        a.descricao = campo(form, 'descricao');
        a.sobre = rotuloDaOpcao(form, 'sobre');
        a.resumo = 'Anexou ' + (a.arquivo ? 'o arquivo ' + a.arquivo : 'o link ' + a.link);
        break;
      case 'atribuicao':
        a.obrigacao = campo(form, 'obrigacao_id');
        a.marco = campo(form, 'marco_id');
        a.qual = campo(form, 'campo');
        var sel = form.querySelector('select');
        a.nomeCampo = sel ? sel.name : '';
        a.valor = sel ? sel.value : '';
        a.pessoa = sel ? rotuloDaOpcao(form, sel.name) : '';
        a.resumo = (a.qual === 'substituto' ? 'Definiu o substituto: ' : 'Definiu o responsável: ') + a.pessoa;
        break;
      case 'risco':
        a.chave = campo(form, 'chave');
        a.rotulo = rotuloDaOpcao(form, 'chave');
        a.resumo = 'Ligou o risco ou limite ' + a.rotulo;
        break;
      case 'risco-desligar':
        a.chave = campo(form, 'chave');
        a.motivo = campo(form, 'motivo');
        a.resumo = 'Desligou um risco desta obrigação. Motivo: ' + a.motivo;
        break;
      case 'conferir':
        a.campo = (botao.id || '').replace(/^campo-/, '').replace(/-foco$/, '');
        var rot = document.getElementById('campo-' + a.campo + '-rotulo');
        a.rotulo = rot ? rot.textContent.trim() : a.campo;
        a.resumo = 'Conferiu o campo ' + a.rotulo;
        break;
      case 'conferir-todos':
        a.campos = Array.prototype.map.call(form.querySelectorAll('[name="campo"]'), function (c) { return c.value; });
        a.resumo = 'Conferiu ' + a.campos.length + ' campos de uma vez';
        break;
      case 'revisao-item':
      case 'revisao-resposta':
        var li = form.closest('.revisao-item');
        a.item = li ? li.id : '';
        a.resposta = (botao.textContent || '').trim();
        if (tipo === 'revisao-resposta') {
          a.motivo = campo(form, 'motivo');
          a.classificacao = rotuloDaOpcao(form, 'classificacao');
        }
        var t = li && li.querySelector('.revisao-item__titulo');
        a.resumo = 'Revisão da leitura: "' + a.resposta + '" em ' + (t ? t.textContent.trim().replace(/\s+/g, ' ') : 'um item');
        break;
      case 'revisao-lote':
        a.itens = [];
        document.querySelectorAll('.revisao-item--aberto').forEach(function (li) {
          var m = li.querySelector('.revisao-item__lote input[type="checkbox"]:checked');
          if (m && li.id) a.itens.push(li.id);
        });
        a.resposta = 'Confirmar';
        a.resumo = 'Revisão da leitura: confirmou ' + a.itens.length + ' itens num lote';
        break;
      case 'agenda':
        a.ativa = campo(form, 'ativa');
        a.motivo = campo(form, 'motivo');
        a.resumo = (a.ativa === '0' ? 'Tirou a obrigação da agenda' : 'Voltou a obrigação para a agenda') +
          (a.motivo ? '. Motivo: ' + a.motivo : '');
        break;
      case 'caixa':
        a.tipoEntrada = rotuloDaOpcao(form, 'tipo');
        a.origem = rotuloDaOpcao(form, 'origem');
        a.recebida = campo(form, 'recebida_em');
        a.titulo_entrada = campo(form, 'titulo');
        a.texto = campo(form, 'texto');
        a.contrato = rotuloDaOpcao(form, 'contrato');
        a.prazo = campo(form, 'prazo');
        a.resumo = 'Registrou na caixa: "' + a.titulo_entrada + '"';
        break;
      case 'evento':
        a.contrato = campo(form, 'contrato');
        a.evento = campo(form, 'evento') === '__outro__' ? campo(form, 'nome') : rotuloDaOpcao(form, 'evento').replace(/\s*\(\d+ obrigaç(ão|ões)\)$/, '');
        a.data = campo(form, 'data');
        a.nota = campo(form, 'nota');
        a.resumo = 'Registrou o evento "' + a.evento + '" em ' + dataBR(a.data) + ' (' + a.contrato + ')';
        break;
    }
    return a;
  }

  function textoDaLinha(form) {
    var linha = form.closest('tr, li, article');
    // O nome da obrigação na linha da Caixa; senão o link da linha (o app.js reescreve os endereços para ?p=…).
    var a = linha && (linha.querySelector('.ocorrencia__nome') ||
      linha.querySelector('a[href*="ocorrencias-"], a[href*="obrigacoes-"]'));
    return a ? a.textContent.trim().replace(/\s+/g, ' ') : tituloDaPagina();
  }

  function validar(tipo, form, a) {
    var faltam = obrigatoriosVazios(form);
    if (tipo === 'evidencia') {
      faltam = faltam.filter(function (c) { return c.name !== 'link'; });
      if (!a.link) return 'Aqui só vale o link: escreva um endereço que comece com https://.';
    }
    if (tipo === 'revisao-lote' && !a.itens.length) return 'Marque primeiro os itens que entram no lote.';
    if (tipo === 'evento' && !a.evento) return 'Escolha o evento ou escreva o nome do outro evento.';
    if (faltam.length) {
      faltam[0].focus();
      var rot = faltam[0].id && document.querySelector('label[for="' + faltam[0].id + '"]');
      return 'Preencha ' + (rot ? '"' + rot.textContent.replace(/\s*\*$/, '').trim() + '"' : 'o campo obrigatório') + ' antes de continuar.';
    }
    return '';
  }

  /* ---------- aplicar uma ação na tela ---------- */

  function aplicar(a) {
    autorAtual = a.autor;
    try {
      (APLICAR[a.tipo] || function () {})(a);
    } catch (e) {
      /* uma ação antiga que não encaixa nesta tela não pode quebrar a página */
    }
  }

  function trocarChip(chip, para) {
    if (!chip || !ROTULO_SITUACAO[para]) return;
    var extra = chip.nextElementSibling;
    if (extra && extra.classList.contains('demo-chip-extra')) extra.remove();
    var original = chip.getAttribute('data-demo-original') || (chip.className.match(/chip--estado-([a-z_]+)/) || [])[1];
    chip.setAttribute('data-demo-original', original);
    if (para === 'em_andamento' && (original === 'atrasada' || original === 'vence_em_breve')) {
      chip.className = chip.className.replace(/chip--estado-[a-z_]+/, 'chip--estado-' + original);
      chip.textContent = ROTULO_SITUACAO[original] || (original === 'atrasada' ? 'Atrasada' : 'Vence em breve');
      var mais = el('span', chip.className.replace(/chip--estado-[a-z_]+/, 'chip--estado-em_andamento') + ' demo-chip-extra', 'Em andamento');
      chip.insertAdjacentElement('afterend', mais);
      return;
    }
    chip.className = chip.className.replace(/chip--estado-[a-z_]+/, 'chip--estado-' + para);
    chip.textContent = ROTULO_SITUACAO[para];
    chip.setAttribute('data-demo', 'alterado');
  }

  var ABERTA = ['em_andamento', 'entregue', 'descumprida', 'dispensada', 'aguardando_terceiro', 'prazo_renegociado'];
  var PROXIMAS = {
    nao_iniciada: ABERTA,
    em_andamento: ABERTA.slice(1),
    aguardando_terceiro: ['em_andamento', 'entregue', 'descumprida', 'dispensada', 'prazo_renegociado'],
    prazo_renegociado: ['em_andamento', 'entregue', 'descumprida', 'dispensada', 'aguardando_terceiro'],
    entregue: [], descumprida: [], dispensada: [], verificada: [], sanada: []
  };

  function botoesDaSituacao(para) {
    var secao = document.getElementById('acoes');
    if (!secao) return;
    var validas = PROXIMAS[para] || [];
    secao.querySelectorAll('form').forEach(function (f) {
      var de = f.querySelector('[name="de"]');
      if (de) de.value = para;
      f.hidden = validas.indexOf(campo(f, 'para')) < 0;
    });
    var aviso = document.getElementById('aviso');
    if (aviso) aviso.hidden = validas.indexOf('descumprida') < 0;
    if (!validas.length) {
      nota(secao.querySelector('h2'), 'encerrada', 'Nesta cópia a situação ' + ROTULO_SITUACAO[para] +
        ' não muda mais. Para desfazer, use "Apagar as minhas ações" em "Ações da equipe".');
    }
  }

  function situacaoNaTela(id, para) {
    if (!id) return;
    if (ocorrenciaDaPagina() === id) {
      botoesDaSituacao(para);
      var dts = document.querySelectorAll('.detalhe__dados dt');
      dts.forEach(function (dt) {
        if (dt.textContent.trim() === 'Situação') trocarChip(dt.parentNode.querySelector('.chip'), para);
      });
    }
    document.querySelectorAll('a[href^="ocorrencias-' + id + '"]').forEach(function (link) {
      var linha = link.closest('.situacao-do-marco, tr, li, article');
      if (!linha) return;
      trocarChip(linha.querySelector('[class*="chip--estado-"]'), para);
      linha.querySelectorAll('.acoes-linha__form').forEach(function (f) {
        f.hidden = true;
        var feito = linha.querySelector('.demo-feito');
        if (!feito) {
          feito = el('span', 'demo-feito');
          f.insertAdjacentElement('afterend', feito);
        }
        feito.textContent = ROTULO_SITUACAO[para] + ' ✓';
        feito.title = 'Gravado para a equipe';
      });
    });
    var escolha = document.getElementById('oc-' + id + '-situacao');
    if (escolha) {
      if (escolha.matches(':popover-open')) escolha.hidePopover();
      document.querySelectorAll('[popovertarget="oc-' + id + '-situacao"]').forEach(function (b) { b.hidden = true; });
    }
    var botao = document.getElementById('oc-' + id + '-acao');
    if (botao) {
      var f = botao.closest('form');
      if (f) {
        var feito = f.nextElementSibling && f.nextElementSibling.classList.contains('demo-feito')
          ? f.nextElementSibling : el('span', 'demo-feito');
        feito.textContent = ROTULO_SITUACAO[para] + ' ✓';
        feito.title = 'Gravado para a equipe';
        if (!feito.parentNode) f.insertAdjacentElement('afterend', feito);
      }
      if (f) f.hidden = true;
    }
  }

  function historicoNaTela(a, cabeca, detalhe) {
    if (ocorrenciaDaPagina() !== a.ocorrencia) return;
    var secao = document.getElementById('historico');
    if (!secao) return;
    var lista = secao.querySelector('ol.demo-historico');
    if (!lista) {
      var vazio = secao.querySelector('.agenda__vazia');
      if (vazio) vazio.hidden = true;
      lista = el('ol', 'historico__lista demo-historico');
      secao.appendChild(lista);
    }
    var li = el('li', 'historico__item historico__item--alteracao');
    var p = el('p', 'historico__cabeca');
    p.appendChild(el('strong', 'historico__acao', cabeca));
    p.appendChild(document.createTextNode(' por ' + quem() + ', ' + a.quando));
    li.appendChild(p);
    if (detalhe) li.appendChild(el('p', 'historico__motivo', detalhe));
    lista.insertBefore(li, lista.firstChild);
  }

  function listaDaSecao(secao, tagLista, classeLista) {
    var lista = secao.querySelector(tagLista + '.demo-lista');
    if (!lista) {
      var vazio = secao.querySelector('.tarefas__vazio');
      if (vazio) vazio.hidden = true;
      lista = el(tagLista, classeLista + ' painel demo-lista');
      var titulo = secao.querySelector('h2');
      if (titulo) titulo.insertAdjacentElement('afterend', lista); else secao.prepend(lista);
    }
    return lista;
  }

  function secaoDoAlvo(seletorForm, alvo) {
    var achada = null;
    document.querySelectorAll(seletorForm).forEach(function (f) {
      if (!achada && mesmoAlvo(alvoDe(f), alvo)) achada = f.closest('section');
    });
    return achada;
  }

  var APLICAR = {
    situacao: function (a) {
      situacaoNaTela(a.ocorrencia, a.para);
      historicoNaTela(a, ROTULO_SITUACAO[a.para] || 'Situação alterada', a.motivo ? 'Motivo: ' + a.motivo : '');
    },
    aviso: function (a) {
      situacaoNaTela(a.ocorrencia, 'descumprida');
      historicoNaTela(a, 'Descumprida', 'Aviso ' + (a.direcao === 'enviado' ? 'enviado' : 'recebido') + ' em ' + dataBR(a.data));
      if (ocorrenciaDaPagina() !== a.ocorrencia) return;
      var secao = document.getElementById('avisos');
      if (!secao) return;
      var vazio = secao.querySelector('.agenda__vazia');
      if (vazio) vazio.hidden = true;
      var lista = listaDaSecao(secao, 'ul', 'evidencias__lista');
      var li = el('li', 'evidencias__item');
      li.appendChild(el('p', 'evidencias__topo', 'Aviso ' + (a.direcao === 'enviado' ? 'enviado a ' : 'recebido de ') + a.contraparte + ' em ' + dataBR(a.data)));
      li.appendChild(el('p', 'evidencias__descricao', a.cura ? 'Prazo de cura: ' + a.cura + '.' : 'Sem prazo de cura.'));
      if (a.nota) li.appendChild(el('p', 'evidencias__descricao', a.nota));
      li.appendChild(el('p', 'evidencias__meta', 'Registrado por ' + quem() + ' em ' + a.quando));
      lista.appendChild(li);
    },
    tarefa: function (a) {
      var secao = secaoDoAlvo('form.tarefas__nova', a.alvo);
      if (!secao) return;
      var lista = listaDaSecao(secao, 'ul', 'evidencias__lista');
      var li = el('li', 'evidencias__item');
      var topo = el('p', 'evidencias__topo');
      topo.appendChild(el('strong', 'tarefas__nome', a.titulo_tarefa));
      topo.appendChild(el('span', 'chip chip--tarefa-aberta', 'Aberta'));
      if (a.sobre) topo.appendChild(el('span', 'evidencias__sobre', a.sobre));
      li.appendChild(topo);
      if (a.descricao) li.appendChild(el('p', 'evidencias__descricao', a.descricao));
      li.appendChild(el('p', 'evidencias__meta', (a.prazo ? 'Prazo ' + dataBR(a.prazo) + ' · ' : 'Sem prazo · ') + 'criada por ' + quem() + ' em ' + a.quando));
      lista.appendChild(li);
    },
    comentario: function (a) {
      var secao = secaoDoAlvo('form.comentarios__form', a.alvo);
      if (!secao) return;
      var lista = listaDaSecao(secao, 'ol', 'comentarios__lista');
      var li = el('li', 'comentarios__item');
      var topo = el('p', 'comentarios__topo');
      topo.appendChild(el('span', 'comentarios__autor', quem()));
      topo.appendChild(el('span', 'comentarios__quando', a.quando));
      if (a.sobre) topo.appendChild(el('span', 'comentarios__sobre', a.sobre));
      li.appendChild(topo);
      li.appendChild(el('p', 'comentarios__texto', a.texto));
      lista.appendChild(li);
    },
    evidencia: function (a) {
      var secao = secaoDoAlvo('form.evidencias__form', a.alvo);
      if (!secao) return;
      var lista = listaDaSecao(secao, 'ul', 'evidencias__lista');
      var li = el('li', 'evidencias__item');
      var topo = el('p', 'evidencias__topo');
      if (a.link) {
        var link = el('a', 'evidencias__nome', a.link);
        link.href = a.link;
        link.rel = 'noopener noreferrer';
        link.target = '_blank';
        topo.appendChild(link);
        topo.appendChild(el('span', 'chip evidencias__tipo', 'Link'));
      } else {
        topo.appendChild(el('span', 'evidencias__nome', a.arquivo));
        topo.appendChild(el('span', 'chip evidencias__tipo', 'Arquivo'));
      }
      if (a.sobre) topo.appendChild(el('span', 'evidencias__sobre', a.sobre));
      li.appendChild(topo);
      if (a.descricao) li.appendChild(el('p', 'evidencias__descricao', a.descricao));
      li.appendChild(el('p', 'evidencias__meta', 'Anexada por ' + quem() + ' em ' + a.quando +
        (a.arquivo ? '. Só o nome do arquivo fica gravado; o arquivo não sai do computador de quem anexou.' : '')));
      lista.appendChild(li);
    },
    atribuicao: function (a) {
      document.querySelectorAll('form.atribuicao__formulario').forEach(function (f) {
        if (campo(f, 'obrigacao_id') !== a.obrigacao || campo(f, 'marco_id') !== a.marco || campo(f, 'campo') !== a.qual) return;
        var sel = f.querySelector('select');
        if (sel) sel.value = a.valor;
        nota(f, 'atrib-' + a.obrigacao + '-' + a.marco + '-' + a.qual, 'Gravado por ' + quem() + ' em ' + a.quando + '.');
      });
    },
    risco: function (a) {
      document.querySelectorAll('form.riscos__form').forEach(function (f, i) {
        nota(f, 'risco-' + i + '-' + a.chave.slice(0, 12), 'Ligado por ' + quem() + ': ' + a.rotulo + ' (' + a.quando + ').');
      });
    },
    'risco-desligar': function (a) {
      document.querySelectorAll('form.evidencias__form-retirar').forEach(function (f) {
        if (campo(f, 'chave') !== a.chave) return;
        var item = f.closest('li') || f.parentNode;
        item.classList.add('evidencias__item--retirada');
        nota(f, 'deslig-' + a.chave.slice(0, 12), 'Desligado por ' + quem() + ' em ' + a.quando + '. Motivo: ' + a.motivo);
        f.hidden = true;
      });
    },
    conferir: function (a) {
      if (a.pagina !== pagina) return;
      conferirCampo(a.campo, a.quando);
    },
    'conferir-todos': function (a) {
      if (a.pagina !== pagina) return;
      a.campos.forEach(function (c) { conferirCampo(c, a.quando); });
      document.querySelectorAll('.painel-resumo__form').forEach(function (f) {
        f.hidden = true;
        nota(f, 'conf-todos', 'Os campos lidos pela IA foram conferidos por ' + quem() + ' em ' + a.quando + '.');
      });
    },
    'revisao-item': function (a) { responderItem(a.item, a.resposta, a.quando, a.motivo); },
    'revisao-resposta': function (a) { responderItem(a.item, a.resposta, a.quando, a.motivo); },
    'revisao-lote': function (a) {
      a.itens.forEach(function (id) { responderItem(id, 'Confirmar', a.quando); });
    },
    agenda: function (a) {
      if (a.pagina !== pagina) return;
      var f = document.querySelector('form.revisao-form input[name="ativa"]');
      f = f && f.closest('form');
      if (!f) return;
      nota(f, 'agenda', a.ativa === '0'
        ? 'Fora da agenda, por ' + quem() + ', desde ' + a.quando + '. Motivo: ' + a.motivo
        : 'De volta à agenda, por ' + quem() + ', desde ' + a.quando + '.');
    },
    caixa: function (a) { listaGeral('caixa', a); },
    evento: function (a) { listaGeral('evento', a); }
  };

  function conferirCampo(nome, quando) {
    var bloco = document.getElementById('campo-' + nome);
    if (!bloco) return;
    var selo = bloco.querySelector('.selo');
    if (selo && !selo.classList.contains('selo--alterado')) {
      selo.className = 'selo selo--conferido';
      selo.removeAttribute('title');
      selo.textContent = 'Conferido';
    }
    var f = bloco.querySelector('form.campo__form');
    if (f) {
      f.hidden = true;
      nota(f, 'conf-' + nome, 'Conferido por ' + quem() + ' em ' + quando + '.');
    }
  }

  function responderItem(id, resposta, quando, motivo) {
    var li = id && document.getElementById(id);
    if (!li || li.classList.contains('revisao-item--respondido')) return;
    li.classList.remove('revisao-item--aberto');
    li.classList.add('revisao-item--respondido');
    var pend = li.querySelector('.revisao-item__pendente');
    if (pend) pend.remove();
    li.querySelectorAll('form.revisao-form').forEach(function (f) { f.hidden = true; });
    var p = el('p', 'campo__nota revisao-item__resposta',
      'Respondido: "' + resposta + '", por ' + quem() + ' em ' + quando + (motivo ? '. Motivo: ' + motivo : '') + '.');
    var topo = li.querySelector('.revisao-item__topo');
    if (topo) topo.insertAdjacentElement('afterend', p); else li.appendChild(p);
    var n = document.querySelector('.revisao-contador__numero');
    if (n && /^\d+$/.test(n.textContent.trim())) n.textContent = Math.max(0, parseInt(n.textContent, 10) - 1);
    var aba = document.querySelector('.abas__link[aria-current="page"] .contagem');
    if (aba && aba.firstChild && /^\d+$/.test(aba.firstChild.textContent.trim())) {
      aba.firstChild.textContent = Math.max(0, parseInt(aba.firstChild.textContent, 10) - 1);
    }
  }

  var LISTA_GERAL = {
    caixa: { paginas: /^caixa(-de-entrada)?\.html$/, titulo: 'Entradas registradas pela equipe nesta cópia' },
    evento: { paginas: /^eventos-/, titulo: 'Eventos registrados pela equipe nesta cópia' }
  };

  function eventoRegistrado(a) {
    var secao = document.getElementById('registrados');
    var ctx = document.querySelector('[name="contrato"]');
    if (!secao || !ctx || ctx.value !== a.contrato) return false;
    var vazio = secao.querySelector('.agenda__vazia');
    if (vazio) vazio.hidden = true;
    var lista = listaDaSecao(secao, 'ul', 'evidencias__lista');
    var li = el('li', 'evidencias__item');
    li.appendChild(el('p', 'evidencias__topo', a.evento));
    if (a.nota) li.appendChild(el('p', 'evidencias__descricao', a.nota));
    li.appendChild(el('p', 'evidencias__meta', 'Aconteceu em ' + dataBR(a.data) + ' · registrado por ' + quem() + ' em ' + a.quando +
      '. Na plataforma, as obrigações que esperavam este evento ganham data; esta cópia não recalcula os prazos.'));
    lista.appendChild(li);
    var n = secao.querySelector('h2 .contagem');
    if (n) n.textContent = String(lista.children.length);
    return true;
  }

  function listaGeral(tipo, a) {
    if (tipo === 'evento' && eventoRegistrado(a)) return;
    var conf = LISTA_GERAL[tipo];
    if (!conf.paginas.test(pagina)) return;
    var id = 'demo-geral-' + tipo;
    var secao = document.getElementById(id);
    if (!secao) {
      secao = el('section', 'secao demo-geral');
      secao.id = id;
      secao.appendChild(el('h2', 'tarefas__titulo', conf.titulo));
      secao.appendChild(el('ul', 'evidencias__lista painel'));
      var vazio = document.querySelector('main section.vazio');
      if (vazio && tipo === 'caixa') {
        vazio.hidden = true;
        var nova = el('a', 'botao', 'Nova entrada');
        nova.href = '?p=caixa-nova.html';
        var p = el('p');
        p.appendChild(nova);
        secao.appendChild(p);
      }
      var lugar = document.getElementById('caixa-lista');
      if (lugar && tipo === 'caixa') lugar.prepend(secao);
      else {
        var cab = document.querySelector('main .cabecalho-tela') || document.querySelector('main h1');
        if (cab) cab.insertAdjacentElement('afterend', secao); else document.querySelector('main').prepend(secao);
      }
    }
    var li = el('li', 'evidencias__item');
    if (tipo === 'caixa') {
      var topo = el('p', 'evidencias__topo');
      topo.appendChild(el('strong', null, a.titulo_entrada));
      topo.appendChild(el('span', 'chip evidencias__tipo', a.tipoEntrada));
      li.appendChild(topo);
      if (a.texto) li.appendChild(el('p', 'evidencias__descricao', a.texto));
      li.appendChild(el('p', 'evidencias__meta', 'Chegou por ' + a.origem + ' em ' + dataBR(a.recebida) +
        (a.contrato && !/^Escolha|^Nenhum/.test(a.contrato) ? ' · ' + a.contrato : '') + (a.prazo ? ' · prazo ' + dataBR(a.prazo) : '') + ' · registrada por ' + quem() + ' em ' + a.quando));
    } else {
      li.appendChild(el('p', 'evidencias__topo', a.evento + ' · ' + a.contrato));
      if (a.nota) li.appendChild(el('p', 'evidencias__descricao', a.nota));
      li.appendChild(el('p', 'evidencias__meta', 'Aconteceu em ' + dataBR(a.data) + ' · registrado por ' + quem() + ' em ' + a.quando));
    }
    secao.querySelector('ul').appendChild(li);
  }

  /* ---------- clique num botão ligado ---------- */

  function aoAgir(form, tipo, botao) {
    limparErro(form);
    var a = montar(tipo, form, botao);
    var erro = validar(tipo, form, a);
    if (erro) {
      erroNoForm(form, erro);
      return;
    }
    if (form.getAttribute('aria-busy') === 'true') return;
    form.setAttribute('aria-busy', 'true');
    var minha = vez;
    novaAcao(a).then(function (gravada) {
      form.removeAttribute('aria-busy');
      if (minha !== vez) return;
      aplicar(gravada);
      if (/^(tarefa|comentario|evidencia|caixa|evento|aviso|risco-desligar)$/.test(tipo)) {
        form.querySelectorAll('input:not([type="hidden"]):not([type="radio"]), textarea').forEach(function (c) {
          if (c.type === 'date' && c.defaultValue) c.value = c.defaultValue; else c.value = '';
        });
      }
      if (tipo === 'caixa') {
        var ok = nota(form, 'caixa-ok', 'Entrada registrada. ');
        var ver = el('a', null, 'Ver na lista de solicitações');
        ver.href = '?p=caixa.html';
        ok.appendChild(ver);
      }
      atualizarPainel();
      anunciar((gravada.resumo || 'Feito') + '. Gravado para a equipe.');
    }).catch(function (e) {
      form.removeAttribute('aria-busy');
      if (e.message === 'sessao') return;
      erroNoForm(form, 'Não foi possível gravar agora. Tente de novo em instantes.');
    });
  }

  function ligarFormularios() {
    document.querySelectorAll('form[method="post"]').forEach(function (form) {
      var tipo = tipoDoForm(form);
      if (!tipo) return;
      // A escolha de situação da linha tem um botão por situação (name="para"): cada um grava a sua.
      var escolhas = form.querySelectorAll('button[name="para"]');
      if (escolhas.length) {
        escolhas.forEach(function (b) {
          ligar(b);
          b.addEventListener('click', function (ev) {
            ev.preventDefault();
            aoAgir(form, tipo, b);
          });
        });
        form.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.preventDefault();
        });
        return;
      }
      var botao = botaoPrincipal(form);
      if (!botao) return;
      ligar(botao);
      var arquivo = form.querySelector('input[type="file"]');
      if (arquivo && !form.querySelector('.demo-so-link')) {
        var ajuda = el('p', 'campo__ajuda demo-so-link', 'Aqui não se envia arquivo: anexe um link.');
        arquivo.insertAdjacentElement('afterend', ajuda);
      }
      botao.addEventListener('click', function (ev) {
        ev.preventDefault();
        aoAgir(form, tipo, botao);
      });
      form.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' && ev.target.tagName === 'INPUT' && ev.target.type !== 'file') {
          ev.preventDefault();
          aoAgir(form, tipo, botao);
        }
      });
    });
    document.querySelectorAll('.revisao-item__lote input[type="checkbox"]').forEach(function (c) {
      c.disabled = false;
      c.removeAttribute('title');
    });
  }

  /* ---------- faixa, painel "Suas ações" e aviso ---------- */

  function montarFaixaEPainel() {
    var faixa = document.querySelector('.clicavel-faixa');
    if (faixa) {
      faixa.textContent = '';
      faixa.appendChild(document.createTextNode('Cópia das telas com os contratos da equipe. O que você registrar fica gravado para todas as pessoas com acesso.'));
      var bSuas = el('button', 'demo-faixa__botao', 'Ações da equipe');
      bSuas.type = 'button';
      bSuas.addEventListener('click', abrirPainel);
      faixa.appendChild(bSuas);
      var inicio = el('a', null, 'Início');
      inicio.href = api().inicio();
      faixa.appendChild(inicio);
      var bSair = el('button', 'demo-faixa__botao', 'Sair');
      bSair.type = 'button';
      bSair.addEventListener('click', function () { api().sair(); });
      faixa.appendChild(bSair);
    }

    var anuncio = el('p', 'demo-anuncio');
    anuncio.id = 'demo-anuncio';
    anuncio.setAttribute('role', 'status');
    anuncio.setAttribute('aria-live', 'polite');
    document.body.appendChild(anuncio);

    var flutuante = el('button', 'demo-flutuante');
    flutuante.type = 'button';
    flutuante.id = 'demo-flutuante';
    flutuante.hidden = true;
    flutuante.addEventListener('click', abrirPainel);
    document.body.appendChild(flutuante);

    var dlg = el('dialog', 'demo-painel');
    dlg.id = 'demo-painel';
    dlg.setAttribute('aria-labelledby', 'demo-painel-titulo');
    var h = el('h2', null, 'Ações da equipe');
    h.id = 'demo-painel-titulo';
    dlg.appendChild(h);
    dlg.appendChild(el('p', 'demo-painel__ajuda',
      'O que as pessoas com acesso registraram nestas telas, da mais recente para a mais antiga. Os totais das outras telas, como as contagens do menu, não mudam: a cópia não recalcula.'));
    var lista = el('ol', 'demo-painel__lista');
    lista.id = 'demo-painel-lista';
    dlg.appendChild(lista);
    var botoes = el('div', 'demo-painel__acoes');
    var apagar = el('button', 'botao botao--secundario', 'Apagar as minhas ações');
    apagar.type = 'button';
    apagar.addEventListener('click', function () {
      if (!window.confirm('Apagar todas as ações que você registrou? As das outras pessoas ficam.')) return;
      var eu = api().membro();
      api().chamar('/rest/v1/gestao_acoes?criado_por=eq.' + encodeURIComponent(eu.id), { method: 'DELETE' })
        .then(function (r) {
          if (!r.ok) throw new Error('apagar ' + r.status);
          location.reload();
        })
        .catch(function (e) { if (e.message !== 'sessao') anunciar('Não foi possível apagar agora. Tente de novo.'); });
    });
    var fechar = el('button', 'botao', 'Fechar');
    fechar.type = 'button';
    fechar.addEventListener('click', function () { dlg.close(); });
    botoes.appendChild(apagar);
    botoes.appendChild(fechar);
    dlg.appendChild(botoes);
    document.body.appendChild(dlg);
  }

  function abrirPainel() {
    var dlg = document.getElementById('demo-painel');
    atualizarPainel();
    if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
  }

  function atualizarPainel() {
    var todas = ler();
    var eu = api().membro();
    var minhas = todas.filter(function (a) { return eu && a.criadoPor === eu.id; }).length;
    var botao = document.getElementById('demo-flutuante');
    if (botao) {
      botao.textContent = 'Ações da equipe (' + todas.length + ')';
      botao.hidden = todas.length === 0;
    }
    var apagar = document.querySelector('.demo-painel__acoes .botao--secundario');
    if (apagar) apagar.hidden = minhas === 0;
    var lista = document.getElementById('demo-painel-lista');
    if (!lista) return;
    lista.textContent = '';
    if (!todas.length) {
      lista.appendChild(el('li', 'demo-painel__vazio', 'Nenhuma ação ainda. Mude a situação de um vencimento, crie uma tarefa, comente ou confira um campo: aparece aqui.'));
      return;
    }
    todas.slice().reverse().forEach(function (a) {
      var li = el('li', 'demo-painel__item');
      li.appendChild(el('span', 'demo-painel__quando', a.quando));
      li.appendChild(el('span', 'demo-painel__resumo', a.autor + ': ' + (a.resumo || a.tipo)));
      if (/^[a-z0-9-]+\.html$/.test(a.pagina || '')) {
        var link = el('a', 'demo-painel__onde', a.titulo || a.pagina);
        link.href = '?p=' + a.pagina;
        link.addEventListener('click', function () { dlg().close(); });
        li.appendChild(link);
      }
      lista.appendChild(li);
    });
  }

  function dlg() {
    return document.getElementById('demo-painel');
  }

  function estilos() {
    var css = [
      '.demo-faixa__botao{margin-left:.75rem;background:none;border:0;padding:0;color:#003D1C;font:inherit;text-decoration:underline;cursor:pointer}',
      '.demo-flutuante{position:fixed;right:16px;bottom:16px;z-index:9000;background:#003D1C;color:#fff;border:0;border-radius:999px;padding:.6rem 1rem;font:600 .9rem/1.2 system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.2);cursor:pointer}',
      '.demo-flutuante[hidden]{display:none}',
      '[hidden]{display:none !important}',
      '.demo-painel__acoes button{font:600 .95rem/1.2 system-ui,sans-serif;padding:.55rem 1rem;border-radius:6px;cursor:pointer;border:1px solid #003D1C;background:#fff;color:#003D1C}',
      '.demo-painel__acoes button:last-child{background:#003D1C;color:#fff}',
      '.demo-chip-extra{margin-left:.3rem}',
      '.pilula-demo{display:none}',
      '.demo-anuncio{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9001;margin:0;max-width:calc(100vw - 32px);background:#F2EDDD;color:#003D1C;border:1px solid #6FAA4F;border-radius:8px;padding:.55rem .9rem;font:500 .9rem/1.3 system-ui,sans-serif;opacity:0;pointer-events:none;transition:opacity .2s}',
      '.demo-anuncio--visivel{opacity:1}',
      '.demo-painel{width:min(640px,calc(100vw - 32px));max-height:80vh;border:1px solid #c9c2b3;border-radius:10px;padding:1.25rem;font:400 .95rem/1.45 system-ui,sans-serif;color:#1d2b24}',
      '.demo-painel::backdrop{background:rgba(0,0,0,.35)}',
      '.demo-painel h2{margin:0 0 .4rem;font-size:1.15rem}',
      '.demo-painel__ajuda{margin:0 0 .8rem;color:#4a574f}',
      '.demo-painel__lista{list-style:none;margin:0 0 1rem;padding:0;max-height:50vh;overflow:auto;border-top:1px solid #e4dfd3}',
      '.demo-painel__item{display:grid;grid-template-columns:9.5rem 1fr;gap:.15rem .75rem;padding:.55rem 0;border-bottom:1px solid #e4dfd3}',
      '.demo-painel__quando{color:#4a574f;font-size:.85rem}',
      '.demo-painel__onde{grid-column:2;font-size:.85rem}',
      '.demo-painel__resumo{overflow-wrap:anywhere}',
      '.demo-painel__vazio{padding:.6rem 0;color:#4a574f}',
      '.demo-painel__acoes{display:flex;gap:.5rem;justify-content:flex-end;flex-wrap:wrap}',
      '.demo-feito{font-size:.85rem;color:#003D1C;font-weight:600;white-space:nowrap}',
      '.demo-nota{margin:.35rem 0 0;color:#003D1C}',
      '.demo-erro{margin-top:.5rem}',
      '.demo-lista{margin:.5rem 0 1rem}',
      '.demo-geral{margin:1rem 0}',
      /* No celular o botão flutuante cobria botões dos formulários; "Ações da equipe" fica na faixa presa do alto. */
      '@media (max-width:560px){.demo-painel__item{grid-template-columns:1fr}.demo-painel__onde{grid-column:1}.demo-flutuante{display:none}}'
    ].join('\n');
    var s = document.createElement('style');
    s.id = 'gestao-acoes-estilos';
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* ---------- início ---------- */

  function iniciar(nome) {
    var minha = ++vez;
    pagina = nome;
    acoes = [];
    if (!document.getElementById('gestao-acoes-estilos')) estilos();
    montarFaixaEPainel();
    ligarFormularios();
    carregar().then(function () {
      if (minha !== vez) return;
      acoes.forEach(aplicar);
      atualizarPainel();
    }).catch(function (e) {
      if (minha !== vez || e.message === 'sessao') return;
      anunciar('As ações da equipe não puderam ser carregadas. Recarregue a página.');
    });
  }

  window.GestaoAcoes = Object.freeze({ iniciar: iniciar });
})();
