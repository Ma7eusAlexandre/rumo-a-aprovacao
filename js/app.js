'use strict';
const VERSAO_APP = '18/12b — matérias da planilha';
/* Telas e interações. Cada tela é uma função que devolve HTML; os cliques são tratados por data-acao. */

let E = carregar();
const conteudo = document.getElementById('conteudo');
const ui = {
  abertos: new Set(),          // matérias abertas no edital
  filtroStatus: 'todos',
  revisando: null,             // tópico com o formulário de revisão aberto
  periodo: 30,
  erros: { materia: '', motivo: '', revisados: false },
  previa: null,                // edital colado, antes de salvar
  importacao: null,            // lista colada da planilha, antes de aplicar
  comuns: 'todos',             // filtro da lista de assuntos em comum
  editando: false,             // edital em modo de edição
  mes: null,                   // mês aberto no calendário ('AAAA-MM')
  dia: null,                   // dia aberto no calendário
  frase: 0,                    // deslocamento da frase motivacional
};

/* ---------- utilidades ---------- */
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fmtMin(min) { min = Math.round(min); const h = Math.floor(min / 60), m = min % 60; return h ? h + 'h' + (m ? String(m).padStart(2, '0') : '') : m + 'min'; }
function fmtData(iso) { const [a, m, d] = iso.split('-'); return d + '/' + m + '/' + a; }
function fmtCrono(ms) { const s = Math.floor(ms / 1000), z = n => String(n).padStart(2, '0'); return z(Math.floor(s / 3600)) + ':' + z(Math.floor(s / 60) % 60) + ':' + z(s % 60); }
function pct(x) { return Math.round(x) + '%'; }
function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }
function persistir() {
  E.atualizado = Date.now();
  if (!salvar(E)) toast('Não consegui salvar: o armazenamento do navegador está cheio. Faça um backup.');
  atualizarBadge();
  agendarEnvio();
}

/* ---------- nuvem: envia as mudanças alguns segundos depois e busca as de outros aparelhos ---------- */
const sync = { estado: '', quando: 0, timer: null, rodando: false };
function agendarEnvio() {
  if (!Nuvem.logado) return;
  clearTimeout(sync.timer);
  sync.timer = setTimeout(() => sincronizar(), 2500);
}
function trocarDados(dados) {
  localStorage.setItem(CHAVE, JSON.stringify(dados));
  E = carregar(); aplicarTema(); atualizarBadge(); render();
}
async function sincronizar(manual) {
  if (!Nuvem.logado || sync.rodando || !navigator.onLine) { if (manual && !navigator.onLine) toast('Sem internet agora. Sincronizo quando voltar.'); return; }
  sync.rodando = true; sync.estado = 'sincronizando';
  try {
    const remoto = await Nuvem.baixar();
    const ultimo = Nuvem.ultimoSync, local = E.atualizado || 0;
    const mudouAqui = local > ultimo, mudouLa = remoto && remoto.atualizado > ultimo;
    if (!remoto) await Nuvem.enviar(E);
    else if (mudouLa && !mudouAqui) { trocarDados(remoto.dados); localStorage.setItem(NUVEM.CHAVE_SYNC, String(remoto.atualizado)); if (manual) toast('Dados atualizados da nuvem.'); }
    else if (mudouLa && mudouAqui) {
      const usarNuvem = !local || confirm('Encontrei dados seus na nuvem, salvos em ' + new Date(remoto.atualizado).toLocaleString('pt-BR') +
        ', diferentes dos deste aparelho (' + new Date(local).toLocaleString('pt-BR') + ').\n\nOK = usar os da NUVEM neste aparelho\nCancelar = manter os DESTE aparelho e enviar para a nuvem');
      if (usarNuvem) { trocarDados(remoto.dados); localStorage.setItem(NUVEM.CHAVE_SYNC, String(remoto.atualizado)); }
      else await Nuvem.enviar(E);
    } else if (mudouAqui) await Nuvem.enviar(E);
    sync.estado = 'ok'; sync.quando = Date.now();
    if (manual) toast('Tudo sincronizado ☁️');
  } catch (e) {
    console.error(e); sync.estado = 'erro';
    if (manual) toast('Não consegui sincronizar: ' + e.message);
  } finally {
    sync.rodando = false; atualizarSync();
  }
}
function atualizarSync() {
  const el = document.getElementById('status-nuvem'); if (!el) return;
  el.hidden = !Nuvem.logado;
  el.textContent = sync.estado === 'erro' ? '☁️ ⚠️' : sync.estado === 'sincronizando' ? '☁️ …' : '☁️ ✔';
  el.title = sync.estado === 'erro' ? 'Falha ao sincronizar' : sync.quando ? 'Sincronizado às ' + new Date(sync.quando).toLocaleTimeString('pt-BR') : 'Conectado à nuvem';
  if (rota().nome === 'config') { const t = document.getElementById('nuvem-info'); if (t) t.textContent = el.title; }
}
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); }
function corStatus(s) { return 'var(--s' + s + ')'; }
function quando(iso) {
  const d = diffDias(hoje(), iso);
  if (d < 0) return '<span class="chip atraso">' + plural(-d, 'dia', 'dias') + ' de atraso</span>';
  if (d === 0) return '<span class="chip hoje">hoje</span>';
  return '<span class="chip">em ' + plural(d, 'dia', 'dias') + '</span>';
}
// Aceita "10h30", "10:30", "10,5", "1h", "90min" ou "90" (minutos se tiver "min" ou se for > 24 sem "h").
function lerDuracao(txt, padraoHoras) {
  const s = String(txt || '').trim().toLowerCase().replace(/\s+/g, '');
  if (!s) return 0;
  let m = s.match(/^(\d+)(?:h|:)(\d{1,2})?(?:min|m)?$/);
  if (m) return +m[1] * 60 + (+m[2] || 0);
  m = s.match(/^(\d+)(?:min|m)$/);
  if (m) return +m[1];
  const n = parseFloat(s.replace(',', '.').replace(/h$/, ''));
  if (!isFinite(n) || n <= 0) return 0;
  return Math.round(padraoHoras || /h$/.test(s) ? n * 60 : n);
}
const FRASES = [
  'Cada questão resolvida hoje é um ponto a mais no dia da prova.',
  'Disciplina é fazer o que precisa ser feito, mesmo nos dias sem vontade.',
  'Não precisa ser perfeito, precisa ser todo dia.',
  'A farda começa a ser vestida aqui, na mesa de estudos.',
  'Quem revisa não esquece. Quem não esquece, acerta.',
  'Uma hora focada vale mais que três horas distraído.',
  'O edital é grande, mas você é maior que ele: um tópico de cada vez.',
  'O cansaço passa. A aprovação fica.',
  'Errar no caderno de erros hoje é acertar na prova amanhã.',
  'Constância vence talento quando o talento não tem constância.',
  'Seu concorrente também está cansado. A diferença é quem continua.',
  'Faça hoje o que o você aprovado vai agradecer.',
  'Pequenos avanços todos os dias viram grandes resultados.',
  'Foco na missão: estudar, revisar, resolver questões. Repetir.',
  'Sem atalho: é ciclo, revisão e questão.',
  'O dia da prova é só mais um dia de treino que vale de verdade.',
  'Você não chegou até aqui para desistir no meio do caminho.',
  'Motivação te faz começar. Hábito te faz chegar.',
  'Estude como se a vaga já tivesse o seu nome.',
  'Cada revisão em dia é munição guardada para a prova.',
  'Desconforto agora, estabilidade depois.',
  'Hoje é dia de avançar, nem que seja um tópico.',
  'Quem planeja o dia não perde o dia.',
  'Treino difícil, prova fácil.',
  'Seu futuro está sendo decidido nas horas que ninguém vê.',
  'Não compare seu capítulo 3 com o capítulo 20 de outra pessoa.',
  'Respira, organiza e executa.',
  'A aprovação é a soma de dias comuns bem feitos.',
  'Menos desculpa, mais questão.',
  'Lembre por que começou e siga em frente.',
];
function fraseDoDia(desloca) { const d = diffDias('2026-01-01', hoje()) + (desloca || 0); return FRASES[((d % FRASES.length) + FRASES.length) % FRASES.length]; }
const FONTES = { 'Inter': 'Inter', 'Poppins': 'Poppins', 'Roboto': 'Roboto', 'Montserrat': 'Montserrat', 'Open Sans': 'Open Sans', 'Nunito': 'Nunito', 'Lato': 'Lato', 'Plus Jakarta Sans': 'Plus Jakarta Sans' };

function lerForm(form) { return Object.fromEntries(new FormData(form).entries()); }

