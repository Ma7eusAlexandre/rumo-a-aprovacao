'use strict';
/*
 * Dados do usuário e regras (revisão adaptativa, estatísticas).
 * Versão de teste: tudo fica no navegador (localStorage). Na versão com vários
 * usuários, este mesmo formato vai para o banco, um registro por usuário.
 */
const CHAVE = 'plataforma-estudos-v1';
const STATUS = ['Não iniciado', 'Teoria', 'Questões', 'Revisão 1', 'Revisão 2', 'Dominado'];
// Dias até a próxima revisão, conforme o nível do tópico.
const INTERVALOS = [1, 7, 15, 30, 60, 90];
const TIPOS = { teoria: 'Teoria', questoes: 'Questões', revisao: 'Revisão', leiseca: 'Lei seca' };
const MOTIVOS = { nao_sabia: 'Não sabia o conteúdo', atencao: 'Falta de atenção', pegadinha: 'Pegadinha da banca', esqueci: 'Sabia, mas esqueci' };

/* ---------- datas (sempre 'AAAA-MM-DD', no fuso local) ---------- */
function dataISO(d) { const z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
function hoje() { return dataISO(new Date()); }
function paraData(iso) { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); }
function somarDias(iso, n) { const d = paraData(iso); d.setDate(d.getDate() + n); return dataISO(d); }
function diffDias(de, ate) {
  const a = paraData(de), b = paraData(ate);
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
}
function inicioSemana(iso) { return somarDias(iso, -((paraData(iso).getDay() + 6) % 7)); } // segunda-feira
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

/* ---------- carregar / salvar ---------- */
function estadoInicial() {
  return {
    versao: 1,
    perfil: { nome: '', editalId: 'prf', dataProva: '', metaHoras: 15, tema: '' },
    pesos: {},      // peso ajustado pelo usuário, por matéria
    topicos: {},    // progresso por tópico
    sessoes: [], erros: [], simulados: [],
    cronometro: null,
    fimSessao: null,  // sessão do cronômetro encerrada, aguardando confirmação
  };
}
function carregar() {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE));
    if (s && s.versao === 1) return normalizar(s);
  } catch (e) { /* dados corrompidos: começa do zero */ }
  return estadoInicial();
}

/* Garante que os dados (inclusive de um backup importado) têm o formato certo e só valores seguros. */
function normalizar(s) {
  const E = estadoInicial();
  const data = v => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  const num = (v, min, max) => Math.min(max, Math.max(min, Math.round(+v) || 0));
  const txt = v => (typeof v === 'string' ? v : '');
  const lista = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
  const p = s.perfil || {};
  E.perfil = {
    nome: txt(p.nome), editalId: EDITAIS[p.editalId] ? p.editalId : 'prf', dataProva: data(p.dataProva),
    metaHoras: num(p.metaHoras, 0, 100) || 15, tema: ['claro', 'escuro'].includes(p.tema) ? p.tema : '',
  };
  for (const [k, v] of Object.entries(s.pesos || {})) E.pesos[k] = num(v, 0, 200);
  for (const [k, t] of Object.entries(s.topicos || {})) {
    if (!t || typeof t !== 'object') continue;
    E.topicos[k] = {
      status: num(t.status, 0, 5), nivel: num(t.nivel, 0, INTERVALOS.length - 1), proxima: data(t.proxima) || null,
      revisoes: lista(t.revisoes).map(r => ({ data: data(r.data) || hoje(), pct: num(r.pct, 0, 100) })), notas: txt(t.notas),
    };
  }
  E.sessoes = lista(s.sessoes).filter(x => data(x.data)).map(x => ({
    id: txt(x.id) || uid(), data: x.data, materiaId: txt(x.materiaId), topicoId: txt(x.topicoId),
    tipo: TIPOS[x.tipo] ? x.tipo : 'teoria', minutos: num(x.minutos, 0, 1440),
    questoes: num(x.questoes, 0, 10000), acertos: Math.min(num(x.acertos, 0, 10000), num(x.questoes, 0, 10000)), obs: txt(x.obs),
  }));
  E.erros = lista(s.erros).map(x => ({
    id: txt(x.id) || uid(), data: data(x.data) || hoje(), materiaId: txt(x.materiaId), topicoId: txt(x.topicoId),
    motivo: MOTIVOS[x.motivo] ? x.motivo : 'nao_sabia', questao: txt(x.questao), aprendi: txt(x.aprendi), revisado: !!x.revisado,
  }));
  E.simulados = lista(s.simulados).filter(x => data(x.data)).map(x => {
    const itens = {};
    for (const [k, v] of Object.entries(x.itens || {})) if (v) itens[k] = { c: num(v.c, 0, 500), e: num(v.e, 0, 500) };
    return { id: txt(x.id) || uid(), nome: txt(x.nome), data: x.data, corte: x.corte == null || x.corte === '' ? null : +x.corte || 0, itens };
  });
  const c = s.cronometro;
  E.cronometro = c && typeof c === 'object' && +c.inicio > 0 ? {
    materiaId: txt(c.materiaId), topicoId: txt(c.topicoId), tipo: TIPOS[c.tipo] ? c.tipo : 'teoria',
    alarme: num(c.alarme, 0, 600), inicio: +c.inicio, acumulado: Math.max(0, +c.acumulado || 0), rodando: !!c.rodando, avisado: !!c.avisado,
  } : null;
  const f = s.fimSessao;
  E.fimSessao = f && typeof f === 'object' ? { materiaId: txt(f.materiaId), topicoId: txt(f.topicoId), tipo: TIPOS[f.tipo] ? f.tipo : 'teoria', minutos: num(f.minutos, 0, 1440) } : null;
  return E;
}
function salvar(E) {
  try { localStorage.setItem(CHAVE, JSON.stringify(E)); return true; }
  catch (e) { return false; }
}

