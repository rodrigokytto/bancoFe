/**
 * Triagem em listas restritivas internacionais (PLD/FT), sem custo e sem credencial:
 *  - CSNU/ONU: lista consolidada do Conselho de Segurança. No Brasil o cumprimento é imediato
 *    (Lei 13.810/2019 e Resolução BCB 44/2020): bloqueio de bens de pessoas e entidades listadas.
 *  - OFAC (Tesouro dos EUA): lista SDN, referência usada por bancos correspondentes.
 * As listas são baixadas das fontes oficiais e guardadas em memória por 24 h.
 * A triagem é por nome (as listas não trazem CPF). Coincidência é "possível" até um humano confirmar.
 */
import { normalizarNome } from './validadores.js';

const URL_ONU = 'https://scsanctions.un.org/resources/xml/en/consolidated.xml';
const URL_OFAC = 'https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/SDN.CSV';
const VALIDADE_MS = 24 * 3600 * 1000;
const VAZIAS = new Set(['DE', 'DA', 'DO', 'DAS', 'DOS', 'E', 'AL', 'EL', 'BIN', 'BEN', 'IBN', 'ABU', 'LTDA', 'LTD', 'SA', 'S', 'A', 'ME', 'EPP', 'EIRELI', 'CO', 'INC', 'LLC', 'LIMITED', 'COMPANY', 'CORP', 'CORPORATION', 'THE', 'OF', 'AND', 'COMERCIO', 'SERVICOS']);

/** Palavras significativas do nome (sem conectivos e sufixos societários). */
export function tokensNome(nome) {
  return [...new Set(normalizarNome(nome).split(' ').filter((t) => t.length > 1 && !VAZIAS.has(t)))];
}

const decodificar = (s) => s.replace(/&amp;/g, '&').replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const campo = (bloco, tag) => { const m = bloco.match(new RegExp(`<${tag}>([^<]*)</${tag}>`)); return m ? decodificar(m[1]).trim() : ''; };

/** Lê o XML consolidado da ONU (pessoas e entidades, com apelidos). */
export function lerListaOnu(xml) {
  const itens = [];
  for (const [tipo, tag, tagAlias] of [['pessoa', 'INDIVIDUAL', 'INDIVIDUAL_ALIAS'], ['entidade', 'ENTITY', 'ENTITY_ALIAS']]) {
    const re = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g');
    let m;
    while ((m = re.exec(xml))) {
      const b = m[1];
      const nome = ['FIRST_NAME', 'SECOND_NAME', 'THIRD_NAME', 'FOURTH_NAME'].map((t) => campo(b, t)).filter(Boolean).join(' ');
      if (!nome) continue;
      const apelidos = [...b.matchAll(new RegExp(`<${tagAlias}>([\\s\\S]*?)</${tagAlias}>`, 'g'))]
        .map((a) => campo(a[1], 'ALIAS_NAME')).filter((x) => x && x.length > 3);
      itens.push({ lista: 'ONU', tipo, nome, apelidos, referencia: campo(b, 'REFERENCE_NUMBER'), programa: campo(b, 'UN_LIST_TYPE'), listadoEm: campo(b, 'LISTED_ON') });
    }
  }
  return itens;
}

/** Divide uma linha CSV respeitando aspas. */
function colunasCsv(linha) {
  const out = []; let atual = ''; let aspas = false;
  for (let i = 0; i < linha.length; i += 1) {
    const c = linha[i];
    if (c === '"') { if (aspas && linha[i + 1] === '"') { atual += '"'; i += 1; } else aspas = !aspas; } else if (c === ',' && !aspas) { out.push(atual); atual = ''; } else atual += c;
  }
  out.push(atual);
  return out.map((x) => x.trim());
}

/** Lê o SDN.CSV da OFAC: num, nome, tipo, programa, ..., observações (com "a.k.a."). */
export function lerListaOfac(csv) {
  const itens = [];
  for (const linha of String(csv).split(/\r?\n/)) {
    if (!linha.trim()) continue;
    const c = colunasCsv(linha);
    const nome = c[1];
    if (!nome || nome === '-0-') continue;
    const obs = c[11] && c[11] !== '-0-' ? c[11] : '';
    const apelidos = [...obs.matchAll(/a\.k\.a\. '([^']+)'/g)].map((m) => m[1]).filter((x) => x.length > 3);
    itens.push({ lista: 'OFAC', tipo: /individual/i.test(c[2]) ? 'pessoa' : 'entidade', nome, apelidos, referencia: c[0], programa: c[3] && c[3] !== '-0-' ? c[3] : '' });
  }
  return itens;
}

/** Índice por palavra para não comparar o nome com 20 mil registros. */
export function indexar(itens) {
  const porToken = new Map();
  const nomes = [];
  itens.forEach((item, i) => {
    for (const n of [item.nome, ...item.apelidos]) {
      const toks = tokensNome(n);
      if (!toks.length) continue;
      const idx = nomes.push({ item: i, nome: n, toks }) - 1;
      for (const t of toks) { if (!porToken.has(t)) porToken.set(t, []); porToken.get(t).push(idx); }
    }
  });
  return { itens, nomes, porToken };
}