function optsMaterias(sel) { const m0 = sel && materia(E, sel); return (m0 ? editalPorId(E, m0.editalId) || edital(E) : edital(E)).materias.map(m => `<option value="${m.id}"${m.id === sel ? ' selected' : ''}>${esc(m.nome)}</option>`).join(''); }
function optsTopicos(mid, sel) {
  const m = materia(E, mid); if (!m) return '';
  return '<option value="">— matéria em geral —</option>' + m.topicos.map(t => `<option value="${t.id}"${t.id === sel ? ' selected' : ''}>${esc(t.nome)}</option>`).join('');
}
function nomeEdital(id) { const ed = editalPorId(E, id); return ed ? ed.curto : '?'; }
// Selo "🔗 PF" mostrando em que outros editais o mesmo assunto aparece.
function seloComum(tid) {
  const outros = ligacoes(E, tid).map(l => topicoInfo(E, l.id)).filter(Boolean);
  if (!outros.length) return '';
  const titulo = 'Também cai em: ' + outros.map(o => o.edital.curto + ' — ' + o.topico.nome).join(' | ');
  return `<span class="chip comum" title="${esc(titulo)}">🔗 ${esc([...new Set(outros.map(o => o.edital.curto))].join(', '))}</span>`;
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
  let v = Object.prototype.hasOwnProperty.call(TELAS, r.nome) ? r.nome : 'inicio';
  if (!E.perfil.iniciado && v !== 'config') v = 'inicio';
  document.body.classList.toggle('sem-menu', !E.perfil.iniciado && v === 'inicio');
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
function telaBoasVindas() {
  const prontos = [['prf', '🚓', 'PRF'], ['pf', '🦅', 'PF'], ['pc', '🕵️', 'Polícia Civil']];
  return `<div class="boas-vindas">${Nuvem.logado ? '' : '<div class="ja-conta">Já usa em outro aparelho? <button type="button" class="btn peq" data-acao="entrar-google"><b style="font-family:Arial,sans-serif">G</b>&nbsp; Entrar com Google</button><span class="suave peq">seus concursos e matérias aparecem aqui</span></div>'}<h1>Vamos começar 🎯</h1>
    <p class="suave">Para qual concurso você vai estudar? Escreva o nome dele e marque as matérias. Os assuntos de cada matéria já vêm prontos,
      com quantas questões cada um tem. Se tiver o edital, cole o conteúdo programático e eu separo as outras matérias e tópicos.</p>
    <form data-form="comecar">
      <label>Concurso<input name="concurso" required maxlength="120" placeholder="Ex.: TJ-SP Escrevente, INSS Técnico, Polícia Penal-MG…"></label>
      <div class="atalhos suave peq">Já prontos (com edital): ${prontos.map(([id, ic, nome]) => `<label class="atalho"><input type="radio" name="carreira" value="${id}"> ${ic} ${nome}</label>`).join('')}
        <label class="atalho"><input type="radio" name="carreira" value="outro" checked> ✍️ Outro (eu monto)</label></div>
      <div class="outro">
        <label>Banca (se souber)<input name="banca" maxlength="60" placeholder="Ex.: Cebraspe, FGV, Vunesp"></label>
        <fieldset class="mat-escolha"><legend>Matérias que caem</legend>
          ${Object.entries(MATERIAS_BANCO).map(([k, n]) => `<label><input type="checkbox" name="mat" value="${k}" checked> ${n} <small class="suave">${BANCO_ASSUNTOS[k].length} assuntos</small></label>`).join('')}
        </fieldset>
        <details class="colar"><summary class="peq">📄 Tem o edital? Cole o conteúdo programático (opcional)</summary>
          <textarea name="texto" rows="6" placeholder="LÍNGUA PORTUGUESA: 1 Compreensão de textos. 2 ... CONTABILIDADE: 1 ..."></textarea>
          <p class="suave peq">Matérias do edital que não estão na lista acima (ex.: Contabilidade, Direito Civil) entram com os tópicos do texto. Não cole matérias que você já marcou acima.</p></details>
      </div>
      <div class="campos">
        <label>Seu nome<input name="nome" required placeholder="Como quer ser chamado" autocomplete="given-name"></label>
        <label>Data da prova (se já souber)<input type="date" name="dataProva"></label>
        <label>Horas por semana<input name="metaHoras" value="15" inputmode="decimal" placeholder="ex.: 15 ou 10h30"></label>
      </div>
      <button class="btn pri grande">Começar a estudar</button>
      <p class="suave peq" style="margin-top:10px">Dá para seguir outro concurso depois na aba Editais. </p>
    </form></div>`;
}

TELAS.inicio = () => {
  if (!E.perfil.iniciado) return telaBoasVindas();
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
    <a class="btn pri grande" href="#estudar">⏱️ Começar a estudar</a></div>
    <div class="frase" data-acao="outra-frase" title="Toque para outra frase">💪 <span>${esc(fraseDoDia(ui.frase))}</span></div>`;

  if (false) html += `<div class="card destaque"><h2>Vamos configurar em 30 segundos</h2>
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

  const hojeLista = planoDoDia(E);
  html += `<div class="grade-2"><div class="card"><h2>🎯 Para estudar hoje</h2>${hojeLista.length ? '<ul class="lista">' + hojeLista.map(x => `<li><div class="info"><div class="titulo">${x.icone} ${esc(x.titulo)}</div>
      <div class="suave peq">${esc(x.detalhe)}</div></div><a class="btn peq" href="${x.link}">${x.botao}</a></li>`).join('') + '</ul>'
      : '<p class="vazio">Tudo feito por hoje! 🎉 Se quiser adiantar, abra o <a href="#ciclo">ciclo</a>.</p>'}
    <p class="suave peq" style="margin-top:8px">Revisões marcadas para hoje + a próxima parte do seu ciclo (meta de ${fmtMin((+p.metaHoras || 15) * 60 / 7)} por dia).</p></div>`;

  html += `<div class="card"><h2>📋 Andamento do edital</h2>
    <div class="num">${pct(cont.reduce((a, n, i) => a + n * i, 0) / (total * 5) * 100)}</div>
    <div class="funil" style="margin:10px 0 0">${cont.map((n, i) => n ? `<i style="width:${n / total * 100}%;background:${corStatus(i)}" title="${STATUS[i]}: ${n}"></i>` : '').join('')}</div>
    <div class="legenda">${cont.map((n, i) => `<span style="--c:${corStatus(i)}">${STATUS[i]}: ${n}</span>`).join('')}</div>
    <p class="suave peq" style="margin-top:12px">${proj.iniciados} de ${proj.total} tópicos iniciados. ` +
    (proj.data && proj.iniciados < proj.total ? `No ritmo atual (${proj.ritmo.toFixed(1).replace('.', ',')} tópicos novos/semana) você termina de ver o edital em <b>${fmtData(proj.data)}</b>` +
      (p.dataProva ? (proj.data <= p.dataProva ? ' — antes da prova ✔' : ' — <b style="color:var(--perigo)">depois da prova</b>, acelere') : '') + '.'
      : proj.iniciados >= proj.total ? 'Edital todo iniciado! 🎉' : 'Estude alguns tópicos para eu calcular sua projeção.') +
    `</p></div></div>`;

  const nota = E.agenda[h], ci = E.ciclo.itens.length ? andamentoCiclo(E) : null;
  if (nota || ci) html += `<div class="grade-2">
    ${ci ? `<div class="card"><h2>🔄 Ciclo de estudos</h2>${ci.atual ? `<p>Agora: <b>${esc((materia(E, ci.atual.materiaId) || {}).nome || '?')}</b>
      <span class="suave peq">· ${fmtMin(ci.atual.feito)} de ${fmtMin(ci.atual.minutos)}</span></p>
      <div class="barra" style="margin:8px 0"><i style="width:${ci.feito / ci.total * 100}%"></i></div>
      <a class="btn peq" href="#estudar?m=${ci.atual.materiaId}">▶ Estudar</a> <a class="peq" href="#ciclo">Ver ciclo →</a>`
      : '<p>Volta completa! 🎉 <a href="#ciclo">Começar outra →</a></p>'}</div>` : ''}
    ${nota ? `<div class="card"><h2>📅 Hoje na agenda</h2><div class="nota-dia">${esc(nota)}</div><a class="peq" href="#agenda">Abrir calendário →</a></div>` : ''}</div>`;

  const ult = E.sessoes.slice(-5).reverse();
  html += `<div class="card"><h2>Últimas sessões</h2>${ult.length ? '<ul class="lista">' + ult.map(linhaSessao).join('') + '</ul>' : '<p class="vazio">Nenhuma sessão ainda. Clique em “Começar a estudar”.</p>'}</div>`;
  return html;
};

function linhaSessao(s) {
  const m = materia(E, s.materiaId), t = s.topicoId && topicoInfo(E, s.topicoId);
  return `<li><div class="info"><div class="titulo">${esc(t ? t.topico.nome : m ? m.nome : '—')}</div>
    <div class="suave peq">${fmtData(s.data)} · ${esc(m ? m.nome : '')} · ${TIPOS[s.tipo] || s.tipo} · ${fmtMin(s.minutos)}${s.questoes ? ` · ${s.acertos}/${s.questoes} (${pct(s.acertos / s.questoes * 100)})` : ''}</div></div>
    <button class="icone-btn" data-acao="apagar-sessao" data-id="${esc(s.id)}" title="Apagar sessão">🗑️</button></li>`;
}

/* ---------- Edital ---------- */
function telaEditarEdital(ed) {
  const campo = (id, nome, larg) => `<input class="ed-nome" value="${esc(nome)}" data-acao="renomear" data-id="${id}" maxlength="${larg}" aria-label="Nome">`;
  let html = `<div class="cab"><div><h1>✏️ Editando: ${esc(ed.curto)}</h1>
    <p class="suave peq">Mude o nome de matérias e tópicos (salva sozinho ao sair do campo), apague o que não cai mais e inclua o que faltou.
    Apagar um tópico não apaga o que você já estudou dele: se restaurar, volta tudo.</p></div>
    <div class="acoes"><button class="btn pri" data-acao="editar-edital">✔ Concluir edição</button></div></div>`;
  for (const m of ed.materias) {
    html += `<div class="card ed-materia"><div class="ed-linha ed-cab">${campo(m.id, m.nome, 120)}
      <button class="icone-btn" data-acao="remover-item" data-id="${m.id}" title="Apagar matéria">🗑️</button></div>
      <ol class="ed-lista">${m.topicos.map(t => `<li class="ed-linha">${campo(t.id, t.nome, 300)}
        <button class="icone-btn" data-acao="remover-item" data-id="${t.id}" title="Apagar tópico">🗑️</button></li>`).join('')}</ol>
      <form data-form="add-topico" class="ed-linha"><input type="hidden" name="mid" value="${m.id}">
        <input name="nome" required maxlength="300" placeholder="Novo tópico em ${esc(m.nome)}"><button class="btn peq">+ Tópico</button></form></div>`;
  }
  html += `<div class="card"><h2>Nova matéria</h2><form data-form="add-materia" class="ed-linha">
      <input name="nome" required maxlength="120" placeholder="Ex.: Criminologia"><button class="btn pri">+ Matéria</button></form>
    ${ed.editado ? '<p style="margin-top:14px"><button class="btn perigo peq" data-acao="restaurar-edital">↩️ Restaurar o edital original</button></p>' : ''}</div>`;
  return html;
}

/* ---------- Matérias: lista e, dentro de cada uma, os tópicos como na planilha ---------- */
function ultimaRevisao(E, tid) {
  const d = tpLer(E, tid), g = grupo(E, tid);
  let ult = d.revisoes.length ? d.revisoes[d.revisoes.length - 1].data : '';
  for (const s of E.sessoes) if (s.tipo === 'revisao' && s.topicoId && grupo(E, s.topicoId) === g && s.data > ult) ult = s.data;
  return ult;
}
function ultimoEstudo(E, tid) {
  const g = grupo(E, tid); let ult = '';
  for (const s of E.sessoes) if (s.topicoId && grupo(E, s.topicoId) === g && s.data > ult) ult = s.data;
  return ult;
}
TELAS.materias = (params) => {
  const ed = edital(E);
  if (ui.editando) return telaEditarEdital(ed);
  const m = params.get('m') && materia(E, params.get('m'));
  if (m) return telaMateria(m);
  const seguidos = editaisSeguidos(E);
  let html = `<div class="cab"><div><h1>Matérias</h1><p class="suave">${esc(ed.nome)} · toque numa matéria para ver todos os tópicos, revisões e acertos.</p></div>
    <div class="acoes" style="align-items:flex-end">
    ${seguidos.length > 1 ? `<label style="min-width:200px">Edital<select data-acao="trocar-edital">${seguidos.map(x => `<option value="${x.id}"${x.id === ed.id ? ' selected' : ''}>${esc(x.curto)}</option>`).join('')}</select></label>` : ''}
    <button class="btn" data-acao="editar-edital">✏️ Editar matérias e tópicos</button></div></div>
    <div class="grade-mat">`;
  for (const mt of ed.materias) {
    const prog = progressoMateria(E, mt), ac = acertoMateria(E, mt);
    const venc = mt.topicos.filter(t => { const d = tpLer(E, t.id); return d.proxima && d.proxima <= hoje(); }).length;
    const prox = mt.topicos.map(t => tpLer(E, t.id).proxima).filter(Boolean).sort()[0];
    html += `<a class="card mat-card" href="#materias?m=${mt.id}"><div class="mat-titulo">${esc(mt.nome)}</div>
      <div class="barra ok"><i style="width:${prog * 100}%"></i></div>
      <div class="mat-dados"><span><b>${pct(prog * 100)}</b> visto</span><span><b>${mt.topicos.length}</b> tópicos</span>
      <span><b>${ac ? pct(ac.pct) : '—'}</b> acertos</span>${mt.questoes ? `<span><b>${mt.questoes.toLocaleString('pt-BR')}</b> questões</span>` : `<span><b>${peso(E, mt)}</b> peso</span>`}</div>
      <div class="suave peq">${venc ? `<span class="chip atraso">${plural(venc, 'revisão vencida', 'revisões vencidas')}</span>` : prox ? 'Próxima revisão: ' + fmtData(prox) : 'Sem revisões marcadas'}</div></a>`;
  }
  return html + '</div>';
};
function telaMateria(m) {
  const f = ui.filtroStatus, ac = acertoMateria(E, m);
  const tops = m.topicos.filter(t => {
    const d = tpLer(E, t.id);
    if (f === 'todos') return true;
    if (f === 'revisar') return d.proxima && d.proxima <= hoje();
    if (f === 'comum') return ligacoes(E, t.id).length > 0;
    return String(d.status) === f;
  });
  const ordem = ui.ordemMateria || 'edital';
  if (ordem === 'cobrados') tops.sort((a, b) => (b.q || 0) - (a.q || 0));
  const temBanco = m.topicos.some(t => t.q != null);
  let html = `<p><a href="#materias" class="peq">← Todas as matérias</a></p>
  <div class="cab"><div><h1>${esc(m.nome)}</h1><p class="suave">${m.topicos.length} tópicos · ${pct(progressoMateria(E, m) * 100)} visto · acertos ${ac ? pct(ac.pct) + ' (' + ac.q + ' questões)' : '—'}</p></div>
    <div class="acoes" style="align-items:flex-end"><label style="min-width:190px">Mostrar<select data-acao="filtro-status">
      <option value="todos">Todos os tópicos</option>${STATUS.map((s, i) => `<option value="${i}"${String(i) === f ? ' selected' : ''}>Só “${s}”</option>`).join('')}
      <option value="revisar"${f === 'revisar' ? ' selected' : ''}>Só com revisão vencida</option></select></label>
    ${temBanco ? `<label style="min-width:170px">Ordem<select data-acao="ordem-materia"><option value="edital">Do edital</option><option value="cobrados"${ordem === 'cobrados' ? ' selected' : ''}>Mais cobrados primeiro</option></select></label>` : ''}
    <a class="btn pri" href="#estudar?m=${m.id}">⏱️ Estudar esta matéria</a></div></div>
  <div class="card tabela-wrap"><table class="planilha"><thead><tr><th></th><th>Assunto</th>${temBanco ? '<th>% da matéria</th><th>Questões</th><th>Prioridade</th>' : ''}<th>Etapa</th><th>Revisões</th><th>Última revisão</th><th>Próxima revisão</th><th>Último estudo</th><th>Acertos</th><th></th></tr></thead><tbody>`;
  let paiAntes = null;
  const colunas = temBanco ? 12 : 9;
  const PRIO = { A: 'Alta', M: 'Média', B: 'Baixa' };
  const chipPrio = p => p ? `<span class="chip prio-${p}">${PRIO[p]}</span>` : '—';
  const fmtPct = x => x != null ? String(x.toFixed(2)).replace('.', ',') + '%' : '—';
  const pais = m.pais || {}, mostrados = new Set();
  tops.forEach((t, i) => {
    const d = tpLer(E, t.id), a = acertoTopico(E, t.id), ur = ultimaRevisao(E, t.id), ue = ultimoEstudo(E, t.id);
    // tópicos-pai da planilha (com % e questões) antes dos seus assuntos
    if (ordem === 'edital' && t.num) {
      const partes = t.num.split('.');
      for (let k = 1; k < partes.length; k++) {
        const num = partes.slice(0, k).join('.'), p = pais[num];
        if (!p || mostrados.has(num)) continue;
        mostrados.add(num);
        html += `<tr class="grupo nivel-${k}"><td></td><td class="t-col"><span class="suave peq">${esc(num)}</span> ${esc(p[0])}</td><td class="c">${fmtPct(p[1])}</td><td class="c">${p[2]}</td><td class="c">${chipPrio(p[3])}</td><td colspan="${colunas - 5}"></td></tr>`;
      }
    }
    html += `<tr><td><button class="marcar ${d.status ? 'on' : ''}" data-acao="ja-estudei" data-id="${t.id}" title="${d.status ? 'Desmarcar' : 'Marcar como já estudado'}">✔</button></td>
      <td class="t-col"><span class="suave peq">${esc(t.num || String(m.topicos.indexOf(t) + 1))}</span> ${esc(t.nome)} ${seloComum(t.id)}${ordem === 'cobrados' && t.pai ? `<div class="suave peq">${esc(t.pai)}</div>` : ''}</td>
      ${temBanco ? `<td class="c">${fmtPct(t.pct)}</td><td class="c">${t.q != null ? t.q : '—'}</td><td class="c">${chipPrio(t.prio)}</td>` : ''}
      <td><select data-acao="status" data-id="${t.id}" style="--c:${corStatus(d.status)}" aria-label="Etapa">${STATUS.map((s, k) => `<option value="${k}"${k === d.status ? ' selected' : ''}>${s}</option>`).join('')}</select></td>
      <td class="c">${d.revisoes.length || '—'}</td>
      <td>${ur ? fmtData(ur) : '<span class="suave">—</span>'}</td>
      <td>${d.proxima ? fmtData(d.proxima) + ' ' + quando(d.proxima) : '<span class="suave">—</span>'}</td>
      <td>${ue ? fmtData(ue) : '<span class="suave">—</span>'}</td>
      <td class="c">${a ? `<b style="color:${a.pct >= 80 ? 'var(--ok)' : a.pct >= 60 ? 'var(--s3)' : 'var(--perigo)'}">${pct(a.pct)}</b> <span class="suave peq">(${a.q})</span>` : '<span class="suave">—</span>'}</td>
      <td><a class="btn peq" href="#estudar?t=${t.id}" title="Estudar este tópico">▶</a></td></tr>`;
  });
  html += `</tbody></table>${tops.length ? '' : '<p class="vazio">Nenhum tópico com esse filtro.</p>'}</div>
  <div class="card mat-rodape">Peso na prova (nº de itens): <input type="number" min="0" max="200" value="${peso(E, m)}" data-acao="peso" data-id="${m.id}">
    <button class="btn peq" data-acao="materia-estudada" data-id="${m.id}" style="margin-left:auto">✔ Marcar matéria toda como estudada</button></div>`;
  return html;
}

TELAS.edital = () => {
  const ed = edital(E), f = ui.filtroStatus;
  if (ui.editando) return telaEditarEdital(ed);
  const seguidos = editaisSeguidos(E);
  let html = `<div class="cab"><div><h1>Edital verticalizado</h1><p class="suave peq">${esc(ed.aviso)}</p></div>
    <div class="acoes" style="align-items:flex-end">
    <button class="btn" data-acao="editar-edital" title="Renomear, incluir ou apagar matérias e tópicos">✏️ Editar edital</button>
    ${seguidos.length > 1 ? `<label style="min-width:200px">Edital<select data-acao="trocar-edital">${seguidos.map(x => `<option value="${x.id}"${x.id === ed.id ? ' selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></label>` : ''}
    <label style="min-width:200px">Mostrar<select data-acao="filtro-status">
      <option value="todos">Todos os tópicos</option>${STATUS.map((s, i) => `<option value="${i}"${String(i) === f ? ' selected' : ''}>Só “${s}”</option>`).join('')}
      <option value="revisar"${f === 'revisar' ? ' selected' : ''}>Só com revisão vencida</option>
      ${seguidos.length > 1 ? `<option value="comum"${f === 'comum' ? ' selected' : ''}>Só os que caem em outro edital</option>` : ''}</select></label></div></div>
    <p class="suave peq" style="margin:-8px 0 14px">Já estudou um tópico antes de usar o app? Clique em <b>✔</b> para marcar como estudado, como na planilha.
      ${seguidos.length > 1 ? 'Tópicos com <span class="chip comum">🔗</span> caem também em outro edital: o progresso vale para os dois.' : ''}</p>`;
  let bloco = null;
  for (const m of ed.materias) {
    const tops = m.topicos.filter(t => {
      const d = tpLer(E, t.id);
      if (f === 'todos') return true;
      if (f === 'revisar') return d.proxima && d.proxima <= hoje();
      if (f === 'comum') return ligacoes(E, t.id).length > 0;
      return String(d.status) === f;
    });
    if (!tops.length && f !== 'todos') continue;
    if (m.bloco !== bloco) { bloco = m.bloco; if (ed.blocos[bloco]) html += `<h2 style="margin-top:20px">${esc(ed.blocos[bloco])}</h2>`; }
    const prog = progressoMateria(E, m), ac = acertoMateria(E, m);
    const aberto = ui.abertos.has(m.id) || f !== 'todos';
    html += `<details class="materia" data-materia="${m.id}"${aberto ? ' open' : ''}>
      <summary><div class="mat-nome">${esc(m.nome)}<small>${m.topicos.length} tópicos · peso ${peso(E, m)} · acerto ${ac ? pct(ac.pct) : '—'}</small></div>
      <div class="barra ok"><i style="width:${prog * 100}%"></i></div><b style="text-align:right">${pct(prog * 100)}</b></summary>`;
    for (const t of tops) {
      const d = tpLer(E, t.id), a = acertoTopico(E, t.id);
      html += `<div class="topico"><div class="t-nome"><button class="marcar ${d.status ? 'on' : ''}" data-acao="ja-estudei" data-id="${t.id}" title="${d.status ? 'Desmarcar (voltar para Não iniciado)' : 'Marcar como já estudado'}">✔</button>${esc(t.nome)} ${seloComum(t.id)}</div>
        <select data-acao="status" data-id="${t.id}" style="--c:${corStatus(d.status)}" aria-label="Etapa de ${esc(t.nome)}">${STATUS.map((s, i) => `<option value="${i}"${i === d.status ? ' selected' : ''}>${s}</option>`).join('')}</select>
        <span class="peq ${a ? '' : 'suave'}" title="Acerto nas questões">${a ? `${pct(a.pct)} <span class="suave">(${a.q})</span>` : 'sem questões'}</span>
        <span>${d.proxima ? quando(d.proxima) : '<span class="suave peq">—</span>'}</span>
        <a class="btn peq" href="#estudar?t=${t.id}" title="Estudar este tópico">▶</a></div>`;
    }
    html += `<div class="mat-rodape">Peso na prova (nº de itens):
      <input type="number" min="0" max="200" value="${peso(E, m)}" data-acao="peso" data-id="${m.id}">
      <span>Usado para sugerir o que estudar primeiro.</span>
      <button class="btn peq" data-acao="materia-estudada" data-id="${m.id}" style="margin-left:auto">✔ Marcar matéria toda como estudada</button></div></details>`;
  }
  return html;
};

TELAS.edital = TELAS.materias;   // links antigos

/* ---------- Estudar ---------- */
TELAS.estudar = (params) => {
  const c = E.cronometro;
  const tParam = params.get('t'), info = tParam && topicoInfo(E, tParam);
  const mParam = params.get('m'), mInfo = mParam && materia(E, mParam);
  const mid = c ? c.materiaId : info ? info.materia.id : mInfo ? mInfo.id : '';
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
      <div class="suave peq">${editaisSeguidos(E).length > 1 ? esc(nomeEdital(x.materia.editalId)) + ' · ' : ''}${esc(x.materia.nome)} · ${STATUS[x.dados.status]} · ${plural(x.dados.revisoes.length, 'revisão feita', 'revisões feitas')}</div></div>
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
        <div class="acoes"><button class="btn peq" data-acao="erro-revisado" data-id="${esc(e.id)}">${e.revisado ? 'Desmarcar' : '✔ Revisado'}</button>
        <button class="icone-btn" data-acao="apagar-erro" data-id="${esc(e.id)}" title="Apagar">🗑️</button></div></li>`;
    }).join('') + '</ul>' : '<p class="vazio">Nenhum erro por aqui.</p>'}</div>`;
};

/* ---------- Simulados ---------- */
TELAS.simulados = () => {
  const ed = edital(E);
  const sims = E.simulados.filter(s => s.editalId === ed.id).sort((a, b) => a.data.localeCompare(b.data));
  const notas = sims.map(s => ({ s, n: notaSimulado(E, s) }));
  const max = Math.max(1, ...notas.map(x => Math.abs(x.n.total)), ...sims.map(s => +s.corte || 0));
  return `<div class="cab"><div><h1>Simulados — ${esc(ed.curto)}</h1><p class="suave">Correção estilo ${esc(ed.banca)}: cada certa soma 1, cada errada tira 1, branco não conta.</p></div></div>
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
      <button class="icone-btn" data-acao="apagar-simulado" data-id="${esc(s.id)}" title="Apagar">🗑️</button></li>`).join('')}</ul>`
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
  const porMat = ed.materias.map(m => ({ m, min: minutosEntre(E, de, h, m), ac: acertoMateria(E, m, de) }));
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

  return `<div class="cab"><div><h1>Seus números</h1><p class="suave">Matérias do edital ${esc(ed.curto)}</p></div>
    <label style="min-width:170px">Período<select data-acao="periodo">${[[7, 'Últimos 7 dias'], [30, 'Últimos 30 dias'], [90, 'Últimos 90 dias'], [0, 'Desde o início']].map(([v, n]) => `<option value="${v}"${v === per ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <div class="grade">
    <div class="card"><div class="rotulo">Horas estudadas</div><div class="num">${fmtMin(min)}</div></div>
    <div class="card"><div class="rotulo">Dias estudados</div><div class="num">${diasEst}</div></div>
    <div class="card"><div class="rotulo">Questões</div><div class="num">${ac ? ac.q : 0}</div></div>
    <div class="card"><div class="rotulo">Acerto geral</div><div class="num">${ac ? pct(ac.pct) : '—'}</div></div>
  </div>
  <div class="card"><h2>Constância (últimas 18 semanas)</h2><div class="heatmap">${cel}</div>
    <div class="legenda"><span style="--c:var(--card2)">nada</span><span style="--c:#8FAE3E44">&lt;1h</span><span style="--c:#8FAE3E88">1–2h</span><span style="--c:#8FAE3ECC">2–4h</span><span style="--c:#8FAE3E">4h+</span></div></div>
  <div class="grade-2">
    <div class="card"><h2>Tempo por matéria</h2><div class="barras">${porMat.map(x => `<div class="item"><span>${esc(x.m.nome)}</span><div class="barra"><i style="width:${x.min / maxMin * 100}%"></i></div><span class="val">${fmtMin(x.min)}</span></div>`).join('')}</div></div>
    <div class="card"><h2>Acerto por matéria</h2><div class="barras">${porMat.map(x => `<div class="item"><span>${esc(x.m.nome)}</span><div class="barra ${x.ac && x.ac.pct >= 80 ? 'ok' : ''}"><i style="width:${x.ac ? x.ac.pct : 0}%"></i></div><span class="val">${x.ac ? pct(x.ac.pct) : '—'}</span></div>`).join('')}</div></div>
  </div>
  <div class="card"><h2>🎯 Onde estudar rende mais pontos</h2><p class="suave peq">Peso na prova × o quanto você ainda não domina. Do topo para baixo: prioridade.</p>
    <div class="tabela-rolar"><table><thead><tr><th>Matéria</th><th class="n">Peso</th><th class="n">Domínio</th><th class="n">Prioridade</th></tr></thead><tbody>
    ${prioridade.map(x => `<tr><td>${esc(x.m.nome)}</td><td class="n">${x.p}</td><td class="n">${pct(x.dom * 100)}</td><td class="n"><b>${x.score.toFixed(1).replace('.', ',')}</b></td></tr>`).join('')}
    </tbody></table></div></div>`;
};

/* ---------- Editais ---------- */
function progressoEdital(ed) {
  const c = contagemStatus(E, ed), tot = c.reduce((a, b) => a + b, 0) || 1;
  return { pct: c.reduce((a, n, i) => a + n * i, 0) / (tot * 5) * 100, vistos: tot - c[0], tot };
}
// Tópicos de todos os editais seguidos, sem repetir assunto em comum (o edital em foco primeiro).
function candidatosImportacao() {
  const foco = edital(E).id, vistos = new Set();
  return topicosSeguidos(E)
    .sort((a, b) => (a.materia.editalId === foco ? 0 : 1) - (b.materia.editalId === foco ? 0 : 1))
    .filter(x => { const g = grupo(E, x.topico.id); if (vistos.has(g)) return false; vistos.add(g); return true; })
    .map(x => ({ id: x.topico.id, nome: x.topico.nome, materiaCurta: x.materia.curtoId }));
}

TELAS.editais = () => {
  const seg = editaisSeguidos(E), foco = edital(E);
  const outros = Object.values(editaisDisponiveis(E)).filter(ed => !E.perfil.editais.includes(ed.id));
  let html = `<div class="cab"><div><h1>Editais</h1><p class="suave">Siga mais de um concurso. Assuntos que caem em mais de um edital são reconhecidos sozinhos, e o que você estuda vale para todos.</p></div></div>`;

  html += `<h2>Meus editais</h2><div class="grade-2">` + seg.map(ed => {
    const p = progressoEdital(ed);
    const nComum = todosTopicos(E, ed).filter(x => ligacoes(E, x.topico.id).length).length;
    const emFoco = ed.id === foco.id;
    return `<div class="card ${emFoco ? 'destaque' : ''}"><div class="rotulo">${esc(ed.banca || 'Edital')}${emFoco ? ' · em foco' : ''}</div>
      <h2 style="margin-bottom:6px">${esc(ed.nome)}</h2>
      <p class="suave peq">${ed.materias.length} matérias · ${p.tot} tópicos · ${p.vistos} já vistos${seg.length > 1 ? ` · <span class="chip comum">🔗 ${nComum} em comum</span>` : ''}</p>
      <div class="barra ok" style="margin:10px 0"><i style="width:${p.pct}%"></i></div>
      <div class="acoes">${emFoco ? '<a class="btn peq pri" href="#materias">Abrir matérias</a>' : `<button class="btn peq pri" data-acao="focar" data-id="${ed.id}">Colocar em foco</button>`}
        ${seg.length > 1 ? `<button class="btn peq" data-acao="deixar" data-id="${ed.id}">Deixar de seguir</button>` : ''}
        ${ed.proprio ? `<button class="btn peq perigo" data-acao="apagar-proprio" data-id="${ed.id}">Apagar</button>` : ''}</div></div>`;
  }).join('') + `</div>`;

  html += `<div class="card"><h2>➕ Adicionar edital</h2>
    ${outros.length ? '<ul class="lista">' + outros.map(ed => `<li><div class="info"><div class="titulo">${esc(ed.nome)}</div>
      <div class="suave peq">${esc(ed.banca)} · ${ed.materias.length} matérias · ${ed.materias.reduce((a, m) => a + m.topicos.length, 0)} tópicos</div></div>
      <button class="btn peq pri" data-acao="seguir" data-id="${ed.id}">Seguir</button></li>`).join('') + '</ul>' : '<p class="suave">Você já segue todos os editais prontos.</p>'}
    <details style="margin-top:12px"><summary class="btn peq">📋 Colar outro edital</summary>
      <form data-form="colar-edital" style="margin-top:12px"><div class="campos">
        <label>Nome do concurso<input name="nome" required placeholder="Ex.: PC-DF Agente 2025"></label>
        <label>Banca<input name="banca" placeholder="Ex.: Cebraspe"></label>
        <label class="inteira">Conteúdo programático (copie do PDF do edital e cole aqui)
          <textarea name="texto" required style="min-height:160px" placeholder="LÍNGUA PORTUGUESA: 1 Compreensão e interpretação de textos. 2 ... NOÇÕES DE DIREITO ADMINISTRATIVO: 1 ..."></textarea></label>
      </div><p class="suave peq">Cada matéria começa com o nome em MAIÚSCULAS seguido de dois-pontos, como nos editais do Cebraspe. Os itens numerados viram tópicos.</p>
      <button class="btn pri">Ler edital</button></form></details>`;
  if (ui.previa) {
    const pv = ui.previa;
    html += `<div class="card destaque" style="margin-top:14px"><h2>Prévia: ${esc(pv.nome)}</h2>
      <p class="suave peq">${pv.materias.length} matérias · ${pv.materias.reduce((a, m) => a + m.topicos.length, 0)} tópicos. Confira e salve.</p>
      <ul class="lista">${pv.materias.map(m => `<li><div class="info"><div class="titulo">${esc(m.nome)}</div>
        <div class="suave peq">${m.topicos.length} tópicos: ${esc(m.topicos.slice(0, 3).join(' · '))}${m.topicos.length > 3 ? ' …' : ''}</div></div></li>`).join('')}</ul>
      <div class="acoes" style="margin-top:10px"><button class="btn pri" data-acao="salvar-previa">Salvar e seguir este edital</button>
      <button class="btn" data-acao="cancelar-previa">Cancelar</button></div></div>`;
  }
  html += `</div>`;

  if (seg.length > 1) {
    const g = grupos(E);
    const filtro = ui.comuns;
    const pares = g.pares.filter(p => filtro === 'todos' || (filtro === 'parecidos' ? !p.igual && !p.manual : filtro === 'manuais' ? p.manual : p.igual));
    const estudados = [...g.membros.keys()].filter(k => (E.topicos[k] || {}).status > 0).length;
    html += `<div class="card"><div class="cab" style="margin-bottom:8px"><div><h2 style="margin:0">🔗 Assuntos em comum (${g.pares.length})</h2>
      <p class="suave peq">${g.membros.size} assuntos aparecem em mais de um edital; ${estudados} deles você já estudou. Confira os “parecidos”: se não for o mesmo assunto, clique em “Não é o mesmo”.</p></div>
      <select data-acao="filtro-comuns" style="width:auto">${optsObj({ todos: 'Todos', iguais: 'Texto igual', parecidos: 'Parecidos (conferir)', manuais: 'Ligados por você' }, filtro)}</select></div>
      ${pares.length ? '<ul class="lista">' + pares.map(p => {
        const a = topicoInfo(E, p.a), b = topicoInfo(E, p.b);
        if (!a || !b) return '';
        const st = tpLer(E, p.a).status;
        const selo = p.manual ? '<span class="chip">ligado por você</span>' : p.igual ? '<span class="chip ok">igual</span>' : `<span class="chip hoje">parecido ${pct(p.nota * 100)}</span>`;
        return `<li><div class="info"><div class="peq"><b>${esc(a.edital.curto)}</b> · ${esc(a.topico.nome)}</div>
          <div class="peq"><b>${esc(b.edital.curto)}</b> · ${esc(b.topico.nome)}</div>
          <div class="suave peq" style="margin-top:3px">${selo} <span class="chip" style="border-left:4px solid ${corStatus(st)}">${STATUS[st]}</span></div></div>
          <button class="btn peq" data-acao="desvincular" data-a="${p.a}" data-b="${p.b}">Não é o mesmo</button></li>`;
      }).join('') + '</ul>' : '<p class="vazio">Nada neste filtro.</p>'}
      ${E.desvinculos.length ? `<p class="suave peq" style="margin-top:10px">${plural(E.desvinculos.length, 'par separado', 'pares separados')} por você. <button class="btn peq" data-acao="refazer-vinculos">Desfazer separações</button></p>` : ''}
      <details style="margin-top:12px"><summary class="btn peq">Ligar dois tópicos à mão</summary>
        <form data-form="vincular" style="margin-top:12px"><div class="campos">
          ${['a', 'b'].map((campo, i) => `<label>${i ? 'Outro edital' : 'Tópico'}<select name="${campo}" required>${(i ? seg.filter(ed => ed.id !== foco.id) : [foco]).flatMap(ed => ed.materias.map(m => `<optgroup label="${esc(ed.curto + ' · ' + m.nome)}">${m.topicos.map(t => `<option value="${t.id}">${esc(t.nome.slice(0, 110))}</option>`).join('')}</optgroup>`)).join('')}</select></label>`).join('')}
        </div><button class="btn pri">Ligar como mesmo assunto</button></form></details></div>`;
  }

  html += `<div class="card"><h2>📥 Marcar o que já estudei (da planilha)</h2>
    <p class="suave peq">Na planilha <b>MAPA DE ESTUDOS</b>, aba <b>TOPICOS</b>, selecione as colunas <b>Matéria</b>, <b>Tópico</b> e <b>Status</b> (pode ser a tabela toda), copie (Ctrl+C) e cole aqui.
      Só as linhas marcadas como ESTUDADO ou INICIADO entram. Você confere cada uma antes de aplicar.</p>
    <form data-form="importar-lista"><label>Lista colada<textarea name="texto" required style="min-height:110px" placeholder="PORT	Crase	TÓPICO	0,02	ESTUDADO"></textarea></label>
      <button class="btn pri" style="margin-top:10px">Analisar</button></form>`;
  if (ui.importacao) {
    const imp = ui.importacao;
    const auto = imp.filter(x => x.sugestoes[0] && x.sugestoes[0].nota >= 0.5).length;
    html += `<div style="margin-top:14px"><p><b>${imp.length}</b> linhas lidas · <b>${auto}</b> com correspondência automática. Ajuste as outras na lista (ou deixe “não marcar”).</p>
      <div class="tabela-rolar"><table><thead><tr><th>Na planilha</th><th>No edital</th></tr></thead><tbody>
      ${imp.map((x, i) => {
        const best = x.sugestoes[0] && x.sugestoes[0].nota >= 0.5 && topicoInfo(E, x.sugestoes[0].id) ? x.sugestoes[0].id : '';
        return `<tr><td><span class="suave peq">${esc(x.materia)}</span> ${esc(x.nome)}</td><td><select data-imp="${i}">
          <option value="">— não marcar —</option>${x.sugestoes.filter(s => topicoInfo(E, s.id)).map(s => { const info = topicoInfo(E, s.id);
            return `<option value="${s.id}"${s.id === best ? ' selected' : ''}>${pct(s.nota * 100)} · ${esc(info.edital.curto)} · ${esc(info.topico.nome.slice(0, 90))}</option>`; }).join('')}
          </select></td></tr>`;
      }).join('')}</tbody></table></div>
      <div class="acoes" style="margin-top:12px"><button class="btn ok" data-acao="aplicar-importacao">✔ Marcar como estudados</button>
      <button class="btn" data-acao="cancelar-importacao">Cancelar</button></div>
      <p class="suave peq" style="margin-top:8px">Os tópicos marcados entram como “Teoria” e a 1ª revisão é espalhada pelos próximos 21 dias.</p></div>`;
  }
  html += `</div>`;
  return html;
};

/* ---------- Ajustes ---------- */
/* ---------- Ciclo de estudos ---------- */
TELAS.ciclo = () => {
  const c = E.ciclo;
  let html = `<div class="cab"><div><h1>Ciclo de estudos</h1>
    <p class="suave">Em vez de horário fixo por dia, você segue uma fila de matérias. Terminou o tempo de uma, passa para a próxima.
    O tempo conta sozinho quando você registra o estudo (cronômetro ou manual).</p></div></div>`;
  if (!c.itens.length) {
    return html + `<div class="card destaque"><h2>Montar meu ciclo</h2>
      <p class="suave">Eu divido as horas entre as matérias de <b>${esc(edital(E).curto)}</b> pelo peso de cada uma na prova. Depois você ajusta.</p>
      <form data-form="gerar-ciclo" class="ed-linha"><label>Horas por volta do ciclo (ex.: 10h30)<input name="horas" required value="${fmtMin((E.perfil.metaHoras || 15) * 60)}" inputmode="text"></label>
      <button class="btn pri">Montar ciclo</button></form></div>`;
  }
  const a = andamentoCiclo(E);
  html += `<div class="grade">
    <div class="card"><div class="rotulo">Volta atual</div><div class="num">${c.voltas + 1}ª</div><p class="suave peq" style="margin-top:8px">${c.voltas ? plural(c.voltas, 'volta completa', 'voltas completas') : 'primeira volta'}</p></div>
    <div class="card"><div class="rotulo">Andamento</div><div class="num">${pct(a.feito / a.total * 100)}</div>
      <div class="barra ok" style="margin-top:10px"><i style="width:${a.feito / a.total * 100}%"></i></div>
      <p class="suave peq" style="margin-top:8px">${fmtMin(a.feito)} de ${fmtMin(a.total)}</p></div>
    <div class="card"><div class="rotulo">Agora</div>${a.atual ? `<div class="titulo" style="font-weight:800">${esc((materia(E, a.atual.materiaId) || {}).nome || '?')}</div>
      <p class="suave peq">faltam ${fmtMin(a.atual.minutos - a.atual.feito)}</p><div class="acoes"><a class="btn pri peq" href="#materias?m=${a.atual.materiaId}">📚 Ver tópicos</a><a class="btn peq" href="#estudar?m=${a.atual.materiaId}">⏱️ Cronômetro</a></div>`
      : '<p>Volta completa! 🎉</p><button class="btn pri peq" data-acao="nova-volta">Começar nova volta</button>'}</div></div>`;
  html += `<div class="card"><h2>Ordem do ciclo</h2><p class="suave peq" style="margin-top:-6px">Arraste pelo ⠿ (ou use ▲▼) para mudar a ordem. Toque no nome para ir direto aos tópicos. Tempo aceita horas quebradas: 1h30, 45min, 2h.</p>
    <ol class="ciclo">${a.itens.map((it, i) => {
    const m = materia(E, it.materiaId);
    return `<li class="${it.completo ? 'feito' : a.atual && a.atual.id === it.id ? 'atual' : ''}" draggable="true" data-arrastar="${it.id}">
      <span class="ci-alca" title="Arrastar">⠿</span><span class="ci-num">${it.completo ? '✔' : i + 1}</span>
      <div class="ci-info"><a href="#materias?m=${it.materiaId}"><b>${esc(m ? m.nome : 'Matéria apagada')}</b></a>
        <div class="barra ${it.completo ? 'ok' : ''}"><i style="width:${it.feito / it.minutos * 100}%"></i></div>
        <span class="suave peq">${fmtMin(it.feito)} de</span></div>
      <input class="ci-tempo" value="${fmtMin(it.minutos)}" data-acao="ciclo-min" data-id="${it.id}" aria-label="Tempo" title="Tempo nesta volta (ex.: 1h30)">
      <div class="ci-botoes"><button class="icone-btn" data-acao="ciclo-mover" data-id="${it.id}" data-dir="-1" title="Subir"${i ? '' : ' disabled'}>▲</button>
      <button class="icone-btn" data-acao="ciclo-mover" data-id="${it.id}" data-dir="1" title="Descer"${i < a.itens.length - 1 ? '' : ' disabled'}>▼</button>
      <button class="icone-btn" data-acao="ciclo-feito" data-id="${it.id}" title="${E.ciclo.feitos.includes(it.id) ? 'Desmarcar' : 'Marcar como feito'}">${E.ciclo.feitos.includes(it.id) ? '↩️' : '✔'}</button>
      <button class="icone-btn" data-acao="ciclo-remover" data-id="${it.id}" title="Tirar do ciclo">🗑️</button></div></li>`;
  }).join('')}</ol>
    <form data-form="ciclo-add" class="ed-linha" style="margin-top:14px"><select name="materiaId">${optsMaterias()}</select>
      <input name="minutos" value="1h" style="max-width:90px" aria-label="Tempo (ex.: 1h30)"><button class="btn peq">+ Incluir</button></form>
    <div class="acoes" style="margin-top:14px"><button class="btn peq" data-acao="nova-volta">↻ Recomeçar volta</button>
      <button class="btn peq perigo" data-acao="ciclo-apagar">Montar de novo</button></div></div>`;
  return html;
};

/* ---------- Calendário com anotações do dia ---------- */
TELAS.agenda = () => {
  const h = hoje(), mes = ui.mes || h.slice(0, 7);
  const [ano, mm] = mes.split('-').map(Number);
  const primeiro = mes + '-01', diasNoMes = new Date(ano, mm, 0).getDate();
  const vazio = (paraData(primeiro).getDay() + 6) % 7;
  const nomeMes = new Date(ano, mm - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const nomeMesCap = nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1);
  const revPorDia = {};
  for (const r of revisoesPendentes(E, mes + '-' + diasNoMes)) { const d = r.dados.proxima < h ? h : r.dados.proxima; revPorDia[d] = (revPorDia[d] || 0) + 1; }
  const minPorDia = {};
  for (const s of E.sessoes) if (s.data.startsWith(mes)) minPorDia[s.data] = (minPorDia[s.data] || 0) + s.minutos;
  const dia = ui.dia || h;
  let html = `<div class="cab"><div><h1>Calendário</h1><p class="suave">Clique num dia e escreva o que precisa fazer. Fica salvo neste aparelho.</p></div></div>
  <div class="cal-layout"><div class="card"><div class="cal-topo">
    <button class="icone-btn" data-acao="mes" data-dir="-1" title="Mês anterior">◀</button><h2 style="margin:0">${nomeMesCap}</h2>
    <button class="icone-btn" data-acao="mes" data-dir="1" title="Próximo mês">▶</button></div>
    <div class="cal">${['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(d => `<div class="cal-sem">${d}</div>`).join('')}${'<div></div>'.repeat(vazio)}`;
  for (let d = 1; d <= diasNoMes; d++) {
    const iso = mes + '-' + String(d).padStart(2, '0'), nota = E.agenda[iso] || '';
    const cls = [iso === h ? 'hoje' : '', iso === dia ? 'sel' : '', iso < h ? 'passado' : ''].join(' ');
    html += `<button class="cal-dia ${cls}" data-acao="dia" data-id="${iso}"><span class="cal-n">${d}</span>
      ${nota ? `<span class="cal-nota">${esc(nota.split('\n')[0].slice(0, 40))}</span>` : ''}
      <span class="cal-marcas">${minPorDia[iso] ? `<i class="m-estudo" title="Estudou ${fmtMin(minPorDia[iso])}">${fmtMin(minPorDia[iso])}</i>` : ''}${revPorDia[iso] ? `<i class="m-rev" title="Revisões">🔁${revPorDia[iso]}</i>` : ''}</span></button>`;
  }
  html += `</div></div>
    <div class="card"><h2>${paraData(dia).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      <form data-form="agenda"><input type="hidden" name="dia" value="${dia}">
      <textarea name="texto" rows="12" maxlength="5000" placeholder="Ex.:&#10;- 2h de Português (crase)&#10;- 30 questões de Trânsito&#10;- Revisar caderno de erros">${esc(E.agenda[dia] || '')}</textarea>
      <div class="acoes" style="margin-top:10px"><button class="btn pri">Salvar</button>
      ${E.agenda[dia] ? '<button type="button" class="btn perigo peq" data-acao="limpar-dia" data-id="' + dia + '">Apagar anotação</button>' : ''}</div></form>
      ${revPorDia[dia] ? `<p class="suave peq" style="margin-top:10px">🔁 ${plural(revPorDia[dia], 'revisão marcada', 'revisões marcadas')} para este dia. <a href="#revisoes">Ver →</a></p>` : ''}
      ${minPorDia[dia] ? `<p class="suave peq">⏱️ Você estudou ${fmtMin(minPorDia[dia])} neste dia.</p>` : ''}</div></div>`;
  return html;
};

TELAS.config = () => {
  const p = E.perfil;
  return `<div class="cab"><div><h1>Ajustes</h1></div></div>
  <div class="card"><h2>Perfil</h2><form data-form="perfil"><div class="campos">
    <label>Nome<input name="nome" value="${esc(p.nome)}" required></label>
    <label>Data da prova<input type="date" name="dataProva" value="${esc(p.dataProva)}"></label>
    <label>Meta de horas por semana<input type="number" name="metaHoras" min="1" max="100" value="${esc(p.metaHoras)}"></label>
    <label>Tema<select name="tema">${optsObj({ '': 'Automático', escuro: 'Escuro', claro: 'Claro' }, p.tema)}</select></label>
    <label>Letra do site<select name="fonte">${optsObj(FONTES, p.fonte || 'Inter')}</select></label>
    <label>Fundo tático (caveira)<select name="fundo">${optsObj({ sim: 'Ligado', nao: 'Desligado' }, p.fundo ? 'sim' : 'nao')}</select></label>
  </div><button class="btn pri">Salvar</button></form>
  <p class="suave peq" style="margin-top:10px">Concursos e editais ficam na aba <a href="#editais">Editais</a>.</p></div>
  <div class="card destaque"><h2>☁️ Conta e backup na nuvem</h2>
    ${Nuvem.logado ? `<p>Conectado como <b>${esc(Nuvem.email || 'sua conta Google')}</b>. Tudo que você faz é salvo na nuvem sozinho e aparece nos outros aparelhos em que você entrar.</p>
      <p class="suave peq" id="nuvem-info">${sync.quando ? 'Sincronizado às ' + new Date(sync.quando).toLocaleTimeString('pt-BR') : 'Conectado'}</p>
      <div class="acoes"><button class="btn pri" data-acao="sincronizar">🔄 Sincronizar agora</button><button class="btn" data-acao="sair-conta">Sair da conta</button></div>`
    : `<p class="suave">Entre com sua conta Google para guardar seus estudos na nuvem e usar no celular e no computador com os mesmos dados.</p>
      <button class="btn pri" data-acao="entrar-google"><b style="font-family:Arial,sans-serif">G</b>&nbsp; Entrar com Google</button>`}</div>
  <div class="card"><h2>📱 Instalar no celular</h2>
    <p class="suave">O site vira um app na tela inicial, abre em tela cheia e funciona mesmo sem internet.</p>
    <button class="btn pri" data-acao="instalar" ${window.pedidoInstalar ? '' : 'hidden'}>⬇️ Instalar o app</button>
    <p class="suave peq" style="margin-top:8px"><b>Android (Chrome):</b> toque em ⋮ → <i>Instalar app</i> ou <i>Adicionar à tela inicial</i>.<br>
    <b>iPhone (Safari):</b> toque em Compartilhar <span aria-hidden="true">⬆️</span> → <i>Adicionar à Tela de Início</i>.</p></div>
  <div class="card"><h2>Backup</h2><p class="suave">Nesta versão de teste os dados ficam só neste navegador. Faça backup de vez em quando.</p>
    <div class="acoes"><button class="btn" data-acao="exportar">⬇️ Baixar backup</button>
    <label class="btn" style="flex-direction:row;color:var(--texto)">⬆️ Restaurar backup<input type="file" accept=".json,application/json" data-acao="importar" hidden></label></div></div>
  <div class="card"><h2>Zona de perigo</h2><button class="btn perigo" data-acao="zerar">Apagar todos os meus dados</button></div>
  <p class="suave peq">Versão ${VERSAO_APP} · ${E.sessoes.length} sessões · ${E.erros.length} erros · ${E.simulados.length} simulados</p>`;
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
  'ja-estudei'(el) {
    const id = el.dataset.id, d = tpLer(E, id);
    if (d.status > 0) {
      if (d.status > 1 && !confirm('Este tópico já está em “' + STATUS[d.status] + '”. Voltar para “Não iniciado”?')) return;
      definirStatus(E, id, 0); toast('Desmarcado.');
    } else { marcarEstudado(E, id, 6); toast('Marcado como estudado. 1ª revisão em 7 dias.'); }
    const m = el.closest('details'); if (m) ui.abertos.add(m.dataset.materia);
    persistir(); render();
  },
  'materia-estudada'(el) {
    const m = materia(E, el.dataset.id); if (!m) return;
    if (!confirm('Marcar todos os ' + m.topicos.length + ' tópicos de “' + m.nome + '” como já estudados?')) return;
    let n = 0; m.topicos.forEach((t, i) => { if (marcarEstudado(E, t.id, i)) n++; });
    ui.abertos.add(m.id); persistir(); render(); toast(plural(n, 'tópico marcado', 'tópicos marcados') + '.');
  },
  seguir(el) { ui.importacao = null; seguirEdital(E, el.dataset.id); persistir(); render(); toast('Edital adicionado! Veja os assuntos em comum abaixo.'); },
  deixar(el) {
    if (!confirm('Deixar de seguir este edital? Seu progresso nos assuntos em comum continua nos outros editais.')) return;
    ui.importacao = null; deixarEdital(E, el.dataset.id); persistir(); render();
  },
  focar(el) { E.perfil.editalId = el.dataset.id; persistir(); render(); toast('Em foco: ' + nomeEdital(el.dataset.id)); },
  'apagar-proprio'(el) {
    const id = el.dataset.id;
    if (!confirm('Apagar este edital colado? O progresso só dele é perdido.')) return;
    if (E.perfil.editais.includes(id)) {
      if (E.perfil.editais.length <= 1) { toast('Siga outro edital antes de apagar este.'); return; }
      deixarEdital(E, id);
    }
    ui.importacao = null; E.editaisProprios = E.editaisProprios.filter(p => p.id !== id); persistir(); render();
  },
  'salvar-previa'() {
    const pv = ui.previa; if (!pv) return;
    if (E.editaisProprios.length >= 20) { toast('Limite de 20 editais colados. Apague um antes.'); return; }
    ui.importacao = null;
    E.editaisProprios = [...E.editaisProprios, pv];
    seguirEdital(E, pv.id); E.perfil.editalId = pv.id; ui.previa = null;
    persistir(); render(); toast('Edital salvo e em foco!');
  },
  'cancelar-previa'() { ui.previa = null; render(); },
  desvincular(el) { desvincular(E, el.dataset.a, el.dataset.b); persistir(); render(); toast('Separados: agora cada um tem seu próprio progresso.'); },
  'refazer-vinculos'() { E.desvinculos = []; consolidarGrupos(E); persistir(); render(); },
  'aplicar-importacao'() {
    const ids = [...document.querySelectorAll('[data-imp]')].map(s => s.value).filter(id => id && topicoInfo(E, id));
    let n = 0; [...new Set(ids)].forEach((id, i) => { if (marcarEstudado(E, id, i)) n++; });
    ui.importacao = null; persistir(); render();
    toast(plural(n, 'tópico marcado', 'tópicos marcados') + ' como estudado' + (n === 1 ? '' : 's') + '.');
  },
  'cancelar-importacao'() { ui.importacao = null; render(); },
  async 'entrar-google'() { try { await Nuvem.entrar(); } catch (e) { toast('Não consegui entrar: ' + (e.code || e.message)); } },
  sincronizar() { sincronizar(true); },
  async 'sair-conta'() {
    if (!confirm('Sair da conta? Seus dados continuam neste aparelho e na nuvem.')) return;
    await Nuvem.sair(); sync.estado = ''; atualizarSync(); render(); toast('Você saiu da conta.');
  },
  'outra-frase'() { ui.frase++; const s = document.querySelector('.frase span'); if (s) s.textContent = fraseDoDia(ui.frase); },
  'editar-edital'() { ui.editando = !ui.editando; render(); window.scrollTo(0, 0); },
  'remover-item'(el) {
    const info = materia(E, el.dataset.id), t = topicoInfo(E, el.dataset.id);
    const nome = info ? 'a matéria “' + info.nome + '” inteira' : t ? '“' + t.topico.nome + '”' : '';
    if (!nome || !confirm('Apagar ' + nome + ' do edital?')) return;
    removerItem(E, edital(E).id, el.dataset.id); persistir(); render();
  },
  'restaurar-edital'() {
    if (!confirm('Desfazer todas as suas alterações neste edital?')) return;
    restaurarEdital(E, edital(E).id); persistir(); render(); toast('Edital original restaurado.');
  },
  'ciclo-mover'(el) {
    const l = E.ciclo.itens, i = l.findIndex(x => x.id === el.dataset.id), j = i + +el.dataset.dir;
    if (i < 0 || j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]]; persistir(); render();
  },
  'ciclo-feito'(el) {
    const f = E.ciclo.feitos, id = el.dataset.id;
    E.ciclo.feitos = f.includes(id) ? f.filter(x => x !== id) : [...f, id]; persistir(); render();
  },
  'ciclo-remover'(el) { E.ciclo.itens = E.ciclo.itens.filter(x => x.id !== el.dataset.id); persistir(); render(); },
  'ciclo-apagar'() { if (confirm('Apagar este ciclo e montar outro?')) { E.ciclo = { itens: [], inicio: 0, voltas: 0, feitos: [] }; persistir(); render(); } },
  'nova-volta'() { novaVolta(E); persistir(); render(); toast('Nova volta começou. Bora!'); },
  mes(el) {
    const [a, m] = (ui.mes || hoje().slice(0, 7)).split('-').map(Number);
    const d = new Date(a, m - 1 + +el.dataset.dir, 1);
    ui.mes = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); render();
  },
  dia(el) { ui.dia = el.dataset.id; render(); if (innerWidth < 820) document.querySelector('[data-form="agenda"] textarea').focus(); },
  'limpar-dia'(el) { if (confirm('Apagar a anotação deste dia?')) { const a = { ...E.agenda }; delete a[el.dataset.id]; E.agenda = a; persistir(); render(); } },
  async instalar() { const p = window.pedidoInstalar; if (!p) return; p.prompt(); await p.userChoice; window.pedidoInstalar = null; render(); },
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
  'trocar-edital'(el) { E.perfil.editalId = el.value; ui.abertos.clear(); persistir(); render(); },
  'filtro-comuns'(el) { ui.comuns = el.value; render(); },
  'ordem-materia'(el) { ui.ordemMateria = el.value; render(); },
  renomear(el) {
    const atual = (materia(E, el.dataset.id) || (topicoInfo(E, el.dataset.id) || {}).topico || {}).nome;
    if (!el.value.trim() || el.value.trim() === atual) { el.value = atual || el.value; return; }
    renomearItem(E, edital(E).id, el.dataset.id, el.value); persistir(); toast('Nome salvo');
  },
  'ciclo-min'(el) {
    const it = E.ciclo.itens.find(x => x.id === el.dataset.id); if (!it) return;
    const v = lerDuracao(el.value);
    if (!v) { toast('Use um tempo como 1h30, 45min ou 2h'); el.value = fmtMin(it.minutos); return; }
    it.minutos = Math.min(600, Math.max(5, v)); persistir(); render();
  },
  periodo(el) { ui.periodo = +el.value; render(); },
  'filtro-erro-materia'(el) { ui.erros.materia = el.value; render(); },
  'filtro-erro-motivo'(el) { ui.erros.motivo = el.value; render(); },
  'filtro-erro-revisados'(el) { ui.erros.revisados = el.checked; render(); },
  importar(el) {
    const arq = el.files[0]; if (!arq) return;
    arq.text().then(txt => {
      const d = JSON.parse(txt);
      if (!d || d.versao !== 3 || !Array.isArray(d.sessoes)) throw new Error('formato');
      if (!confirm('Substituir os dados atuais pelos do backup?')) return;
      const novo = normalizar(d); consolidarGrupos(novo); E = novo; persistir(); aplicarTema(); render(); toast('Backup restaurado!');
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
    if ('tema' in d) E.perfil.tema = d.tema;
    if ('fundo' in d) E.perfil.fundo = d.fundo === 'sim';
    if (FONTES[d.fonte]) E.perfil.fonte = d.fonte;
    aplicarTema();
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
  'colar-edital'(d) {
    const pv = lerEditalColado(d.nome, d.banca || '', d.texto);
    if (!pv.materias.length) { toast('Não achei tópicos numerados. Confira se colou o conteúdo programático.'); return; }
    ui.previa = pv; render();
  },
  'importar-lista'(d) {
    const linhas = lerListaColada(d.texto).slice(0, 800);
    if (!linhas.length) { toast('Não achei linhas para importar.'); return; }
    const cand = candidatosImportacao();
    ui.importacao = linhas.map(l => ({ ...l, sugestoes: sugerirTopicos(l.nome, cand, l.materia, l.pai) }));
    render();
  },
  comecar(d) {
    let ed = editalPorId(E, d.carreira);
    if (d.carreira === 'outro') {
      const form = document.querySelector('[data-form="comecar"]');
      const chaves = [...form.querySelectorAll('[name="mat"]:checked')].map(x => x.value);
      if (!chaves.length && !String(d.texto || '').trim()) { toast('Marque pelo menos uma matéria ou cole o edital.'); return; }
      const novo = montarConcurso(String(d.concurso || 'Meu concurso'), String(d.banca || ''), chaves, String(d.texto || ''));
      if (!novo.materias.length) { toast('Não achei matérias no texto colado. Marque as matérias na lista.'); return; }
      E.editaisProprios = [...E.editaisProprios, novo];
      _indice = null; _grupos = null;
      ed = editalPorId(E, novo.id);
    }
    if (!ed) return;
    E.perfil = { ...E.perfil, nome: String(d.nome || '').trim().slice(0, 80), dataProva: /^\d{4}-\d{2}-\d{2}$/.test(d.dataProva) ? d.dataProva : '',
      metaHoras: Math.min(100, Math.max(1, Math.round((lerDuracao(d.metaHoras, true) || 900) / 60 * 10) / 10)), editais: [ed.id], editalId: ed.id, iniciado: true };
    persistir(); location.hash = '#inicio'; render(); toast('Pronto! Bons estudos, ' + E.perfil.nome.split(' ')[0] + ' 💪');
  },
  'add-topico'(d) { if (adicionarTopico(E, edital(E).id, d.mid, d.nome)) { persistir(); render(); toast('Tópico incluído'); } },
  'add-materia'(d) { const id = adicionarMateria(E, edital(E).id, d.nome); if (id) { persistir(); render(); toast('Matéria incluída. Agora inclua os tópicos dela.'); } },
  'gerar-ciclo'(d) {
    const min = lerDuracao(d.horas, true);
    if (!min) { toast('Use um tempo como 10h30, 12h ou 15'); return; }
    gerarCiclo(E, min / 60); persistir(); render(); toast('Ciclo montado! Ajuste os tempos se quiser.'); },
  'ciclo-add'(d) {
    if (!materia(E, d.materiaId)) return;
    E.ciclo.itens = [...E.ciclo.itens, { id: uid(), materiaId: d.materiaId, minutos: Math.min(600, Math.max(5, lerDuracao(d.minutos) || 60)) }];
    if (!E.ciclo.inicio) E.ciclo.inicio = Date.now();
    persistir(); render();
  },
  agenda(d) {
    const a = { ...E.agenda }, txt = String(d.texto || '').slice(0, 5000);
    if (txt.trim()) a[d.dia] = txt; else delete a[d.dia];
    E.agenda = a; persistir(); render(); toast('Anotação salva');
  },
  vincular(d) {
    if (grupo(E, d.a) === grupo(E, d.b)) { toast('Esses dois já estão ligados.'); return; }
    vincular(E, d.a, d.b); persistir(); render(); toast('Ligados: o progresso agora é o mesmo.');
  },
  simulado(d) {
    const itens = {};
    for (const m of edital(E).materias) {
      const c = +d['c_' + m.id] || 0, e = +d['e_' + m.id] || 0;
      if (c + e > peso(E, m)) { toast(m.nome + ': certas + erradas passa do nº de itens (' + peso(E, m) + ').'); return; }
      if (c || e) itens[m.id] = { c, e };
    }
    if (!Object.keys(itens).length) { toast('Preencha pelo menos uma matéria.'); return; }
    E.simulados.push({ id: uid(), editalId: edital(E).id, nome: d.nome.trim(), data: d.data, corte: d.corte ? +d.corte : null, itens });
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
  document.documentElement.dataset.fundo = E.perfil.fundo ? 'sim' : 'nao';
  aplicarFonte(E.perfil.fonte);
}
function aplicarFonte(nome) {
  nome = FONTES[nome] ? nome : 'Inter';
  document.documentElement.style.setProperty('--fonte', "'" + nome + "'");
  const id = 'fonte-' + nome.replace(/\s/g, '');
  if (!document.getElementById(id)) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.id = id;
    l.href = 'https://fonts.googleapis.com/css2?family=' + nome.replace(/\s/g, '+') + ':wght@400;500;600;700;800&display=swap';
    document.head.appendChild(l);
  }
}

/* ---------- arrastar para reordenar o ciclo (mouse e dedo) ---------- */
(function () {
  let arrastando = null;
  function soltarEm(alvoId) {
    if (!arrastando || !alvoId || alvoId === arrastando) return;
    const l = E.ciclo.itens, de = l.findIndex(x => x.id === arrastando), para = l.findIndex(x => x.id === alvoId);
    if (de < 0 || para < 0) return;
    const [it] = l.splice(de, 1); l.splice(para, 0, it); persistir(); render();
  }
  document.addEventListener('dragstart', e => { const li = e.target.closest && e.target.closest('[data-arrastar]'); if (!li) return; arrastando = li.dataset.arrastar; li.classList.add('arrastando'); e.dataTransfer.effectAllowed = 'move'; });
  document.addEventListener('dragover', e => { const li = e.target.closest && e.target.closest('[data-arrastar]'); if (li && arrastando) { e.preventDefault(); document.querySelectorAll('.alvo').forEach(x => x.classList.remove('alvo')); li.classList.add('alvo'); } });
  document.addEventListener('drop', e => { const li = e.target.closest && e.target.closest('[data-arrastar]'); if (li) { e.preventDefault(); soltarEm(li.dataset.arrastar); } });
  document.addEventListener('dragend', () => { arrastando = null; document.querySelectorAll('.arrastando,.alvo').forEach(x => x.classList.remove('arrastando', 'alvo')); });
  // celular: segurar a alça ⠿ e arrastar
  document.addEventListener('touchstart', e => { const h = e.target.closest && e.target.closest('.ci-alca'); if (!h) return; arrastando = h.closest('[data-arrastar]').dataset.arrastar; h.closest('li').classList.add('arrastando'); }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!arrastando) return; e.preventDefault();
    const t = e.touches[0], el = document.elementFromPoint(t.clientX, t.clientY), li = el && el.closest('[data-arrastar]');
    document.querySelectorAll('.alvo').forEach(x => x.classList.remove('alvo')); if (li) li.classList.add('alvo');
  }, { passive: false });
  document.addEventListener('touchend', () => { if (!arrastando) return; const alvo = document.querySelector('.alvo'); const id = alvo && alvo.dataset.arrastar; soltarEm(id); arrastando = null; document.querySelectorAll('.arrastando,.alvo').forEach(x => x.classList.remove('arrastando', 'alvo')); });
})();

// App instalável (PWA)
window.pedidoInstalar = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.pedidoInstalar = e; if (rota().nome === 'config') render(); });
// Atualização: procura versão nova ao abrir e ao voltar para o app; quando chega, recarrega sozinho.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const tinhaControle = !!navigator.serviceWorker.controller;
  let recarregou = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinhaControle && !recarregou) { recarregou = true; location.reload(); } });
  addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {}));
}

atualizarBadge();
render();

// nuvem: depois do login, ao abrir e ao voltar para o app
// Ao entrar, ao abrir e quando outro aparelho salvar: sincroniza.
let _logadoAntes = false;
Nuvem.aoMudar = async () => {
  const entrou = Nuvem.logado && !_logadoAntes;
  if (Nuvem.logado !== _logadoAntes) { _logadoAntes = Nuvem.logado; atualizarSync(); if (rota().nome === 'config') render(); }
  if (!Nuvem.logado) return;
  await sincronizar();
  if (entrou) { toast('Conectado ✓ ' + (Nuvem.email || '')); if (rota().nome === 'config') render(); }
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sincronizar(); });
addEventListener('online', () => sincronizar());
