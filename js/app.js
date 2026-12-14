'use strict';
/* Telas e interações. Cada tela é uma função que devolve HTML; os cliques são tratados por data-acao. */

let E = carregar();
const conteudo = document.getElementById('conteudo');
const ui = {
  abertos: new Set(),          // matérias abertas no edital
  filtroStatus: 'todos',
  revisando: null,             // tópico com o formulário de revisão aberto
  periodo: 30,
  erros: { materia: '', motivo: '', revisados: false },
};

/* ---------- utilidades ---------- */
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fmtMin(min) { min = Math.round(min); const h = Math.floor(min / 60), m = min % 60; return h ? h + 'h' + (m ? String(m).padStart(2, '0') : '') : m + 'min'; }
function fmtData(iso) { const [a, m, d] = iso.split('-'); return d + '/' + m + '/' + a; }
function fmtCrono(ms) { const s = Math.floor(ms / 1000), z = n => String(n).padStart(2, '0'); return z(Math.floor(s / 3600)) + ':' + z(Math.floor(s / 60) % 60) + ':' + z(s % 60); }
function pct(x) { return Math.round(x) + '%'; }
function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }
function persistir() { if (!salvar(E)) toast('Não consegui salvar: o armazenamento do navegador está cheio. Faça um backup.'); atualizarBadge(); }
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); }
function corStatus(s) { return 'var(--s' + s + ')'; }
function quando(iso) {
  const d = diffDias(hoje(), iso);
  if (d < 0) return '<span class="chip atraso">' + plural(-d, 'dia', 'dias') + ' de atraso</span>';
  if (d === 0) return '<span class="chip hoje">hoje</span>';
  return '<span class="chip">em ' + plural(d, 'dia', 'dias') + '</span>';
}
function lerForm(form) { return Object.fromEntries(new FormData(form).entries()); }

