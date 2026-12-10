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
 * Desfazer (09/12/2026): a última mudança de situação de um vencimento, quando é da própria pessoa, deixa de
 * valer com um clique. A linha dela fica na tabela e ganha outra, com `desfaz`, para que a equipe veja no painel
 * quem desfez o quê e quando (como o histórico da plataforma). Os filtros GET da plataforma (Caixa,
 * Aguardando evento, escolha do contrato em Registrar evento) funcionam aqui no navegador.
 * Rodada 2 (10/12/2026): as ações são lidas em páginas de 1.000 (o teto de uma resposta do Supabase), da mais
 * antiga para a mais nova; uma ação gravada com o id de um vencimento ou de uma tela que a captura nova trocou
 * (vencimentos juntados no mesmo dia, uma obrigação dobrada em outra) segue o mapa ids-anteriores.html da captura;
 * a situação de cada linha é posta na tela uma vez, com o estado final; e a cura da linha some quando a equipe
 * entrega, dispensa ou renegocia, e ganha a data quando a equipe registra um aviso (as regras de agenda/cura.py);
 * o selo "Gerado por IA, sem revisão humana" da cura sai com ela, e sai quando a data é a do aviso da equipe.
 */
(function () {
  'use strict';

  var MAXIMO = 1000; // linhas por pedido: o teto de uma resposta do Supabase
  var PAGINAS = 50; // até 50.000 ações (o gatilho da tabela aceita 5.000 por pessoa)
  var TELA_ANTERIORES = 'ids-anteriores.html';
  var acoes = [];
  var cortadas = false; // passou de PAGINAS * MAXIMO ações
  var pagina = 'index.html';
  var estaOcorrencia = ''; // o vencimento desta tela, quando é a de um vencimento
  var vez = 0;
  var repondo = false; // as ações gravadas estão sendo repostas: a situação de cada linha vai à tela no fim, uma vez
  var ultimas = {}; // a última ação de situação de cada vencimento, na ordem do servidor
  var comCura = {}; // o último aviso com prazo de cura de cada vencimento
  var desfeitas = {}; // id de uma ação desfeita -> a ação que a desfez
  var anteriores = { ids: {}, orfas: {} }; // o mapa da captura: id ou tela antiga -> a atual; e as que sumiram
  var lendoAnteriores = null;
  var depoisDeCarregar = null; // o que fazer quando as ações da tela redesenhada forem aplicadas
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

  // Todas as ações, da mais antiga para a mais nova, em páginas de MAXIMO. Na ordem crescente, uma ação gravada
  // durante a leitura entra no fim e não empurra as já lidas; o id repetido (alguém apagou as suas no meio) cai.
  function lerTodas() {
    var linhas = [];
    var vistas = {};
    function lote(n) {
      return api().chamar('/rest/v1/gestao_acoes?select=id,pagina,tipo,dados,criado_em,criado_por,autor:gestao_membros(nome)' +
        '&order=criado_em.asc,id.asc&limit=' + MAXIMO + '&offset=' + n * MAXIMO)
        .then(function (r) {
          if (r.status === 416) return []; // depois da última linha
          if (!r.ok) throw new Error('ler ' + r.status);
          return r.json();
        })
        .then(function (parte) {
          parte.forEach(function (l) {
            if (vistas[l.id]) return;
            vistas[l.id] = true;
            linhas.push(l);
          });
          if (parte.length < MAXIMO) return false;
          if (n + 1 >= PAGINAS) return true;
          return lote(n + 1);
        });
    }
    return lote(0).then(function (corte) { return { linhas: linhas, corte: corte }; });
  }

  var UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
  var CHAVE_ANTERIOR = /^[a-z0-9][a-z0-9-]{0,150}(\.html)?$/;

  // O mapa que a captura grava em ids-anteriores.html: <template id="ids-anteriores" data-aliases='{"antigo": "atual"}'
  // data-orfas='["antigo", …]'>. Chave e valor são o id de um vencimento, obrigação, marco ou contrato, ou o nome de uma
  // tela. Lido uma vez por sessão, só na memória; sem o arquivo (captura antiga), o mapa fica vazio.
  function lerAnteriores() {
    if (lendoAnteriores) return lendoAnteriores;
    lendoAnteriores = api().texto(TELA_ANTERIORES).then(function (html) {
      var mapa = { ids: {}, orfas: {} };
      var t = html && new DOMParser().parseFromString(html, 'text/html').getElementById('ids-anteriores');
      if (!t) return mapa;
      var json = function (nome, vazio) {
        try { return JSON.parse(t.getAttribute(nome) || vazio); } catch (e) { return JSON.parse(vazio); }
      };
      var aliases = json('data-aliases', '{}');
      if (aliases && typeof aliases === 'object' && !Array.isArray(aliases)) {
        Object.keys(aliases).forEach(function (k) {
          if (CHAVE_ANTERIOR.test(k) && typeof aliases[k] === 'string' && CHAVE_ANTERIOR.test(aliases[k])) mapa.ids[k] = aliases[k];
        });
      }
      var orfas = json('data-orfas', '[]');
      // ids_estaveis.py grava cada órfã como {id, tipo, contrato, numero, data}; um id solto também vale.
      (Array.isArray(orfas) ? orfas : []).forEach(function (o) {
        var k = o && typeof o === 'object' ? o.id : o;
        if (typeof k === 'string' && CHAVE_ANTERIOR.test(k)) mapa.orfas[k] = true;
      });
      return mapa;
    }).catch(function (e) {
      lendoAnteriores = null; // a próxima tela tenta de novo
      if (e.message === 'sessao') throw e;
      return { ids: {}, orfas: {} };
    });
    return lendoAnteriores;
  }

  // O id atual de um id gravado (segue uma corrente curta, caso a captura não a tenha achatado).
  function idAtual(id) {
    var atual = id || '';
    for (var i = 0; i < 5 && anteriores.ids[atual]; i++) atual = anteriores.ids[atual];
    return atual;
  }

  function trocarIds(texto) {
    return typeof texto === 'string' ? texto.replace(UUID, idAtual) : texto;
  }

  function paginaAtual(nome) {
    return anteriores.ids[nome] ? idAtual(nome) : trocarIds(nome);
  }

  // Os ids e telas que uma ação gravada guarda, como a captura atual os chama. O id gravado do vencimento fica em
  // ocorrenciaGravada (o desfazer o repete); a ação cujo vencimento ou tela sumiu fica só no painel da equipe.
  function traduzir(a) {
    a.ocorrenciaGravada = a.ocorrencia;
    a.paginaGravada = a.pagina;
    var sumiu = function (v) {
      if (!v) return false;
      if (anteriores.orfas[v]) return true;
      return (String(v).match(UUID) || []).some(function (u) { return anteriores.orfas[u]; });
    };
    a.orfa = sumiu(a.ocorrencia) || sumiu(a.pagina);
    if (a.ocorrencia) a.ocorrencia = idAtual(a.ocorrencia);
    if (a.pagina) a.pagina = paginaAtual(a.pagina);
    if (a.alvo && typeof a.alvo === 'object') {
      ['contrato_id', 'obrigacao_id', 'marco_id', 'ocorrencia_id'].forEach(function (k) {
        if (a.alvo[k]) a.alvo[k] = idAtual(a.alvo[k]);
      });
    }
    if (a.obrigacao) a.obrigacao = idAtual(a.obrigacao);
    if (a.marco) a.marco = idAtual(a.marco);
    ['campo', 'item'].forEach(function (k) { if (a[k]) a[k] = trocarIds(a[k]); });
    ['campos', 'itens'].forEach(function (k) { if (Array.isArray(a[k])) a[k] = a[k].map(trocarIds); });
    return a;
  }

  function carregar() {
    // O mapa só é pedido quando há ação a traduzir (uma vez por sessão).
    return lerTodas().then(function (lidas) {
      return (lidas.linhas.length ? lerAnteriores() : Promise.resolve(anteriores)).then(function (mapa) { return [lidas, mapa]; });
    }).then(function (r) {
      anteriores = r[1];
      cortadas = r[0].corte;
      acoes = r[0].linhas.map(daLinha).map(traduzir);
      // Só vale o desfazer de quem fez a ação: qualquer membro grava uma linha, mas não desfaz a de outra pessoa.
      var porId = {};
      acoes.forEach(function (a) { porId[a.id] = a; });
      desfeitas = {};
      acoes.forEach(function (a) {
        var alvo = a.desfaz && porId[a.desfaz];
        if (alvo && alvo.criadoPor === a.criadoPor && !desfeitas[alvo.id]) desfeitas[alvo.id] = a;
      });
    });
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
      var a = traduzir(daLinha(linhas[0]));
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

  var DIA_SP = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });

  function hojeISO() {
    return DIA_SP.format(new Date());
  }

  /* ---------- prazo de cura (agenda/cura.py e pipeline/derivar.somar_duracao) ---------- */

  // cura._NOMES: "1 dia corrido", "30 dias corridos", "5 dias úteis".
  var NOMES_PRAZO = {
    dias: ['dia corrido', 'dias corridos'], dias_uteis: ['dia útil', 'dias úteis'], semanas: ['semana', 'semanas'],
    meses: ['mês', 'meses'], anos: ['ano', 'anos'], horas: ['hora', 'horas']
  };

  function descreverPrazo(n, unidade) {
    var nomes = NOMES_PRAZO[unidade];
    return nomes ? n + ' ' + nomes[n === 1 ? 0 : 1] : '';
  }

  function unidadeDoNome(nome) {
    var t = normal(nome);
    var achada = '';
    Object.keys(NOMES_PRAZO).forEach(function (u) {
      if (!achada && NOMES_PRAZO[u].some(function (x) { return normal(x) === t; })) achada = u;
    });
    return achada;
  }

  function isoDe(d) {
    return d.toISOString().slice(0, 10);
  }

  function somarMeses(d, n) {
    var mes = d.getUTCMonth() + n;
    var ano = d.getUTCFullYear() + Math.floor(mes / 12);
    mes = ((mes % 12) + 12) % 12;
    var ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
    return new Date(Date.UTC(ano, mes, Math.min(d.getUTCDate(), ultimo)));
  }

  // derivar.somar_duracao: dia útil pula sábado e domingo; feriados não são descontados (como no formulário do aviso).
  function somarPrazo(iso, n, unidade) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m || !(n > 0)) return '';
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    var dia = 86400000;
    if (unidade === 'dias') return isoDe(new Date(d.getTime() + n * dia));
    if (unidade === 'semanas') return isoDe(new Date(d.getTime() + 7 * n * dia));
    if (unidade === 'horas') return isoDe(new Date(d.getTime() + Math.ceil(n / 24) * dia));
    if (unidade === 'dias_uteis') {
      for (var passo = 0; passo < n;) {
        d = new Date(d.getTime() + dia);
        if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) passo++;
      }
      return isoDe(d);
    }
    if (unidade === 'meses') return isoDe(somarMeses(d, n));
    if (unidade === 'anos') return isoDe(somarMeses(d, 12 * n));
    return '';
  }

  // A carência do contrato que o formulário do aviso mostra ("Prazo de cura do contrato: 30 dias corridos, contados
  // da data do aviso", ou "…, contados do vencimento de 01/07/2026, até 28/12/2026"), como ciclo.registrar_aviso a
  // conta. Lê data-cura-n/-unidade/-base/-ate quando o parágrafo os tem; senão, o texto.
  function curaDoContrato(form, dataDoAviso) {
    var p = form.querySelector('[data-cura-n]');
    if (!p) {
      form.querySelectorAll('p.formulario__rotulo').forEach(function (x) {
        if (!p && /^Prazo de cura do contrato:/.test(x.textContent.trim())) p = x;
      });
    }
    if (!p) return null;
    // O selo "Gerado por IA, sem revisão humana" mora dentro do parágrafo (ocorrencia.html): fora do texto do prazo.
    var limpo = p.cloneNode(true);
    limpo.querySelectorAll('[data-cura-sem-revisao]').forEach(function (s) { s.remove(); });
    var texto = limpo.textContent.trim().replace(/\s+/g, ' ').replace(/^Prazo de cura do contrato:\s*/, '');
    var n = parseInt(p.getAttribute('data-cura-n') || '', 10);
    var unidade = p.getAttribute('data-cura-unidade') || '';
    var base = p.getAttribute('data-cura-base') || '';
    var ate = /^\d{4}-\d{2}-\d{2}$/.test(p.getAttribute('data-cura-ate') || '') ? p.getAttribute('data-cura-ate') : '';
    var m = /^(\d+)\s+([^,]+),\s*(.*)$/.exec(texto);
    if (!n && m) { n = parseInt(m[1], 10); unidade = unidadeDoNome(m[2]); }
    if (!base && m) base = /data do aviso/.test(m[3]) ? 'aviso' : 'vencimento';
    if (!ate && m) {
      var d = /até (\d{2})\/(\d{2})\/(\d{4})/.exec(m[3]);
      if (d) ate = d[3] + '-' + d[2] + '-' + d[1];
    }
    if (!ate && base === 'aviso' && n && NOMES_PRAZO[unidade]) ate = somarPrazo(dataDoAviso, n, unidade);
    return ate && n && NOMES_PRAZO[unidade]
      ? { ate: ate, prazo: descreverPrazo(n, unidade), origem: 'carência do contrato' }
      : { ate: '', texto: texto };
  }

  // O prazo de cura de um aviso gravado. Os avisos de antes de 10/12/2026 guardam só "N dias corridos/úteis":
  // contados da data do aviso, como o prazo digitado na plataforma.
  function curaDoAviso(a) {
    if (a.curaAte) return { ate: a.curaAte, prazo: a.cura || '', origem: a.curaOrigem || '' };
    if (a.curaDoContrato) return { ate: '', texto: a.curaDoContrato };
    var m = /^(\d+)\s+(.+)$/.exec((a.cura || '').trim());
    var unidade = m && unidadeDoNome(m[2]);
    var n = m ? parseInt(m[1], 10) : 0;
    if (unidade && n) return { ate: somarPrazo(a.data, n, unidade), prazo: descreverPrazo(n, unidade), origem: 'informado no aviso' };
    return { ate: '' };
  }

  // cura.curas_da_lista, para um aviso: "prazo de cura até dd/mm/aaaa" enquanto vale; depois, "venceu em".
  function textoDaCura(ate) {
    var aberta = ate >= hojeISO();
    return { texto: (aberta ? 'prazo de cura até ' : 'prazo de cura venceu em ') + dataBR(ate), aberta: aberta };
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

  // Lido uma vez por tela (iniciar): o main[data-ocorrencia] da captura, senão o nome da tela.
  function lerOcorrenciaDaPagina() {
    var main = document.querySelector('main[data-ocorrencia]');
    var doMain = main && main.getAttribute('data-ocorrencia');
    if (doMain && /^[0-9a-f-]{36}$/.test(doMain)) return doMain;
    var m = /^ocorrencias-([0-9a-f-]{36})\.html$/.exec(pagina);
    return m ? m[1] : '';
  }

  function ocorrenciaDaPagina() {
    return estaOcorrencia;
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
        // ciclo.registrar_aviso: a carência do contrato, quando o formulário a mostra; senão o prazo digitado,
        // contado da data do aviso; senão nenhum.
        var contrato = curaDoContrato(form, a.data);
        var n = parseInt(campo(form, 'cura_n'), 10);
        var unidade = campo(form, 'cura_unidade') || 'dias';
        a.cura = '';
        if (contrato && contrato.ate) {
          a.cura = contrato.prazo;
          a.curaAte = contrato.ate;
          a.curaOrigem = contrato.origem;
        } else if (contrato) {
          a.curaDoContrato = contrato.texto;
        } else if (n > 0 && NOMES_PRAZO[unidade]) {
          a.cura = descreverPrazo(n, unidade);
          a.curaAte = somarPrazo(a.data, n, unidade);
          a.curaOrigem = 'informado no aviso';
        }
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
    var curaN = tipo === 'aviso' ? campo(form, 'cura_n') : '';
    if (curaN && !(/^\d+$/.test(curaN) && +curaN >= 1 && +curaN <= 3650)) {
      return 'O prazo de cura precisa ser um número inteiro de 1 a 3650.'; // ciclo._cura_do_formulario
    }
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
      if (a.desfaz) return; // a linha que desfaz não muda a tela: a desfeita apenas deixa de valer
      var por = desfeitas[a.id];
      if (por) {
        historicoNaTela(a, (a.tipo === 'aviso' ? 'Descumprida' : ROTULO_SITUACAO[a.para] || 'Situação alterada') + ' (desfeita)',
          'Desfeita por ' + por.autor + ' em ' + por.quando + '.');
        return;
      }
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

  // ciclo.TRANSICOES da plataforma, sem Verificar (pede a prova, que a cópia não guarda).
  var ABERTA = ['em_andamento', 'entregue', 'descumprida', 'dispensada', 'aguardando_terceiro', 'prazo_renegociado'];
  var PROXIMAS = {
    nao_iniciada: ABERTA,
    em_andamento: ABERTA.slice(1),
    aguardando_terceiro: ['em_andamento', 'entregue', 'descumprida', 'dispensada', 'prazo_renegociado'],
    prazo_renegociado: ['em_andamento', 'entregue', 'descumprida', 'dispensada', 'aguardando_terceiro'],
    entregue: ['em_andamento'], descumprida: ['em_andamento', 'dispensada'],
    verificada: ['em_andamento'], sanada: ['em_andamento'], dispensada: ['em_andamento']
  };
  var FECHADAS = ['verificada', 'sanada', 'dispensada'];

  // ciclo.rotulo_da_acao: voltar a em andamento não é "Iniciar".
  function rotuloDeVolta(de) {
    if (FECHADAS.indexOf(de) >= 0) return 'Reabrir';
    return de === 'nao_iniciada' ? 'Iniciar' : 'Voltar para em andamento';
  }

  function botoesDaSituacao(para) {
    var secao = document.getElementById('acoes');
    if (!secao) return;
    var validas = PROXIMAS[para] || [];
    secao.querySelectorAll('form').forEach(function (f) {
      var de = f.querySelector('[name="de"]');
      if (de) de.value = para;
      f.hidden = validas.indexOf(campo(f, 'para')) < 0;
      var b = botaoPrincipal(f);
      if (!f.hidden && b && campo(f, 'para') === 'em_andamento') b.textContent = rotuloDeVolta(para);
    });
    var aviso = document.getElementById('aviso');
    if (aviso) aviso.hidden = validas.indexOf('descumprida') < 0;
  }

  // As linhas que mostram um vencimento: a da Caixa (id oc-<id>) e as que levam ao detalhe dele (o app.js já
  // reescreveu os endereços para ?p=ocorrencias-<id>.html).
  function linhaDoLink(link) {
    var linha = link.closest('.situacao-do-marco, tr, li, article');
    return linha && !linha.closest('[popover]') ? linha : null;
  }

  function linhasDe(id) {
    var linhas = [];
    var daCaixa = document.getElementById('oc-' + id);
    if (daCaixa) linhas.push(daCaixa);
    document.querySelectorAll('a[href*="ocorrencias-' + id + '.html"]').forEach(function (link) {
      var linha = linhaDoLink(link);
      if (linha && linhas.indexOf(linha) < 0) linhas.push(linha);
    });
    return linhas;
  }

  // O mesmo para muitos vencimentos de uma vez, com uma só leitura dos links da tela (1.584 linhas na Caixa).
  function indiceDeLinhas(ids) {
    var indice = {};
    ids.forEach(function (id) {
      var daCaixa = document.getElementById('oc-' + id);
      indice[id] = daCaixa ? [daCaixa] : [];
    });
    document.querySelectorAll('a[href*="ocorrencias-"]').forEach(function (link) {
      var m = /ocorrencias-([0-9a-f-]{36})\.html/.exec(link.getAttribute('href') || '');
      var linhas = m && indice[m[1]];
      if (!linhas) return;
      var linha = linhaDoLink(link);
      if (linha && linhas.indexOf(linha) < 0) linhas.push(linha);
    });
    return indice;
  }

  function paraDe(a) {
    return a.tipo === 'aviso' ? 'descumprida' : a.para;
  }

  // O estado final de um vencimento na tela: a situação e a cura da linha.
  function estadoNaTela(id, linhas) {
    var a = ultimas[id];
    if (!a) return;
    linhas = linhas || linhasDe(id);
    situacaoNaTela(id, paraDe(a), linhas);
    curaNaTela(id, a, linhas);
  }

  // cura._atrasada: a cura só fica na linha que continua atrasada. Entregue, verificada, sanada e dispensada saem;
  // renegociada sai quando a nova data ainda não passou. Descumprida mostra o prazo do último aviso com cura.
  // O selo "Gerado por IA, sem revisão humana" ([data-cura-sem-revisao], ao lado da cura da tabela manual) vai junto:
  // some com a cura, e some quando a data passa a ser a do aviso da equipe (cura.curas_da_lista, passo 1, sem selo).
  function curaNaTela(id, a, linhas) {
    var para = paraDe(a);
    var fechou = ['entregue', 'verificada', 'sanada', 'dispensada'].indexOf(para) >= 0 ||
      (para === 'prazo_renegociado' && !!a.prazoAcordado && a.prazoAcordado >= hojeISO());
    var aviso = para === 'descumprida' && comCura[id];
    var cura = aviso && textoDaCura(curaDoAviso(aviso).ate);
    var popover = document.getElementById('oc-' + id + '-cura');
    var marcas = [];
    var selos = [];
    linhas.forEach(function (linha) {
      linha.querySelectorAll('.ocorrencia__cura, [popovertarget="oc-' + id + '-cura"]').forEach(function (c) {
        if (marcas.indexOf(c) < 0) marcas.push(c);
      });
      // Só o da célula Situação (_ocorrencia_linha.html): o da carência do contrato, no formulário, fica.
      linha.querySelectorAll('.ocorrencia__situacao [data-cura-sem-revisao]').forEach(function (s) {
        if (selos.indexOf(s) < 0) selos.push(s);
      });
    });
    if (fechou || cura) selos.forEach(function (s) { s.hidden = true; });
    if (fechou) {
      marcas.forEach(function (c) { c.hidden = true; });
      if (popover) {
        if (popover.matches(':popover-open')) popover.hidePopover();
        popover.hidden = true;
      }
      return;
    }
    if (!cura) return;
    if (!marcas.length) {
      linhas.forEach(function (linha) {
        var celula = linha.matches('tr.ocorrencia') && linha.querySelector('.ocorrencia__situacao');
        if (!celula) return;
        var nova = el('span', 'ocorrencia__cura demo-cura');
        celula.appendChild(document.createTextNode(' '));
        celula.appendChild(nova);
        marcas.push(nova);
      });
    }
    marcas.forEach(function (c) {
      c.hidden = false;
      c.textContent = cura.texto;
      c.title = cura.texto;
      c.classList.toggle('ocorrencia__cura--aberta', cura.aberta);
      c.setAttribute('data-demo', 'alterado');
    });
    if (popover) {
      popover.hidden = false;
      popover.textContent = cura.texto;
    }
  }

  function situacaoNaTela(id, para, linhas) {
    if (!id) return;
    if (ocorrenciaDaPagina() === id) {
      botoesDaSituacao(para);
      var dts = document.querySelectorAll('.detalhe__dados dt');
      dts.forEach(function (dt) {
        if (dt.textContent.trim() === 'Situação') trocarChip(dt.parentNode.querySelector('.chip'), para);
      });
    }
    (linhas || linhasDe(id)).forEach(function (linha) {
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
      // O botão Situação fica ao lado do popover (na mesma célula): procurar ali, não na tela inteira, que tem 1.584 linhas.
      (escolha.parentNode || document).querySelectorAll('[popovertarget="oc-' + id + '-situacao"]').forEach(function (b) { b.hidden = true; });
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

  // Uma mudança de situação ou um aviso: guarda o estado final do vencimento. Fora da reposição (a ação que a pessoa
  // acabou de gravar), a tela muda já; na reposição, iniciar() põe cada vencimento uma vez, no fim.
  function guardarEstado(a) {
    if (!a.ocorrencia) return;
    ultimas[a.ocorrencia] = a;
    if (a.tipo === 'aviso' && curaDoAviso(a).ate) comCura[a.ocorrencia] = a;
    if (!repondo) estadoNaTela(a.ocorrencia);
  }

  var APLICAR = {
    situacao: function (a) {
      guardarEstado(a);
      historicoNaTela(a, ROTULO_SITUACAO[a.para] || 'Situação alterada', a.motivo ? 'Motivo: ' + a.motivo : '');
    },
    aviso: function (a) {
      guardarEstado(a);
      historicoNaTela(a, 'Descumprida', 'Aviso ' + (a.direcao === 'enviado' ? 'enviado' : 'recebido') + ' em ' + dataBR(a.data));
      if (ocorrenciaDaPagina() !== a.ocorrencia) return;
      var secao = document.getElementById('avisos');
      if (!secao) return;
      var vazio = secao.querySelector('.agenda__vazia');
      if (vazio) vazio.hidden = true;
      // A linha do aviso como a plataforma a escreve (ocorrencia.html, seção Avisos de descumprimento).
      var lista = secao.querySelector('ul.lista-simples');
      if (!lista) {
        lista = el('ul', 'lista-simples demo-lista');
        var titulo = secao.querySelector('h2');
        if (titulo) titulo.insertAdjacentElement('afterend', lista); else secao.prepend(lista);
      }
      var c = curaDoAviso(a);
      var li = el('li', null, (a.direcao === 'enviado' ? 'Enviado' : 'Recebido') + ' em ' + dataBR(a.data) + ', ' + a.contraparte +
        (c.ate ? '; prazo de cura até ' + dataBR(c.ate) + (c.prazo || c.origem ? ' (' + [c.prazo, c.origem].filter(Boolean).join(', ') + ')' : '')
          : c.texto ? '; prazo de cura do contrato: ' + c.texto : '; sem prazo de cura') +
        (a.nota ? '. ' + a.nota : ''));
      li.appendChild(el('span', 'demo-registro', ' · registrado por ' + quem() + ' em ' + a.quando));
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

  /* ---------- desfazer ---------- */

  // Um botão "Desfazer" ao lado de cada situação cuja última mudança é da pessoa que está na tela.
  function botoesDesfazer() {
    var eu = api().membro();
    document.querySelectorAll('.demo-desfazer').forEach(function (b) { b.remove(); });
    Object.keys(ultimas).forEach(function (id) {
      var a = ultimas[id];
      if (!eu || a.criadoPor !== eu.id) return;
      var lugares = [];
      var linha = document.getElementById('oc-' + id);
      if (linha) linha.querySelectorAll('.demo-feito').forEach(function (f) { lugares.push(f); });
      if (ocorrenciaDaPagina() === id) {
        var h = document.querySelector('#acoes h2');
        if (h) lugares.push(h);
      }
      lugares.forEach(function (depoisDe) {
        var b = el('button', 'botao botao--pequeno botao--secundario demo-desfazer', 'Desfazer');
        b.type = 'button';
        b.setAttribute('aria-label', 'Desfazer: ' + (a.resumo || 'a última mudança') +
          (a.ocorrenciaTitulo ? ', ' + a.ocorrenciaTitulo : ''));
        b.addEventListener('click', function () { desfazer(a, b); });
        depoisDe.insertAdjacentElement('afterend', b);
      });
    });
  }

  function focarLinha(id) {
    var b = document.getElementById('oc-' + id + '-acao');
    if (b && b.offsetParent && !b.disabled) { b.focus(); return; }
    var lugar = document.getElementById('oc-' + id) || document.getElementById('acoes');
    var outro = lugar && lugar.querySelector('.demo-desfazer, form:not([hidden]) button:not([disabled])');
    if (outro) outro.focus();
  }

  function alertaNaLinha(id, texto) {
    var lugar = document.getElementById('oc-' + id);
    lugar = (lugar && lugar.querySelector('.ocorrencia__acoes')) || lugar || document.getElementById('acoes');
    if (!lugar) { anunciar(texto); return; }
    var p = el('p', 'aviso aviso--erro demo-erro', texto);
    p.setAttribute('role', 'alert');
    lugar.appendChild(p);
  }

  // Grava uma linha que desfaz a ação (a desfeita fica na tabela, para o painel da equipe) e redesenha a tela, que
  // lê as ações de novo. Antes, confere na tabela que a ação ainda existe e que outra aba não a desfez.
  function desfazer(a, botao) {
    var eu = api().membro();
    if (botao.disabled || !eu) return;
    botao.disabled = true;
    var id = a.ocorrencia;
    api().chamar('/rest/v1/gestao_acoes?select=id,dados&or=' +
      encodeURIComponent('(id.eq.' + a.id + ',dados->>desfaz.eq.' + a.id + ')')
    ).then(function (r) {
      if (!r.ok) throw new Error('conferir ' + r.status);
      return r.json();
    }).then(function (linhas) {
      var existe = linhas.some(function (l) { return l.id === a.id; });
      if (!existe || linhas.length > 1) {
        depoisDeCarregar = function () {
          alertaNaLinha(id, existe ? 'Esta mudança já foi desfeita.' : 'Não foi possível desfazer: a ação já não existe.');
        };
        return null;
      }
      // O id do vencimento como a ação desfeita o gravou: o rastro na tabela fala do mesmo vencimento que ela.
      return novaAcao({
        tipo: a.tipo, desfaz: a.id, ocorrencia: a.ocorrenciaGravada || id, ocorrenciaTitulo: a.ocorrenciaTitulo,
        resumo: 'Desfez: ' + (a.resumo || 'a mudança')
      }).then(function () {
        depoisDeCarregar = function () { focarLinha(id); anunciar('Desfeito: ' + (a.resumo || 'a mudança') + '.'); };
      });
    }).then(function () {
      api().redesenhar();
    }).catch(function (e) {
      botao.disabled = false;
      if (e.message !== 'sessao') alertaNaLinha(a.ocorrencia, 'Não foi possível desfazer agora. Tente de novo em instantes.');
    });
  }

  /* ---------- filtros GET da plataforma, no navegador ---------- */

  function comParametros(href, parametros) {
    var u = new URLSearchParams((href || '').replace(/^\?/, '').split('#')[0]);
    Object.keys(parametros).forEach(function (k) { if (parametros[k]) u.set(k, parametros[k]); else u.delete(k); });
    return '?' + u.toString();
  }

  function telaDoLink(a) {
    var m = a && /^\?p=([a-z0-9][a-z0-9-]*\.html)/.exec(a.getAttribute('href') || '');
    return m ? m[1] : '';
  }

  function filtroMarcado(form) {
    return { sentido: campo(form, 'sentido'), categoria: campo(form, 'categoria') };
  }

  // A Caixa: o contrato troca de tela (a cópia tem uma por contrato, com os números do servidor); quem cumpre e
  // categoria filtram aqui, com o que capturar.py leu da plataforma para cada combinação (data-por-filtro):
  // as linhas pelo id, os números, as frases de seção vazia. Sempre na tela sem corte (todos=1).
  function filtrosDaCaixa() {
    var form = document.querySelector('form.filtros-hoje');
    if (!form) return;
    var filtro = { sentido: api().parametro('sentido'), categoria: api().parametro('categoria') };
    var aplicar = form.querySelector('.filtros-hoje__aplicar');
    if (aplicar) aplicar.hidden = true;
    var todos = form.getAttribute('data-tela-todos');
    form.querySelectorAll('input[type="radio"]').forEach(function (r) {
      r.checked = r.value === filtro[r.name];
      r.addEventListener('change', function () {
        var novo = filtroMarcado(form);
        var ativo = novo.sentido || novo.categoria;
        // Sem filtro, a tela com corte (como a plataforma, cujo formulário não leva `todos`).
        var menos = document.querySelector('.agenda__principal .painel__link');
        var alvo = ativo ? (todos || pagina) : (todos ? pagina : (telaDoLink(menos) || pagina));
        api().ir(alvo, novo);
      });
    });
    var sel = form.querySelector('select[name="contrato"]');
    if (sel) sel.addEventListener('change', function () {
      var o = sel.options[sel.selectedIndex];
      if (o && o.getAttribute('data-tela')) api().ir(o.getAttribute('data-tela'), filtroMarcado(form));
    });
    if (!filtro.sentido && !filtro.categoria) return;
    if (todos) { api().ir(todos, filtro, { substituir: true }); return; }
    var oraculo = null;
    try { oraculo = JSON.parse(form.getAttribute('data-por-filtro') || '{}')[filtro.sentido + '|' + filtro.categoria]; } catch (e) { oraculo = null; }
    if (oraculo) aplicarFiltro(oraculo, filtro);
  }

  function aplicarFiltro(o, filtro) {
    var ids = {};
    o.ids.forEach(function (i) { ids[i] = true; });
    var visiveis = {};
    [['atrasadas', 'atrasadas'], ['proximos', 'periodo'], ['a-verificar', 'verificar']].forEach(function (par) {
      var s = document.getElementById(par[0]);
      if (!s) return;
      var n = 0;
      s.querySelectorAll('tr.ocorrencia, li.lateral-lista__item').forEach(function (l) {
        l.hidden = !ids[l.id];
        if (!l.hidden) n++;
      });
      visiveis[par[0]] = n;
      s.querySelectorAll('table, ul.lateral-lista').forEach(function (t) { t.hidden = !n; });
      s.querySelectorAll('.agenda__vazia, .painel__link').forEach(function (p) { p.hidden = true; });
      if (o.vazias[par[0]]) s.appendChild(el('p', 'agenda__vazia demo-vazia', o.vazias[par[0]]));
      var c = s.querySelector('.contagem');
      if (c) c.textContent = String(o.n[par[1]]);
    });
    // O cabeçalho de Próximos só aparece quando Atrasadas não tem linha (como na plataforma).
    var cab = document.querySelector('#proximos thead');
    if (cab) cab.classList.toggle('visualmente-oculto', !!visiveis.atrasadas);
    document.querySelectorAll('.agenda__principal .painel__link').forEach(function (a) { a.hidden = true; });
    ['atrasadas', 'periodo', 'verificar'].forEach(function (k) {
      var a = document.querySelector('a[data-contador="' + k + '"]');
      if (!a) return;
      a.querySelector('.contador__numero').textContent = String(o.n[k]);
      var item = a.closest('.contadores__item');
      if (item) item.classList.toggle('contadores__item--com-itens', o.n[k] > 0);
    });
    var cura = document.querySelector('[data-contador="cura"]');
    if (cura) {
      cura.querySelector('.contador__numero').textContent = String(o.n.cura);
      cura.classList.toggle('contador__sub--com-itens', o.n.cura > 0);
    }
    var esc = document.querySelector('[data-escaladas]');
    if (esc && o.n.escaladas !== null) {
      esc.querySelector('.contador__numero').textContent = String(o.n.escaladas);
      esc.lastChild.textContent = o.n.escaladas === 1 ? ' escalada' : ' escaladas';
      esc.classList.toggle('contador__sub--com-itens', o.n.escaladas > 0);
    }
    // Eventos que podem acontecer e Sem prazo calculável mudam só com quem cumpre: a variante do servidor.
    if (filtro.sentido) {
      ['aguardando', 'sem-prazo'].forEach(function (id) {
        var original = document.getElementById(id);
        var variante = document.querySelector('[data-variante-sentido="' + filtro.sentido + '"]#' + id + '--' + filtro.sentido);
        if (original && variante) { original.hidden = true; variante.hidden = false; }
      });
    }
    var resumo = document.querySelector('.agenda__resumo');
    if (resumo && o.resumo) resumo.textContent = o.resumo;
    var faixa = document.getElementById('faixa');
    if (faixa && filtro.categoria === 'solicitacao') faixa.hidden = true;
    else if (faixa) {
      var cabeca = faixa.querySelector('.faixa__cabeca');
      var aviso = el('p', 'faixa__nota demo-nota-faixa',
        'A faixa mostra todos os vencimentos' + (document.querySelector('select[name="contrato"]') &&
        document.querySelector('select[name="contrato"]').value ? ' deste contrato' : '') +
        ', sem o filtro de quem cumpre e de categoria.');
      if (cabeca) cabeca.insertAdjacentElement('afterend', aviso);
    }
    document.querySelectorAll('.periodo__opcao, #faixa a[href^="?p="]').forEach(function (a) {
      a.setAttribute('href', comParametros(a.getAttribute('href'), filtro));
    });
  }

  var NORMAIS = typeof WeakMap === 'function' ? new WeakMap() : null;

  function normal(texto) {
    return (texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function textoNormal(li) {
    var t = NORMAIS && NORMAIS.get(li);
    if (t === undefined || t === null) {
      t = normal(li.textContent);
      if (NORMAIS) NORMAIS.set(li, t);
    }
    return t;
  }

  // Aguardando evento: a busca e o contrato filtram aqui. A tela sem contrato tem todos os eventos; numa tela de
  // um contrato, escolher outro abre a tela dele.
  function filtrosDoAguardando() {
    var form = document.querySelector('form.filtros[role="search"]');
    var lista = document.getElementById('lista-aguardando');
    if (!form || !lista) return;
    var sel = form.querySelector('select[name="contrato"]');
    var busca = form.querySelector('input[name="q"]');
    var botao = form.querySelector('.filtros__aplicar');
    var inteira = !sel || sel.value === '';
    var itens = Array.prototype.slice.call(lista.querySelectorAll('li.aguardando__item'));
    var resumo = lista.querySelector('.agenda__resumo');
    var ul = lista.querySelector('ul.aguardando');
    var vazia = el('p', 'agenda__vazia demo-vazia');
    vazia.hidden = true;
    lista.appendChild(vazia);
    lista.querySelectorAll('.aguardando__achado').forEach(function (p) { p.hidden = true; });
    if (busca) busca.value = api().parametro('q');
    var c = api().parametro('contrato');
    if (sel && inteira && c && Array.prototype.some.call(sel.options, function (o) { return o.value === c; })) sel.value = c;

    function aplicar() {
      var bruto = busca ? busca.value.trim() : '';
      var termo = normal(bruto);
      var contrato = inteira && sel ? sel.value : '';
      var eventos = 0, vistos = 0, deveres = 0;
      itens.forEach(function (li) {
        var doContrato = !contrato || li.getAttribute('data-contrato') === contrato;
        if (doContrato) eventos++;
        li.hidden = !(doContrato && (!termo || textoNormal(li).indexOf(termo) >= 0));
        if (!li.hidden) { vistos++; deveres += li.querySelectorAll('.aguardando__deveres > li').length; }
      });
      if (ul) ul.hidden = !vistos;
      // A frase da plataforma (_eventos_aguardando_lista.html), com as duas unidades: obrigações e eventos.
      if (resumo) resumo.textContent = termo
        ? vistos + ' de ' + eventos + ' ' + (eventos === 1 ? 'evento' : 'eventos') + ' para "' + bruto + '".'
        : deveres + ' ' + (deveres === 1 ? 'obrigação espera' : 'obrigações esperam') + ' ' +
          (eventos === 1 ? 'o evento' : 'um dos ' + eventos + ' eventos') + ' para ganhar data.';
      lista.querySelectorAll('.agenda__vazia:not(.demo-vazia)').forEach(function (p) { p.hidden = true; });
      vazia.hidden = !!vistos;
      vazia.textContent = termo ? 'Nenhum evento encontrado para "' + bruto + '". Tente outra palavra, ou registre como outro evento.'
        : 'Nenhuma obrigação espera um evento' + (sel && sel.value ? ' neste contrato' : '') + '.';
      api().marcar({ contrato: contrato, q: bruto });
    }

    var espera = 0;
    if (busca) busca.addEventListener('input', function () {
      window.clearTimeout(espera);
      espera = window.setTimeout(aplicar, 150);
    });
    if (botao) {
      ligar(botao);
      botao.addEventListener('click', function (ev) { ev.preventDefault(); aplicar(); });
    }
    if (busca) busca.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); aplicar(); } });
    if (sel) sel.addEventListener('change', function () {
      if (inteira) { aplicar(); return; }
      var o = sel.options[sel.selectedIndex];
      if (o && o.getAttribute('data-tela')) api().ir(o.getAttribute('data-tela'), { q: busca ? busca.value.trim() : '' });
    });
    if (api().parametro('q') || (inteira && sel && sel.value)) aplicar();
  }

  // Registrar evento: escolher o contrato abre a tela dele (uma por contrato na cópia); com ?evento=, o evento
  // da linha de Aguardando evento de onde a pessoa veio já vem escolhido.
  function escolhaDeContrato() {
    var sel = document.getElementById('evento-contrato');
    var form = sel && sel.closest('form');
    if (form) {
      var b = botaoPrincipal(form);
      var seguir = function () {
        limparErro(form);
        var o = sel.options[sel.selectedIndex];
        if (!sel.value || !o || !o.getAttribute('data-tela')) {
          erroNoForm(form, 'Escolha o contrato.');
          sel.focus();
          return;
        }
        api().ir(o.getAttribute('data-tela'), {});
      };
      if (b) {
        ligar(b);
        b.addEventListener('click', function (ev) { ev.preventDefault(); seguir(); });
      }
      sel.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); seguir(); } });
    }
    var escolha = document.getElementById('evento-escolha');
    var evento = api().parametro('evento');
    if (escolha && evento && Array.prototype.some.call(escolha.options, function (o) { return o.value === evento; })) {
      escolha.value = evento;
      var outro = document.getElementById('outro-evento');
      if (outro && evento === escolha.getAttribute('data-quando')) outro.open = true;
    }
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
      botoesDesfazer();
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
    var corte = el('p', 'demo-painel__ajuda', 'A equipe já gravou mais de ' + (PAGINAS * MAXIMO).toLocaleString('pt-BR') +
      ' ações: esta cópia lê as ' + (PAGINAS * MAXIMO).toLocaleString('pt-BR') + ' primeiras. Apague as que não servem mais.');
    corte.id = 'demo-painel-corte';
    corte.hidden = true;
    dlg.appendChild(corte);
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
    atualizarPainel(true);
    if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
  }

  // A lista do painel só é montada com o painel aberto (milhares de ações não pesam em cada tela).
  function atualizarPainel(abrindo) {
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
    var corte = document.getElementById('demo-painel-corte');
    if (corte) corte.hidden = !cortadas;
    var lista = document.getElementById('demo-painel-lista');
    if (!lista || !(abrindo || (dlg() && dlg().open))) return;
    lista.textContent = '';
    if (!todas.length) {
      lista.appendChild(el('li', 'demo-painel__vazio', 'Nenhuma ação ainda. Mude a situação de um vencimento, crie uma tarefa, comente ou confira um campo: aparece aqui.'));
      return;
    }
    todas.slice().reverse().forEach(function (a) {
      var li = el('li', 'demo-painel__item');
      li.appendChild(el('span', 'demo-painel__quando', a.quando));
      var resumo = el('span', 'demo-painel__resumo', a.autor + ': ' + (a.resumo || a.tipo));
      if (desfeitas[a.id]) {
        resumo.classList.add('demo-desfeita');
        resumo.textContent += ' (desfeita por ' + desfeitas[a.id].autor + ')';
      }
      li.appendChild(resumo);
      // A tela que a captura nova não tem mais: o título gravado, sem link (o link abriria "não faz parte da cópia").
      if (a.orfa) li.appendChild(el('span', 'demo-painel__onde demo-painel__orfa', (a.titulo || a.paginaGravada || '') +
        ' (esta tela não está mais na cópia)'));
      else if (/^[a-z0-9-]+\.html$/.test(a.pagina || '')) {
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
      '.demo-desfazer{margin-left:.5rem}',
      '.demo-nota-faixa{margin:.25rem 0 .5rem;color:#4a574f;font-size:.85rem}',
      '.demo-desfeita{color:#4a574f}',
      '.demo-registro{color:#4a574f;font-size:.85rem}',
      '.demo-painel__orfa{color:#4a574f}',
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
    estaOcorrencia = lerOcorrenciaDaPagina();
    acoes = [];
    ultimas = {};
    comCura = {};
    desfeitas = {};
    if (!document.getElementById('gestao-acoes-estilos')) estilos();
    montarFaixaEPainel();
    ligarFormularios();
    filtrosDaCaixa();
    filtrosDoAguardando();
    escolhaDeContrato();
    carregar().then(function () {
      if (minha !== vez) return;
      // Cada ação na ordem do servidor; a situação de cada vencimento vai à tela uma vez, com o estado final,
      // depois de uma só leitura dos links da tela.
      repondo = true;
      try { acoes.forEach(aplicar); } finally { repondo = false; }
      var ids = Object.keys(ultimas);
      var indice = indiceDeLinhas(ids);
      ids.forEach(function (id) {
        try { estadoNaTela(id, indice[id]); } catch (e) { /* um vencimento que não encaixa nesta tela não a quebra */ }
      });
      botoesDesfazer();
      atualizarPainel();
      var depois = depoisDeCarregar;
      depoisDeCarregar = null;
      if (depois) depois();
    }).catch(function (e) {
      if (minha !== vez || e.message === 'sessao') return;
      anunciar('As ações da equipe não puderam ser carregadas. Recarregue a página.');
    });
  }

  window.GestaoAcoes = Object.freeze({ iniciar: iniciar });
})();
