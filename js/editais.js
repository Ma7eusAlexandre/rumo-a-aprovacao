'use strict';
/*
 * Catálogo de editais. Na versão com vários usuários isto vira uma tabela no banco,
 * cadastrada pelo admin; cada usuário só guarda o próprio progresso.
 *
 * IMPORTANTE: o id de cada tópico é "materia.numero" (pela ordem da lista).
 * Para não bagunçar o progresso salvo, só ACRESCENTE tópicos no FIM da lista.
 *
 * PRF: baseado no edital de 2021 (Cebraspe). O número de itens por matéria é
 * uma ESTIMATIVA — ajuste o peso no app quando sair o edital novo.
 */
const EDITAIS = {
  prf: {
    id: 'prf',
    nome: 'PRF — Policial Rodoviário Federal',
    banca: 'Cebraspe',
    aviso: 'Conteúdo baseado no edital PRF 2021 (Cebraspe). Pesos são estimativas: confira quando sair o edital novo.',
    blocos: { 1: 'Bloco I — Conhecimentos gerais', 2: 'Bloco II — Legislação de trânsito', 3: 'Bloco III — Direito' },
    materias: [
      { id: 'port', nome: 'Língua Portuguesa', bloco: 1, peso: 12, topicos: [
        'Compreensão e interpretação de textos', 'Tipologia e gêneros textuais', 'Ortografia oficial',
        'Classes de palavras', 'Mecanismos de coesão e coerência', 'Tempos e modos verbais',
        'Estrutura da oração e do período (sintaxe)', 'Pontuação', 'Concordância nominal e verbal',
        'Regência nominal e verbal', 'Crase', 'Colocação pronominal', 'Reescrita de frases e parágrafos',
        'Significação das palavras', 'Redação oficial (Manual da Presidência)'] },
      { id: 'rlm', nome: 'Raciocínio Lógico-Matemático', bloco: 1, peso: 6, topicos: [
        'Proposições e conectivos', 'Equivalências e negações', 'Argumentação lógica', 'Diagramas lógicos e conjuntos',
        'Princípios de contagem (análise combinatória)', 'Probabilidade', 'Razões, proporções e porcentagem',
        'Regra de três', 'Sequências e progressões', 'Geometria básica', 'Problemas aritméticos'] },
      { id: 'info', nome: 'Informática', bloco: 1, peso: 6, topicos: [
        'Internet, intranet e navegadores', 'Correio eletrônico', 'Windows e Linux', 'Editores de texto, planilhas e apresentações',
        'Redes de computadores', 'Segurança da informação (malware, firewall, backup)', 'Computação em nuvem',
        'Organização de arquivos e pastas', 'Big Data, mineração de dados e aprendizado de máquina', 'Noções de Python e R'] },
      { id: 'fis', nome: 'Física', bloco: 1, peso: 6, topicos: [
        'Vetores', 'Cinemática escalar (MRU e MRUV)', 'Lançamentos e cinemática vetorial', 'Movimento circular',
        'Leis de Newton', 'Atrito e plano inclinado', 'Trabalho, energia e potência',
        'Impulso, quantidade de movimento e colisões', 'Ondas e efeito Doppler (radar)'] },
      { id: 'etica', nome: 'Ética e Cidadania', bloco: 1, peso: 6, topicos: [
        'Ética e moral', 'Ética, princípios e valores', 'Ética e democracia: exercício da cidadania',
        'Ética e função pública', 'Código de Ética do Servidor (Decreto 1.171/94)', 'Improbidade administrativa (noções)'] },
      { id: 'geo', nome: 'Geopolítica', bloco: 1, peso: 6, topicos: [
        'Estado, nação e território brasileiro', 'Divisão regional e organização federativa', 'Formação territorial e fronteiras',
        'Rede urbana e regiões metropolitanas', 'Transportes, rodovias e logística no Brasil', 'Geopolítica mundial e blocos econômicos',
        'Questões ambientais', 'População e migrações', 'Integração sul-americana e crimes transfronteiriços'] },
      { id: 'lest', nome: 'Língua Estrangeira (Inglês/Espanhol)', bloco: 1, peso: 8, topicos: [
        'Compreensão de textos', 'Vocabulário', 'Aspectos gramaticais'] },
      { id: 'transito', nome: 'Legislação de Trânsito', bloco: 2, peso: 30, topicos: [
        'CTB: disposições preliminares e Sistema Nacional de Trânsito', 'Normas gerais de circulação e conduta',
        'Pedestres e condutores de veículos não motorizados', 'Sinalização de trânsito',
        'Engenharia, operação, fiscalização e policiamento', 'Veículos: classificação, segurança e identificação',
        'Registro e licenciamento de veículos', 'Condução de escolares e motofrete', 'Habilitação (CNH, categorias, PPD)',
        'Infrações (arts. 161 a 255)', 'Penalidades', 'Medidas administrativas', 'Processo administrativo e recursos',
        'Crimes de trânsito (arts. 291 a 312)', 'Anexo I: conceitos e definições', 'Resoluções do CONTRAN',
        'Lei do Motorista Profissional (Lei 13.103/2015)'] },
      { id: 'const', nome: 'Direito Constitucional', bloco: 3, peso: 8, topicos: [
        'Princípios fundamentais', 'Direitos e deveres individuais e coletivos (art. 5º)', 'Remédios constitucionais',
        'Direitos sociais e nacionalidade', 'Direitos políticos', 'Organização do Estado',
        'Administração Pública (arts. 37 a 41)', 'Poderes Executivo, Legislativo e Judiciário (noções)',
        'Defesa do Estado e segurança pública (art. 144)'] },
      { id: 'adm', nome: 'Direito Administrativo', bloco: 3, peso: 8, topicos: [
        'Princípios da Administração Pública', 'Organização administrativa', 'Atos administrativos', 'Poderes administrativos',
        'Agentes públicos e Lei 8.112/90', 'Licitações e contratos (Lei 14.133/2021)', 'Controle da Administração',
        'Responsabilidade civil do Estado', 'Improbidade administrativa (Lei 8.429/92)', 'Processo administrativo (Lei 9.784/99)',
        'Serviços públicos'] },
      { id: 'penal', nome: 'Direito Penal', bloco: 3, peso: 6, topicos: [
        'Princípios e aplicação da lei penal', 'Teoria do crime: fato típico', 'Ilicitude e excludentes', 'Culpabilidade e imputabilidade',
        'Iter criminis, tentativa e consumação', 'Concurso de pessoas', 'Penas e sua aplicação', 'Extinção da punibilidade',
        'Crimes contra a pessoa', 'Crimes contra o patrimônio', 'Crimes contra a fé pública', 'Crimes contra a Administração Pública'] },
      { id: 'pp', nome: 'Direito Processual Penal', bloco: 3, peso: 6, topicos: [
        'Princípios e aplicação da lei processual', 'Inquérito policial', 'Ação penal', 'Provas', 'Prisão em flagrante',
        'Prisão preventiva e temporária', 'Medidas cautelares diversas da prisão', 'Liberdade provisória e fiança',
        'Pacote Anticrime: juiz das garantias e ANPP'] },
      { id: 'lesp', nome: 'Legislação Especial', bloco: 3, peso: 6, topicos: [
        'Lei de Drogas (11.343/06)', 'Estatuto do Desarmamento (10.826/03)', 'Crimes hediondos (8.072/90)',
        'Abuso de autoridade (13.869/19)', 'Tortura (9.455/97)', 'Organizações criminosas (12.850/13)',
        'Juizados Especiais Criminais (9.099/95)', 'Maria da Penha (11.340/06)', 'ECA: aspectos penais',
        'Estatuto da Pessoa Idosa: aspectos penais', 'Crimes ambientais (9.605/98)', 'Crimes de racismo (7.716/89)'] },
      { id: 'dh', nome: 'Direitos Humanos', bloco: 3, peso: 6, topicos: [
        'Teoria geral dos direitos humanos', 'Declaração Universal dos Direitos Humanos (1948)',
        'Convenção Americana (Pacto de San José)', 'Pactos internacionais (PIDCP e PIDESC)',
        'Sistemas global e interamericano de proteção', 'Direitos humanos na CF/88 e incorporação de tratados',
        'Uso da força e de armas de fogo por agentes da lei', 'Convenção contra a tortura'] },
    ],
  },
};

// Transforma as listas de nomes em objetos { id, nome } com id estável.
for (const ed of Object.values(EDITAIS)) {
  for (const m of ed.materias) {
    m.topicos = m.topicos.map((nome, i) => ({ id: m.id + '.' + (i + 1), nome }));
  }
}
