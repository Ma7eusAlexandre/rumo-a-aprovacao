// Gera js/editais.js a partir do texto oficial dos editais (ferramentas/textos-editais.json,
// copiado da aba EDITAIS da planilha MAPA DE ESTUDOS PRF-PF).
// Uso: node ferramentas/gerar-editais.js
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const textos = require('./textos-editais.json');

// linha da planilha → matéria do app
const PRF = [
  ['5', 'transito', 'Legislação de Trânsito', 2, 30],
  ['6', 'port', 'Língua Portuguesa', 1, 18],
  ['11', 'rlm', 'Raciocínio Lógico-Matemático', 1, 6],
  ['8', 'info', 'Informática', 1, 7],
  ['14', 'fis', 'Física', 1, 5],
  ['12', 'etica', 'Ética e Cidadania', 1, 6],
  ['15', 'geo', 'Geopolítica', 1, 5],
  ['7', 'lest', 'Língua Estrangeira (Inglês ou Espanhol)', 1, 8],
  ['10', 'const', 'Direito Constitucional', 3, 7],
  ['9', 'adm', 'Direito Administrativo', 3, 7],
  ['16', 'penal', 'Direito Penal', 3, 5],
  ['17', 'pp', 'Direito Processual Penal', 3, 5],
  ['13', 'lesp', 'Legislação Especial', 3, 6],
  ['18', 'dh', 'Direitos Humanos', 3, 5],
];
// PF: o edital só fixa 60 itens para o Bloco I inteiro; a divisão por matéria é estimativa.
const PF = [
  ['22', 'port', 'Língua Portuguesa', 1, 8],
  ['23', 'adm', 'Noções de Direito Administrativo', 1, 8],
  ['24', 'const', 'Noções de Direito Constitucional', 1, 7],
  ['25', 'penalpp', 'Noções de Direito Penal e Processual Penal', 1, 8],
  ['26', 'dh', 'Direitos Humanos', 1, 7],
  ['27', 'lesp', 'Legislação Especial', 1, 7],
  ['28', 'estat', 'Estatística', 1, 8],
  ['29', 'rl', 'Raciocínio Lógico', 1, 7],
  ['30', 'info', 'Informática', 2, 36],
  ['31', 'contab', 'Contabilidade Geral', 3, 24],
];

// O edital da PRF lista o CTB inteiro como um item só; quebramos em partes para dar para estudar.
const TRANSITO_PRF = [
  'CTB: disposições preliminares e Sistema Nacional de Trânsito', 'CTB: normas gerais de circulação e conduta',
  'CTB: pedestres e condutores de veículos não motorizados', 'CTB: sinalização de trânsito',
  'CTB: engenharia, operação, fiscalização e policiamento', 'CTB: veículos (classificação, segurança e identificação)',
  'CTB: registro e licenciamento de veículos', 'CTB: condução de escolares e motofrete', 'CTB: habilitação (CNH, categorias, PPD)',
  'CTB: infrações (arts. 161 a 255)', 'CTB: penalidades', 'CTB: medidas administrativas', 'CTB: processo administrativo e recursos',
  'CTB: crimes de trânsito (arts. 291 a 312)', 'CTB: Anexo I (conceitos e definições)', 'CTB: alterações da Lei nº 14.071/2020',
  'Lei nº 5.970/1973', 'Resoluções do CONTRAN (lista do edital)',
];

function materias(lista, extra) {
  return lista.map(([linha, id, nome, bloco, peso]) => {
    const m = { id, nome, bloco, peso };
    if (extra && extra[id]) m.topicos = extra[id];
    else m.texto = textos[linha].texto.trim();
    return m;
  });
}

const EDITAIS_BASE = {
  prf: {
    id: 'prf', nome: 'PRF — Policial Rodoviário Federal (2021)', curto: 'PRF', banca: 'Cebraspe',
    aviso: 'Texto oficial do Edital nº 1/2021 (Cebraspe). Itens por matéria: contagem da prova de 2021. O CTB foi dividido em partes para facilitar o estudo.',
    blocos: { 1: 'Bloco I — Conhecimentos gerais', 2: 'Bloco II — Legislação de trânsito', 3: 'Bloco III — Direito' },
    materias: materias(PRF, { transito: TRANSITO_PRF }),
  },
  pf: {
    id: 'pf', nome: 'PF — Agente de Polícia Federal (2025)', curto: 'PF', banca: 'Cebraspe',
    aviso: 'Texto oficial do Edital nº 1/2025 (Cebraspe), cargo de Agente. O Bloco I tem 60 itens no total: a divisão por matéria é estimativa.',
    blocos: { 1: 'Bloco I — Conhecimentos básicos', 2: 'Bloco II — Informática', 3: 'Bloco III — Contabilidade' },
    materias: materias(PF),
  },
};

const saida = `'use strict';
/*
 * GERADO por ferramentas/gerar-editais.js — não edite à mão.
 * Editais prontos do catálogo. O texto de cada matéria é o conteúdo programático oficial;
 * os tópicos saem dele (separarTopicos, em comparar.js) quando o app abre.
 * Na versão com vários usuários isto vira uma tabela no banco, cadastrada pelo admin.
 */
const EDITAIS_BASE = ${JSON.stringify(EDITAIS_BASE, null, 1)};
`;
fs.writeFileSync(path.join(raiz, 'js', 'editais.js'), saida);
console.log('js/editais.js gerado');
