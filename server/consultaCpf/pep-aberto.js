/**
 * Lista PEP aberta da CGU (Portal da Transparência · dados abertos), sem chave.
 *
 * O arquivo mensal traz CPF mascarado (***.XXX.XXX-**), nome, função, órgão e datas.
 * Serve para três coisas:
 *  1. confirmar se o titular é PEP (6 dígitos do meio do CPF + nome);
 *  2. checar se cônjuge ou filiação declarados coincidem com um PEP pelo nome completo;
 *  3. levantar INDÍCIOS de parentesco com PEP (sobrenome pouco comum em comum, de preferência
 *     no mesmo município/UF). Indício não é fato: o analista confirma ou descarta, e a decisão
 *     fica registrada. A Circular BCB 3.978/2020 pede atenção a familiares e próximos de PEP.
 */
import { inflateRawSync } from 'node:zlib';
import { normalizarNome, limpar } from './validadores.js';

const BASE = 'https://portaldatransparencia.gov.br/download-de-dados/pep';
const VALIDADE_MS = 24 * 3600 * 1000;
const PARTICULAS = new Set(['DE', 'DA', 'DO', 'DAS', 'DOS', 'E', 'D', 'DI', 'DEL', 'VAN', 'VON', 'JUNIOR', 'JR', 'FILHO', 'FILHA', 'NETO', 'NETA', 'SOBRINHO', 'SEGUNDO', 'TERCEIRO']);
// Sobrenomes muito frequentes no Brasil: compartilhá-los não indica parentesco.
export const COMUNS = new Set(('SILVA SANTOS OLIVEIRA SOUZA SOUSA RODRIGUES FERREIRA ALVES PEREIRA LIMA GOMES COSTA RIBEIRO MARTINS CARVALHO ALMEIDA LOPES SOARES '
  + 'FERNANDES VIEIRA BARBOSA ROCHA DIAS NASCIMENTO ANDRADE MOREIRA NUNES MARQUES MACHADO MENDES FREITAS CARDOSO RAMOS GONCALVES SANTANA TEIXEIRA '
  + 'ARAUJO PINTO CORREIA CORREA CAVALCANTI CAVALCANTE MONTEIRO MOURA BATISTA BEZERRA CUNHA REIS MIRANDA FARIAS FARIA CASTRO JESUS CRUZ MELO MELLO '
  + 'PIRES BARROS SIQUEIRA CAMPOS NOGUEIRA AZEVEDO DUARTE BRITO TAVARES ROCHA FONSECA MEDEIROS FIGUEIREDO PAIVA LEITE COELHO VASCONCELOS MORAES MORAIS '
  + 'SALES SALLES XAVIER QUEIROZ GUIMARAES MATOS MATTOS AGUIAR BORGES MACEDO PACHECO SAMPAIO CAMARGO MOTA MOTTA').split(' '));

let estado = { carregadoEm: 0, competencia: null, registros: [], porMeio: new Map(), porNome: new Map(), porSobrenome: new Map(), carregando: null };

/** Lê o único arquivo de um ZIP (o da CGU vem com um CSV comprimido em deflate). */
export function extrairZipUnico(buf) {
  if (buf.readUInt32LE(0) !== 0x04034b50) throw new Error('arquivo não é ZIP');
  const metodo = buf.readUInt16LE(8);
  let tamanho = buf.readUInt32LE(18);
  const nomeLen = buf.readUInt16LE(26);
  const extraLen = buf.readUInt16LE(28);
  const inicio = 30 + nomeLen + extraLen;
  if (tamanho === 0 || tamanho === 0xffffffff) {
    // Tamanho no diretório central (quando o local header usa data descriptor)
    const fim = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    const central = buf.readUInt32LE(fim + 16);
    tamanho = buf.readUInt32LE(central + 20);
  }
  const dados = buf.subarray(inicio, inicio + tamanho);
  if (metodo === 0) return dados;
  if (metodo === 8) return inflateRawSync(dados);
  throw new Error(`compressão ZIP não suportada (${metodo})`);
}

