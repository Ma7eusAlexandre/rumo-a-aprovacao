// Gera js/editais.js: assuntos da planilha Controle de Estudos PF (banco-assuntos.json) + texto oficial
// das matérias próprias de cada carreira (textos-editais.json, aba EDITAIS da planilha MAPA DE ESTUDOS PRF-PF).
// Uso: node ferramentas/gerar-editais.js
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const textos = require('./textos-editais.json');

// Base comum de assuntos (área policial): planilha "Controle de Estudos PF" do usuário, uma aba por matéria,
// só os assuntos da ponta, com nº de questões e prioridade. Gerada em ferramentas/banco-assuntos.json.
const BANCO = require('./banco-assuntos.json');
const PAIS = require('./banco-topicos-pai.json');   // tópicos que têm subtópicos: { nº: [nome, % da matéria, questões, prioridade] }

// [linha da aba EDITAIS ou null, id, nome, bloco, peso, banco]
// Matérias com 'banco' usam a lista de assuntos da planilha; as outras, o texto oficial do edital.
const PRF = [
  [null, 'port', 'Língua Portuguesa', 1, 18, 'port'],
  [null, 'rl', 'Raciocínio Lógico', 1, 3, 'rl'],
  [null, 'mat', 'Matemática', 1, 3, 'mat'],
  [null, 'info', 'Informática', 1, 7, 'info'],
  ['14', 'fis', 'Física', 1, 5],
  ['12', 'etica', 'Ética e Cidadania', 1, 6],
  ['15', 'geo', 'Geopolítica', 1, 5],
  ['7', 'lest', 'Língua Estrangeira (Inglês ou Espanhol)', 1, 8],
  ['5', 'transito', 'Legislação de Trânsito', 2, 30],
  [null, 'const', 'Direito Constitucional', 3, 7, 'const'],
  [null, 'adm', 'Direito Administrativo', 3, 7, 'adm'],
  [null, 'penal', 'Direito Penal', 3, 5, 'penal'],
  [null, 'pp', 'Direito Processual Penal', 3, 5, 'pp'],
  [null, 'lesp', 'Legislação Penal Especial', 3, 6, 'lesp'],
  ['18', 'dh', 'Direitos Humanos', 3, 5],
];
// PF: o edital só fixa 60 itens para o Bloco I inteiro; a divisão por matéria é estimativa.
const PF = [
  [null, 'port', 'Língua Portuguesa', 1, 8, 'port'],
  [null, 'rl', 'Raciocínio Lógico', 1, 5, 'rl'],
  [null, 'mat', 'Matemática', 1, 3, 'mat'],
  ['28', 'estat', 'Estatística', 1, 8],
  [null, 'const', 'Direito Constitucional', 1, 7, 'const'],
  [null, 'adm', 'Direito Administrativo', 1, 8, 'adm'],
  [null, 'penal', 'Direito Penal', 1, 4, 'penal'],
  [null, 'pp', 'Direito Processual Penal', 1, 4, 'pp'],
  [null, 'lesp', 'Legislação Penal Especial', 1, 7, 'lesp'],
  ['26', 'dh', 'Direitos Humanos', 1, 6],
  [null, 'info', 'Informática', 2, 36, 'info'],
  ['31', 'contab', 'Contabilidade Geral', 3, 24],
];
// PC: cada estado tem o seu edital; esta é a base comum das carreiras de Polícia Civil (agente, escrivão, investigador).
const PC = [
  [null, 'port', 'Língua Portuguesa', 1, 12, 'port'],
  [null, 'rl', 'Raciocínio Lógico', 1, 6, 'rl'],
  [null, 'mat', 'Matemática', 1, 4, 'mat'],
  [null, 'info', 'Informática', 1, 8, 'info'],
  [null, 'const', 'Direito Constitucional', 2, 10, 'const'],
  [null, 'adm', 'Direito Administrativo', 2, 10, 'adm'],
  [null, 'penal', 'Direito Penal', 2, 12, 'penal'],
  [null, 'pp', 'Direito Processual Penal', 2, 12, 'pp'],
  [null, 'lesp', 'Legislação Penal Especial', 2, 10, 'lesp'],
  ['26', 'dh', 'Direitos Humanos', 2, 6],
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
  return lista.map(([linha, id, nome, bloco, peso, banco]) => {
    const m = { id, nome, bloco, peso };
    if (banco) m.banco = banco;
    else if (extra && extra[id]) m.topicos = extra[id];
    else m.texto = textos[linha].texto.trim();
    return m;
  });
}

const EDITAIS_BASE = {
  prf: {
    id: 'prf', nome: 'PRF — Policial Rodoviário Federal', curto: 'PRF', banca: 'Cebraspe',
    aviso: 'Assuntos das matérias em comum: sua planilha de controle (com nº de questões). Trânsito, Física, Ética, Geopolítica, Língua Estrangeira e Direitos Humanos: edital de 2021.',
    blocos: { 1: 'Bloco I — Conhecimentos gerais', 2: 'Bloco II — Legislação de trânsito', 3: 'Bloco III — Direito' },
    materias: materias(PRF, { transito: TRANSITO_PRF }),
  },
  pf: {
    id: 'pf', nome: 'PF — Polícia Federal (Agente)', curto: 'PF', banca: 'Cebraspe',
    aviso: 'Assuntos das matérias em comum: sua planilha de controle (com nº de questões). Estatística, Direitos Humanos e Contabilidade: edital de 2025.',
    blocos: { 1: 'Bloco I — Conhecimentos básicos', 2: 'Bloco II — Informática', 3: 'Bloco III — Contabilidade' },
    materias: materias(PF),
  },
  pc: {
    id: 'pc', nome: 'PC — Polícia Civil', curto: 'PC', banca: '',
    aviso: 'Base comum das Polícias Civis. Cada estado tem o seu edital: use “Editar matérias e tópicos” para incluir o que faltar (ex.: Criminologia, Medicina Legal).',
    blocos: { 1: 'Conhecimentos básicos', 2: 'Conhecimentos específicos' },
    materias: materias(PC),
  },
};
const saida = `'use strict';
/*
 * GERADO por ferramentas/gerar-editais.js — não edite à mão.
 * Editais prontos do catálogo. O texto de cada matéria é o conteúdo programático oficial;
 * os tópicos saem dele (separarTopicos, em comparar.js) quando o app abre.
 * Na versão com vários usuários isto vira uma tabela no banco, cadastrada pelo admin.
 */
const EDITAIS_BASE = ${JSON.stringify(EDITAIS_BASE)};
// Base comum de assuntos: [nº, assunto, tópico de onde vem, questões, prioridade A/M/B, % da matéria]
const BANCO_ASSUNTOS = ${JSON.stringify(BANCO)};
const BANCO_TOPICOS_PAI = ${JSON.stringify(PAIS)};
`;
fs.writeFileSync(path.join(raiz, 'js', 'editais.js'), saida);
console.log('js/editais.js gerado');
