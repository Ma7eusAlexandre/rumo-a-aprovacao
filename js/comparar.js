'use strict';
/*
 * Ler o conteúdo programático de um edital (texto colado do PDF) e
 * achar assuntos iguais entre editais diferentes.
 */

/* ---------- leitura do texto do edital ---------- */
const MAIUSC = 'A-ZÁÉÍÓÚÂÊÔÃÕÇÀÜ';

// "LÍNGUA PORTUGUESA: 1 ... NOÇÕES DE INFORMÁTICA: 1 ..." → [{ nome, texto }]
function separarMaterias(texto) {
  const re = new RegExp('(^|[\\s.;])([' + MAIUSC + '][' + MAIUSC + ' ,()\\-–/]{3,}?)\\s*:\\s*(?=\\d)', 'g');
  const achados = [];
  let m;
  while ((m = re.exec(texto))) achados.push({ nome: m[2].trim(), ini: m.index + m[1].length, fimCab: re.lastIndex });
  return achados.map((a, i) => ({
    nome: capitalizar(a.nome),
    texto: texto.slice(a.fimCab, i + 1 < achados.length ? achados[i + 1].ini : texto.length).trim(),
  })).filter(x => x.texto);
}

function capitalizar(s) {
  const minusc = ['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'a', 'o', 'para', 'com'];
  return s.toLowerCase().replace(/\s+/g, ' ').split(' ')
    .map((p, i) => (i && minusc.includes(p) ? p : p.charAt(0).toUpperCase() + p.slice(1))).join(' ');
}

// "1 Ato. 1.1 Conceito. 2 ..." → lista de nomes de tópicos (só as "folhas"; subitens curtos levam o nome do item pai)
function separarTopicos(texto) {
  const re = new RegExp('(?:^|\\s)(\\d{1,2}(?:\\.\\d{1,2}){0,3})\\.?\\s+(?=[' + MAIUSC + '"“(])', 'g');
  const marcas = [];
  let m;
  while ((m = re.exec(texto))) marcas.push({ num: m[1], ini: m.index, fim: re.lastIndex });
  const itens = marcas.map((mk, i) => {
    let t = texto.slice(mk.fim, i + 1 < marcas.length ? marcas[i + 1].ini : texto.length).trim();
    t = t.replace(new RegExp('\\s+[' + MAIUSC + '][' + MAIUSC + ' ]{4,}:\\s*$'), '');   // cabeçalho grudado no fim
    return { num: mk.num, texto: t.replace(/[.;\s]+$/, '').replace(/\s+/g, ' ') };
  }).filter(x => x.texto);
  if (!itens.length) {
    const t = texto.trim().replace(/[.;\s]+$/, '');
    return t ? [t] : [];
  }
  const nomes = [];
  itens.forEach((it, i) => {
    const temFilho = itens.slice(i + 1).some(o => o.num.startsWith(it.num + '.'));
    if (temFilho) return;
    let nome = it.texto;
    if (it.num.includes('.')) {
      const paiNum = it.num.slice(0, it.num.lastIndexOf('.'));
      const pai = itens.slice(0, i).reverse().find(o => o.num === paiNum);
      if (pai && (nome.length < 45 || pai.texto.length <= 40)) nome = pai.texto + ' — ' + nome;
    }
    if (nome.length > 220) nome = nome.slice(0, 217).replace(/\s+\S*$/, '') + '…';
    if (!nomes.includes(nome)) nomes.push(nome);
  });
  return nomes;
}

/* ---------- comparação de assuntos ---------- */
const PALAVRAS_VAZIAS = new Set(('a o as os de da do das dos e em no na nos nas um uma por para com sem sobre ao aos à às ' +
  'que se suas seus sua seu lei leis nº n decreto alteracoes alteracao suas e/ou outros outras demais ' +
  'nocoes nocao conceito conceitos aspectos gerais geral basicos basicas principais emprego dominio ' +
  'aplicacao aplicaveis pertinente disposicoes legislacao especial art arts artigo').split(' '));

function semAcento(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }

// Números de lei citados: "Lei nº 8.112/1990" → "8112"
function leisCitadas(s) {
  const r = new Set();
  for (const m of s.matchAll(/\b(\d{1,2}\.\d{3}|\d{3,5})\s*\/\s*\d{2,4}\b/g)) r.add(m[1].replace('.', ''));
  for (const m of s.matchAll(/\b(\d{1,2}\.\d{3})\b/g)) r.add(m[1].replace('.', ''));
  return r;
}

function palavras(s) {
  return new Set(semAcento(s.toLowerCase())
    .replace(/\d+[./]?\d*/g, ' ')
    .split(/[^a-z]+/)
    .filter(p => p.length > 2 && !PALAVRAS_VAZIAS.has(p))
    .map(p => p.replace(/(oes|aes|ais|eis|ns|s)$/, '')));    // plural simples
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let i = 0;
  for (const x of a) if (b.has(x)) i++;
  return i / (a.size + b.size - i);
}

// 0..1: quanto dois nomes de tópico parecem o mesmo assunto
function semelhanca(n1, n2) {
  const l1 = leisCitadas(n1), l2 = leisCitadas(n2);
  if (l1.size && l2.size) {
    const j = jaccard(l1, l2);
    if (j > 0) return Math.max(0.75, j);       // mesma lei citada
    return 0;                                   // leis diferentes: não é o mesmo
  }
  return jaccard(palavras(n1), palavras(n2));
}

const LIMITE_IGUAL = 0.999, LIMITE_PARECIDO = 0.55;

/*
 * Recebe [{ id, nome, editalId }] e devolve pares de tópicos de editais diferentes que parecem o mesmo assunto.
 * Cada tópico fica com, no máximo, um par em cada outro edital (o mais parecido).
 */
function acharPares(topicos) {
  const prep = topicos.map(t => ({ ...t, leis: leisCitadas(t.nome), pal: palavras(t.nome) }));
  const candidatos = [];
  for (let i = 0; i < prep.length; i++) {
    for (let j = i + 1; j < prep.length; j++) {
      const a = prep[i], b = prep[j];
      if (a.editalId === b.editalId) continue;
      let s;
      if (a.leis.size && b.leis.size) { const jl = jaccard(a.leis, b.leis); s = jl > 0 ? Math.max(0.75, jl) : 0; }
      else s = jaccard(a.pal, b.pal);
      if (s >= LIMITE_PARECIDO) candidatos.push({ a: a.id, b: b.id, ea: a.editalId, eb: b.editalId, nota: s });
    }
  }
  candidatos.sort((x, y) => y.nota - x.nota);
  const usado = new Set();
  const pares = [];
  for (const c of candidatos) {
    const ka = c.a + '>' + c.eb, kb = c.b + '>' + c.ea;
    if (usado.has(ka) || usado.has(kb)) continue;
    usado.add(ka); usado.add(kb);
    pares.push({ a: c.a, b: c.b, nota: c.nota, igual: c.nota >= LIMITE_IGUAL });
  }
  return pares;
}

/*
 * Para importar marcações de outra lista (ex.: a planilha): dado um nome de tópico,
 * devolve os candidatos mais parecidos. "contido" ajuda quando o nome da planilha é
 * mais detalhado ou mais curto que o do edital (ex.: "Crase" × "Emprego do sinal indicativo de crase").
 */
const DICAS_MATERIA = {
  port: ['port'], adm: ['adm'], const: ['const'], penal: ['penal', 'penalpp'], pp: ['pp', 'penalpp'],
  leg: ['lesp'], lesp: ['lesp'], inf: ['info'], info: ['info'], rlm: ['rlm', 'rl', 'estat'], rl: ['rl', 'rlm'],
  mat: ['rlm', 'rl', 'estat'], trans: ['transito'], transito: ['transito'], dh: ['dh'], fis: ['fis'],
  etica: ['etica'], geo: ['geo'], estat: ['estat'], contab: ['contab'],
};
// Assunto detalhado (como nas plataformas de questões) → palavras do jeito que o edital escreve.
const EQUIVALENCIAS = [
  [/pronome|substantiv|adjetiv|adverbi|artigo|numeral|preposi|conjun|interjei|verbo|verbais|locucao/, 'classes palavras'],
  [/subordinad/, 'relacoes subordinacao oracoes'], [/coordenad/, 'relacoes coordenacao oracoes'],
  [/sujeito|predicado|termos|vocativo|aposto|adjunto|objeto|complemento|periodo|oracao/, 'relacoes termos oracao'],
  [/sinonim|antonim|denota|conota|signific|polissem|homonim|paronim|vocabulo/, 'significacao palavras'],
  [/acentua|hifen|ortograf|fonetic|silab|maiuscul|porque/, 'ortografia oficial'],
  [/pontua|virgula/, 'sinais pontuacao'], [/redacao oficial|oficio|correspondencia/, 'correspondencia oficial'],
  [/navegador|browser|busca|correio|e-mail|email|outlook/, 'navegacao correio eletronico busca'],
  [/excel|word|writer|calc|powerpoint|impress|planilha|office/, 'edicao textos planilhas apresentacoes'],
  [/windows|linux|sistema operacional/, 'sistema operacional'],
  [/rede|topolog|protocolo|tcp|intranet/, 'redes computadores'],
  [/virus|malware|seguranca|backup|firewall|ataque|golpe/, 'protecao seguranca virus'],
  [/nuvem|cloud/, 'computacao nuvem'],
  [/porcent|juros/, 'porcentagem'], [/razao|razoes|propor/, 'razoes proporcoes'],
  [/equaca|equacoes|inequa/, 'equacoes'], [/conjunto|uniao|interseccao/, 'conjuntos operacoes'],
  [/tabela verdade|proposic|conectiv|negac|equivalen|argument/, 'logica proposicional'],
  [/contagem|combinat|permuta|arranjo/, 'principios contagem'], [/probabil/, 'probabilidade'],
];
function expandir(nome) {
  const n = semAcento(String(nome).toLowerCase());
  return nome + ' ' + EQUIVALENCIAS.filter(([re]) => re.test(n)).map(([, p]) => p).join(' ');
}

function contidoSets(A, B) {
  if (!A.size || !B.size) return 0;
  let i = 0;
  for (const x of A) if (B.has(x)) i++;
  return i / Math.min(A.size, B.size);
}
function sugerirTopicos(nome, candidatos, dicaMateria, extra) {
  const dica = DICAS_MATERIA[semAcento(String(dicaMateria || '')).toLowerCase().trim()] || null;
  const pN = palavras(nome), lN = leisCitadas(nome), pExp = palavras(expandir(nome)), pExtra = extra ? palavras(extra + ' ' + nome) : null;
  return candidatos.map(c => {
    if (!c._pal) { c._pal = palavras(c.nome); c._leis = leisCitadas(c.nome); }   // calcula uma vez por candidato
    let sem;
    if (lN.size && c._leis.size) { const j = jaccard(lN, c._leis); sem = j > 0 ? Math.max(0.75, j) : 0; }
    else sem = jaccard(pN, c._pal);
    let s = Math.max(sem, contidoSets(pN, c._pal) * 0.9, contidoSets(pExp, c._pal) * 0.7);
    if (pExtra) s = Math.max(s, contidoSets(pExtra, c._pal) * 0.8);
    if (dica) s = dica.includes(c.materiaCurta) ? s : s * 0.6;
    return { id: c.id, nota: s };
  }).filter(x => x.nota > 0.3).sort((a, b) => b.nota - a.nota).slice(0, 4);
}

if (typeof module !== 'undefined') module.exports = { separarMaterias, separarTopicos, semelhanca, acharPares, palavras, leisCitadas, sugerirTopicos };
