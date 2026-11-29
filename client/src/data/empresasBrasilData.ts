/**
 * Base de Dados Estruturada de Empresas & CNPJs do Brasil
 * Ecossistema BancoFe — Polo Regional MT / Tangará da Serra e Cobertura Nacional
 */

export interface EmpresaTerritorial {
  id: string;
  cnpj: string;
  cnpjFormatado: string;
  razaoSocial: string;
  nomeFantasia: string;
  situacaoCadastral: 'ATIVA' | 'INATIVA' | 'SUSPENSA' | 'BAIXADA';
  dataAbertura: string;
  cnaePrincipal: string;
  descricaoCnae: string;
  segmento: 'AGRO' | 'USINAS_INDUSTRIA' | 'IMOBILIARIO' | 'COMERCIO_PME' | 'LOGISTICA' | 'SERVICOS_TECH';
  porte: 'MEI' | 'ME' | 'EPP' | 'MEDIO' | 'GRANDE';
  capitalSocial: number;
  municipio: string;
  uf: string;
  regiao: 'Centro-Oeste' | 'Sudeste' | 'Sul' | 'Nordeste' | 'Norte';
  poloRegional?: string;
  ratingCredito: 'AAA' | 'AA' | 'A' | 'B' | 'C';
  limiteCreditoSugerido: number;
  statusAlcada: 'LIBERADO' | 'BLOQUEADO_PREVENTIVO_SANCAO' | 'APROVADO_OVERRIDE_ADMIN';
  alertaSancao?: string;
  socios: Array<{ nome: string; cpfMascarado: string; cargo: string; pep?: boolean }>;
}