/* ---------- edital ---------- */
function edital(E) { return EDITAIS[E.perfil.editalId] || EDITAIS.prf; }
function materia(E, id) { return edital(E).materias.find(m => m.id === id); }
function todosTopicos(E) { return edital(E).materias.flatMap(m => m.topicos.map(t => ({ materia: m, topico: t }))); }
function topicoInfo(E, tid) { return todosTopicos(E).find(x => x.topico.id === tid) || null; }
function peso(E, m) { return E.pesos[m.id] ?? m.peso; }
function novoTopico() { return { status: 0, nivel: 0, proxima: null, revisoes: [], notas: '' }; }
function tp(E, tid) { return E.topicos[tid] || (E.topicos[tid] = novoTopico()); }   // cria se faltar
function tpLer(E, tid) { return E.topicos[tid] || novoTopico(); }                    // só lê

/* ---------- regras ---------- */
function agendarPrimeira(t, data) { if (!t.proxima) { t.nivel = 0; t.proxima = somarDias(data, INTERVALOS[0]); } }

function registrarSessao(E, s) {
  s.id = uid();
  s.data = s.data || hoje();
  s.minutos = Math.max(0, Math.round(+s.minutos || 0));
  s.questoes = Math.max(0, Math.round(+s.questoes || 0));
  s.acertos = Math.min(s.questoes, Math.max(0, Math.round(+s.acertos || 0)));
  E.sessoes.push(s);
  if (!s.topicoId) return null;
  const t = tp(E, s.topicoId);
  if (s.tipo === 'teoria' || s.tipo === 'leiseca') { if (t.status < 1) t.status = 1; agendarPrimeira(t, s.data); }
  if (s.tipo === 'questoes') { if (t.status < 2) t.status = 2; agendarPrimeira(t, s.data); }
  if (s.tipo === 'revisao') {
    // Sem questões e sem autoavaliação não dá para medir: conta como estudo, sem mexer no agendamento.
    if (!(s.questoes > 0) && s.autoavaliacao == null) { if (t.status < 1) t.status = 1; agendarPrimeira(t, s.data); return null; }
    const p = s.questoes > 0 ? s.acertos / s.questoes * 100 : s.autoavaliacao;
    return concluirRevisao(E, s.topicoId, p, s.data);
  }
  return null;
}

/* Revisão adaptativa: acertou bem, a próxima fica mais longe; acertou pouco, volta logo. */
function concluirRevisao(E, tid, p, data) {
  const t = tp(E, tid);
  data = data || hoje();
  t.revisoes.push({ data, pct: Math.round(p) });
  if (p >= 80) t.nivel = Math.min(t.nivel + 1, INTERVALOS.length - 1);
  else if (p < 60) t.nivel = Math.max(t.nivel - 1, 0);
  t.proxima = somarDias(data, INTERVALOS[t.nivel]);
  if (p >= 60) { if (t.status < 3) t.status = 3; else if (t.status < 4) t.status = 4; }
  else if (t.status === 5) t.status = 4;
  if (t.nivel >= 4 && p >= 85) t.status = 5;
  return INTERVALOS[t.nivel];
}

function definirStatus(E, tid, status) {
  const t = tp(E, tid);
  t.status = status;
  if (status === 0) { t.proxima = null; t.nivel = 0; }
  else agendarPrimeira(t, hoje());
}

