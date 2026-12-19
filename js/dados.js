'use strict';
/*
 * Dados do usuário e regras (vários editais, assuntos em comum, revisão adaptativa, estatísticas).
 * Versão de teste: tudo fica no navegador (localStorage). Na versão com vários
 * usuários, este mesmo formato vai para o banco, um registro por usuário.
 *
 * Ids: matéria "prf:port", tópico "prf:port.3" (edital:matéria.número).
 * Tópicos iguais em editais diferentes formam um GRUPO e dividem o mesmo progresso:
 * E.topicos é indexado pela chave do grupo (o menor id do grupo).
 */
const CHAVE = 'rumo-dados-v3';   // v3: começo do zero (os rascunhos de teste ficaram na chave antiga)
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

/* ---------- editais: catálogo + os que o usuário colou ---------- */
/* O usuário pode mexer em qualquer edital. As mudanças ficam em E.ajustes[editalId] e são aplicadas
   por cima do original, então dá para "restaurar o original" a qualquer momento:
   { nomes: {id: nome}, removidos: [id], extras: {materiaId: [{n, nome}]}, novas: [{id, nome}] }
   Tópicos novos ganham número a partir de 1000 (ex.: "prf:port.1001") para não colidir com os originais. */
function novoAjuste() { return { nomes: {}, removidos: [], extras: {}, novas: [] }; }
function aplicarAjuste(ed, aj) {
  if (!aj) return ed;
  const fora = new Set(aj.removidos);
  const nome = x => aj.nomes[x.id] || x.nome;
  const novas = aj.novas.map(n => ({ id: n.id, curtoId: n.id.split(':')[1], editalId: ed.id, nome: n.nome, bloco: 99, peso: 1, topicos: [], nova: true }));
  const materias = [...ed.materias, ...novas].filter(m => !fora.has(m.id)).map(m => {
    const extras = (aj.extras[m.id] || []).map(x => ({ id: m.id + '.' + x.n, nome: x.nome, extra: true }));
    return { ...m, nome: nome(m), topicos: [...m.topicos, ...extras].filter(t => !fora.has(t.id)).map(t => ({ ...t, nome: nome(t) })) };
  });
  return { ...ed, materias, editado: true };
}
function montarEdital(base) {
  return {
    id: base.id, nome: base.nome, curto: base.curto || base.nome, banca: base.banca || '', aviso: base.aviso || '',
    proprio: !!base.proprio,
    blocos: base.blocos || {},
    materias: base.materias.map(m => {
      const id = base.id + ':' + m.id;
      if (m.banco && BANCO_ASSUNTOS[m.banco]) {
        const lista = BANCO_ASSUNTOS[m.banco];
        return {
          id, curtoId: m.id, editalId: base.id, nome: m.nome, bloco: m.bloco || 1, peso: m.peso ?? 1, banco: m.banco, pais: BANCO_TOPICOS_PAI[m.banco] || {},
          questoes: lista.reduce((a, t) => a + t[3], 0),
          topicos: lista.map((t, i) => ({ id: id + '.' + (i + 1), nome: t[1], num: t[0], pai: t[2], q: t[3], prio: t[4], pct: t[5], base: m.banco + '.' + (i + 1) })),
        };
      }
      const nomes = m.topicos || separarTopicos(m.texto || '');
      return {
        id, curtoId: m.id, editalId: base.id, nome: m.nome, bloco: m.bloco || 1, peso: m.peso ?? 1,
        topicos: (nomes.length ? nomes : [m.nome]).map((nome, i) => ({ id: id + '.' + (i + 1), nome })),
      };
    }),
  };
}
const CATALOGO = Object.fromEntries(Object.values(EDITAIS_BASE).map(b => [b.id, montarEdital(b)]));

let _indice = null;   // { ref, editais, materias: Map, topicos: Map }
function indice(E) {
  if (_indice && _indice.ref === E.editaisProprios && _indice.aj === E.ajustes) return _indice;
  const editais = { ...CATALOGO };
  for (const p of E.editaisProprios) editais[p.id] = montarEdital({ ...p, proprio: true });
  for (const id of Object.keys(editais)) editais[id] = aplicarAjuste(editais[id], E.ajustes[id]);
  const materias = new Map(), topicos = new Map();
  for (const ed of Object.values(editais)) for (const m of ed.materias) {
    materias.set(m.id, m);
    for (const t of m.topicos) topicos.set(t.id, { edital: ed, materia: m, topico: t });
  }
  _indice = { ref: E.editaisProprios, aj: E.ajustes, editais, materias, topicos };
  return _indice;
}
function editaisDisponiveis(E) { return indice(E).editais; }
function editalPorId(E, id) { return indice(E).editais[id] || null; }
function edital(E) { return editalPorId(E, E.perfil.editalId) || Object.values(CATALOGO)[0]; }
function editaisSeguidos(E) { return E.perfil.editais.map(id => editalPorId(E, id)).filter(Boolean); }
function materia(E, id) { return indice(E).materias.get(id); }
function topicoInfo(E, tid) { return indice(E).topicos.get(tid) || null; }
function todosTopicos(E, ed) { return (ed || edital(E)).materias.flatMap(m => m.topicos.map(t => ({ materia: m, topico: t }))); }
function topicosSeguidos(E) { return editaisSeguidos(E).flatMap(ed => todosTopicos(E, ed)); }
function peso(E, m) { return E.pesos[m.id] ?? m.peso; }