export const EMPRESAS_BRASIL: EmpresaTerritorial[] = [
  // =========================================================================
  // MATO GROSSO (POLO TANGARÁ DA SERRA & AGRO-INDÚSTRIA MT)
  // =========================================================================
  {
    id: 'emp-mt-01',
    cnpj: '15009178000170',
    cnpjFormatado: '15.009.178/0001-70',
    razaoSocial: 'USINAS ITAMARATI S/A - UISA',
    nomeFantasia: 'UISA Biorrefinaria Agroindustrial',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1980-06-15',
    cnaePrincipal: '1931-4/00',
    descricaoCnae: 'Fabricação de álcool, açúcar e bioenergia renovável',
    segmento: 'USINAS_INDUSTRIA',
    porte: 'GRANDE',
    capitalSocial: 1250000000,
    municipio: 'Nova Olímpia',
    uf: 'MT',
    regiao: 'Centro-Oeste',
    poloRegional: 'Polo Tangará da Serra (MT)',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 120000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'José Roberto Guimarães', cpfMascarado: '***.442.811-**', cargo: 'Diretor Presidente' },
      { nome: 'Carlos Eduardo Fontes', cpfMascarado: '***.918.301-**', cargo: 'Diretor Financeiro / CFO' }
    ]
  },
  {
    id: 'emp-mt-02',
    cnpj: '03421980000133',
    cnpjFormatado: '03.421.980/0001-33',
    razaoSocial: 'COOPERATIVA AGROPECUARIA DOS PRODUTORES DE TANGARA - COPRODIA',
    nomeFantasia: 'Coprodia Cooperativa Agroindustrial',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1988-11-20',
    cnaePrincipal: '1071-6/00',
    descricaoCnae: 'Fabricação de açúcar em bruto e etanol de cana-de-açúcar',
    segmento: 'AGRO',
    porte: 'GRANDE',
    capitalSocial: 480000000,
    municipio: 'Tangará da Serra',
    uf: 'MT',
    regiao: 'Centro-Oeste',
    poloRegional: 'Polo Tangará da Serra (MT)',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 65000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Fernando Biral Castanho', cpfMascarado: '***.331.028-**', cargo: 'Diretor Presidente' },
      { nome: 'Marcos Antônio Ribeiro', cpfMascarado: '***.729.141-**', cargo: 'Conselheiro Fiscal' }
    ]
  },
  {
    id: 'emp-mt-03',
    cnpj: '02916265000160',
    cnpjFormatado: '02.916.265/0001-60',
    razaoSocial: 'JBS S/A - FILIAL TANGARA DA SERRA',
    nomeFantasia: 'Friboi Tangará da Serra',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1998-04-12',
    cnaePrincipal: '1011-2/01',
    descricaoCnae: 'Frigorífico - abate de bovinos e industrialização de carnes',
    segmento: 'USINAS_INDUSTRIA',
    porte: 'GRANDE',
    capitalSocial: 2353800000,
    municipio: 'Tangará da Serra',
    uf: 'MT',
    regiao: 'Centro-Oeste',
    poloRegional: 'Polo Tangará da Serra (MT)',
    ratingCredito: 'AA',
    limiteCreditoSugerido: 95000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Gilberto Tomazoni', cpfMascarado: '***.198.449-**', cargo: 'Diretor Presidente Global' },
      { nome: 'Wesley Mendonça Batista', cpfMascarado: '***.512.788-**', cargo: 'Conselheiro de Administração' }
    ]
  },
  {
    id: 'emp-mt-04',
    cnpj: '03007331000141',
    cnpjFormatado: '03.007.331/0001-41',
    razaoSocial: 'AMAGGI EXPORTACAO E IMPORTACAO LTDA - POLO TANGARA',
    nomeFantasia: 'Amaggi Grãos & Fertilizantes Tangará',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1990-09-01',
    cnaePrincipal: '4623-1/09',
    descricaoCnae: 'Comércio atacadista de soja, milho e sementes agrícolas',
    segmento: 'AGRO',
    porte: 'GRANDE',
    capitalSocial: 3100000000,
    municipio: 'Tangará da Serra',
    uf: 'MT',
    regiao: 'Centro-Oeste',
    poloRegional: 'Polo Tangará da Serra (MT)',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 150000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Blairo Borges Maggi', cpfMascarado: '***.289.419-**', cargo: 'Sócio Titular', pep: true },
      { nome: 'Judiney Carvalho de Souza', cpfMascarado: '***.482.111-**', cargo: 'Presidente Executivo' }
    ]
  },
  {
    id: 'emp-mt-05',
    cnpj: '34112990000105',
    cnpjFormatado: '34.112.990/0001-05',
    razaoSocial: 'TANGARA DISTRIBUIDORA DE ALIMENTOS E BEBIDAS S.A.',
    nomeFantasia: 'Tangará Alimentos & Distribuição',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '2019-03-14',
    cnaePrincipal: '4639-7/01',
    descricaoCnae: 'Comércio atacadista de produtos alimentícios em geral',
    segmento: 'COMERCIO_PME',
    porte: 'MEDIO',
    capitalSocial: 18500000,
    municipio: 'Tangará da Serra',
    uf: 'MT',
    regiao: 'Centro-Oeste',
    poloRegional: 'Polo Tangará da Serra (MT)',
    ratingCredito: 'AA',
    limiteCreditoSugerido: 6800000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Rodrigo Ribeiro Gonçalves', cpfMascarado: '***.080.581-**', cargo: 'Administrador' }
    ]
  },
  {
    id: 'emp-mt-06',
    cnpj: '53338003000104',
    cnpjFormatado: '53.338.003/0001-04',
    razaoSocial: 'BANCOFE HOLDING & SERVICOS FINANCEIROS S.A.',
    nomeFantasia: 'BancoFe Holding S.A.',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '2023-10-10',
    cnaePrincipal: '6462-0/00',
    descricaoCnae: 'Holdings de instituições não-financeiras e correspondente bancário',
    segmento: 'SERVICOS_TECH',
    porte: 'GRANDE',
    capitalSocial: 50000000,
    municipio: 'Tangará da Serra',
    uf: 'MT',
    regiao: 'Centro-Oeste',
    poloRegional: 'Sede Holding Tangará da Serra',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 45000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Rodrigo Ribeiro Gonçalves', cpfMascarado: '***.080.581-**', cargo: 'Presidente Executivo' }
    ]
  },
  {
    id: 'emp-mt-07',
    cnpj: '24890123000177',
    cnpjFormatado: '24.890.123/0001-77',
    razaoSocial: 'CASANOVA IMOVEIS E LOTEAMENTOS TANGARA LTDA',
    nomeFantasia: 'Casanova Imóveis & Incorporações',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '2016-05-18',
    cnaePrincipal: '6810-2/01',
    descricaoCnae: 'Compra e venda de imóveis próprios e loteamento de terrenos',
    segmento: 'IMOBILIARIO',
    porte: 'MEDIO',
    capitalSocial: 32000000,
    municipio: 'Tangará da Serra',
    uf: 'MT',
    regiao: 'Centro-Oeste',
    poloRegional: 'Polo Tangará da Serra (MT)',
    ratingCredito: 'AA',
    limiteCreditoSugerido: 18500000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Marcos Casanova', cpfMascarado: '***.651.901-**', cargo: 'Sócio-Administrador' }
    ]
  },
  {
    id: 'emp-mt-08',
    cnpj: '18456789000122',
    cnpjFormatado: '18.456.789/0001-22',
    razaoSocial: 'CALCARIO TANGARA INDUSTRIA E COMERCIO LTDA',
    nomeFantasia: 'Calcário Tangará Agro',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '2005-08-30',
    cnaePrincipal: '0810-0/04',
    descricaoCnae: 'Extração de calcário e dolomita e beneficiamento para correção de solo',
    segmento: 'AGRO',
    porte: 'MEDIO',
    capitalSocial: 14200000,
    municipio: 'Tangará da Serra',
    uf: 'MT',
    regiao: 'Centro-Oeste',
    poloRegional: 'Polo Tangará da Serra (MT)',
    ratingCredito: 'A',
    limiteCreditoSugerido: 5200000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Claudio Zancanaro', cpfMascarado: '***.812.341-**', cargo: 'Sócio-Diretor' }
    ]
  },
  {
    id: 'emp-mt-09',
    cnpj: '07111222000188',
    cnpjFormatado: '07.111.222/0001-88',
    razaoSocial: 'TRANSTANGARA TRANSPORTES RODOVIARIOS LTDA',
    nomeFantasia: 'TransTangará Logística de Cargas',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '2011-02-10',
    cnaePrincipal: '4930-2/02',
    descricaoCnae: 'Transporte rodoviário de carga municipal e interestadual de grãos',
    segmento: 'LOGISTICA',
    porte: 'MEDIO',
    capitalSocial: 9800000,
    municipio: 'Tangará da Serra',
    uf: 'MT',
    regiao: 'Centro-Oeste',
    poloRegional: 'Polo Tangará da Serra (MT)',
    ratingCredito: 'A',
    limiteCreditoSugerido: 3400000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Valdecir Rogério Bianchi', cpfMascarado: '***.490.111-**', cargo: 'Sócio-Gerente' }
    ]
  },
  {
    id: 'emp-mt-10',
    cnpj: '08999888000155',
    cnpjFormatado: '08.999.888/0001-55',
    razaoSocial: 'ENGENHARIA E CONSTRUCOES SERRA AZUL LTDA',
    nomeFantasia: 'Serra Azul Obras & Asfalto',
    situacaoCadastral: 'INATIVA',
    dataAbertura: '2008-07-22',
    cnaePrincipal: '4120-4/00',
    descricaoCnae: 'Construção de edifícios e obras de infraestrutura viária',
    segmento: 'IMOBILIARIO',
    porte: 'MEDIO',
    capitalSocial: 4500000,
    municipio: 'Tangará da Serra',
    uf: 'MT',
    regiao: 'Centro-Oeste',
    poloRegional: 'Polo Tangará da Serra (MT)',
    ratingCredito: 'C',
    limiteCreditoSugerido: 0,
    statusAlcada: 'BLOQUEADO_PREVENTIVO_SANCAO',
    alertaSancao: 'CNPJ Inapto por Omissão de Declarações na RFB e Sanção CEIS ativa.',
    socios: [
      { nome: 'Roberto Alves de Toledo', cpfMascarado: '***.908.771-**', cargo: 'Sócio Administrador' }
    ]
  },
  {
    id: 'emp-mt-11',
    cnpj: '11223344000199',
    cnpjFormatado: '11.223.344/0001-99',
    razaoSocial: 'AGROPECUARIA MATO GROSSO CENTRAL S.A.',
    nomeFantasia: 'AgroCentral MT',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '2014-09-05',
    cnaePrincipal: '0111-3/01',
    descricaoCnae: 'Cultivo de soja e milho safrinha mecanizado',
    segmento: 'AGRO',
    porte: 'GRANDE',
    capitalSocial: 180000000,
    municipio: 'Cuiabá',
    uf: 'MT',
    regiao: 'Centro-Oeste',
    poloRegional: 'Capital Cuiabá / Médio-Norte',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 42000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Mauro Mendes Ferreira', cpfMascarado: '***.120.301-**', cargo: 'Sócio Fundador', pep: true },
      { nome: 'Virginia Mendes', cpfMascarado: '***.883.211-**', cargo: 'Sócia Conselheira' }
    ]
  },

  // =========================================================================
  // SÃO PAULO & SUDESTE (CENTRO FINANCEIRO E INDÚSTRIA)
  // =========================================================================
  {
    id: 'emp-sp-01',
    cnpj: '60701190000104',
    cnpjFormatado: '60.701.190/0001-04',
    razaoSocial: 'ITAU UNIBANCO HOLDING S.A.',
    nomeFantasia: 'Itaú Unibanco',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1944-01-02',
    cnaePrincipal: '6422-1/00',
    descricaoCnae: 'Bancos múltiplos com carteira comercial',
    segmento: 'SERVICOS_TECH',
    porte: 'GRANDE',
    capitalSocial: 60000000000,
    municipio: 'São Paulo',
    uf: 'SP',
    regiao: 'Sudeste',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 500000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Milton Maluhy Filho', cpfMascarado: '***.331.898-**', cargo: 'Diretor Presidente Executivo' },
      { nome: 'Pedro Moreira Salles', cpfMascarado: '***.112.448-**', cargo: 'Co-Presidente do Conselho' }
    ]
  },
  {
    id: 'emp-sp-02',
    cnpj: '33453598000123',
    cnpjFormatado: '33.453.598/0001-23',
    razaoSocial: 'RAIZEN ENERGIA S.A.',
    nomeFantasia: 'Raízen Combustíveis & Bioenergia',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '2011-04-01',
    cnaePrincipal: '1931-4/00',
    descricaoCnae: 'Fabricação de álcool, biocombustíveis e distribuição de energia',
    segmento: 'USINAS_INDUSTRIA',
    porte: 'GRANDE',
    capitalSocial: 14800000000,
    municipio: 'Piracicaba',
    uf: 'SP',
    regiao: 'Sudeste',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 200000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Ricardo Mussa', cpfMascarado: '***.672.198-**', cargo: 'Diretor Presidente' },
      { nome: 'Carlos Alberto Sicupira', cpfMascarado: '***.241.908-**', cargo: 'Conselheiro' }
    ]
  },
  {
    id: 'emp-sp-03',
    cnpj: '47960950000121',
    cnpjFormatado: '47.960.950/0001-21',
    razaoSocial: 'MAGAZINE LUIZA S.A.',
    nomeFantasia: 'Magalu E-Commerce & Varejo',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1957-11-16',
    cnaePrincipal: '4713-0/02',
    descricaoCnae: 'Lojas de departamentos ou magazines e comércio eletrônico',
    segmento: 'COMERCIO_PME',
    porte: 'GRANDE',
    capitalSocial: 12550000000,
    municipio: 'Franca',
    uf: 'SP',
    regiao: 'Sudeste',
    ratingCredito: 'AA',
    limiteCreditoSugerido: 75000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Frederico Trajano', cpfMascarado: '***.908.118-**', cargo: 'Diretor Presidente Executivo' },
      { nome: 'Luiza Helena Trajano', cpfMascarado: '***.334.808-**', cargo: 'Presidente do Conselho' }
    ]
  },
  {
    id: 'emp-sp-04',
    cnpj: '01234567000189',
    cnpjFormatado: '01.234.567/0001-89',
    razaoSocial: 'LOGTECH SOLUCOES E TRANSPORTES PAULISTA LTDA',
    nomeFantasia: 'LogTech SP',
    situacaoCadastral: 'BAIXADA',
    dataAbertura: '2015-08-10',
    cnaePrincipal: '5229-0/99',
    descricaoCnae: 'Outras atividades auxiliares dos transportes terrestres',
    segmento: 'LOGISTICA',
    porte: 'MEDIO',
    capitalSocial: 1200000,
    municipio: 'Campinas',
    uf: 'SP',
    regiao: 'Sudeste',
    ratingCredito: 'C',
    limiteCreditoSugerido: 0,
    statusAlcada: 'BLOQUEADO_PREVENTIVO_SANCAO',
    alertaSancao: 'Empresa Baixada por Liquidação Voluntária em 2024.',
    socios: [
      { nome: 'Marcelo Pires de Castro', cpfMascarado: '***.612.308-**', cargo: 'Liquidante' }
    ]
  },
  {
    id: 'emp-mg-01',
    cnpj: '17281106000103',
    cnpjFormatado: '17.281.106/0001-03',
    razaoSocial: 'LOCALIZA RENT A CAR S.A.',
    nomeFantasia: 'Localiza & Unidas Gestão de Frotas',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1973-05-23',
    cnaePrincipal: '7711-0/00',
    descricaoCnae: 'Locação de automóveis sem condutor e frotas corporativas',
    segmento: 'LOGISTICA',
    porte: 'GRANDE',
    capitalSocial: 13900000000,
    municipio: 'Belo Horizonte',
    uf: 'MG',
    regiao: 'Sudeste',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 110000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Bruno Lasansky', cpfMascarado: '***.745.226-**', cargo: 'CEO & Diretor Presidente' },
      { nome: 'Salim Mattar', cpfMascarado: '***.198.006-**', cargo: 'Sócio Fundador', pep: true }
    ]
  },
  {
    id: 'emp-rj-01',
    cnpj: '33000167000101',
    cnpjFormatado: '33.000.167/0001-01',
    razaoSocial: 'PETROLEO BRASILEIRO S.A. - PETROBRAS',
    nomeFantasia: 'Petrobras',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1953-10-03',
    cnaePrincipal: '1921-7/00',
    descricaoCnae: 'Fabricação de produtos do refino de petróleo e gás',
    segmento: 'USINAS_INDUSTRIA',
    porte: 'GRANDE',
    capitalSocial: 205431000000,
    municipio: 'Rio de Janeiro',
    uf: 'RJ',
    regiao: 'Sudeste',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 800000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Magda Chambriard', cpfMascarado: '***.481.007-**', cargo: 'Presidente Executiva', pep: true },
      { nome: 'Fernando Melchiades Siqueira', cpfMascarado: '***.729.407-**', cargo: 'Diretor Financeiro' }
    ]
  },

  // =========================================================================
  // REGIÃO SUL (COOPERATIVAS, GRÃOS E AGROINDÚSTRIA)
  // =========================================================================
  {
    id: 'emp-pr-01',
    cnpj: '75039234000146',
    cnpjFormatado: '75.039.234/0001-46',
    razaoSocial: 'COAMO AGROINDUSTRIAL COOPERATIVA',
    nomeFantasia: 'Coamo Agroindustrial',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1970-11-28',
    cnaePrincipal: '1062-7/00',
    descricaoCnae: 'Moagem de trigo, fabricação de derivados e armazenagem de grãos',
    segmento: 'AGRO',
    porte: 'GRANDE',
    capitalSocial: 4500000000,
    municipio: 'Campo Mourão',
    uf: 'PR',
    regiao: 'Sul',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 140000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Airton Galinari', cpfMascarado: '***.612.449-**', cargo: 'Presidente Executivo' },
      { nome: 'José Aroldo Gallassini', cpfMascarado: '***.198.339-**', cargo: 'Presidente do Conselho' }
    ]
  },
  {
    id: 'emp-sc-01',
    cnpj: '84683865000187',
    cnpjFormatado: '84.683.865/0001-87',
    razaoSocial: 'WEG EQUIPAMENTOS ELETRICOS S.A.',
    nomeFantasia: 'WEG Motores & Automação',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1961-09-16',
    cnaePrincipal: '2710-4/01',
    descricaoCnae: 'Fabricação de geradores de corrente contínua e alternada e motores elétricos',
    segmento: 'USINAS_INDUSTRIA',
    porte: 'GRANDE',
    capitalSocial: 12000000000,
    municipio: 'Jaraguá do Sul',
    uf: 'SC',
    regiao: 'Sul',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 180000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Alberto Yoshikazu Kuba', cpfMascarado: '***.512.909-**', cargo: 'Diretor Superintendente / CEO' },
      { nome: 'Décio da Silva', cpfMascarado: '***.331.409-**', cargo: 'Presidente do Conselho' }
    ]
  },
  {
    id: 'emp-rs-01',
    cnpj: '01838723000130',
    cnpjFormatado: '01.838.723/0001-30',
    razaoSocial: 'BRF S.A. - UNIDADE INDUSTRIAL SUL',
    nomeFantasia: 'Sadia & Perdigão BRF Agro',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1934-08-18',
    cnaePrincipal: '1012-1/01',
    descricaoCnae: 'Abate de aves e suínos e processamento de carnes',
    segmento: 'USINAS_INDUSTRIA',
    porte: 'GRANDE',
    capitalSocial: 13053000000,
    municipio: 'Marau',
    uf: 'RS',
    regiao: 'Sul',
    ratingCredito: 'AA',
    limiteCreditoSugerido: 90000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Miguel de Souza Gularte', cpfMascarado: '***.229.110-**', cargo: 'Diretor Presidente Global' },
      { nome: 'Marcos Antonio Molina dos Santos', cpfMascarado: '***.744.508-**', cargo: 'Presidente do Conselho' }
    ]
  },

  // =========================================================================
  // CENTRO-OESTE (GOIÁS, MATO GROSSO DO SUL & DISTRITO FEDERAL)
  // =========================================================================
  {
    id: 'emp-go-01',
    cnpj: '02534869000140',
    cnpjFormatado: '02.534.869/0001-40',
    razaoSocial: 'JALLES MACHADO S.A. - ACUCAR E ETANOL',
    nomeFantasia: 'Jalles Machado Biorrefinaria',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1980-09-18',
    cnaePrincipal: '1071-6/00',
    descricaoCnae: 'Fabricação de açúcar em bruto, etanol e energia de biomassa',
    segmento: 'USINAS_INDUSTRIA',
    porte: 'GRANDE',
    capitalSocial: 1650000000,
    municipio: 'Goianésia',
    uf: 'GO',
    regiao: 'Centro-Oeste',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 85000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Otávio Lage de Siqueira Filho', cpfMascarado: '***.502.111-**', cargo: 'Diretor Presidente' },
      { nome: 'Rodrigo Penna de Siqueira', cpfMascarado: '***.889.301-**', cargo: 'Diretor Financeiro / CFO' }
    ]
  },
  {
    id: 'emp-ms-01',
    cnpj: '00623904000173',
    cnpjFormatado: '00.623.904/0001-73',
    razaoSocial: 'ADECOAGRO VALE DO IVINHEMA S.A.',
    nomeFantasia: 'Adecoagro Bioenergia & Grãos',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '2005-04-14',
    cnaePrincipal: '1931-4/00',
    descricaoCnae: 'Usinas de açúcar, álcool anidro e cogeração elétrica',
    segmento: 'USINAS_INDUSTRIA',
    porte: 'GRANDE',
    capitalSocial: 2100000000,
    municipio: 'Ivinhema',
    uf: 'MS',
    regiao: 'Centro-Oeste',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 95000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Renato Junqueira Santos Pereira', cpfMascarado: '***.418.008-**', cargo: 'Vice-Presidente Operações' },
      { nome: 'Mariano Bosch', cpfMascarado: '***.901.888-**', cargo: 'CEO Executivo' }
    ]
  },
  {
    id: 'emp-df-01',
    cnpj: '00000000000191',
    cnpjFormatado: '00.000.000/0001-91',
    razaoSocial: 'BANCO DO BRASIL S.A. - SEDE SBS',
    nomeFantasia: 'Banco do Brasil S.A.',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1808-10-12',
    cnaePrincipal: '6422-1/00',
    descricaoCnae: 'Bancos múltiplos com carteira comercial e crédito rural',
    segmento: 'SERVICOS_TECH',
    porte: 'GRANDE',
    capitalSocial: 90000000000,
    municipio: 'Brasília',
    uf: 'DF',
    regiao: 'Centro-Oeste',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 600000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Tarciana Paula Gomes Medeiros', cpfMascarado: '***.331.784-**', cargo: 'Presidente Executiva', pep: true },
      { nome: 'Geovanne Celso Teixeira', cpfMascarado: '***.990.221-**', cargo: 'Vice-Presidente Financeiro' }
    ]
  },

  // =========================================================================
  // NORDESTE (BAHIA, CEARÁ, PERNAMBUCO & MARANHÃO)
  // =========================================================================
  {
    id: 'emp-ba-01',
    cnpj: '15144013000122',
    cnpjFormatado: '15.144.013/0001-22',
    razaoSocial: 'SUZANO S.A. - COMPLEXO INDUSTRIAL MUCURI',
    nomeFantasia: 'Suzano Papel e Celulose Bahia',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1987-03-20',
    cnaePrincipal: '1710-9/00',
    descricaoCnae: 'Fabricação de celulose e outras pastas para fabricação de papel',
    segmento: 'USINAS_INDUSTRIA',
    porte: 'GRANDE',
    capitalSocial: 19800000000,
    municipio: 'Mucuri',
    uf: 'BA',
    regiao: 'Nordeste',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 175000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Walter Schalka', cpfMascarado: '***.908.418-**', cargo: 'Conselheiro de Administração' },
      { nome: 'David Feffer', cpfMascarado: '***.221.788-**', cargo: 'Presidente do Conselho' }
    ]
  },
  {
    id: 'emp-ce-01',
    cnpj: '07206816000147',
    cnpjFormatado: '07.206.816/0001-47',
    razaoSocial: 'M. DIAS BRANCO S.A. INDUSTRIA E COMERCIO DE ALIMENTOS',
    nomeFantasia: 'M. Dias Branco Alimentos',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1953-05-10',
    cnaePrincipal: '1092-9/00',
    descricaoCnae: 'Fabricação de biscoitos, massas alimentícias e bolachas',
    segmento: 'USINAS_INDUSTRIA',
    porte: 'GRANDE',
    capitalSocial: 3800000000,
    municipio: 'Eusébio',
    uf: 'CE',
    regiao: 'Nordeste',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 80000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Ivens Dias Branco Júnior', cpfMascarado: '***.442.903-**', cargo: 'Diretor Presidente' },
      { nome: 'Consuelo Dias Branco', cpfMascarado: '***.118.703-**', cargo: 'Presidente do Conselho' }
    ]
  },

  // =========================================================================
  // NORTE (PARÁ, AMAZONAS, RONDÔNIA & TOCANTINS)
  // =========================================================================
  {
    id: 'emp-pa-01',
    cnpj: '04227393000109',
    cnpjFormatado: '04.227.393/0001-09',
    razaoSocial: 'ALBRAS - ALUMINIO BRASILEIRO S.A.',
    nomeFantasia: 'Albras Barcarena',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '1978-09-01',
    cnaePrincipal: '2441-5/01',
    descricaoCnae: 'Metalurgia do alumínio e suas ligas primárias',
    segmento: 'USINAS_INDUSTRIA',
    porte: 'GRANDE',
    capitalSocial: 4200000000,
    municipio: 'Barcarena',
    uf: 'PA',
    regiao: 'Norte',
    ratingCredito: 'AAA',
    limiteCreditoSugerido: 125000000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'René Tremblay', cpfMascarado: '***.509.882-**', cargo: 'Presidente Executivo' }
    ]
  },
  {
    id: 'emp-ro-01',
    cnpj: '08123987000115',
    cnpjFormatado: '08.123.987/0001-15',
    razaoSocial: 'FRIGORIFICO RONDONIA EXPORTACOES LTDA',
    nomeFantasia: 'Frigopan Ji-Paraná',
    situacaoCadastral: 'ATIVA',
    dataAbertura: '2012-03-10',
    cnaePrincipal: '1011-2/01',
    descricaoCnae: 'Frigorífico e exportação de carne bovina',
    segmento: 'USINAS_INDUSTRIA',
    porte: 'MEDIO',
    capitalSocial: 28000000,
    municipio: 'Ji-Paraná',
    uf: 'RO',
    regiao: 'Norte',
    ratingCredito: 'AA',
    limiteCreditoSugerido: 14500000,
    statusAlcada: 'LIBERADO',
    socios: [
      { nome: 'Antônio Carlos Rondon', cpfMascarado: '***.728.332-**', cargo: 'Diretor Geral' }
    ]
  }
];

export interface ResumoRegiaoBrasil {
  regiao: string;
  totalEmpresas: number;
  ativas: number;
  inativas: number;
  capitalSocialTotal: number;
  limiteCreditoTotal: number;
  estados: string[];
}

export function getResumoNacional(empresas: EmpresaTerritorial[] = EMPRESAS_BRASIL) {
  const total = empresas.length;
  const ativas = empresas.filter(e => e.situacaoCadastral === 'ATIVA').length;
  const inativas = total - ativas;
  const capitalSocialTotal = empresas.reduce((s, e) => s + e.capitalSocial, 0);
  const limiteCreditoTotal = empresas.reduce((s, e) => s + e.limiteCreditoSugerido, 0);
  const poloTangaraTotal = empresas.filter(e => e.uf === 'MT').length;

  return {
    total,
    ativas,
    inativas,
    percentualAtivas: total > 0 ? ((ativas / total) * 100).toFixed(1) : '0',
    capitalSocialTotal,
    limiteCreditoTotal,
    poloTangaraTotal,
  };
}