/* ---------- estatísticas ---------- */
function sessoesEntre(E, de, ate) { return E.sessoes.filter(s => (!de || s.data >= de) && (!ate || s.data <= ate)); }
function minutosEntre(E, de, ate, mid) { return sessoesEntre(E, de, ate).filter(s => !mid || s.materiaId === mid).reduce((a, s) => a + s.minutos, 0); }
function acertoDe(lista) {
  let q = 0, a = 0;
  for (const s of lista) if (s.questoes > 0) { q += s.questoes; a += s.acertos; }
  return q ? { q, a, pct: a / q * 100 } : null;
}
function acertoTopico(E, tid) { return acertoDe(E.sessoes.filter(s => s.topicoId === tid)); }
function acertoMateria(E, mid, de) { return acertoDe(E.sessoes.filter(s => s.materiaId === mid && (!de || s.data >= de))); }

// Domínio 0..1: metade pela etapa em que o tópico está, metade pelo acerto nas questões.
function dominioTopico(E, tid) {
  const st = tpLer(E, tid).status / 5;
  const ac = acertoTopico(E, tid);
  return ac ? st * 0.5 + (ac.pct / 100) * 0.5 : st * 0.5;
}
function dominioMateria(E, m) { return m.topicos.reduce((a, t) => a + dominioTopico(E, t.id), 0) / m.topicos.length; }
function progressoMateria(E, m) { return m.topicos.reduce((a, t) => a + tpLer(E, t.id).status, 0) / (m.topicos.length * 5); }
function contagemStatus(E) {
  const c = [0, 0, 0, 0, 0, 0];
  for (const x of todosTopicos(E)) c[tpLer(E, x.topico.id).status]++;
  return c;
}

function streak(E) {
  const dias = new Set(E.sessoes.filter(s => s.minutos > 0).map(s => s.data));
  let d = hoje();
  if (!dias.has(d)) d = somarDias(d, -1);
  let n = 0;
  while (dias.has(d)) { n++; d = somarDias(d, -1); }
  return n;
}

function revisoesPendentes(E, ate) {
  ate = ate || hoje();
  return todosTopicos(E)
    .map(x => ({ ...x, dados: tpLer(E, x.topico.id) }))
    .filter(x => x.dados.proxima && x.dados.proxima <= ate)
    .sort((a, b) => a.dados.proxima.localeCompare(b.dados.proxima));
}

// O que estudar: matérias com mais peso e menos domínio primeiro.
function sugestoes(E, n) {
  const ms = edital(E).materias
    .map(m => ({ m, dom: dominioMateria(E, m), score: peso(E, m) * (1 - dominioMateria(E, m)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n || 3);
  return ms.map(({ m, dom }) => {
    const ord = m.topicos.slice().sort((a, b) => dominioTopico(E, a.id) - dominioTopico(E, b.id));
    return { materia: m, topico: m.topicos.find(t => tpLer(E, t.id).status === 0) || ord[0], dominio: dom };
  });
}

// Projeção: no ritmo das últimas 4 semanas, quando o edital inteiro terá sido iniciado.
function projecao(E) {
  const primeira = {};
  for (const s of E.sessoes) if (s.topicoId && (!primeira[s.topicoId] || s.data < primeira[s.topicoId])) primeira[s.topicoId] = s.data;
  const total = todosTopicos(E).length;
  const iniciados = todosTopicos(E).filter(x => tpLer(E, x.topico.id).status > 0).length;
  const desde = somarDias(hoje(), -27);
  const ritmo = Object.values(primeira).filter(d => d >= desde).length / 4; // tópicos novos por semana
  const restantes = total - iniciados;
  if (!restantes) return { total, iniciados, ritmo, data: hoje() };
  if (!ritmo) return { total, iniciados, ritmo, data: null };
  return { total, iniciados, ritmo, data: somarDias(hoje(), Math.ceil(restantes / ritmo * 7)) };
}

function notaSimulado(E, sim) {
  const porBloco = {};
  let total = 0;
  for (const m of edital(E).materias) {
    const r = sim.itens[m.id]; if (!r) continue;
    const liq = (+r.c || 0) - (+r.e || 0);            // Cebraspe: certo soma, errado desconta
    total += liq;
    porBloco[m.bloco] = (porBloco[m.bloco] || 0) + liq;
  }
  return { total, porBloco };
}

function cronoMs(E) { const c = E.cronometro; return c ? c.acumulado + (c.rodando ? Date.now() - c.inicio : 0) : 0; }