/* ---------- assuntos em comum (grupos) ---------- */
function chavePar(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
let _grupos = null;
// Recalcula só quando algo que muda os grupos mudou (comparação barata: chamada milhares de vezes por tela).
function assinaturaGrupos(E) {
  return [E.perfil.editais, E.perfil.editais.length, E.desvinculos, E.desvinculos.length,
    E.vinculosManuais, E.vinculosManuais.length, E.editaisProprios, E.ajustes];
}
function grupos(E) {
  indice(E);   // se o edital mudou, o índice novo invalida os grupos
  const ass = assinaturaGrupos(E);
  if (_grupos && _grupos.ass.every((v, i) => v === ass[i])) return _grupos;
  const tops = topicosSeguidos(E).map(x => ({ id: x.topico.id, nome: x.topico.nome, editalId: x.materia.editalId, base: x.topico.base }));
  const proibidos = new Set(E.desvinculos);
  const pares = acharPares(tops.filter(t => !t.base)).filter(p => !proibidos.has(chavePar(p.a, p.b)));
  const porBase = new Map();
  for (const t of tops) if (t.base) { if (!porBase.has(t.base)) porBase.set(t.base, []); porBase.get(t.base).push(t.id); }
  for (const ids of porBase.values()) for (let i = 1; i < ids.length; i++) {
    if (!proibidos.has(chavePar(ids[0], ids[i]))) pares.push({ a: ids[0], b: ids[i], nota: 1, igual: true });
  }
  const existe = new Set(tops.map(t => t.id));
  for (const v of E.vinculosManuais) if (existe.has(v.a) && existe.has(v.b)) pares.push({ a: v.a, b: v.b, nota: 1, igual: false, manual: true });
  // união dos pares em grupos
  const pai = new Map();
  const raiz = x => { while (pai.has(x) && pai.get(x) !== x) x = pai.get(x); return x; };
  for (const p of pares) {
    const ra = raiz(p.a), rb = raiz(p.b);
    if (ra !== rb) { if (ra < rb) pai.set(rb, ra); else pai.set(ra, rb); }
    if (!pai.has(ra)) pai.set(ra, ra);
    if (!pai.has(rb)) pai.set(rb, rb);
  }
  const chave = new Map(), membros = new Map(), ligacoes = new Map();
  for (const t of tops) {
    if (!pai.has(t.id)) continue;
    const r = raiz(t.id);
    chave.set(t.id, r);
    if (!membros.has(r)) membros.set(r, []);
    membros.get(r).push(t.id);
  }
  for (const p of pares) {
    for (const [x, y] of [[p.a, p.b], [p.b, p.a]]) {
      if (!ligacoes.has(x)) ligacoes.set(x, []);
      ligacoes.get(x).push({ id: y, igual: p.igual, manual: !!p.manual, nota: p.nota });
    }
  }
  _grupos = { ass, chave, membros, ligacoes, pares };
  return _grupos;
}
function grupo(E, tid) { return grupos(E).chave.get(tid) || tid; }
function ligacoes(E, tid) { return grupos(E).ligacoes.get(tid) || []; }

// Quando os grupos mudam (novo edital, vínculo desfeito...), junta o progresso na chave nova.
function mesclarProgresso(a, b) {
  const revs = [...a.revisoes, ...b.revisoes].sort((x, y) => x.data.localeCompare(y.data));
  const proximas = [a.proxima, b.proxima].filter(Boolean).sort();
  return {
    status: Math.max(a.status, b.status), nivel: Math.max(a.nivel, b.nivel), proxima: proximas[0] || null,
    revisoes: revs.filter((r => { const vistos = new Set(); return x => { const k = x.data + '|' + x.pct; if (vistos.has(k)) return false; vistos.add(k); return true; }; })()),
    notas: a.notas === b.notas ? a.notas : [a.notas, b.notas].filter(Boolean).join('\n'),
  };
}
function consolidarGrupos(E) {
  const g = grupos(E);
  for (const [chaveG, ids] of g.membros) {
    for (const id of ids) {
      if (id === chaveG || !E.topicos[id]) continue;
      E.topicos[chaveG] = E.topicos[chaveG] ? mesclarProgresso(E.topicos[chaveG], E.topicos[id]) : E.topicos[id];
      delete E.topicos[id];
    }
  }
}
// Antes de um grupo encolher, cada membro ganha uma cópia do progresso, para nada se perder.
function espalharProgresso(E) {
  for (const [chaveG, ids] of grupos(E).membros) {
    const r = E.topicos[chaveG];
    if (!r) continue;
    for (const id of ids) if (id !== chaveG && !E.topicos[id]) E.topicos[id] = JSON.parse(JSON.stringify(r));
  }
}
function desvincular(E, a, b) {
  espalharProgresso(E);
  E.desvinculos.push(chavePar(a, b));
  E.vinculosManuais = E.vinculosManuais.filter(v => chavePar(v.a, v.b) !== chavePar(a, b));
  consolidarGrupos(E);
}
function vincular(E, a, b) {
  if (!a || !b || a === b) return;
  E.desvinculos = E.desvinculos.filter(k => k !== chavePar(a, b));
  E.vinculosManuais.push({ a, b });
  consolidarGrupos(E);
}
function seguirEdital(E, id) {
  if (!editalPorId(E, id) || E.perfil.editais.includes(id)) return;
  E.perfil.editais = [...E.perfil.editais, id];
  consolidarGrupos(E);
}
function deixarEdital(E, id) {
  if (E.perfil.editais.length <= 1) return;
  espalharProgresso(E);
  E.perfil.editais = E.perfil.editais.filter(x => x !== id);
  if (E.perfil.editalId === id) E.perfil.editalId = E.perfil.editais[0];
  consolidarGrupos(E);
}

/* ---------- carregar / salvar ---------- */
function estadoInicial() {
  return {
    versao: 3,
    perfil: { nome: '', editalId: 'pf', editais: ['pf'], dataProva: '', metaHoras: 15, tema: '', fundo: true, iniciado: false },
    pesos: {},            // peso ajustado pelo usuário, por matéria
    topicos: {},          // progresso por grupo de tópicos
    sessoes: [], erros: [], simulados: [],
    editaisProprios: [],  // editais colados pelo usuário
    desvinculos: [],      // pares que o comparador juntou mas o usuário disse que não são o mesmo assunto
    vinculosManuais: [],  // pares que o usuário juntou à mão
    ajustes: {},          // edições do usuário nos editais (ver aplicarAjuste)
    ciclo: { itens: [], inicio: 0, voltas: 0, feitos: [] },   // ciclo de estudos
    agenda: {},           // anotações do calendário: { 'AAAA-MM-DD': texto }
    cronometro: null,
    fimSessao: null,      // sessão do cronômetro encerrada, aguardando confirmação
  };
}
function carregar() {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE));
    if (s && s.versao === 3) { const E = normalizar(s); consolidarGrupos(E); return E; }
  } catch (e) {
    console.error(e);   // dados corrompidos: guarda uma cópia e começa do zero
    try { const bruto = localStorage.getItem(CHAVE); if (bruto) localStorage.setItem(CHAVE + '-corrompido', bruto); } catch (e2) { /* sem espaço */ }
  }
  return estadoInicial();
}