function optsMaterias(sel) { return edital(E).materias.map(m => `<option value="${m.id}"${m.id === sel ? ' selected' : ''}>${esc(m.nome)}</option>`).join(''); }
function optsTopicos(mid, sel) {
  const m = materia(E, mid); if (!m) return '';
  return '<option value="">— matéria em geral —</option>' + m.topicos.map(t => `<option value="${t.id}"${t.id === sel ? ' selected' : ''}>${esc(t.nome)}</option>`).join('');
}
function optsObj(obj, sel) { return Object.entries(obj).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${esc(v)}</option>`).join(''); }
function camposMateriaTopico(mid, tid) {
  mid = mid || edital(E).materias[0].id;
  return `<label>Matéria<select name="materiaId" class="sel-materia" required>${optsMaterias(mid)}</select></label>
    <label>Tópico<select name="topicoId" class="sel-topico">${optsTopicos(mid, tid)}</select></label>`;
}

/* ---------- roteamento ---------- */
function rota() { const [nome, q] = (location.hash.slice(1) || 'inicio').split('?'); return { nome, params: new URLSearchParams(q || '') }; }
function render() {
  const r = rota();
  const v = Object.prototype.hasOwnProperty.call(TELAS, r.nome) ? r.nome : 'inicio';
  try { conteudo.innerHTML = TELAS[v](r.params); }
  catch (e) { console.error(e); conteudo.innerHTML = '<div class="card"><h2>Algo deu errado nesta tela.</h2><p class="suave">Tente outra aba. Se continuar, restaure um backup em Ajustes.</p></div>'; }
  document.querySelectorAll('[data-aba]').forEach(a => a.classList.toggle('ativo', a.dataset.aba === v));
  atualizarCrono();
}
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

function atualizarBadge() {
  const n = revisoesPendentes(E).length, b = document.getElementById('badge-rev');
  b.hidden = !n; b.textContent = n;
}

/* ============================ TELAS ============================ */
const TELAS = {};

/* ---------- Início ---------- */
TELAS.inicio = () => {
  const p = E.perfil, h = hoje(), ed = edital(E);
  const minSemana = minutosEntre(E, inicioSemana(h), h);
  const metaMin = (+p.metaHoras || 0) * 60;
  const pend = revisoesPendentes(E);
  const dias = p.dataProva ? diffDias(h, p.dataProva) : null;
  const cont = contagemStatus(E), total = cont.reduce((a, b) => a + b, 0);
  const proj = projecao(E);
  const minHoje = minutosEntre(E, h, h);

  let html = `<div class="cab"><div><h1>${p.nome ? 'Olá, ' + esc(p.nome.split(' ')[0]) + '!' : 'Bem-vindo!'}</h1>
    <p class="suave">${esc(ed.nome)}</p></div>
    <a class="btn pri grande" href="#estudar">⏱️ Começar a estudar</a></div>`;

  if (!p.nome) html += `<div class="card destaque"><h2>Vamos configurar em 30 segundos</h2>
    <form data-form="perfil"><div class="campos">
      <label>Seu nome<input name="nome" required placeholder="Como quer ser chamado"></label>
      <label>Data da prova (se já souber)<input type="date" name="dataProva"></label>
      <label>Meta de horas por semana<input type="number" name="metaHoras" min="1" max="100" value="15"></label>
    </div><button class="btn pri">Salvar e começar</button></form></div>`;

  html += `<div class="grade">
    <div class="card"><div class="rotulo">Meta da semana</div>
      <div class="num">${fmtMin(minSemana)} <span class="suave peq">de ${p.metaHoras || 0}h</span></div>
      <div class="barra ${minSemana >= metaMin && metaMin ? 'ok' : ''}" style="margin-top:10px"><i style="width:${metaMin ? Math.min(100, minSemana / metaMin * 100) : 0}%"></i></div>
      <p class="suave peq" style="margin-top:8px">${metaMin ? (minSemana >= metaMin ? 'Meta batida! 🎉' : 'Faltam ' + fmtMin(metaMin - minSemana) + ' · hoje: ' + fmtMin(minHoje)) : 'Defina a meta em Ajustes'}</p></div>
    <div class="card"><div class="rotulo">Sequência</div><div class="num">🔥 ${plural(streak(E), 'dia', 'dias')}</div>
      <p class="suave peq" style="margin-top:8px">seguidos estudando</p></div>
    <div class="card"><div class="rotulo">Revisões para hoje</div><div class="num">${pend.length}</div>
      <p style="margin-top:8px"><a href="#revisoes" class="peq">${pend.length ? 'Fazer revisões →' : 'Tudo em dia ✔'}</a></p></div>
    <div class="card"><div class="rotulo">Prova</div>
      ${dias === null ? '<p class="suave">Sem data ainda.</p><a href="#config" class="peq">Definir data →</a>'
        : dias >= 0 ? `<div class="num">${plural(dias, 'dia', 'dias')}</div><p class="suave peq" style="margin-top:8px">até ${fmtData(p.dataProva)}</p>`
          : '<p class="suave">A data da prova já passou.</p>'}</div>
  </div>`;

  html += `<div class="grade-2"><div class="card"><h2>📌 Sugestão para hoje</h2><ul class="lista">` +
    sugestoes(E, 3).map(s => `<li><div class="info"><div class="titulo">${esc(s.topico.nome)}</div>
      <div class="suave peq">${esc(s.materia.nome)} · peso ${peso(E, s.materia)} · domínio ${pct(s.dominio * 100)}</div></div>
      <a class="btn peq" href="#estudar?t=${s.topico.id}">Estudar</a></li>`).join('') +
    `</ul><p class="suave peq" style="margin-top:8px">Matérias que mais valem na prova e que você menos domina.</p></div>`;

  html += `<div class="card"><h2>📋 Andamento do edital</h2>
    <div class="num">${pct(cont.reduce((a, n, i) => a + n * i, 0) / (total * 5) * 100)}</div>
    <div class="funil" style="margin:10px 0 0">${cont.map((n, i) => n ? `<i style="width:${n / total * 100}%;background:${corStatus(i)}" title="${STATUS[i]}: ${n}"></i>` : '').join('')}</div>
    <div class="legenda">${cont.map((n, i) => `<span style="--c:${corStatus(i)}">${STATUS[i]}: ${n}</span>`).join('')}</div>
    <p class="suave peq" style="margin-top:12px">${proj.iniciados} de ${proj.total} tópicos iniciados. ` +
    (proj.data && proj.iniciados < proj.total ? `No ritmo atual (${proj.ritmo.toFixed(1).replace('.', ',')} tópicos novos/semana) você termina de ver o edital em <b>${fmtData(proj.data)}</b>` +
      (p.dataProva ? (proj.data <= p.dataProva ? ' — antes da prova ✔' : ' — <b style="color:var(--perigo)">depois da prova</b>, acelere') : '') + '.'
      : proj.iniciados >= proj.total ? 'Edital todo iniciado! 🎉' : 'Estude alguns tópicos para eu calcular sua projeção.') +
    `</p></div></div>`;

  const ult = E.sessoes.slice(-5).reverse();
  html += `<div class="card"><h2>Últimas sessões</h2>${ult.length ? '<ul class="lista">' + ult.map(linhaSessao).join('') + '</ul>' : '<p class="vazio">Nenhuma sessão ainda. Clique em “Começar a estudar”.</p>'}</div>`;
  return html;
};

function linhaSessao(s) {
  const m = materia(E, s.materiaId), t = s.topicoId && topicoInfo(E, s.topicoId);
  return `<li><div class="info"><div class="titulo">${esc(t ? t.topico.nome : m ? m.nome : '—')}</div>
    <div class="suave peq">${fmtData(s.data)} · ${esc(m ? m.nome : '')} · ${TIPOS[s.tipo] || s.tipo} · ${fmtMin(s.minutos)}${s.questoes ? ` · ${s.acertos}/${s.questoes} (${pct(s.acertos / s.questoes * 100)})` : ''}</div></div>
    <button class="icone-btn" data-acao="apagar-sessao" data-id="${s.id}" title="Apagar sessão">🗑️</button></li>`;
}

/* ---------- Edital ---------- */
TELAS.edital = () => {
  const ed = edital(E), f = ui.filtroStatus;
  let html = `<div class="cab"><div><h1>Edital verticalizado</h1><p class="suave peq">${esc(ed.aviso)}</p></div>
    <label style="min-width:200px">Mostrar<select data-acao="filtro-status">
      <option value="todos">Todos os tópicos</option>${STATUS.map((s, i) => `<option value="${i}"${String(i) === f ? ' selected' : ''}>Só “${s}”</option>`).join('')}
      <option value="revisar"${f === 'revisar' ? ' selected' : ''}>Só com revisão vencida</option></select></label></div>`;
  let bloco = null;
  for (const m of ed.materias) {
    const tops = m.topicos.filter(t => {
      const d = tpLer(E, t.id);
      return f === 'todos' || (f === 'revisar' ? d.proxima && d.proxima <= hoje() : String(d.status) === f);
    });
    if (!tops.length && f !== 'todos') continue;
    if (m.bloco !== bloco) { bloco = m.bloco; html += `<h2 style="margin-top:20px">${esc(ed.blocos[bloco])}</h2>`; }
    const prog = progressoMateria(E, m), ac = acertoMateria(E, m.id);
    const aberto = ui.abertos.has(m.id) || f !== 'todos';
    html += `<details class="materia" data-materia="${m.id}"${aberto ? ' open' : ''}>
      <summary><div class="mat-nome">${esc(m.nome)}<small>${m.topicos.length} tópicos · peso ${peso(E, m)} · acerto ${ac ? pct(ac.pct) : '—'}</small></div>
      <div class="barra ok"><i style="width:${prog * 100}%"></i></div><b style="text-align:right">${pct(prog * 100)}</b></summary>`;
    for (const t of tops) {
      const d = tpLer(E, t.id), a = acertoTopico(E, t.id);
      html += `<div class="topico"><div class="t-nome">${esc(t.nome)}</div>
        <select data-acao="status" data-id="${t.id}" style="--c:${corStatus(d.status)}" aria-label="Etapa de ${esc(t.nome)}">${STATUS.map((s, i) => `<option value="${i}"${i === d.status ? ' selected' : ''}>${s}</option>`).join('')}</select>
        <span class="peq ${a ? '' : 'suave'}" title="Acerto nas questões">${a ? `${pct(a.pct)} <span class="suave">(${a.q})</span>` : 'sem questões'}</span>
        <span>${d.proxima ? quando(d.proxima) : '<span class="suave peq">—</span>'}</span>
        <a class="btn peq" href="#estudar?t=${t.id}" title="Estudar este tópico">▶</a></div>`;
    }
    html += `<div class="mat-rodape">Peso na prova (nº de itens):
      <input type="number" min="0" max="200" value="${peso(E, m)}" data-acao="peso" data-id="${m.id}">
      <span>Usado para sugerir o que estudar primeiro.</span></div></details>`;
  }
  return html;
};

/* ---------- Estudar ---------- */
TELAS.estudar = (params) => {
  const c = E.cronometro;
  const tParam = params.get('t'), info = tParam && topicoInfo(E, tParam);
  const mid = c ? c.materiaId : info ? info.materia.id : '';
  const tid = c ? c.topicoId : info ? info.topico.id : '';
  const tipo = c ? c.tipo : 'teoria';
  let html = `<div class="cab"><div><h1>Estudar</h1><p class="suave">Use o cronômetro ou lance uma sessão manualmente.</p></div></div>`;

  if (E.fimSessao) {
    const s = E.fimSessao;
    html += `<div class="card destaque"><h2>✅ Sessão encerrada: ${fmtMin(s.minutos)}</h2>
      <form data-form="fim-sessao"><div class="campos">
        <label>Minutos<input type="number" name="minutos" min="0" value="${s.minutos}"></label>
        <label>Questões feitas<input type="number" name="questoes" min="0" value="0"></label>
        <label>Acertos<input type="number" name="acertos" min="0" value="0"></label>
        <label class="inteira">Anotações (opcional)<input name="obs" placeholder="O que ficou de dúvida?"></label>
      </div><div class="acoes"><button class="btn pri">Salvar sessão</button>
      <button type="button" class="btn perigo" data-acao="descartar-fim">Descartar</button></div></form></div>`;
  } else {
    html += `<div class="card ${c ? 'destaque' : ''}"><h2>⏱️ Cronômetro</h2>
      <form data-form="crono" onsubmit="return false"><div class="campos">${camposMateriaTopico(mid, tid)}
        <label>Tipo<select name="tipo">${optsObj(TIPOS, tipo)}</select></label>
        <label>Avisar depois de<select name="alarme">${[['0', 'Não avisar'], ['25', '25 min (pomodoro)'], ['50', '50 min'], ['90', '1h30']].map(([v, n]) => `<option value="${v}"${c && String(c.alarme) === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      </div></form>
      <div class="crono ${c && c.rodando ? 'rodando' : ''}" data-crono>${fmtCrono(cronoMs(E))}</div>
      <div class="acoes" style="justify-content:center">` +
      (!c ? `<button class="btn pri grande" data-acao="crono-iniciar">▶ Iniciar</button>`
        : (c.rodando ? `<button class="btn grande" data-acao="crono-pausar">⏸ Pausar</button>` : `<button class="btn pri grande" data-acao="crono-continuar">▶ Continuar</button>`) +
          `<button class="btn ok grande" data-acao="crono-finalizar">⏹ Finalizar</button><button class="btn perigo" data-acao="crono-descartar">Descartar</button>`) +
      `</div>${c ? '<p class="suave peq" style="text-align:center;margin-top:10px">Pode fechar a página: o tempo continua contando.</p>' : ''}</div>`;
  }

  html += `<div class="card"><h2>✍️ Lançar manualmente</h2>
    <form data-form="sessao-manual"><div class="campos">
      <label>Data<input type="date" name="data" value="${hoje()}" max="${hoje()}" required></label>
      ${camposMateriaTopico(mid, tid)}
      <label>Tipo<select name="tipo">${optsObj(TIPOS, 'questoes')}</select></label>
      <label>Minutos<input type="number" name="minutos" min="0" value="60" required></label>
      <label>Questões feitas<input type="number" name="questoes" min="0" value="0"></label>
      <label>Acertos<input type="number" name="acertos" min="0" value="0"></label>
    </div><button class="btn pri">Adicionar sessão</button></form></div>`;

  const ult = E.sessoes.slice(-15).reverse();
  html += `<div class="card"><h2>Histórico recente</h2>${ult.length ? '<ul class="lista">' + ult.map(linhaSessao).join('') + '</ul>' : '<p class="vazio">Nada ainda.</p>'}</div>`;
  return html;
};

/* ---------- Revisões ---------- */
TELAS.revisoes = () => {
  const h = hoje();
  const pend = revisoesPendentes(E);
  const prox = revisoesPendentes(E, somarDias(h, 7)).filter(x => x.dados.proxima > h);
  const linha = x => {
    const aberto = ui.revisando === x.topico.id;
    return `<li><div class="info"><div class="titulo">${esc(x.topico.nome)}</div>
      <div class="suave peq">${esc(x.materia.nome)} · ${STATUS[x.dados.status]} · ${plural(x.dados.revisoes.length, 'revisão feita', 'revisões feitas')}</div></div>
      ${quando(x.dados.proxima)}
      ${x.dados.proxima <= h ? `<button class="btn peq ${aberto ? '' : 'pri'}" data-acao="abrir-revisao" data-id="${x.topico.id}">${aberto ? 'Fechar' : 'Revisar'}</button>` : ''}
      ${aberto ? `<form data-form="revisao" data-id="${x.topico.id}" style="flex-basis:100%;margin-top:8px"><div class="campos">
        <label>Questões feitas<input type="number" name="questoes" min="0" value="10"></label>
        <label>Acertos<input type="number" name="acertos" min="0" value="0"></label>
        <label>Sem questões? Como foi<select name="autoavaliacao"><option value="">— usar as questões —</option>
          <option value="90">Lembrei de tudo</option><option value="70">Lembrei boa parte</option><option value="40">Esqueci muito</option></select></label>
        <label>Minutos<input type="number" name="minutos" min="0" value="20"></label>
      </div><button class="btn ok">Concluir revisão</button></form>` : ''}</li>`;
  };
  return `<div class="cab"><div><h1>Revisões</h1><p class="suave">A próxima revisão se ajusta ao seu acerto: acima de 80%, ela fica mais distante; abaixo de 60%, volta mais cedo.</p></div></div>
    <div class="card"><h2>Para fazer agora (${pend.length})</h2>${pend.length ? '<ul class="lista">' + pend.map(linha).join('') + '</ul>' : '<p class="vazio">Nenhuma revisão pendente. 👏</p>'}</div>
    <div class="card"><h2>Próximos 7 dias (${prox.length})</h2>${prox.length ? '<ul class="lista">' + prox.map(linha).join('') + '</ul>' : '<p class="vazio">Nada agendado.</p>'}</div>
    <p class="suave peq">Intervalos por nível: ${INTERVALOS.map(d => d + 'd').join(' → ')}. Um tópico entra aqui no dia seguinte ao primeiro estudo.</p>`;
};

/* ---------- Caderno de erros ---------- */
TELAS.erros = () => {
  const f = ui.erros;
  const lista = E.erros.filter(e => (!f.materia || e.materiaId === f.materia) && (!f.motivo || e.motivo === f.motivo) && (f.revisados || !e.revisado)).reverse();
  const porMotivo = Object.keys(MOTIVOS).map(k => [k, E.erros.filter(e => e.motivo === k).length]);
  const totalErros = E.erros.length || 1;
  return `<div class="cab"><div><h1>Caderno de erros</h1><p class="suave">Anote cada questão errada e o motivo. Revise antes da prova.</p></div></div>
  <div class="grade-2">
    <div class="card"><h2>Novo erro</h2><form data-form="erro"><div class="campos">
      ${camposMateriaTopico()}
      <label>Motivo<select name="motivo">${optsObj(MOTIVOS)}</select></label>
      <label class="inteira">O que a questão dizia<textarea name="questao" required placeholder="Resumo do enunciado ou da afirmação"></textarea></label>
      <label class="inteira">O certo é / o que aprendi<textarea name="aprendi" required placeholder="A regra, o artigo de lei, o macete"></textarea></label>
    </div><button class="btn pri">Guardar erro</button></form></div>
    <div class="card"><h2>Por que você erra</h2><div class="barras">
      ${porMotivo.map(([k, n]) => `<div class="item"><span>${MOTIVOS[k]}</span><div class="barra"><i style="width:${n / totalErros * 100}%"></i></div><span class="val">${n}</span></div>`).join('')}
    </div><p class="suave peq" style="margin-top:12px">Muita “falta de atenção”? Treine resolver com calma. Muito “não sabia”? Volte à teoria.</p></div>
  </div>
  <div class="card"><div class="cab" style="margin-bottom:8px"><h2 style="margin:0">Erros anotados (${lista.length})</h2>
    <div class="acoes"><select data-acao="filtro-erro-materia" style="width:auto"><option value="">Todas as matérias</option>${optsMaterias(f.materia)}</select>
    <select data-acao="filtro-erro-motivo" style="width:auto"><option value="">Todos os motivos</option>${optsObj(MOTIVOS, f.motivo)}</select>
    <label class="linha-check"><input type="checkbox" data-acao="filtro-erro-revisados"${f.revisados ? ' checked' : ''}> mostrar revisados</label></div></div>
    ${lista.length ? '<ul class="lista">' + lista.map(e => {
      const m = materia(E, e.materiaId), t = e.topicoId && topicoInfo(E, e.topicoId);
      return `<li style="align-items:flex-start${e.revisado ? ';opacity:.55' : ''}"><div class="info">
        <div class="suave peq">${fmtData(e.data)} · ${esc(m ? m.nome : '')}${t ? ' · ' + esc(t.topico.nome) : ''} · <span class="chip">${MOTIVOS[e.motivo] || ''}</span></div>
        <p style="margin:6px 0 4px">❌ ${esc(e.questao)}</p><p style="margin:0">✅ <b>${esc(e.aprendi)}</b></p></div>
        <div class="acoes"><button class="btn peq" data-acao="erro-revisado" data-id="${e.id}">${e.revisado ? 'Desmarcar' : '✔ Revisado'}</button>
        <button class="icone-btn" data-acao="apagar-erro" data-id="${e.id}" title="Apagar">🗑️</button></div></li>`;
    }).join('') + '</ul>' : '<p class="vazio">Nenhum erro por aqui.</p>'}</div>`;
};

/* ---------- Simulados ---------- */
TELAS.simulados = () => {
  const ed = edital(E);
  const sims = E.simulados.slice().sort((a, b) => a.data.localeCompare(b.data));
  const notas = sims.map(s => ({ s, n: notaSimulado(E, s) }));
  const max = Math.max(1, ...notas.map(x => Math.abs(x.n.total)), ...sims.map(s => +s.corte || 0));
  return `<div class="cab"><div><h1>Simulados</h1><p class="suave">Correção estilo ${esc(ed.banca)}: cada certa soma 1, cada errada tira 1, branco não conta.</p></div></div>
  <div class="card"><h2>Registrar simulado</h2><form data-form="simulado"><div class="campos">
    <label>Nome<input name="nome" required placeholder="Ex.: Simulado 1 do cursinho"></label>
    <label>Data<input type="date" name="data" value="${hoje()}" required></label>
    <label>Nota de corte (opcional)<input type="number" name="corte" step="0.5" placeholder="Ex.: 60"></label></div>
    <div class="tabela-rolar"><table><thead><tr><th>Matéria</th><th class="n">Itens</th><th class="n">Certas</th><th class="n">Erradas</th></tr></thead><tbody>
    ${ed.materias.map(m => `<tr><td>${esc(m.nome)}</td><td class="n suave">${peso(E, m)}</td>
      <td class="n"><input type="number" min="0" name="c_${m.id}" value="0"></td><td class="n"><input type="number" min="0" name="e_${m.id}" value="0"></td></tr>`).join('')}
    </tbody></table></div><button class="btn pri" style="margin-top:12px">Salvar simulado</button></form></div>
  <div class="card"><h2>Evolução</h2>${notas.length ? `<div class="barras">${notas.map(({ s, n }) => `<div class="item">
      <span title="${esc(s.nome)}">${fmtData(s.data)} · ${esc(s.nome)}</span>
      <div class="barra ${s.corte && n.total >= +s.corte ? 'ok' : ''}"><i style="width:${Math.max(0, n.total) / max * 100}%"></i></div>
      <span class="val">${n.total.toString().replace('.', ',')}</span></div>`).join('')}</div>
    <ul class="lista" style="margin-top:14px">${notas.slice().reverse().map(({ s, n }) => `<li><div class="info"><div class="titulo">${esc(s.nome)} — nota líquida ${n.total}</div>
      <div class="suave peq">${fmtData(s.data)} · ${Object.entries(n.porBloco).map(([b, v]) => 'Bloco ' + 'I'.repeat(+b) + ': ' + v).join(' · ')}
      ${s.corte ? ` · corte ${s.corte} → <b style="color:${n.total >= +s.corte ? 'var(--ok)' : 'var(--perigo)'}">${n.total >= +s.corte ? 'acima ✔' : 'faltaram ' + (+s.corte - n.total)}</b>` : ''}</div></div>
      <button class="icone-btn" data-acao="apagar-simulado" data-id="${s.id}" title="Apagar">🗑️</button></li>`).join('')}</ul>`
    : '<p class="vazio">Nenhum simulado registrado.</p>'}</div>`;
};

/* ---------- Estatísticas ---------- */
TELAS.estatisticas = () => {
  const ed = edital(E), h = hoje(), per = ui.periodo;
  const de = per ? somarDias(h, -(per - 1)) : '';
  const ss = sessoesEntre(E, de, h);
  const min = ss.reduce((a, s) => a + s.minutos, 0);
  const ac = acertoDe(ss);
  const diasEst = new Set(ss.filter(s => s.minutos > 0).map(s => s.data)).size;
  const porMat = ed.materias.map(m => ({ m, min: minutosEntre(E, de, h, m.id), ac: acertoMateria(E, m.id, de) }));
  const maxMin = Math.max(1, ...porMat.map(x => x.min));
  const prioridade = ed.materias.map(m => ({ m, p: peso(E, m), dom: dominioMateria(E, m) }))
    .map(x => ({ ...x, score: x.p * (1 - x.dom) })).sort((a, b) => b.score - a.score);

  // mapa de calor: últimas 18 semanas, começando na segunda-feira
  const porDia = {}; for (const s of E.sessoes) porDia[s.data] = (porDia[s.data] || 0) + s.minutos;
  const ini = somarDias(inicioSemana(h), -17 * 7);
  let cel = '';
  for (let d = ini; d <= h; d = somarDias(d, 1)) {
    const m = porDia[d] || 0, n = !m ? 0 : m < 60 ? 1 : m < 120 ? 2 : m < 240 ? 3 : 4;
    cel += `<i data-n="${n}" title="${fmtData(d)}: ${fmtMin(m)}"></i>`;
  }

  return `<div class="cab"><div><h1>Seus números</h1></div>
    <label style="min-width:170px">Período<select data-acao="periodo">${[[7, 'Últimos 7 dias'], [30, 'Últimos 30 dias'], [90, 'Últimos 90 dias'], [0, 'Desde o início']].map(([v, n]) => `<option value="${v}"${v === per ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <div class="grade">
    <div class="card"><div class="rotulo">Horas estudadas</div><div class="num">${fmtMin(min)}</div></div>
    <div class="card"><div class="rotulo">Dias estudados</div><div class="num">${diasEst}</div></div>
    <div class="card"><div class="rotulo">Questões</div><div class="num">${ac ? ac.q : 0}</div></div>
    <div class="card"><div class="rotulo">Acerto geral</div><div class="num">${ac ? pct(ac.pct) : '—'}</div></div>
  </div>
  <div class="card"><h2>Constância (últimas 18 semanas)</h2><div class="heatmap">${cel}</div>
    <div class="legenda"><span style="--c:var(--card2)">nada</span><span style="--c:#F59E0B44">&lt;1h</span><span style="--c:#F59E0B88">1–2h</span><span style="--c:#F59E0BCC">2–4h</span><span style="--c:#F59E0B">4h+</span></div></div>
  <div class="grade-2">
    <div class="card"><h2>Tempo por matéria</h2><div class="barras">${porMat.map(x => `<div class="item"><span>${esc(x.m.nome)}</span><div class="barra"><i style="width:${x.min / maxMin * 100}%"></i></div><span class="val">${fmtMin(x.min)}</span></div>`).join('')}</div></div>
    <div class="card"><h2>Acerto por matéria</h2><div class="barras">${porMat.map(x => `<div class="item"><span>${esc(x.m.nome)}</span><div class="barra ${x.ac && x.ac.pct >= 80 ? 'ok' : ''}"><i style="width:${x.ac ? x.ac.pct : 0}%"></i></div><span class="val">${x.ac ? pct(x.ac.pct) : '—'}</span></div>`).join('')}</div></div>
  </div>
  <div class="card"><h2>🎯 Onde estudar rende mais pontos</h2><p class="suave peq">Peso na prova × o quanto você ainda não domina. Do topo para baixo: prioridade.</p>
    <div class="tabela-rolar"><table><thead><tr><th>Matéria</th><th class="n">Peso</th><th class="n">Domínio</th><th class="n">Prioridade</th></tr></thead><tbody>
    ${prioridade.map(x => `<tr><td>${esc(x.m.nome)}</td><td class="n">${x.p}</td><td class="n">${pct(x.dom * 100)}</td><td class="n"><b>${x.score.toFixed(1).replace('.', ',')}</b></td></tr>`).join('')}
    </tbody></table></div></div>`;
};

/* ---------- Ajustes ---------- */
TELAS.config = () => {
  const p = E.perfil;
  return `<div class="cab"><div><h1>Ajustes</h1></div></div>
  <div class="card"><h2>Perfil</h2><form data-form="perfil"><div class="campos">
    <label>Nome<input name="nome" value="${esc(p.nome)}" required></label>
    <label>Concurso<select name="editalId">${Object.values(EDITAIS).map(ed => `<option value="${ed.id}"${ed.id === p.editalId ? ' selected' : ''}>${esc(ed.nome)}</option>`).join('')}</select></label>
    <label>Data da prova<input type="date" name="dataProva" value="${esc(p.dataProva)}"></label>
    <label>Meta de horas por semana<input type="number" name="metaHoras" min="1" max="100" value="${esc(p.metaHoras)}"></label>
    <label>Tema<select name="tema">${optsObj({ '': 'Automático', escuro: 'Escuro', claro: 'Claro' }, p.tema)}</select></label>
  </div><button class="btn pri">Salvar</button></form></div>
  <div class="card"><h2>Backup</h2><p class="suave">Nesta versão de teste os dados ficam só neste navegador. Faça backup de vez em quando.</p>
    <div class="acoes"><button class="btn" data-acao="exportar">⬇️ Baixar backup</button>
    <label class="btn" style="flex-direction:row;color:var(--texto)">⬆️ Restaurar backup<input type="file" accept=".json,application/json" data-acao="importar" hidden></label></div></div>
  <div class="card"><h2>Zona de perigo</h2><button class="btn perigo" data-acao="zerar">Apagar todos os meus dados</button></div>
  <p class="suave peq">Versão de teste · ${E.sessoes.length} sessões · ${E.erros.length} erros · ${E.simulados.length} simulados</p>`;
};

/* ============================ AÇÕES ============================ */
function dadosCrono() {
  const f = document.querySelector('[data-form="crono"]');
  const d = f ? lerForm(f) : {};
  return { materiaId: d.materiaId, topicoId: d.topicoId || '', tipo: d.tipo || 'teoria', alarme: +d.alarme || 0 };
}

const ACOES = {
  'crono-iniciar'() { E.cronometro = { ...dadosCrono(), inicio: Date.now(), acumulado: 0, rodando: true, avisado: false }; persistir(); render(); },
  'crono-pausar'() { const c = E.cronometro; c.acumulado += Date.now() - c.inicio; c.rodando = false; persistir(); render(); },
  'crono-continuar'() { Object.assign(E.cronometro, dadosCrono(), { inicio: Date.now(), rodando: true }); persistir(); render(); },
  'crono-finalizar'() {
    const c = E.cronometro, d = document.querySelector('[data-form="crono"]') ? dadosCrono() : c;
    E.fimSessao = { materiaId: d.materiaId, topicoId: d.topicoId, tipo: d.tipo, minutos: Math.max(1, Math.round(cronoMs(E) / 60000)) };
    E.cronometro = null; persistir(); render();
  },
  'crono-descartar'() { if (confirm('Descartar o tempo do cronômetro?')) { E.cronometro = null; persistir(); render(); } },
  'descartar-fim'() { E.fimSessao = null; persistir(); render(); },
  'apagar-sessao'(el) {
    if (!confirm('Apagar esta sessão? (a etapa do tópico não volta atrás)')) return;
    E.sessoes = E.sessoes.filter(s => s.id !== el.dataset.id); persistir(); render();
  },
  'abrir-revisao'(el) { ui.revisando = ui.revisando === el.dataset.id ? null : el.dataset.id; render(); },
  'erro-revisado'(el) { const e = E.erros.find(x => x.id === el.dataset.id); e.revisado = !e.revisado; persistir(); render(); },
  'apagar-erro'(el) { if (confirm('Apagar este erro?')) { E.erros = E.erros.filter(x => x.id !== el.dataset.id); persistir(); render(); } },
  'apagar-simulado'(el) { if (confirm('Apagar este simulado?')) { E.simulados = E.simulados.filter(x => x.id !== el.dataset.id); persistir(); render(); } },
  exportar() {
    const blob = new Blob([JSON.stringify(E, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'backup-estudos-' + hoje() + '.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  zerar() {
    if (!confirm('Apagar TODOS os dados (sessões, progresso, erros, simulados)? Isso não pode ser desfeito.')) return;
    E = estadoInicial(); persistir(); aplicarTema(); location.hash = '#inicio'; render(); toast('Dados apagados.');
  },
};

const MUDANCAS = {
  status(el) {
    definirStatus(E, el.dataset.id, +el.value); persistir();
    el.style.setProperty('--c', corStatus(+el.value));
    const m = el.closest('details'); if (m) ui.abertos.add(m.dataset.materia);
    render(); toast('Etapa: ' + STATUS[+el.value]);
  },
  peso(el) { const v = Math.max(0, +el.value || 0); E.pesos[el.dataset.id] = v; persistir(); toast('Peso atualizado'); },
  'filtro-status'(el) { ui.filtroStatus = el.value; render(); },
  periodo(el) { ui.periodo = +el.value; render(); },
  'filtro-erro-materia'(el) { ui.erros.materia = el.value; render(); },
  'filtro-erro-motivo'(el) { ui.erros.motivo = el.value; render(); },
  'filtro-erro-revisados'(el) { ui.erros.revisados = el.checked; render(); },
  importar(el) {
    const arq = el.files[0]; if (!arq) return;
    arq.text().then(txt => {
      const d = JSON.parse(txt);
      if (!d || d.versao !== 1 || !Array.isArray(d.sessoes)) throw new Error('formato');
      if (!confirm('Substituir os dados atuais pelos do backup?')) return;
      localStorage.setItem(CHAVE, JSON.stringify(d)); E = carregar(); persistir(); aplicarTema(); render(); toast('Backup restaurado!');
    }).catch(() => toast('Arquivo de backup inválido.'));
  },
};

function avisarAcerto(questoes, acertos) {
  if (+acertos > +questoes) { toast('Acertos não pode ser maior que questões.'); return false; }
  return true;
}

const FORMS = {
  perfil(d) {
    Object.assign(E.perfil, { nome: d.nome.trim(), dataProva: d.dataProva || '', metaHoras: +d.metaHoras || 15 });
    if (d.editalId) E.perfil.editalId = d.editalId;
    if ('tema' in d) { E.perfil.tema = d.tema; aplicarTema(); }
    persistir(); render(); toast('Salvo!');
  },
  'fim-sessao'(d) {
    if (!avisarAcerto(d.questoes, d.acertos)) return;
    const s = { ...E.fimSessao, minutos: d.minutos, questoes: d.questoes, acertos: d.acertos, obs: d.obs };
    const dias = registrarSessao(E, s);
    E.fimSessao = null; persistir(); render();
    toast('Sessão salva!' + (dias ? ' Próxima revisão em ' + plural(dias, 'dia', 'dias') + '.' : ''));
  },
  'sessao-manual'(d, form) {
    if (!avisarAcerto(d.questoes, d.acertos)) return;
    const dias = registrarSessao(E, { ...d, topicoId: d.topicoId || '' });
    persistir(); render(); form.reset();
    toast('Sessão adicionada!' + (dias ? ' Próxima revisão em ' + plural(dias, 'dia', 'dias') + '.' : ''));
  },
  revisao(d, form) {
    const tid = form.dataset.id, info = topicoInfo(E, tid);
    const semQuestoes = d.autoavaliacao !== '';
    if (!semQuestoes && !avisarAcerto(d.questoes, d.acertos)) return;
    if (!semQuestoes && !(+d.questoes > 0)) { toast('Informe as questões ou escolha “como foi”.'); return; }
    const dias = registrarSessao(E, {
      materiaId: info.materia.id, topicoId: tid, tipo: 'revisao', minutos: d.minutos,
      questoes: semQuestoes ? 0 : d.questoes, acertos: semQuestoes ? 0 : d.acertos,
      autoavaliacao: semQuestoes ? +d.autoavaliacao : undefined,
    });
    ui.revisando = null; persistir(); render();
    toast('Revisão feita! Próxima em ' + plural(dias, 'dia', 'dias') + '.');
  },
  erro(d, form) {
    E.erros.push({ id: uid(), data: hoje(), materiaId: d.materiaId, topicoId: d.topicoId || '', motivo: d.motivo, questao: d.questao.trim(), aprendi: d.aprendi.trim(), revisado: false });
    persistir(); render(); toast('Erro guardado no caderno.');
  },
  simulado(d) {
    const itens = {};
    for (const m of edital(E).materias) {
      const c = +d['c_' + m.id] || 0, e = +d['e_' + m.id] || 0;
      if (c + e > peso(E, m)) { toast(m.nome + ': certas + erradas passa do nº de itens (' + peso(E, m) + ').'); return; }
      if (c || e) itens[m.id] = { c, e };
    }
    if (!Object.keys(itens).length) { toast('Preencha pelo menos uma matéria.'); return; }
    E.simulados.push({ id: uid(), nome: d.nome.trim(), data: d.data, corte: d.corte ? +d.corte : null, itens });
    persistir(); render(); toast('Simulado salvo!');
  },
};

document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-acao]');
  if (el && ACOES[el.dataset.acao] && el.tagName !== 'SELECT' && el.tagName !== 'INPUT') { ev.preventDefault(); ACOES[el.dataset.acao](el); }
});
document.addEventListener('change', ev => {
  const el = ev.target;
  if (el.classList.contains('sel-materia')) {
    const alvo = el.closest('form').querySelector('.sel-topico');
    if (alvo) alvo.innerHTML = optsTopicos(el.value);
  }
  if (el.dataset.acao && MUDANCAS[el.dataset.acao]) MUDANCAS[el.dataset.acao](el);
});
document.addEventListener('submit', ev => {
  const f = ev.target, nome = f.dataset.form;
  if (!FORMS[nome]) return;
  ev.preventDefault();
  FORMS[nome](lerForm(f), f);
});
// Guarda quais matérias estão abertas no edital, para não fecharem ao atualizar a tela.
document.addEventListener('toggle', ev => {
  const d = ev.target;
  if (d.matches && d.matches('details.materia')) (d.open ? ui.abertos.add(d.dataset.materia) : ui.abertos.delete(d.dataset.materia));
}, true);

/* ---------- cronômetro: atualiza o visor e avisa no tempo escolhido ---------- */
function bip() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, .35, .7].forEach(t => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(.2, ctx.currentTime + t); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + .2); });
  } catch (e) { /* sem som */ }
}
function atualizarCrono() {
  const c = E.cronometro, ms = cronoMs(E);
  document.querySelectorAll('[data-crono]').forEach(el => { el.textContent = fmtCrono(ms); });
  document.getElementById('pilula-crono').hidden = !c || rota().nome === 'estudar';
  if (c && c.rodando && c.alarme && !c.avisado && ms >= c.alarme * 60000) {
    c.avisado = true; persistir(); bip(); toast('⏰ ' + c.alarme + ' minutos! Hora de uma pausa.');
  }
}
setInterval(atualizarCrono, 1000);

function aplicarTema() {
  let t = E.perfil.tema;
  if (t !== 'claro' && t !== 'escuro') t = matchMedia('(prefers-color-scheme: light)').matches ? 'claro' : 'escuro';
  document.documentElement.dataset.tema = t;
}

atualizarBadge();
render();
