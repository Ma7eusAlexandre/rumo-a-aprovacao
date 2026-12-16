'use strict';
/*
 * GERADO por ferramentas/gerar-editais.js — não edite à mão.
 * Editais prontos do catálogo. O texto de cada matéria é o conteúdo programático oficial;
 * os tópicos saem dele (separarTopicos, em comparar.js) quando o app abre.
 * Na versão com vários usuários isto vira uma tabela no banco, cadastrada pelo admin.
 */
const EDITAIS_BASE = {
 "prf": {
  "id": "prf",
  "nome": "PRF — Policial Rodoviário Federal (2021)",
  "curto": "PRF",
  "banca": "Cebraspe",
  "aviso": "Texto oficial do Edital nº 1/2021 (Cebraspe). Itens por matéria: contagem da prova de 2021. O CTB foi dividido em partes para facilitar o estudo.",
  "blocos": {
   "1": "Bloco I — Conhecimentos gerais",
   "2": "Bloco II — Legislação de trânsito",
   "3": "Bloco III — Direito"
  },
  "materias": [
   {
    "id": "transito",
    "nome": "Legislação de Trânsito",
    "bloco": 2,
    "peso": 30,
    "topicos": [
     "CTB: disposições preliminares e Sistema Nacional de Trânsito",
     "CTB: normas gerais de circulação e conduta",
     "CTB: pedestres e condutores de veículos não motorizados",
     "CTB: sinalização de trânsito",
     "CTB: engenharia, operação, fiscalização e policiamento",
     "CTB: veículos (classificação, segurança e identificação)",
     "CTB: registro e licenciamento de veículos",
     "CTB: condução de escolares e motofrete",
     "CTB: habilitação (CNH, categorias, PPD)",
     "CTB: infrações (arts. 161 a 255)",
     "CTB: penalidades",
     "CTB: medidas administrativas",
     "CTB: processo administrativo e recursos",
     "CTB: crimes de trânsito (arts. 291 a 312)",
     "CTB: Anexo I (conceitos e definições)",
     "CTB: alterações da Lei nº 14.071/2020",
     "Lei nº 5.970/1973",
     "Resoluções do CONTRAN (lista do edital)"
    ]
   },
   {
    "id": "port",
    "nome": "Língua Portuguesa",
    "bloco": 1,
    "peso": 18,
    "texto": "1 Compreensão e interpretação de textos de gêneros variados. 2 Reconhecimento de tipos e gêneros textuais. 3 Domínio da ortografia oficial. 4 Domínio dos mecanismos de coesão textual. 4.1 Emprego de elementos de referenciação, substituição e repetição, de conectores e de outros elementos de sequenciação textual. 4.2 Emprego de tempos e modos verbais. 5 Domínio da estrutura morfossintática do período. 5.1 Emprego das classes de palavras. 5.2 Relações de coordenação entre orações e entre termos da oração. 5.3 Relações de subordinação entre orações e entre termos da oração. 5.4 Emprego dos sinais de pontuação. 5.5 Concordância verbal e nominal. 5.6 Regência verbal e nominal. 5.7 Emprego do sinal indicativo de crase. 5.8 Colocação dos pronomes átonos. 6 Reescrita de frases e parágrafos do texto. 6.1 Significação das palavras. 6.2 Substituição de palavras ou de trechos de texto. 6.3 Reorganização da estrutura de orações e de períodos do texto. 6.4 Reescrita de textos de diferentes gêneros e níveis de formalidade. 7 Correspondência oficial (conforme Manual de Redação da Presidência da República). 7.1 Aspectos gerais da redação oficial. 7.2 Finalidade dos expedientes oficiais. 7.3 Adequação da linguagem ao tipo de documento. 7.4 Adequação do formato do texto ao gênero."
   },
   {
    "id": "rlm",
    "nome": "Raciocínio Lógico-Matemático",
    "bloco": 1,
    "peso": 6,
    "texto": "1 Modelagem de situações-problema por meio de equações do 1º e 2º graus e sistemas lineares. 2 Noção de função. 2.1 Análise gráfica. 2.2 Funções afim, quadrática, exponencial e logarítmica. 2.3 Aplicações. 3 Taxas de variação de grandezas. 3.1 Razão e proporção com aplicações. 3.2 Regra de três simples e composta. 4 Porcentagem. 5 Regularidades e padrões em sequências. 5.1 Sequências numéricas. 5.2 Progressão aritmética e progressão geométrica. 6 Noções básicas de contagem, probabilidade e estatística. 7 Descrição e análise de dados. 7.1 Leitura e interpretação de tabelas e gráficos apresentados em diferentes linguagens e representações. 7.2 Cálculo de médias e análise de desvios de conjuntos de dados. 8 Noções básicas de teoria dos conjuntos. 9 Análise e interpretação de diferentes representações de figuras planas, como desenhos, mapas e plantas. 9.1 Utilização de escalas. 9.2 Visualização de figuras espaciais em diferentes posições. 9.3 Representações bidimensionais de projeções, planificações e cortes. 10 Métrica. 10.1 Áreas e volumes. 10.2 Estimativas. 10.3 Aplicações."
   },
   {
    "id": "info",
    "nome": "Informática",
    "bloco": 1,
    "peso": 7,
    "texto": "1 Conceito de internet e intranet. 2. Conceitos e modos de utilização de tecnologias, ferramentas, aplicativos e procedimentos associados a internet/intranet. 2.1 Ferramentas e aplicativos comerciais de navegação, de correio eletrônico, de grupos de discussão, de busca, de pesquisa, de redes sociais e ferramentas colaborativas. 2.2 Noções de sistema operacional (ambiente Windows). 2.3 Acesso a distância a computadores, transferência de informação e arquivos, aplicativos de áudio, vídeo e multimídia. 3 Transformação digital. 3.1 Internet das coisas (IoT). 3.2 Big data. 3.3 Inteligência artificial. 4 Conceitos de proteção e segurança. 4.1 Noções de vírus, worms, phishing e pragas virtuais. 4.2 Aplicativos para segurança (antivírus, firewall, anti-spyware, VPN, etc.). 5 Computação na nuvem (cloud computing)."
   },
   {
    "id": "fis",
    "nome": "Física",
    "bloco": 1,
    "peso": 5,
    "texto": "1 Cinemática escalar, cinemática vetorial. 2 Movimento circular. 3 Leis de Newton e suas aplicações. 4 Trabalho. 5 Potência. 6 Energia cinética, energia potencial, atrito. 7 Conservação de energia e suas transformações. 8 Quantidade de movimento e conservação da quantidade de movimento, impulso. 9 Colisões."
   },
   {
    "id": "etica",
    "nome": "Ética e Cidadania",
    "bloco": 1,
    "peso": 6,
    "texto": "1 Ética e moral. 2 Ética, princípios e valores. 3 Ética e função pública: integridade. 4. Ética no setor público. 4.1 Princípios da Administração Pública: moralidade (art. 37 da CF). 4.2. Deveres dos servidores públicos: moralidade administrativa (Lei nº 8.112/1990, art. 116, IX). 4.3 Política de governança da administração pública federal (Decreto nº 9.203/2017). 4.4. Promoção da ética e de regras de conduta para servidores. 4.4.1. Código de Ética Profissional do Servidor Público Civil do Poder Executivo Federal (Decreto nº 1.171/1994). 4.4.2 Sistema de Gestão da Ética do Poder Executivo Federal e Comissões de Ética (Decreto nº 6.029/2007). 4.4.3 Código de Conduta da Alta Administração Federal (Exposição de Motivos nº 37/2000). 5 Ética e democracia: exercício da cidadania. 5.1 Promoção da transparência ativa e do acesso à informação (Lei nº 12.527/2011 e Decreto nº 7.724/2012). 5.2. Tratamento de conflitos de interesses e nepotismo (Lei nº 12.813/2013 e Decreto nº 7.203/2010)."
   },
   {
    "id": "geo",
    "nome": "Geopolítica",
    "bloco": 1,
    "peso": 5,
    "texto": "1 O Brasil político: nação e território. 2 Organização do Estado Brasileiro. 3 A divisão inter- regional do trabalho e da produção no Brasil. 4 A estrutura urbana brasileira e as grandes metrópoles. 5 Distribuição espacial da população no Brasil e movimentos migratórios internos. 6 Integração entre indústria e estrutura urbana e setor agrícola no Brasil. 7 Rede de transporte no Brasil: modais e principais infraestruturas 8 A integração do Brasil ao processo de internacionalização da economia. 9 Geografia e gestão ambiental. 10 Macrodivisão natural do espaço brasileiro: biomas, domínios e ecossistemas."
   },
   {
    "id": "lest",
    "nome": "Língua Estrangeira (Inglês ou Espanhol)",
    "bloco": 1,
    "peso": 8,
    "texto": "LÍNGUA INGLESA: 1 Compreensão de texto escrito em língua inglesa. 2 Itens gramaticais relevantes para a compreensão dos conteúdos semânticos. LÍNGUA ESPANHOLA: 1 Compreensão de texto escrito em língua espanhola. 2 Itens gramaticais relevantes para a compreensão dos conteúdos semânticos."
   },
   {
    "id": "const",
    "nome": "Direito Constitucional",
    "bloco": 3,
    "peso": 7,
    "texto": "1 Poder constituinte. 1.1 Fundamentos do poder constituinte. 1.2 Poder constituinte originário e derivado. 1.3 Reforma e revisão constitucionais. 1.4 Limitação do poder de revisão. 1.5 Emendas à Constituição. 2 Fundamentos constitucionais dos direitos e deveres fundamentais. 2.1 Direitos e deveres individuais e coletivos. 2.2 Direito à vida, à liberdade, à igualdade, à segurança e à propriedade. 2.3 Direitos sociais, nacionalidade, cidadania e direitos políticos. 2.4 Garantias constitucionais individuais. 2.5 Garantias dos direitos coletivos, sociais e políticos. 2.6 Remédios constitucionais. 3 Poder Executivo. 3.1 Forma e sistema de governo. 3.2 Chefia de Estado e chefia de governo. 3.3 Atribuições e responsabilidades do presidente da República. 3.4 Da União: bens e competências (arts. 20 a 24 da CF). 4 Defesa do Estado e das instituições democráticas. 4.1 Forças Armadas (art. 142, CF). 4.2 Segurança pública (art. 144 da CF). 4.3 Organização da segurança pública. 4.4 Atribuições constitucionais da Polícia Rodoviária Federal. 5 Ordem social. 5.1 Base e objetivos da ordem social. 5.2 Seguridade social. 5.3 Meio ambiente. 5.4 Família, criança, adolescente, idoso, índio."
   },
   {
    "id": "adm",
    "nome": "Direito Administrativo",
    "bloco": 3,
    "peso": 7,
    "texto": "1 Noções de organização administrativa. 1.1 Centralização, descentralização, concentração e desconcentração. 1.2 Administração direta e indireta. 1.3 Autarquias, fundações, empresas públicas e sociedades de economia mista. 2 Ato administrativo. 2.1 Conceito, requisitos, atributos, classificação e espécies. 3 Agentes públicos. 3.1 Legislação pertinente. 3.1.1 Lei nº 8.112/1990 e suas alterações. 3.1.2 Disposições constitucionais aplicáveis. 3.2 Disposições doutrinárias. 3.2.1 Conceito. 3.2.2 Espécies. 3.2.3 Cargo, emprego e função pública. 3.3 Carreira de policial rodoviário federal. 3.3.1 Lei nº 9.654/1998 e suas alterações (carreira de PRF). 3.3.2 Lei nº 12.855/2013 (indenização fronteiras). 3.3.3 Lei nº 13.712/2018 (indenização PRF). 3.3.4 Decreto nº 8.282/2014 (carreira de PRF). 4 Poderes administrativos. 4.1 Hierárquico, disciplinar, regulamentar e de polícia. 4.2 Uso e abuso do poder. 5 Licitação. 5.1 Princípios. 5.2 Contratação direta: dispensa e inexigibilidade. 5.3 Modalidades. 5.4 Tipos. 5.5 Procedimento. 6 Controle da Administração Pública. 6.1 Controle exercido pela Administração Pública. 6.2 Controle judicial. 6.3 Controle legislativo. 7 Responsabilidade civil do Estado. 7.1 Responsabilidade civil do Estado no direito brasileiro. 7.1.1 Responsabilidade por ato comissivo do Estado. 7.1.2 Responsabilidade por omissão do Estado. 7.2 Requisitos para a demonstração da responsabilidade do Estado. 7.3 Causas excludentes e atenuantes da responsabilidade do Estado. 8 Regime jurídico-administrativo. 8.1 Conceito. 8.2 Princípios expressos e implícitos da Administração Pública."
   },
   {
    "id": "penal",
    "nome": "Direito Penal",
    "bloco": 3,
    "peso": 5,
    "texto": "1 Princípios básicos. 2 Aplicação da lei penal. 2.2 Lei penal no tempo. 2.2.1 Tempo do crime. 2.2.2 Conflito de leis penais no tempo. 2.3 Lei penal no espaço. 2.3.1 Lugar do crime. 2.3.2 Territorialidade. 2.3.3 Extraterritorialidade. 3 Tipicidade. 3.1 Crime doloso e crime culposo. 3.2 Erro de tipo. 3.3 Crime consumado e tentado. 3.4 Crime impossível. 3.5 Punibilidade e causas de extinção. 4 Ilicitude. 4.1 Causas de exclusão da ilicitude. 4.2 Excesso punível. 5 Culpabilidade. 5.1 Causas de exclusão da culpabilidade. 5.2 Imputabilidade. 5.3 Erro de proibição. 6 Crimes. 6.1 Crimes contra a pessoa. 6.2 Crimes contra o patrimônio. 6.3 Crimes contra a dignidade sexual. 6.4 Crimes contra a incolumidade pública. 6.5 Crimes contra a fé pública. 6.6 Crimes contra a Administração Pública."
   },
   {
    "id": "pp",
    "nome": "Direito Processual Penal",
    "bloco": 3,
    "peso": 5,
    "texto": "1 Ação penal. 1.1 Conceito. 1.2 Características. 1.3 Espécies. 1.4 Condições. 2 Termo Circunstanciado de Ocorrência (Lei nº 9.099/1995). 2.1 Atos processuais: forma, lugar e tempo. 3 Prova. 3.1 Conceito, objeto, classificação. 3.2 Preservação de local de crime. 3.3 Requisitos e ônus da prova. 3.4 Provas ilícitas. 3.5 Meios de prova: pericial, interrogatório, confissão, perguntas ao ofendido, testemunhas, reconhecimento de pessoas e coisas, acareação, documentos, indícios. 3.6 Busca e apreensão: pessoal, domiciliar, requisitos, restrições, horários. 4 Prisão. 4.1 Conceito, formalidades, espécies e mandado de prisão e cumprimento. 4.2 Prisão em flagrante. 5 Identificação Criminal (art. 5º, LVIII, da Constituição Federal e art. 3º da Lei nº 12.037/2009). 6 Diligências Investigatórias (art. 6º e 13 do CPP)."
   },
   {
    "id": "lesp",
    "nome": "Legislação Especial",
    "bloco": 3,
    "peso": 6,
    "texto": "1 Lei nº 5.553/1968 e Lei nº 12.037/2009. 2 Lei nº 8.069/1990 e suas alterações. 3 Lei nº 8.072/1990 e suas alterações. 4 Decreto nº 1.655/1995 e art. 47 do Decreto nº 9.662/2019. 5 Lei nº 9.099/1995 e suas alterações. 6 Lei nº 9.455/1997 e suas alterações. 7 Lei nº 9.605/1998 e suas alterações: Capítulos III e V. 8 Lei nº 10.826/2003 e suas alterações: Capítulo IV. 9 Lei nº 11.343/2006 e suas alterações. 10 Lei nº 12.850/2013 e suas alterações. 11 Lei nº 13.675/2018. 12 Lei nº 13.869/2019."
   },
   {
    "id": "dh",
    "nome": "Direitos Humanos",
    "bloco": 3,
    "peso": 5,
    "texto": "1 Direitos humanos na Constituição Federal. 1.1 A Constituição Federal e os tratados internacionais de direitos humanos. 2 Declaração Universal dos Direitos Humanos. 3 Convenção Americana sobre Direitos Humanos (Decreto nº 678/1992)."
   }
  ]
 },
 "pf": {
  "id": "pf",
  "nome": "PF — Agente de Polícia Federal (2025)",
  "curto": "PF",
  "banca": "Cebraspe",
  "aviso": "Texto oficial do Edital nº 1/2025 (Cebraspe), cargo de Agente. O Bloco I tem 60 itens no total: a divisão por matéria é estimativa.",
  "blocos": {
   "1": "Bloco I — Conhecimentos básicos",
   "2": "Bloco II — Informática",
   "3": "Bloco III — Contabilidade"
  },
  "materias": [
   {
    "id": "port",
    "nome": "Língua Portuguesa",
    "bloco": 1,
    "peso": 8,
    "texto": "1 Compreensão e interpretação de textos de gêneros variados. 2 Reconhecimento de tipos e gêneros textuais. 3 Domínio da ortografia oficial. 4 Domínio dos mecanismos de coesão textual. 4.1 Emprego de elementos de referenciação, substituição e repetição, de conectores e de outros elementos de sequenciação textual. 4.2 Emprego de tempos e modos verbais. 5 Domínio da estrutura morfossintática do período. 5.1 Emprego das classes de palavras. 5.2 Relações de coordenação entre orações e entre termos da oração. 5.3 Relações de subordinação entre orações e entre termos da oração. 5.4 Emprego dos sinais de pontuação. 5.5 Concordância verbal e nominal. 5.6 Regência verbal e nominal. 5.7 Emprego do sinal indicativo de crase. 5.8 Colocação dos pronomes átonos. 6 Reescrita de frases e parágrafos do texto. 6.1 Significação das palavras. 6.2 Substituição de palavras ou de trechos de texto. 6.3 Reorganização da estrutura de orações e de períodos do texto. 6.4 Reescrita de textos de diferentes gêneros e níveis de formalidade. 7 Correspondência oficial (conforme Manual de Redação da Presidência da República). 7.1 Aspectos gerais da redação oficial. 7.2 Finalidade dos expedientes oficiais. 7.3 Adequação da linguagem ao tipo de documento. 7.4 Adequação do formato do texto ao gênero."
   },
   {
    "id": "adm",
    "nome": "Noções de Direito Administrativo",
    "bloco": 1,
    "peso": 8,
    "texto": "1 Noções de organização administrativa. 1.1 Centralização, descentralização, concentração e desconcentração. 1.2 Administração direta e indireta. 1.3 Autarquias, fundações, empresas públicas e sociedades de economia mista. 2 Ato administrativo. 2.1 Conceito, requisitos, atributos, classificação e espécies. 3 Agentes públicos. 3.1 Legislação pertinente. 3.1.1 Lei nº 8.112/1990 e suas alterações. 3.1.2 Disposições constitucionais aplicáveis. 3.2 Disposições doutrinárias. 3.2.1 Conceito. 3.2.2 Espécies. 3.2.3 Cargo, emprego e função pública. 4 Poderes administrativos. 4.1 Hierárquico, disciplinar, regulamentar e de polícia. 4.2 Uso e abuso do poder. 5 Licitação. 5.1 Princípios. 5.2 Contratação direta: dispensa e inexigibilidade. 5.3 Modalidades. 5.4 Tipos. 5.5 Procedimento. 6 Controle da Administração Pública. 6.1 Controle exercido pela Administração Pública. 6.2 Controle judicial. 6.3 Controle legislativo. 7 Responsabilidade civil do Estado. 7.1 Responsabilidade civil do Estado no direito brasileiro. 7.1.1 Responsabilidade por ato comissivo do Estado. 7.1.2 Responsabilidade por omissão do Estado. 7.2 Requisitos para a demonstração da responsabilidade do Estado. 7.3 Causas excludentes e atenuantes da responsabilidade do Estado. 8 Regime jurídico-administrativo. 8.1 Conceito. 8.2 Princípios expressos e implícitos da Administração Pública."
   },
   {
    "id": "const",
    "nome": "Noções de Direito Constitucional",
    "bloco": 1,
    "peso": 7,
    "texto": "1 Direitos e garantias fundamentais: direitos e deveres individuais e coletivos; direito à vida, à liberdade, à igualdade, à segurança e à propriedade; direitos sociais; nacionalidade; cidadania e direitos políticos; partidos políticos; garantias constitucionais individuais; garantias dos direitos coletivos, sociais e políticos. 2 Poder Executivo: forma e sistema de governo; chefia de Estado e chefia de governo. 3 Defesa do Estado e das instituições democráticas: segurança pública; organização da segurança pública. 4 Ordem social: base e objetivos da ordem social; seguridade social; meio ambiente; família, criança, adolescente, idoso, indígenas."
   },
   {
    "id": "penalpp",
    "nome": "Noções de Direito Penal e Processual Penal",
    "bloco": 1,
    "peso": 8,
    "texto": "1 Princípios básicos. 2 Aplicação da lei penal. 2.1 A lei penal no tempo e no espaço. 2.2 Tempo e lugar do crime. 2.3 Territorialidade e extraterritorialidade da lei penal. 3 O fato típico e seus elementos. 3.1 Crime consumado e tentado. 3.2 Ilicitude e causas de exclusão. 3.3 Excesso punível. 4 Crimes contra a pessoa. 5 Crimes contra o patrimônio. 6 Crimes contra a fé pública. 7 Crimes contra a Administração Pública. 8 Inquérito policial. 8.1 Histórico, natureza, conceito, finalidade, características, fundamento, titularidade, grau de cognição, valor probatório, formas de instauração, notitia criminis, delatio criminis, procedimentos investigativos, indiciamento, garantias do investigado; conclusão. 9 Prova. 9.1 Preservação de local de crime. 9.2 Requisitos e ônus da prova. 9.3 Nulidade da prova. 9.4 Documentos de prova. 9.5 Reconhecimento de pessoas e coisas. 9.6 Acareação. 9.7 Indícios. 9.8 Busca e apreensão. 10 Restrição de liberdade. 10.1 Prisão em flagrante."
   },
   {
    "id": "dh",
    "nome": "Direitos Humanos",
    "bloco": 1,
    "peso": 7,
    "texto": "1 Direitos humanos na Constituição Federal de 1988. 2 Sistema internacional de proteção dos direitos humanos. 3 Convenção para a Prevenção e Punição ao Crime de Genocídio. 4 Convenção Relativa ao Estatuto dos Refugiados. Protocolo sobre o Estatuto dos Refugiados. 5 Convenção sobre a Eliminação de Todas as Formas de Discriminação Racial. 6 Convenção sobre a Eliminação de Todas as Formas de Discriminação contra a Mulher. 7 Convenção contra a Tortura e Outros Tratamentos ou Penas Cruéis, Desumanos ou Degradantes. 8 Convenção Internacional para a Proteção de Todas as Pessoas contra o Desaparecimento Forçado. 9 Regras mínimas da ONU para o tratamento de pessoas presas. 10 Princípios Básicos sobre o Uso da Força e Armas de Fogo (adotado pelo 8º Congresso das Nações Unidas para a Prevenção do Crime e o Tratamento dos Delinquentes, em Havana, Cuba, de 27 de agosto a 07 de setembro de 1990). 11 Lei nº 13.060, de 22 de dezembro de 2014 - Disciplina o uso dos instrumentos de menor potencial ofensivo pelos agentes de segurança pública, em todo o território nacional. 12. Decreto nº 12.341, de 23 de dezembro de 2024 - Regulamenta a Lei nº 13.060, de 22 de dezembro de 2014, para disciplinar o uso da força e dos instrumentos de menor potencial ofensivo pelos profissionais de segurança pública."
   },
   {
    "id": "lesp",
    "nome": "Legislação Especial",
    "bloco": 1,
    "peso": 7,
    "texto": "1 Lei 14.967/2024 (Estatuto da Segurança Privada e da Segurança das Instituições Financeiras). 2 Lei nº 10.357/2001 (Normas de controle e fiscalização de produtos químicos). 3 Lei nº 13.445/2017 (Lei de migração). 4 Lei nº 11.343/2006 (normas de repressão ao tráfico ilícito de drogas) e suas alterações (aspectos penais e processuais penais). 5 Lei nº 9.455/1997 (crimes de tortura) e suas alterações (aspectos penais e processuais penais). 6 Lei nº 8.069/1990 (ECA) e suas alterações (aspectos penais e processuais penais). 7 Lei nº 10.826/2003 (Normas sobre registro, posse e comercialização de arma de fogo) e suas alterações (aspectos penais e processuais penais). 8 Lei nº 9.605/1998 (infrações ambientais) e suas alterações (aspectos penais e processuais penais). 9 Lei nº 10.446/2002 (infrações de repercussão interestadual ou internacional) e suas alterações. 10 Lei nº 13.444/2017 (identificação Civil Nacional). 11 Lei nº 14.534/2023 (adota CPF como nº identificação). 12 Lei nº 7.116/1983 (Carteira de Identidade) e Decreto nº 10.977/2022 (regulamenta a Lei nº 7.116/1983). 13 Decreto nº 11.797/2023 (serviço de identificação do cidadão). 14 Lei nº 9.545/1997 (institui o número único de registro de identidade civil). 15 Decreto nº 11.491/2023 (Convenção sobre o Crime Cibernético)."
   },
   {
    "id": "estat",
    "nome": "Estatística",
    "bloco": 1,
    "peso": 8,
    "texto": "1 Estatística descritiva e análise exploratória de dados: gráficos, diagramas, tabelas, medidas descritivas (posição, dispersão, assimetria e curtose). 2 Probabilidade. 2.1 Probabilidade e Probabilidade Condicional. 2.2 Conceitos básicos de probabilidade. 2.3 Cálculo de probabilidades condicionais. 2.4 Definições básicas e axiomas. 2.5 Probabilidade condicional e independência. 2.6 Variáveis aleatórias discretas e contínuas. 2.7 Distribuição de probabilidades. 2.8 Função de probabilidade. 2.9 Função densidade de probabilidade. 2.10 Esperança e momentos. 2.11 Distribuições especiais. 2.12 Distribuições condicionais e independência. 2.13 Transformação de variáveis. 2.14 Leis dos grandes números. 2.15 Teorema central do limite. 2.16 Amostras aleatórias. 2.17 Distribuições amostrais. 2.18 Independência de Eventos, Regra de Bayes e Teorema da Probabilidade Total. 2.19 Conceito de independência. 2.20 Aplicação da regra de Bayes. 2.21 Uso do teorema da probabilidade total. 2.21 Variáveis Aleatórias e Funções de Probabilidade. 2.21.1 Definição e exemplos de variáveis aleatórias. 2.21.2 Função de probabilidade (para variáveis discretas) e função densidade de probabilidade (para variáveis contínuas). 2.22 Principais Distribuições de Probabilidade Discretas e Contínuas. 2.22.1 Distribuição uniforme. 2.22.2 Distribuição de Bernoulli. 2.22.3 Distribuição binomial. 2.22.4 Distribuição normal. 2.23 Medidas de Tendência Central. 2.23.1 Média (aritmética, ponderada, geométrica e harmônica). 2.23.2 Mediana. 2.23.3 Moda. 2.24 Medidas de Dispersão. 2.24.1 Amplitude. 2.24.2 Variância. 2.24.3 Desvio padrão. 2.24.4 Coeficiente de variação. 2.25 Coeficiente de Correlação de Pearson. 2.25.1 Conceito e cálculo da correlação entre duas variáveis. 2.26 Teorema Central do Limite. 2.26.1 Importância do teorema para a distribuição amostral da média. 2.27 Regra Empírica (Regra dos Três Sigma) da Distribuição Normal. 2.27.1 Aproximação da dispersão dos dados na distribuição normal. 2.28 Técnicas de Amostragem. 2.29 Amostragem aleatória simples, estratificada, sistemática e por conglomerados. 2.29.1 Conceitos básicos para determinação do tamanho amostral. 3 Inferência estatística. 3.1 Estimação pontual: métodos de estimação, propriedades dos estimadores, suficiência. 3.2 Estimação intervalar: intervalos de confiança, intervalos de credibilidade. 3.3 Testes de hipóteses: hipóteses simples e compostas, níveis de significância e potência de um teste, teste t de Student, teste qui-quadrado. 4 Análise de regressão linear. 4.1 Critérios de mínimos quadrados e de máxima verossimilhança. 4.2 Modelos de regressão linear. 4.3 Inferência sobre os parâmetros do modelo. 4.4 Análise de variância. 4.5 Análise de resíduos. 5 Técnicas de amostragem: amostragem aleatória simples, estratificada, sistemática e por conglomerados. 5.1 Tamanho amostral."
   },
   {
    "id": "rl",
    "nome": "Raciocínio Lógico",
    "bloco": 1,
    "peso": 7,
    "texto": "1 Estruturas lógicas. 2 Lógica de argumentação: analogias, inferências, deduções e conclusões. 3 Lógica sentencial (ou proposicional). 3.1 Proposições simples e compostas. 3.2 Tabelas verdade. 3.3 Equivalências. 3.4 Leis de Morgan. 3.5 Diagramas lógicos. 4 Lógica de primeira ordem. 5 Princípios de contagem e probabilidade. 6 Operações com conjuntos. 7 Raciocínio lógico envolvendo problemas aritméticos, geométricos e matriciais."
   },
   {
    "id": "info",
    "nome": "Informática",
    "bloco": 2,
    "peso": 36,
    "texto": "1 Conceito de internet e intranet. 2 Conceitos e modos de utilização de tecnologias, ferramentas, aplicativos e procedimentos associados a internet/intranet. 2.1 Ferramentas e aplicativos comerciais de navegação, de correio eletrônico, de grupos de discussão, de busca, de pesquisa e de redes sociais. 2.2 Noções de sistema operacional (ambiente Linux e Windows). 2.3 Acesso à distância a computadores, transferência de informação e arquivos, aplicativos de áudio, vídeo e multimídia. 2.4 Edição de textos, planilhas e apresentações (ambientes Microsoft Office e LibreOffice). 3 Redes de computadores. 3.1 Formação de endereços IPV4 e IPV6. 4 Conceitos de proteção e segurança. 4.1 Noções de vírus, worms e pragas virtuais. 4.2 Aplicativos para segurança (antivírus, firewall, anti-spyware etc.). 5 Computação na nuvem (cloud computing). 6 Fundamentos da Teoria Geral de Sistemas. 6.1 Camadas de Aplicação, processos, frontend, backend. 7 Sistemas de informação. 7.1 Fases e etapas de sistema de informação. 7.2 Análise de requisitos, especificação, ambientes de testes, homologação, produção e suporte. 8 Teoria da informação. 8.1 Conceitos de informação, dados, representação de dados, de conhecimentos, segurança e inteligência. 9 Banco de dados. 9.1 Base de dados, documentação e prototipação. 9.2 Modelagem conceitual: abstração, modelo entidade-relacionamento, análise funcional e administração de dados. 9.3 Dados estruturados e não estruturados. 9.4 Banco de dados relacionais: conceitos básicos e características. 9.5 Chaves e relacionamentos. 9.6 Noções de mineração de dados: conceituação e características. 9.7 Noções de aprendizado de máquina. 9.8 Noções de Big data: conceito, premissas e aplicação. 10 Redes de comunicação. 10.1 Introdução a redes (computação/telecomunicações). 10.2 Camada física, de enlace de dados e subcamada de acesso ao meio. 10.3 Noções básicas de transmissão de dados: tipos de enlace, códigos, modos e meios de transmissão. 11 Redes de computadores: locais, metropolitanas e de longa distância. 11.1 Terminologia e aplicações, topologias, modelos de arquitetura (OSI/ISO e TCP/IP) e protocolos. 11.2 Interconexão de redes, nível de transporte. 12 Noções de programação Python e R. 13 Metadados de arquivos. 14 Formatos de arquivos de intercâmbio entre sistemas biométricos: NIST, XML, JSON. 15 Testes de acurácia do NIST.GOV. 15.1 Conceitos de falso positivo e falso negativo (FPIR e FNIR). 16 Inteligência Artificial (IA). 16.1 Conceitos de Machine Learning. 16.2 Principais ferramentas de mercado (Copilot, ChatGPT, META). 17 Tecnologias, Ferramentas e Aplicativos. 17.1 Noções de sistema operacional (ambiente Linux e Windows). 17.2 Noções de acesso remoto a computadores, transferência de arquivos, comunicação multimídia e colaboração online (Microsoft Teams). 18 Noções de Redes e Comunicação. 18.1 Conceito de Internet e Intranet. 18.2 Noções de arquitetura e princípios de funcionamento das redes. 18.3 Tipos de redes: locais (LAN), metropolitanas (MAN) e de longa distância (WAN). 18.4 Modelo OSI/ISO e modelo TCP/IP: camadas, funções e protocolos associados. 18.5 Protocolos de comunicação: Ethernet, IP (IPv4 e IPv6), TCP, UDP, DNS, DHCP e SNMP. 18.6 Protocolos e mecanismos de segurança: VPN, SSL/TLS. 18.7 Redes sem fio: padrões IEEE 802.11, WPA/WPA2, segurança e boas práticas. 19 Noções de Computação em Nuvem. 19.1 Definição e características das nuvens privadas e públicas. 19.2 Modelos de Serviço em Nuvem: Infraestrutura como Serviço (IaaS), Plataforma como Serviço (PaaS) e Software como Serviço (SaaS). 20 Conceitos de Proteção e Segurança. 20.1 Ameaças digitais e malwares: noções de vírus, worms, trojans, ransomware, spyware, rootkits, botnets e outras pragas virtuais. 20.2 Ferramentas e técnicas de segurança: uso de antivírus, firewall, anti-spyware e autenticação multifator (MFA). 20.3 Noções de criptografia e proteção de dados: hash criptográfico (MD5, SHA-1, SHA-256), assinaturas digitais. 20.4 Noções de Controle de acesso e autenticação. 21 Dados. 21.1 Banco de dados relacionais: conceitos básicos e características. 21.2 Noções de linguagem SQL. 21.3 Modelagem conceitual: entidades, atributos e relacionamentos. 21.4 Dados estruturados e não estruturados. 21.5 Conceito de DataWarehouse, DataMart, DataLake, DataMesh. 21.6 Metadados. 22 Noções de análise de dados. 22.1 Mineração de dados: conceituação e características. 22.2 Noções de Business Intelligence: Ferramentas e aplicabilidade. 22.3 Noções de aprendizado de máquina, inteligência artificial. 22.4 Noções de big data: conceito, premissas e aplicação. 23 Noções de Programação e Interoperabilidade. 23.1 Noções de programação em Python. 23.2 Conceito de API (Application Programming Interface). 23.3 ETL/ELT (Extract, Transform, Load)."
   },
   {
    "id": "contab",
    "nome": "Contabilidade Geral",
    "bloco": 3,
    "peso": 24,
    "texto": "1 Conceitos, objetivos e finalidades da contabilidade. 2 Patrimônio: componentes, equação fundamental do patrimônio, situação líquida, representação gráfica. 3 Atos e fatos administrativos: conceitos, fatos permutativos, modificativos e mistos. 4 Contas: conceitos, contas de débitos, contas de créditos e saldos. 5 Plano de contas: conceitos, elenco de contas, função e funcionamento das contas. 6 Escrituração: conceitos, lançamentos contábeis, elementos essenciais, fórmulas de lançamentos, livros de escrituração, métodos e processos, regime de competência e regime de caixa. 7 Contabilização de operações contábeis diversas: juros, descontos, tributos, aluguéis, variação monetária/ cambial, folha de pagamento, compras, vendas e provisões, depreciações e baixa de bens. 8 Balancete de verificação: conceitos, modelos e técnicas de elaboração. 9 Balanço patrimonial: conceitos, objetivo, composição. 10 Demonstração de resultado de exercício: conceito, objetivo, composição. 11 Lei nº 6.404/1976 e suas alterações, legislação complementar e pronunciamentos do Comitê de Pronunciamentos Contábeis (CPC). 12 Norma Brasileira de Contabilidade - NBC TSP Estrutura Conceitual, de 23 de setembro de 2016."
   }
  ]
 }
};