const _data = v => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
const _num = (v, min, max) => Math.min(max, Math.max(min, Math.round(+v) || 0));
const _txt = (v, max) => (typeof v === 'string' ? v.slice(0, max || 5000) : '');
const _lista = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
const _uidOk = v => (typeof v === 'string' && /^[a-z0-9]{1,30}$/.test(v) ? v : uid());
const _idOk = v => typeof v === 'string' && /^[a-z0-9-]+(:[a-z0-9-]+(\.\d+)?)?$/.test(v) ? v : '';
function normTopico(t) {
  return {
    status: _num(t.status, 0, 5), nivel: _num(t.nivel, 0, INTERVALOS.length - 1), proxima: _data(t.proxima) || null,
    revisoes: _lista(t.revisoes).map(r => ({ data: _data(r.data) || hoje(), pct: _num(r.pct, 0, 100) })), notas: _txt(t.notas),
  };
}

/* Garante que os dados (inclusive de um backup importado) têm o formato certo e só valores seguros. */
function normalizar(s) {
  const E = estadoInicial();
  E.editaisProprios = _lista(s.editaisProprios).filter(p => /^u-[a-z0-9]+$/.test(p.id || '')).slice(0, 20).map(p => ({
    id: p.id, nome: _txt(p.nome, 120) || 'Meu edital', curto: _txt(p.curto, 20) || _txt(p.nome, 20) || 'Edital',
    banca: _txt(p.banca, 60), aviso: 'Edital colado por você.', blocos: {},
    materias: _lista(p.materias).filter(m => /^[a-z0-9-]+$/.test(m.id || '') && (m.banco || (Array.isArray(m.topicos) && m.topicos.length))).slice(0, 60).map(m => ({
      id: m.id, nome: _txt(m.nome, 120) || 'Matéria', bloco: _num(m.bloco, 1, 9), peso: _num(m.peso, 0, 200),
      ...(typeof m.banco === 'string' && BANCO_ASSUNTOS[m.banco] ? { banco: m.banco } : {}),
      topicos: (Array.isArray(m.topicos) ? m.topicos : []).filter(x => typeof x === 'string').slice(0, 300).map(x => x.slice(0, 300)),
    })),
  }));
  E.atualizado = Math.max(0, +s.atualizado || 0);   // última mudança (para a sincronização)
  const ajs = s.ajustes && typeof s.ajustes === 'object' ? s.ajustes : {};
  for (const [edId, a] of Object.entries(ajs).slice(0, 40)) {
    if (!/^[a-z0-9-]+$/.test(edId) || !a || typeof a !== 'object') continue;
    const aj = novoAjuste();
    for (const [k, v] of Object.entries(a.nomes || {})) if (_idOk(k) && typeof v === 'string' && v.trim()) aj.nomes[k] = v.slice(0, 300);
    aj.removidos = (Array.isArray(a.removidos) ? a.removidos : []).filter(_idOk).slice(0, 3000);
    for (const [k, v] of Object.entries(a.extras || {})) if (_idOk(k) && Array.isArray(v)) {
      aj.extras[k] = v.filter(x => x && Number.isInteger(x.n) && x.n >= 1000 && x.n < 100000 && typeof x.nome === 'string').slice(0, 300).map(x => ({ n: x.n, nome: x.nome.slice(0, 300) }));
    }
    aj.novas = _lista(a.novas).filter(n => _idOk(n.id) && n.id.startsWith(edId + ':') && !n.id.includes('.')).slice(0, 60).map(n => ({ id: n.id, nome: _txt(n.nome, 120) || 'Matéria' }));
    E.ajustes[edId] = aj;
  }
  _indice = null; _grupos = null;
  const eds = editaisDisponiveis(E);
  const p = s.perfil || {};
  const seguidos = (Array.isArray(p.editais) ? p.editais : []).filter(id => eds[id]);
  const editais = [...new Set(seguidos.length ? seguidos : ['pf'])];
  E.perfil = {
    nome: _txt(p.nome, 80), editais, editalId: editais.includes(p.editalId) ? p.editalId : editais[0], dataProva: _data(p.dataProva),
    metaHoras: _num(p.metaHoras, 0, 100) || 15, fonte: typeof p.fonte === 'string' ? p.fonte.slice(0, 40) : '', iniciado: !!p.iniciado, tema: ['claro', 'escuro'].includes(p.tema) ? p.tema : '', fundo: p.fundo !== false,
  };
  for (const [k, v] of Object.entries(s.pesos || {})) if (_idOk(k)) E.pesos[k] = _num(v, 0, 200);
  for (const [k, t] of Object.entries(s.topicos || {})) if (_idOk(k) && t && typeof t === 'object') E.topicos[k] = normTopico(t);
  E.sessoes = _lista(s.sessoes).filter(x => _data(x.data)).map(x => ({
    id: _uidOk(x.id), data: x.data, materiaId: _idOk(x.materiaId), topicoId: _idOk(x.topicoId),
    tipo: TIPOS[x.tipo] ? x.tipo : 'teoria', minutos: _num(x.minutos, 0, 1440), criado: Math.max(0, +x.criado || 0),
    questoes: _num(x.questoes, 0, 10000), acertos: Math.min(_num(x.acertos, 0, 10000), _num(x.questoes, 0, 10000)), obs: _txt(x.obs, 500),
  }));
  E.erros = _lista(s.erros).map(x => ({
    id: _uidOk(x.id), data: _data(x.data) || hoje(), materiaId: _idOk(x.materiaId), topicoId: _idOk(x.topicoId),
    motivo: MOTIVOS[x.motivo] ? x.motivo : 'nao_sabia', questao: _txt(x.questao), aprendi: _txt(x.aprendi), revisado: !!x.revisado,
  }));
  E.simulados = _lista(s.simulados).filter(x => _data(x.data)).map(x => {
    const itens = {};
    for (const [k, v] of Object.entries(x.itens || {})) if (v && _idOk(k)) itens[k] = { c: _num(v.c, 0, 500), e: _num(v.e, 0, 500) };
    return {
      id: _uidOk(x.id), editalId: eds[x.editalId] ? x.editalId : editais[0], nome: _txt(x.nome, 120), data: x.data,
      corte: x.corte == null || x.corte === '' ? null : +x.corte || 0, itens,
    };
  });
  E.desvinculos = (Array.isArray(s.desvinculos) ? s.desvinculos : []).filter(k => typeof k === 'string' && /^[a-z0-9:.|-]+$/.test(k));
  E.vinculosManuais = _lista(s.vinculosManuais).filter(v => _idOk(v.a) && _idOk(v.b)).map(v => ({ a: v.a, b: v.b }));
  const c = s.cronometro;
  E.cronometro = c && typeof c === 'object' && +c.inicio > 0 ? {
    materiaId: _idOk(c.materiaId), topicoId: _idOk(c.topicoId), tipo: TIPOS[c.tipo] ? c.tipo : 'teoria',
    alarme: _num(c.alarme, 0, 600), inicio: +c.inicio, acumulado: Math.max(0, +c.acumulado || 0), rodando: !!c.rodando, avisado: !!c.avisado,
  } : null;
  const ci = s.ciclo && typeof s.ciclo === 'object' ? s.ciclo : {};
  E.ciclo = {
    itens: _lista(ci.itens).filter(x => _idOk(x.materiaId)).slice(0, 60).map(x => ({ id: _uidOk(x.id), materiaId: x.materiaId, minutos: _num(x.minutos, 5, 600) })),
    inicio: Math.max(0, +ci.inicio || 0), voltas: _num(ci.voltas, 0, 100000),
    feitos: (Array.isArray(ci.feitos) ? ci.feitos : []).filter(x => typeof x === 'string').slice(0, 60),
  };
  for (const [k, v] of Object.entries(s.agenda && typeof s.agenda === 'object' ? s.agenda : {})) if (_data(k) && typeof v === 'string' && v.trim()) E.agenda[k] = v.slice(0, 5000);
  const f = s.fimSessao;
  E.fimSessao = f && typeof f === 'object' ? { materiaId: _idOk(f.materiaId), topicoId: _idOk(f.topicoId), tipo: TIPOS[f.tipo] ? f.tipo : 'teoria', minutos: _num(f.minutos, 0, 1440) } : null;
  return E;
}
function salvar(E) {
  try { localStorage.setItem(CHAVE, JSON.stringify(E)); return true; }
  catch (e) { return false; }
}