/** Separa uma linha CSV com ; e aspas. */
function campos(linha) {
  const out = [];
  let atual = '';
  let aspas = false;
  for (let i = 0; i < linha.length; i += 1) {
    const c = linha[i];
    if (c === '"') { if (aspas && linha[i + 1] === '"') { atual += '"'; i += 1; } else aspas = !aspas; } else if (c === ';' && !aspas) { out.push(atual); atual = ''; } else atual += c;
  }
  out.push(atual);
  return out;
}

export const sobrenomes = (nome) => {
  const t = normalizarNome(nome).split(' ').filter((x) => x.length > 1 && !PARTICULAS.has(x));
  return t.slice(1); // o primeiro token é o prenome
};

/** "TANGARA DA SERRA-MT" → { municipio, uf }. Órgão federal fica sem município. */
export function localDoOrgao(orgao) {
  const r = /^(.*\S)\s*-\s*([A-Z]{2})\s*$/.exec(String(orgao || '').trim());
  return r ? { municipio: normalizarNome(r[1]), uf: r[2] } : { municipio: null, uf: null };
}

/** Monta os índices a partir do CSV (Latin-1). */
export function indexarCsv(texto, competencia = null) {
  const linhas = texto.split(/\r?\n/);
  const registros = [];
  const porMeio = new Map();
  const porNome = new Map();
  const porSobrenome = new Map();
  for (let i = 1; i < linhas.length; i += 1) {
    if (!linhas[i]) continue;
    const c = campos(linhas[i]);
    if (c.length < 6) continue;
    const nome = String(c[1]).replace(/^\(CUMULATIVAMENTE\)\s*/i, '');
    const r = {
      cpfMascarado: c[0], meio: limpar(c[0]), nome, nomeNormalizado: normalizarNome(nome),
      funcao: c[3] || c[2], orgao: c[5], inicio: c[6] || null, fim: c[7] || null, fimCarencia: c[8] || null,
      ...localDoOrgao(c[5]),
    };
    registros.push(r);
    if (r.meio.length === 6) { if (!porMeio.has(r.meio)) porMeio.set(r.meio, []); porMeio.get(r.meio).push(r); }
    if (!porNome.has(r.nomeNormalizado)) porNome.set(r.nomeNormalizado, []);
    porNome.get(r.nomeNormalizado).push(r);
    for (const s of new Set(sobrenomes(nome))) {
      if (!porSobrenome.has(s)) porSobrenome.set(s, []);
      porSobrenome.get(s).push(r);
    }
  }
  return { carregadoEm: Date.now(), competencia, registros, porMeio, porNome, porSobrenome, carregando: null };
}