/**
 * Procura o nome nas listas. "exata": mesmas palavras; "provavel": quase todas as palavras coincidem.
 * Nome com uma palavra só não é triado (geraria falso positivo em massa).
 */
export function triar(indice, nome, { tipo } = {}) {
  const alvo = tokensNome(nome);
  if (alvo.length < 2) return [];
  const contagem = new Map();
  for (const t of alvo) for (const idx of indice.porToken.get(t) || []) contagem.set(idx, (contagem.get(idx) || 0) + 1);
  const melhores = new Map();
  for (const [idx, comuns] of contagem) {
    const n = indice.nomes[idx];
    if (comuns < 2 && n.toks.length > 1) continue;
    const jaccard = comuns / (alvo.length + n.toks.length - comuns);
    const cobertura = comuns / Math.min(alvo.length, n.toks.length);
    if (jaccard < 0.75 && !(cobertura === 1 && comuns >= 3)) continue;
    const item = indice.itens[n.item];
    if (tipo && item.tipo !== tipo) continue;
    const grau = jaccard === 1 ? 'exata' : 'provavel';
    const atual = melhores.get(n.item);
    if (!atual || jaccard > atual.similaridade) melhores.set(n.item, { ...item, nomeCoincidente: n.nome, similaridade: Math.round(jaccard * 100) / 100, grau });
  }
  return [...melhores.values()].sort((a, b) => b.similaridade - a.similaridade).slice(0, 10);
}

let cache = null; // { indice, carregadoEm, fontes }
let carregando = null;

async function baixar(url, fetchImpl) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 60000);
  try {
    const r = await fetchImpl(url, { headers: { 'user-agent': 'BancofeERP/1.0 (+https://kytto.com.br)' }, redirect: 'follow', signal: ctrl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.text();
  } finally { clearTimeout(t); }
}

/** Carrega (ou reaproveita) as duas listas. Se uma fonte falhar, segue com a outra e avisa. */
export async function carregarListas({ fetchImpl = globalThis.fetch, forcar = false } = {}) {
  if (!forcar && cache && Date.now() - cache.carregadoEm < VALIDADE_MS) return cache;
  if (carregando) return carregando;
  carregando = (async () => {
    const [onu, ofac] = await Promise.allSettled([baixar(URL_ONU, fetchImpl).then(lerListaOnu), baixar(URL_OFAC, fetchImpl).then(lerListaOfac)]);
    const fontes = {
      ONU: onu.status === 'fulfilled' ? { ok: true, registros: onu.value.length } : { ok: false, motivo: onu.reason?.message },
      OFAC: ofac.status === 'fulfilled' ? { ok: true, registros: ofac.value.length } : { ok: false, motivo: ofac.reason?.message },
    };
    const itens = [...(onu.value || []), ...(ofac.value || [])];
    if (!itens.length) {
      if (cache) return cache; // mantém a última versão boa
      throw new Error(`listas indisponíveis (ONU: ${fontes.ONU.motivo}; OFAC: ${fontes.OFAC.motivo})`);
    }
    cache = { indice: indexar(itens), carregadoEm: Date.now(), fontes };
    return cache;
  })().finally(() => { carregando = null; });
  return carregando;
}

/** Fonte do dossiê: tria um ou mais nomes (titular, empresa, sócios). */
export async function triagemSancoes(nomes, deps = {}) {
  const alvos = [...new Set((nomes || []).filter(Boolean).map((n) => String(n).trim()))].slice(0, 30);
  if (!alvos.length) return { status: 'nao_aplicavel', resumo: 'Informe o nome para triar nas listas restritivas.', motivo: 'sem nome' };
  let listas;
  try { listas = await carregarListas(deps); } catch (e) { return { status: 'erro', motivo: e.message, resumo: `Falha ao baixar as listas: ${e.message}` }; }
  const ocorrencias = [];
  for (const nome of alvos) for (const o of triar(listas.indice, nome)) ocorrencias.push({ nomeTriado: nome, ...o });
  const achados = ocorrencias.map((o) => ({
    nivel: o.grau === 'exata' ? 'critico' : 'alto',
    codigo: `SANCAO_${o.lista}`,
    texto: `${o.grau === 'exata' ? 'Coincidência exata' : 'Possível coincidência'} de "${o.nomeTriado}" com "${o.nomeCoincidente}" na lista ${o.lista === 'ONU' ? 'do Conselho de Segurança da ONU (Lei 13.810/2019)' : 'SDN da OFAC'}${o.programa ? ` · ${o.programa}` : ''}. Confirme a identidade antes de qualquer operação.`,
  }));
  const parciais = Object.entries(listas.fontes).filter(([, f]) => !f.ok).map(([k]) => k);
  return {
    status: 'consultada',
    resumo: ocorrencias.length ? `${ocorrencias.length} possível(is) coincidência(s) em listas restritivas.` : `Nenhuma coincidência em ${alvos.length} nome(s)${parciais.length ? ` (lista ${parciais.join(', ')} indisponível agora)` : ''}.`,
    dados: { nomesTriados: alvos, ocorrencias, listas: listas.fontes, atualizadasEm: new Date(listas.carregadoEm).toISOString() },
    achados,
  };
}