/* ---------- progresso dos tópicos ---------- */
function novoTopico() { return { status: 0, nivel: 0, proxima: null, revisoes: [], notas: '' }; }
function tp(E, tid) { const k = grupo(E, tid); return E.topicos[k] || (E.topicos[k] = novoTopico()); }   // cria se faltar
function tpLer(E, tid) { return E.topicos[grupo(E, tid)] || novoTopico(); }                            // só lê

function agendarPrimeira(t, data) { if (!t.proxima) { t.nivel = 0; t.proxima = somarDias(data, INTERVALOS[0]); } }

function registrarSessao(E, s) {
  s.id = uid();
  s.criado = Date.now();
  s.data = s.data || hoje();
  s.minutos = Math.max(0, Math.round(+s.minutos || 0));
  s.questoes = Math.max(0, Math.round(+s.questoes || 0));
  s.acertos = Math.min(s.questoes, Math.max(0, Math.round(+s.acertos || 0)));
  const auto = s.autoavaliacao;
  delete s.autoavaliacao;
  E.sessoes.push(s);
  if (!s.topicoId) return null;
  const t = tp(E, s.topicoId);
  if (s.tipo === 'teoria' || s.tipo === 'leiseca') { if (t.status < 1) t.status = 1; agendarPrimeira(t, s.data); }
  if (s.tipo === 'questoes') { if (t.status < 2) t.status = 2; agendarPrimeira(t, s.data); }
  if (s.tipo === 'revisao') {
    // Sem questões e sem autoavaliação não dá para medir: conta como estudo, sem mexer no agendamento.
    if (!(s.questoes > 0) && auto == null) { if (t.status < 1) t.status = 1; agendarPrimeira(t, s.data); return null; }
    const p = s.questoes > 0 ? s.acertos / s.questoes * 100 : auto;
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

/*
 * "Já estudei" (como o ESTUDADO da planilha): conta como teoria vista no passado.
 * A 1ª revisão é espalhada nos próximos dias para não cair tudo no mesmo dia.
 */
function marcarEstudado(E, tid, ordem) {
  const t = tp(E, tid);
  if (t.status >= 1) return false;
  t.status = 1;
  if (!t.proxima) { t.nivel = 1; t.proxima = somarDias(hoje(), 1 + ((ordem || 0) % 21)); }
  return true;
}

/* ---------- estatísticas ---------- */
function sessoesEntre(E, de, ate) { return E.sessoes.filter(s => (!de || s.data >= de) && (!ate || s.data <= ate)); }
// Sessões de uma matéria: lançadas nela ou em tópicos que ela tem (inclusive os iguais de outro edital).
function daMateria(E, m) {
  const gs = new Set(m.topicos.map(t => grupo(E, t.id)));
  return s => (s.topicoId ? gs.has(grupo(E, s.topicoId)) : s.materiaId === m.id);
}
function minutosEntre(E, de, ate, m) { const f = m ? daMateria(E, m) : () => true; return sessoesEntre(E, de, ate).filter(f).reduce((a, s) => a + s.minutos, 0); }
function acertoDe(lista) {
  let q = 0, a = 0;
  for (const s of lista) if (s.questoes > 0) { q += s.questoes; a += s.acertos; }
  return q ? { q, a, pct: a / q * 100 } : null;
}
function acertoTopico(E, tid) { const g = grupo(E, tid); return acertoDe(E.sessoes.filter(s => s.topicoId && grupo(E, s.topicoId) === g)); }
function acertoMateria(E, m, de) { const f = daMateria(E, m); return acertoDe(E.sessoes.filter(s => f(s) && (!de || s.data >= de))); }

// Domínio 0..1: metade pela etapa em que o tópico está, metade pelo acerto nas questões.
function dominioTopico(E, tid) {
  const st = tpLer(E, tid).status / 5;
  const ac = acertoTopico(E, tid);
  return ac ? st * 0.5 + (ac.pct / 100) * 0.5 : st * 0.5;
}
function dominioMateria(E, m) { return m.topicos.reduce((a, t) => a + dominioTopico(E, t.id), 0) / (m.topicos.length || 1); }
function progressoMateria(E, m) { return m.topicos.reduce((a, t) => a + tpLer(E, t.id).status, 0) / ((m.topicos.length || 1) * 5); }
function contagemStatus(E, ed) {
  const c = [0, 0, 0, 0, 0, 0];
  for (const x of todosTopicos(E, ed)) c[tpLer(E, x.topico.id).status]++;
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

// Revisões de todos os editais que você segue, sem repetir assunto em comum.
function revisoesPendentes(E, ate) {
  ate = ate || hoje();
  const foco = edital(E).id;
  const vistos = new Set();
  return topicosSeguidos(E)
    .sort((a, b) => (a.materia.editalId === foco ? 0 : 1) - (b.materia.editalId === foco ? 0 : 1))
    .filter(x => { const g = grupo(E, x.topico.id); if (vistos.has(g)) return false; vistos.add(g); return true; })
    .map(x => ({ ...x, dados: tpLer(E, x.topico.id) }))
    .filter(x => x.dados.proxima && x.dados.proxima <= ate)
    .sort((a, b) => a.dados.proxima.localeCompare(b.dados.proxima));
}

// O que estudar: matérias com mais peso e menos domínio primeiro.
function sugestoes(E, n) {
  const ms = edital(E).materias
    .map(m => { const dom = dominioMateria(E, m); return { m, dom, score: peso(E, m) * (1 - dom) }; })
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
  for (const s of E.sessoes) if (s.topicoId) { const g = grupo(E, s.topicoId); if (!primeira[g] || s.data < primeira[g]) primeira[g] = s.data; }
  const tops = todosTopicos(E);
  const doFoco = new Set(tops.map(x => grupo(E, x.topico.id)));
  for (const g of Object.keys(primeira)) if (!doFoco.has(g)) delete primeira[g];
  const total = tops.length;
  const iniciados = tops.filter(x => tpLer(E, x.topico.id).status > 0).length;
  const desde = somarDias(hoje(), -27);
  const ritmo = Object.values(primeira).filter(d => d >= desde).length / 4; // tópicos novos por semana
  const restantes = total - iniciados;
  if (!restantes) return { total, iniciados, ritmo, data: hoje() };
  if (!ritmo) return { total, iniciados, ritmo, data: null };
  return { total, iniciados, ritmo, data: somarDias(hoje(), Math.ceil(restantes / ritmo * 7)) };
}

function notaSimulado(E, sim) {
  const ed = editalPorId(E, sim.editalId) || edital(E);
  const porBloco = {};
  let total = 0;
  for (const m of ed.materias) {
    const r = sim.itens[m.id]; if (!r) continue;
    const liq = (+r.c || 0) - (+r.e || 0);            // Cebraspe: certo soma, errado desconta
    total += liq;
    porBloco[m.bloco] = (porBloco[m.bloco] || 0) + liq;
  }
  return { total, porBloco };
}

/* ---------- editar edital ---------- */
function ajusteDe(E, edId) {
  // cópia nova a cada mudança: o índice usa a referência para saber que precisa recalcular
  const a = E.ajustes[edId] || novoAjuste();
  const copia = { nomes: { ...a.nomes }, removidos: [...a.removidos], extras: Object.fromEntries(Object.entries(a.extras).map(([k, v]) => [k, [...v]])), novas: [...a.novas] };
  E.ajustes = { ...E.ajustes, [edId]: copia };
  return copia;
}
function aposEditar(E) { _indice = null; _grupos = null; consolidarGrupos(E); }
function renomearItem(E, edId, id, nome) { const a = ajusteDe(E, edId); nome = String(nome).trim().slice(0, 300); if (nome) a.nomes[id] = nome; else delete a.nomes[id]; aposEditar(E); }
function removerItem(E, edId, id) {
  const a = ajusteDe(E, edId);
  const nova = a.novas.findIndex(n => n.id === id);
  if (nova >= 0) { a.novas.splice(nova, 1); delete a.extras[id]; }
  else {
    const [mid, n] = id.split('.');
    const lista = a.extras[mid];
    const i = lista ? lista.findIndex(x => String(x.n) === n) : -1;
    if (i >= 0) lista.splice(i, 1); else if (!a.removidos.includes(id)) a.removidos.push(id);
  }
  aposEditar(E);
}
function adicionarTopico(E, edId, mid, nome) {
  nome = String(nome).trim().slice(0, 300); if (!nome) return null;
  const a = ajusteDe(E, edId);
  const lista = a.extras[mid] || (a.extras[mid] = []);
  const n = Math.max(1000, ...lista.map(x => x.n)) + 1;
  lista.push({ n, nome });
  aposEditar(E);
  return mid + '.' + n;
}
function adicionarMateria(E, edId, nome) {
  nome = String(nome).trim().slice(0, 120); if (!nome) return null;
  const a = ajusteDe(E, edId);
  const id = edId + ':m-' + uid();
  a.novas.push({ id, nome });
  a.extras[id] = [{ n: 1001, nome }];   // começa com um tópico, para a matéria nunca ficar vazia
  aposEditar(E);
  return id;
}
function restaurarEdital(E, edId) { const aj = { ...E.ajustes }; delete aj[edId]; E.ajustes = aj; aposEditar(E); }

/* ---------- ciclo de estudos ----------
   Uma lista de matérias com o tempo de cada uma. Estuda na ordem; ao terminar a última, começa uma volta nova.
   O tempo vem das sessões registradas depois do início da volta (cronômetro ou manual). */
function gerarCiclo(E, horas) {
  const ms = edital(E).materias;
  const pesos = ms.map(m => Math.max(1, peso(E, m)));
  const total = pesos.reduce((a, b) => a + b, 0);
  const minutos = Math.max(60, Math.round((+horas || E.perfil.metaHoras || 15) * 60));
  E.ciclo = {
    itens: ms.map((m, i) => ({ id: uid() + i, materiaId: m.id, minutos: Math.max(30, Math.round(minutos * pesos[i] / total / 15) * 15) }))
      .sort((a, b) => b.minutos - a.minutos),
    inicio: Date.now(), voltas: 0, feitos: [],
  };
}
function andamentoCiclo(E) {
  const c = E.ciclo;
  const porMateria = {};
  for (const s of E.sessoes) if (s.criado >= c.inicio && s.materiaId) porMateria[s.materiaId] = (porMateria[s.materiaId] || 0) + s.minutos;
  const itens = c.itens.map(it => {
    let feito = Math.min(it.minutos, porMateria[it.materiaId] || 0);
    porMateria[it.materiaId] = (porMateria[it.materiaId] || 0) - feito;   // o que sobra vai para o próximo item da mesma matéria
    if (c.feitos.includes(it.id)) feito = it.minutos;
    return { ...it, feito, completo: feito >= it.minutos };
  });
  const atual = itens.find(x => !x.completo) || null;
  const total = itens.reduce((a, x) => a + x.minutos, 0), feito = itens.reduce((a, x) => a + x.feito, 0);
  return { itens, atual, total, feito, completo: itens.length > 0 && !atual };
}
/* O que estudar hoje: revisões vencidas + a parte do ciclo que cabe na meta diária. */
function planoDoDia(E) {
  const lista = [];
  for (const r of revisoesPendentes(E).slice(0, 6)) {
    lista.push({ icone: '🔁', titulo: r.topico.nome, detalhe: 'Revisão · ' + r.materia.nome, link: '#revisoes', botao: 'Revisar' });
  }
  if (E.ciclo.itens.length) {
    const h = hoje();
    const meta = Math.round((+E.perfil.metaHoras || 15) * 60 / 7);
    let resta = Math.max(0, meta - sessoesEntre(E, h, h).reduce((a, s) => a + s.minutos, 0));
    for (const it of andamentoCiclo(E).itens) {
      if (resta <= 0) break;
      if (it.completo) continue;
      const m = materia(E, it.materiaId); if (!m) continue;
      const fatia = Math.min(resta, it.minutos - it.feito);
      resta -= fatia;
      lista.push({ icone: '📚', titulo: m.nome, detalhe: 'Ciclo · ' + fmtDur(fatia) + ' hoje (faltam ' + fmtDur(it.minutos - it.feito) + ' nesta volta)', link: '#materias?m=' + m.id, botao: 'Estudar' });
    }
  } else {
    for (const s of sugestoes(E, 2)) lista.push({ icone: '📚', titulo: s.topico.nome, detalhe: s.materia.nome + ' · monte um ciclo para um plano diário', link: '#estudar?t=' + s.topico.id, botao: 'Estudar' });
  }
  return lista;
}
function fmtDur(min) { min = Math.round(min); const h = Math.floor(min / 60), m = min % 60; return h ? h + 'h' + (m ? String(m).padStart(2, '0') : '') : m + 'min'; }

function novaVolta(E) { E.ciclo = { ...E.ciclo, inicio: Date.now(), voltas: E.ciclo.voltas + 1, feitos: [] }; }

function cronoMs(E) { const c = E.cronometro; return c ? c.acumulado + (c.rodando ? Date.now() - c.inicio : 0) : 0; }

/* ---------- colar um edital novo ---------- */
function lerEditalColado(nome, banca, texto) {
  const mats = separarMaterias(texto);
  const lista = mats.length ? mats : [{ nome: 'Conteúdo', texto }];
  const usados = new Set();
  return {
    id: 'u-' + uid(), nome: nome.trim() || 'Meu edital', curto: (nome.trim() || 'Edital').split(/\s+|\s*—\s*/)[0].slice(0, 20),
    banca: banca.trim(), aviso: 'Edital colado por você.', blocos: {},
    materias: lista.slice(0, 60).map((m, i) => {
      let id = semAcento(m.nome.toLowerCase()).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'materia';
      while (usados.has(id)) id += '-' + i;
      usados.add(id);
      return { id, nome: m.nome.slice(0, 120), bloco: 1, peso: 1, topicos: separarTopicos(m.texto).slice(0, 300).map(x => x.slice(0, 300)) };
    }).filter(m => m.topicos.length),
  };
}

// Matérias da base comum de assuntos, para montar qualquer concurso.
const MATERIAS_BANCO = { port: 'Língua Portuguesa', rl: 'Raciocínio Lógico', mat: 'Matemática', info: 'Informática', const: 'Direito Constitucional',
  adm: 'Direito Administrativo', penal: 'Direito Penal', pp: 'Direito Processual Penal', lesp: 'Legislação Penal Especial' };
function montarConcurso(nome, banca, chaves, texto) {
  const ed = texto && texto.trim() ? lerEditalColado(nome, banca, texto) : lerEditalColado(nome, banca, '');
  const usados = new Set(chaves);
  const doBanco = chaves.filter(k => MATERIAS_BANCO[k]).map(k => ({ id: k, nome: MATERIAS_BANCO[k], bloco: 1, peso: 10, banco: k, topicos: [] }));
  const colados = texto && texto.trim() ? ed.materias.map(m => { let id = m.id; while (usados.has(id)) id += '-2'; usados.add(id); return { ...m, id, peso: 5 }; }) : [];
  ed.materias = [...doBanco, ...colados];
  ed.aviso = 'Concurso montado por você.' + (doBanco.length ? ' Assuntos das matérias comuns: base de assuntos com nº de questões.' : '');
  return ed;
}

/* ---------- importar marcações de outra lista (ex.: aba TOPICOS da planilha) ---------- */
function lerListaColada(texto) {
  const linhas = texto.split(/\r?\n/).map(l => l.split('\t').map(c => c.trim())).filter(l => l.some(Boolean));
  const ehStatus = c => /^(estudado|iniciado|visto|feito|ok|sim|x|✔|✓)$/i.test(c);
  const comStatus = linhas.filter(l => l.some(ehStatus));
  const usar = comStatus.length ? comStatus : linhas;
  return usar.map(l => {
    const cel = l.filter(c => c && !ehStatus(c) && !/^\d+([.,]\d+)?%?$/.test(c));
    if (!cel.length) return null;
    // [matéria curta, tópico, ...] ou só [tópico]
    const temMateria = cel.length > 1 && cel[0].length <= 12;
    const nome = temMateria ? cel[1] : cel.reduce((a, b) => (b.length > a.length ? b : a));
    const pai = cel.find(c => c.includes(' · ') && c !== nome);
    return { nome, materia: temMateria ? cel[0] : '', pai: pai ? pai.split(' · ').pop() : '' };
  }).filter(x => x && x.nome && !/^(tópico|topico|matéria|materia)$/i.test(x.nome));
}