const competencias = (hoje = new Date()) => {
  const out = [];
  for (let k = 1; k <= 3; k += 1) {
    const d = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() - k, 1));
    out.push(`${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  return out;
};

/** Baixa o arquivo mais recente disponível (até 3 meses para trás) e guarda em memória por 24 h. */
export async function carregarPep(deps = {}) {
  if (deps.indice) return deps.indice;
  if (estado.registros.length && Date.now() - estado.carregadoEm < VALIDADE_MS) return estado;
  if (estado.carregando) return estado.carregando;
  const fetchImpl = deps.fetchImpl || fetch;
  estado.carregando = (async () => {
    let ultimoErro = 'sem resposta';
    for (const comp of competencias(deps.hoje)) {
      try {
        const r = await fetchImpl(`${BASE}/${comp}`, { redirect: 'follow', signal: AbortSignal.timeout(60000), headers: { 'user-agent': 'Bancofe-ERP/1.0 (consulta PEP)' } });
        if (!r.ok) { ultimoErro = `HTTP ${r.status} em ${comp}`; continue; }
        const csv = extrairZipUnico(Buffer.from(await r.arrayBuffer()));
        estado = indexarCsv(new TextDecoder('latin1').decode(csv), comp);
        return estado;
      } catch (e) { ultimoErro = e.message; }
    }
    estado.carregando = null;
    throw new Error(`lista PEP indisponível (${ultimoErro})`);
  })();
  return estado.carregando;
}
export const limparCachePep = () => { estado = { carregadoEm: 0, competencia: null, registros: [], porMeio: new Map(), porNome: new Map(), porSobrenome: new Map(), carregando: null }; };

const resumo = (r) => ({ nome: r.nome, cpfMascarado: r.cpfMascarado, funcao: r.funcao, orgao: r.orgao, inicio: r.inicio, fim: r.fim, fimCarencia: r.fimCarencia });

/** Titular é PEP? Exige os 6 dígitos do meio do CPF e nome compatível. */
export function titularPep(indice, { cpf, nome }) {
  const d = limpar(cpf);
  const meio = d.length === 6 ? d : d.slice(3, 9); // aceita CPF completo ou mascarado (***.XXX.XXX-**)
  const nomeN = normalizarNome(nome);
  const porCpf = (indice.porMeio.get(meio) || []).filter((r) => !nomeN || r.nomeNormalizado === nomeN || r.nomeNormalizado.startsWith(nomeN.slice(0, 40)));
  return porCpf.map(resumo);
}

/** Pessoa declarada (cônjuge, mãe, pai, sócio) com nome idêntico a um PEP. */
export function declaradoPep(indice, nome) {
  const n = normalizarNome(nome);
  if (n.split(' ').length < 2) return [];
  return (indice.porNome.get(n) || []).map(resumo);
}

/**
 * Indícios de parentesco com PEP por sobrenome pouco comum.
 * Força: 'moderado' quando há 2+ sobrenomes raros em comum ou 1 raro no mesmo município;
 * 'fraco' quando é 1 sobrenome raro na mesma UF. Fora da UF não entra (ruído demais).
 */
export function indiciosParentescoPep(indice, { nome, municipio = null, uf = null, limite = 20 }) {
  const meus = [...new Set(sobrenomes(nome))].filter((s) => !COMUNS.has(s) && s.length > 2);
  const raros = meus.filter((s) => (indice.porSobrenome.get(s) || []).length <= 60);
  if (!raros.length) return { sobrenomesAnalisados: meus, sobrenomesRaros: [], indicios: [] };
  const mun = municipio ? normalizarNome(municipio) : null;
  const u = uf ? String(uf).toUpperCase() : null;
  const nomeN = normalizarNome(nome);
  const mapa = new Map();
  for (const s of raros) {
    for (const r of indice.porSobrenome.get(s) || []) {
      if (r.nomeNormalizado === nomeN) continue; // o próprio titular já é tratado em titularPep
      const k = `${r.nomeNormalizado}|${r.orgao}`;
      const atual = mapa.get(k) || { r, comuns: new Set() };
      atual.comuns.add(s);
      mapa.set(k, atual);
    }
  }
  const indicios = [];
  for (const { r, comuns } of mapa.values()) {
    const mesmoMunicipio = Boolean(mun && r.municipio && r.municipio === mun);
    const mesmaUf = Boolean(u && r.uf === u);
    let forca = null;
    if (comuns.size >= 2 && (mesmaUf || !u)) forca = 'moderado';
    else if (mesmoMunicipio) forca = 'moderado';
    else if (mesmaUf) forca = 'fraco';
    if (!forca) continue;
    indicios.push({ ...resumo(r), sobrenomesEmComum: [...comuns], mesmoMunicipio, mesmaUf, forca });
  }
  indicios.sort((a, b) => (a.forca === b.forca ? b.sobrenomesEmComum.length - a.sobrenomesEmComum.length : a.forca === 'moderado' ? -1 : 1));
  return { sobrenomesAnalisados: meus, sobrenomesRaros: raros, indicios: indicios.slice(0, limite), total: indicios.length };
}
