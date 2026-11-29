/**
 * Motor de Monitoramento Automático de QSA, PEP e Sanções Governamentais — ERP BancoFé.
 * 
 * Monitora proativamente alterações em:
 * 1. Quadro de Sócios e Administradores (QSA): entradas, saídas e alterações de cargos/administração.
 * 2. Pessoas Expostas Politicamente (PEP): inclusões de sócios na base oficial da CGU.
 * 3. Sanções Governamentais: inclusões de sócios ou empresa no CEIS, CNEP, CEPIM, TCU e ONU/OFAC.
 * 
 * Integração direta com a Central de Notificações do ERP e esteira da Mesa de Crédito e Compliance.
 */

import crypto from 'crypto';
import { normalizarNome, limpar, formatarCnpj } from './validadores.js';
import { titularPep } from './pep-aberto.js';

export const TIPOS_ALERTA = {
  QSA_NOVO_SOCIO: {
    tipo: 'QSA_NOVO_SOCIO',
    rotulo: 'Novo Sócio Entrante',
    severidadePadrao: 'alto',
    categoria: 'QSA',
    icone: '👥',
  },
  QSA_SOCIO_SAINTE: {
    tipo: 'QSA_SOCIO_SAINTE',
    rotulo: 'Sócio Desligado / Saída',
    severidadePadrao: 'medio',
    categoria: 'QSA',
    icone: '🚪',
  },
  QSA_ALTERACAO_CARGO: {
    tipo: 'QSA_ALTERACAO_CARGO',
    rotulo: 'Alteração de Cargo / Administração',
    severidadePadrao: 'alto',
    categoria: 'QSA',
    icone: '👔',
  },
  PEP_INCLUSAO_SOCIO: {
    tipo: 'PEP_INCLUSAO_SOCIO',
    rotulo: 'Inclusão de Sócio em Lista PEP (CGU)',
    severidadePadrao: 'alto',
    categoria: 'PEP',
    icone: '🏛️',
  },
  SANCAO_CEIS_INCLUSAO: {
    tipo: 'SANCAO_CEIS_INCLUSAO',
    rotulo: 'Inclusão em Sanção CEIS (CGU)',
    severidadePadrao: 'critico',
    categoria: 'SANCOES',
    icone: '🚫',
  },
  SANCAO_CNEP_INCLUSAO: {
    tipo: 'SANCAO_CNEP_INCLUSAO',
    rotulo: 'Inclusão no CNEP (Lei Anticorrupção)',
    severidadePadrao: 'critico',
    categoria: 'SANCOES',
    icone: '⚖️',
  },
  SANCAO_CEPIM_INCLUSAO: {
    tipo: 'SANCAO_CEPIM_INCLUSAO',
    rotulo: 'Inclusão no CEPIM (Entidades Impedidas)',
    severidadePadrao: 'critico',
    categoria: 'SANCOES',
    icone: '⛔',
  },
  SANCAO_TCU_INCLUSAO: {
    tipo: 'SANCAO_TCU_INCLUSAO',
    rotulo: 'Inclusão no TCU (Contas Irregulares / Inabilitados)',
    severidadePadrao: 'critico',
    categoria: 'SANCOES',
    icone: '⚠️',
  },
  SANCAO_OFAC_ONU_INCLUSAO: {
    tipo: 'SANCAO_OFAC_ONU_INCLUSAO',
    rotulo: 'Apontamento em Lista Internacional (ONU/OFAC)',
    severidadePadrao: 'critico',
    categoria: 'SANCOES',
    icone: '🌐',
  },
  QSA_VARIACAO_CAPITAL: {
    tipo: 'QSA_VARIACAO_CAPITAL',
    rotulo: 'Alteração Relevante de Capital Social',
    severidadePadrao: 'medio',
    categoria: 'QSA',
    icone: '💰',
  },
};

export const STATUS_ALERTA = {
  PENDENTE: 'pendente',
  RECONHECIDO: 'reconhecido',
  DESPACHADO_MESA_CREDITO: 'despachado_mesa_credito',
  ARQUIVADO: 'arquivado',
};

/** Normaliza chave de identificação de sócio (Nome sem acentos + trecho de CPF se disponível) */
export function chaveSocio(s) {
  const nomeNorm = normalizarNome(s.nome || '');
  const doc = limpar(s.documentoMascarado || s.cnpj_cpf_do_socio || '');
  return `${nomeNorm}#${doc}`;
}

/** Verifica se a qualificação indica poder de administração/representação */
export function ehAdministrador(qualificacao) {
  const q = String(qualificacao || '').toLowerCase();
  return (
    q.includes('administrador') ||
    q.includes('diretor') ||
    q.includes('presidente') ||
    q.includes('socio-administrador') ||
    q.includes('sócio-administrador') ||
    q.includes('gerente') ||
    q.includes('gestor')
  );
}

/**
 * Cria snapshot estruturado de QSA e Risco a partir dos dados do dossiê da empresa.
 */
export function extrairSnapshotSocietario(empresa, dossie = null) {
  if (!empresa) return null;
  const socios = (empresa.socios || []).map((s) => {
    let ehPep = Boolean(s.ehPep || (s.pep && s.pep.length > 0));
    let pepInfo = Array.isArray(s.pep) ? s.pep : [];
    if (!ehPep && s.nome) {
      try {
        const p = titularPep(s.nome);
        if (p && p.length > 0) {
          ehPep = true;
          pepInfo = p;
        }
      } catch {}
    }
    const admin = ehAdministrador(s.qualificacao);
    return {
      nome: s.nome || 'Sócio não identificado',
      qualificacao: s.qualificacao || 'Sócio',
      entrada: s.entrada || s.data_entrada_sociedade || null,
      faixaEtaria: s.faixaEtaria || s.faixa_etaria || null,
      documentoMascarado: s.documentoMascarado || s.cnpj_cpf_do_socio || null,
      pessoaJuridica: Boolean(s.pessoaJuridica),
      administrador: admin,
      ehPep,
      pep: pepInfo,
      sancoes: Array.isArray(s.sancoes) ? s.sancoes : [],
    };
  });

  return {
    cnpj: limpar(empresa.cnpj || dossie?.cnpj || ''),
    razaoSocial: empresa.razaoSocial || dossie?.nome || 'Empresa',
    capitalSocial: Number(empresa.capitalSocial) || 0,
    situacaoCadastral: empresa.situacao || 'ATIVA',
    dataSnapshot: new Date().toISOString(),
    socios,
    totalSocios: socios.length,
    totalAdministradores: socios.filter((s) => s.administrador).length,
    totalPep: socios.filter((s) => s.ehPep).length,
    totalSancoes: socios.filter((s) => s.sancoes.length > 0).length,
    nivelAlertaGeral: dossie?.nivelAlerta || 'nenhum',
  };
}

/**
 * Motor de Diff: Compara dois snapshots e identifica todas as alterações societárias e de risco.
 */
export function compararSnapshotsSocietarios(anterior, novo, { empresaId = 'global' } = {}) {
  const alertas = [];
  if (!anterior || !novo) return alertas;

  const cnpj = novo.cnpj || anterior.cnpj;
  const cnpjFormatado = formatarCnpj(cnpj);
  const razaoSocial = novo.razaoSocial || anterior.razaoSocial;

  const mapaAnterior = new Map(anterior.socios.map((s) => [chaveSocio(s), s]));
  const mapaNovo = new Map(novo.socios.map((s) => [chaveSocio(s), s]));

  // 1. Identificar Novos Sócios Entrantes no QSA
  for (const [chave, socioNovo] of mapaNovo.entries()) {
    if (!mapaAnterior.has(chave)) {
      // Sócio que não existia no snapshot anterior
      const ehAdmin = socioNovo.administrador;
      let severidade = ehAdmin ? 'alto' : 'medio';
      if (socioNovo.ehPep || (socioNovo.sancoes && socioNovo.sancoes.length > 0)) {
        severidade = 'critico';
      }

      const desc = socioNovo.ehPep
        ? `Entrada do novo sócio(a) ${socioNovo.nome} (${socioNovo.qualificacao}), identificado na lista oficial de PEP da CGU.`
        : `Inclusão do novo sócio(a) ${socioNovo.nome} (${socioNovo.qualificacao}) no QSA da empresa.`;

      const acao = ehAdmin
        ? 'Avaliar poderes de gestão e representação legal na mesa de crédito. Reavaliar risco cadastral da PJ.'
        : 'Registrar entrada de novo cotista no cadastro societário permanente.';

      alertas.push({
        id: `alt-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        cnpj,
        cnpjFormatado,
        razaoSocial,
        empresaId,
        tipo: TIPOS_ALERTA.QSA_NOVO_SOCIO.tipo,
        categoria: TIPOS_ALERTA.QSA_NOVO_SOCIO.categoria,
        icone: TIPOS_ALERTA.QSA_NOVO_SOCIO.icone,
        severidade,
        titulo: `Novo Sócio no QSA: ${socioNovo.nome} (${socioNovo.qualificacao})`,
        descricao: desc,
        acaoRecomendada: acao,
        socioAfetado: {
          nome: socioNovo.nome,
          qualificacao: socioNovo.qualificacao,
          documentoMascarado: socioNovo.documentoMascarado,
          administrador: socioNovo.administrador,
          ehPep: socioNovo.ehPep,
          entrada: socioNovo.entrada,
        },
        detalhesDiff: {
          tipo: 'ENTRADA_SOCIO',
          antes: null,
          depois: socioNovo,
        },
        criadoEm: new Date().toISOString(),
        status: STATUS_ALERTA.PENDENTE,
        historico: [
          {
            acao: 'ALERTA_GERADO_AUTOMATICO',
            em: new Date().toISOString(),
            por: 'Robô de Monitoramento QSA BancoFé',
            observacao: `Detectada entrada de sócio na base da Receita Federal.`,
          },
        ],
      });
    }
  }

  // 2. Identificar Sócios Saintes / Removidos do QSA
  for (const [chave, socioAntigo] of mapaAnterior.entries()) {
    if (!mapaNovo.has(chave)) {
      const eraAdmin = socioAntigo.administrador;
      const severidade = eraAdmin ? 'alto' : 'medio';

      alertas.push({
        id: `alt-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        cnpj,
        cnpjFormatado,
        razaoSocial,
        empresaId,
        tipo: TIPOS_ALERTA.QSA_SOCIO_SAINTE.tipo,
        categoria: TIPOS_ALERTA.QSA_SOCIO_SAINTE.categoria,
        icone: TIPOS_ALERTA.QSA_SOCIO_SAINTE.icone,
        severidade,
        titulo: `Saída do Sócio do QSA: ${socioAntigo.nome}`,
        descricao: `O sócio(a) ${socioAntigo.nome} (${socioAntigo.qualificacao}) foi desvinculado do quadro societário na Receita Federal.`,
        acaoRecomendada: eraAdmin
          ? 'Verificar se houve rescisão de poderes ou alteração de contrato social que afete garantias ou assinaturas de operações vigentes.'
          : 'Atualizar ficha cadastral e histórico societário do cliente.',
        socioAfetado: {
          nome: socioAntigo.nome,
          qualificacao: socioAntigo.qualificacao,
          documentoMascarado: socioAntigo.documentoMascarado,
          administrador: socioAntigo.administrador,
          ehPep: socioAntigo.ehPep,
        },
        detalhesDiff: {
          tipo: 'SAIDA_SOCIO',
          antes: socioAntigo,
          depois: null,
        },
        criadoEm: new Date().toISOString(),
        status: STATUS_ALERTA.PENDENTE,
        historico: [
          {
            acao: 'ALERTA_GERADO_AUTOMATICO',
            em: new Date().toISOString(),
            por: 'Robô de Monitoramento QSA BancoFé',
            observacao: `Detectada desvinculação de sócio do QSA da empresa.`,
          },
        ],
      });
    }
  }

  // 3. Alteração de Qualificação / Cargo de Sócios Permanentes
  for (const [chave, socioNovo] of mapaNovo.entries()) {
    if (mapaAnterior.has(chave)) {
      const socioAntigo = mapaAnterior.get(chave);

      if (socioAntigo.qualificacao !== socioNovo.qualificacao) {
        const virouAdmin = !socioAntigo.administrador && socioNovo.administrador;
        const deixouAdmin = socioAntigo.administrador && !socioNovo.administrador;
        const severidade = virouAdmin || deixouAdmin ? 'alto' : 'medio';

        const desc = virouAdmin
          ? `O sócio ${socioNovo.nome} foi promovido para cargo de administração/direção (${socioNovo.qualificacao}), passando a ter poderes de representação legal.`
          : `Alteração de qualificação societária de "${socioAntigo.qualificacao}" para "${socioNovo.qualificacao}".`;

        alertas.push({
          id: `alt-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          cnpj,
          cnpjFormatado,
          razaoSocial,
          empresaId,
          tipo: TIPOS_ALERTA.QSA_ALTERACAO_CARGO.tipo,
          categoria: TIPOS_ALERTA.QSA_ALTERACAO_CARGO.categoria,
          icone: TIPOS_ALERTA.QSA_ALTERACAO_CARGO.icone,
          severidade,
          titulo: `Alteração de Cargo: ${socioNovo.nome} (${socioAntigo.qualificacao} ➔ ${socioNovo.qualificacao})`,
          descricao: desc,
          acaoRecomendada: virouAdmin
            ? 'Exigir certidões negativas pessoais do novo administrador e conferir procurações / contrato social.'
            : 'Conferir ata societária e certificar novo responsável legal.',
          socioAfetado: {
            nome: socioNovo.nome,
            qualificacaoAnterior: socioAntigo.qualificacao,
            qualificacaoNova: socioNovo.qualificacao,
            documentoMascarado: socioNovo.documentoMascarado,
            administrador: socioNovo.administrador,
          },
          detalhesDiff: {
            tipo: 'ALTERACAO_CARGO',
            antes: socioAntigo.qualificacao,
            depois: socioNovo.qualificacao,
          },
          criadoEm: new Date().toISOString(),
          status: STATUS_ALERTA.PENDENTE,
          historico: [
            {
              acao: 'ALERTA_GERADO_AUTOMATICO',
              em: new Date().toISOString(),
              por: 'Robô de Monitoramento QSA BancoFé',
              observacao: `Mudança de cargo societário registrada na Receita Federal.`,
            },
          ],
        });
      }

      // 4. Inclusão de Sócio em Lista de PEP (CGU)
      if (!socioAntigo.ehPep && socioNovo.ehPep) {
        const pepDet = socioNovo.pep?.[0] || {};
        alertas.push({
          id: `alt-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          cnpj,
          cnpjFormatado,
          razaoSocial,
          empresaId,
          tipo: TIPOS_ALERTA.PEP_INCLUSAO_SOCIO.tipo,
          categoria: TIPOS_ALERTA.PEP_INCLUSAO_SOCIO.categoria,
          icone: TIPOS_ALERTA.PEP_INCLUSAO_SOCIO.icone,
          severidade: TIPOS_ALERTA.PEP_INCLUSAO_SOCIO.severidadePadrao,
          titulo: `🚨 Sócio Incluído em Lista PEP (CGU): ${socioNovo.nome}`,
          descricao: `O sócio(a) ${socioNovo.nome} (${socioNovo.qualificacao}) foi identificado como Pessoa Exposta Politicamente na base pública da CGU: ${pepDet.funcao || 'Função Pública'} (${pepDet.orgao || 'Governo'}).`,
          acaoRecomendada: 'Submeter o dossiê imediatamente ao Comitê de Compliance e PLD/FT conforme Circular BACEN 3.978/2020. Exigir aprovação de alçada executiva.',
          socioAfetado: {
            nome: socioNovo.nome,
            qualificacao: socioNovo.qualificacao,
            documentoMascarado: socioNovo.documentoMascarado,
            administrador: socioNovo.administrador,
            pep: socioNovo.pep,
          },
          detalhesDiff: {
            tipo: 'INCLUSAO_PEP',
            antes: false,
            depois: socioNovo.pep,
          },
          criadoEm: new Date().toISOString(),
          status: STATUS_ALERTA.PENDENTE,
          historico: [
            {
              acao: 'ALERTA_GERADO_AUTOMATICO',
              em: new Date().toISOString(),
              por: 'Robô de Monitoramento PEP CGU BancoFé',
              observacao: `Identificado apontamento ativo na base aberta de PEP da Controladoria-Geral da União.`,
            },
          ],
        });
      }

      // 5. Inclusão de Sócio em Sanções
      const sancoesAntigas = new Set((socioAntigo.sancoes || []).map((x) => x.codigo || x.tipo));
      for (const sancaoNova of socioNovo.sancoes || []) {
        const cod = sancaoNova.codigo || sancaoNova.tipo;
        if (!sancoesAntigas.has(cod)) {
          alertas.push({
            id: `alt-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
            cnpj,
            cnpjFormatado,
            razaoSocial,
            empresaId,
            tipo: sancaoNova.tipo || TIPOS_ALERTA.SANCAO_CEIS_INCLUSAO.tipo,
            categoria: 'SANCOES',
            icone: '🚫',
            severidade: 'critico',
            titulo: `🚫 Sanção Identificada para o Sócio: ${socioNovo.nome}`,
            descricao: `O sócio ${socioNovo.nome} recebeu restrição oficial: ${sancaoNova.descricao || sancaoNova.resumo || cod}.`,
            acaoRecomendada: 'BLOQUEIO PREVENTIVO: Encaminhar para a Mesa de Risco para reavaliação de crédito e bloqueio cautelar.',
            socioAfetado: socioNovo,
            detalhesDiff: {
              tipo: 'NOVA_SANCAO_SOCIO',
              antes: null,
              depois: sancaoNova,
            },
            criadoEm: new Date().toISOString(),
            status: STATUS_ALERTA.PENDENTE,
            historico: [
              {
                acao: 'ALERTA_GERADO_AUTOMATICO',
                em: new Date().toISOString(),
                por: 'Robô de Sanções Federais BancoFé',
                observacao: `Inclusão em cadastro sancionador público detectada.`,
              },
            ],
          });
        }
      }
    }
  }

  // 6. Variação Substancial de Capital Social (> 50% de alteração)
  if (anterior.capitalSocial > 0 && novo.capitalSocial > 0) {
    const diff = Math.abs(novo.capitalSocial - anterior.capitalSocial);
    const variacaoPct = diff / anterior.capitalSocial;
    if (variacaoPct >= 0.5) {
      const aumento = novo.capitalSocial > anterior.capitalSocial;
      alertas.push({
        id: `alt-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        cnpj,
        cnpjFormatado,
        razaoSocial,
        empresaId,
        tipo: TIPOS_ALERTA.QSA_VARIACAO_CAPITAL.tipo,
        categoria: TIPOS_ALERTA.QSA_VARIACAO_CAPITAL.categoria,
        icone: TIPOS_ALERTA.QSA_VARIACAO_CAPITAL.icone,
        severidade: 'medio',
        titulo: `Alteração de Capital Social: ${aumento ? 'Aumento' : 'Redução'} de ${(variacaoPct * 100).toFixed(0)}%`,
        descricao: `Capital social alterado de R$ ${anterior.capitalSocial.toLocaleString('pt-BR')} para R$ ${novo.capitalSocial.toLocaleString('pt-BR')}.`,
        acaoRecomendada: 'Solicitar alteração contratual consolidada registrada na Junta Comercial.',
        detalhesDiff: {
          tipo: 'VARIACAO_CAPITAL',
          antes: anterior.capitalSocial,
          depois: novo.capitalSocial,
        },
        criadoEm: new Date().toISOString(),
        status: STATUS_ALERTA.PENDENTE,
        historico: [
          {
            acao: 'ALERTA_GERADO_AUTOMATICO',
            em: new Date().toISOString(),
            por: 'Robô de Monitoramento QSA BancoFé',
            observacao: `Variação expressiva de capital identificada na Receita Federal.`,
          },
        ],
      });
    }
  }

  return alertas;
}

/**
 * Garante que as estruturas de monitoramento existem no estado persistido do banco de dados.
 */
export function garantirEstadoMonitoramento(db) {
  const d = db();
  d.monitoramentoCnpj = d.monitoramentoCnpj || {};
  d.alertasMonitoramento = d.alertasMonitoramento || [];
  d.notificacoes = d.notificacoes || [];
  return d;
}

/**
 * Ativa ou atualiza o monitoramento automático de um CNPJ.
 */
export function ativarMonitoramento(db, cnpjRaw, { frequencia = 'diario', empresaId = 'global', usuario = 'Sistema' } = {}) {
  const cnpj = limpar(cnpjRaw);
  if (cnpj.length !== 14) throw new Error('CNPJ inválido');

  const d = garantirEstadoMonitoramento(db);
  const cadastro = (d.cadastrosCnpj || {})[cnpj];
  const ultimoDossie = (d.consultasCpf || []).find((c) => c.tipo === 'cnpj' && limpar(c.cpfMascarado || '') === cnpj);

  const snapshotAtual = cadastro?.ultimoSnapshot || extrairSnapshotSocietario(cadastro || ultimoDossie?.empresa, ultimoDossie);

  const agora = new Date();
  const proxima = new Date(agora);
  if (frequencia === 'diario') proxima.setDate(proxima.getDate() + 1);
  else if (frequencia === 'semanal') proxima.setDate(proxima.getDate() + 7);
  else proxima.setMonth(proxima.getMonth() + 1);

  d.monitoramentoCnpj[cnpj] = {
    cnpj,
    cnpjFormatado: formatarCnpj(cnpj),
    razaoSocial: cadastro?.razaoSocial || ultimoDossie?.nome || 'Empresa Monitorada',
    ativo: true,
    frequencia,
    empresaId,
    criadoEm: d.monitoramentoCnpj[cnpj]?.criadoEm || agora.toISOString(),
    criadoPor: usuario,
    ultimaVarredura: agora.toISOString(),
    proximaVarredura: proxima.toISOString(),
    status: 'ok',
    totalAlertasGerados: d.monitoramentoCnpj[cnpj]?.totalAlertasGerados || 0,
    ultimoSnapshot: snapshotAtual,
  };

  return d.monitoramentoCnpj[cnpj];
}

/**
 * Desativa o monitoramento de um CNPJ.
 */
export function desativarMonitoramento(db, cnpjRaw, usuario = 'Sistema') {
  const cnpj = limpar(cnpjRaw);
  const d = garantirEstadoMonitoramento(db);
  if (d.monitoramentoCnpj[cnpj]) {
    d.monitoramentoCnpj[cnpj].ativo = false;
    d.monitoramentoCnpj[cnpj].desativadoEm = new Date().toISOString();
    d.monitoramentoCnpj[cnpj].desativadoPor = usuario;
    return d.monitoramentoCnpj[cnpj];
  }
  return null;
}

/**
 * Lista empresas monitoradas com KPIs operacionais.
 */
export function listarEmpresasMonitoradas(db, { empresaId = null } = {}) {
  const d = garantirEstadoMonitoramento(db);
  let lista = Object.values(d.monitoramentoCnpj || {});
  if (empresaId && empresaId !== 'global') {
    lista = lista.filter((m) => m.empresaId === empresaId || m.empresaId === 'global');
  }

  // Anexa contagem de alertas pendentes por empresa
  const contagemAlertas = {};
  for (const alt of d.alertasMonitoramento || []) {
    if (alt.status === STATUS_ALERTA.PENDENTE) {
      contagemAlertas[alt.cnpj] = (contagemAlertas[alt.cnpj] || 0) + 1;
    }
  }

  return lista.map((m) => ({
    ...m,
    alertasPendentes: contagemAlertas[m.cnpj] || 0,
  }));
}

/**
 * Lista alertas gerados com filtros avançados de compliance.
 */
export function listarAlertas(db, { status = null, severidade = null, categoria = null, cnpj = null, limit = 100 } = {}) {
  const d = garantirEstadoMonitoramento(db);
  let lista = [...(d.alertasMonitoramento || [])];

  if (cnpj) {
    const cLimpo = limpar(cnpj);
    lista = lista.filter((a) => a.cnpj === cLimpo);
  }
  if (status) {
    lista = lista.filter((a) => a.status === status);
  }
  if (severidade) {
    lista = lista.filter((a) => a.severidade === severidade);
  }
  if (categoria) {
    lista = lista.filter((a) => a.categoria === categoria);
  }

  // Ordena por data decrescente
  lista.sort((a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime());
  return lista.slice(0, limit);
}

/**
 * Despacha um alerta para a Mesa de Crédito, reconhece ou arquiva.
 */
export function despacharAlerta(db, alertaId, { decisao, observacao = '', usuario = 'Administrador Bancofe' }) {
  const d = garantirEstadoMonitoramento(db);
  const alerta = (d.alertasMonitoramento || []).find((a) => a.id === alertaId);
  if (!alerta) throw new Error('Alerta não encontrado');

  const agora = new Date().toISOString();
  alerta.status = decisao;
  alerta.decisao = decisao;
  alerta.atualizadoEm = agora;

  if (decisao === STATUS_ALERTA.DESPACHADO_MESA_CREDITO || decisao === 'mesa_credito' || decisao === 'compliance' || decisao === 'despachado') {
    const destinoNome = decisao === 'compliance' ? 'Mesa de Compliance & PLD' : 'Mesa de Crédito & Compliance';
    alerta.despachadoPara = destinoNome;
    alerta.despachadoEm = agora;
    alerta.despachadoPor = usuario;
    alerta.despacho = {
      destino: decisao === 'compliance' ? 'compliance' : 'mesa_credito',
      despachadoEm: agora,
      despachadoPor: usuario,
      observacao,
    };
  } else if (decisao === STATUS_ALERTA.RECONHECIDO) {
    alerta.reconhecidoEm = agora;
    alerta.reconhecidoPor = usuario;
  } else if (decisao === STATUS_ALERTA.ARQUIVADO) {
    alerta.arquivadoEm = agora;
    alerta.arquivadoPor = usuario;
  }

  alerta.historico = alerta.historico || [];
  alerta.historico.push({
    acao: `ALERTA_${decisao.toUpperCase()}`,
    em: agora,
    por: usuario,
    observacao: observacao || `Decisão registrada pelo operador: ${decisao}`,
  });

  return alerta;
}

/**
 * Converte um alerta interno em notificação oficial para o sino do ERP.
 */
export function registrarNotificacaoSino(d, alerta) {
  d.notificacoes = d.notificacoes || [];
  const notifId = `notif-${alerta.id}`;

  // Evita duplicação de notificação
  if (d.notificacoes.some((n) => n.id === notifId)) return;

  d.notificacoes.unshift({
    id: notifId,
    category: alerta.severidade === 'critico' ? 'SCR_BACEN' : 'CREDITO',
    title: alerta.titulo,
    description: `${alerta.razaoSocial} (${alerta.cnpjFormatado}): ${alerta.descricao}`,
    timeAgo: 'agora',
    read: false,
    actionUrl: `/admin/consulta-cpf?cnpj=${alerta.cnpj}&aba=alertas`,
    actionLabel: 'Despachar Alerta',
    severity: alerta.severidade === 'critico' ? 'warning' : 'info',
    criado_em: alerta.criadoEm,
  });

  // Limite razoável de histórico de notificações do sino
  if (d.notificacoes.length > 200) {
    d.notificacoes = d.notificacoes.slice(0, 200);
  }
}

/**
 * Executa a varredura pericial de um CNPJ comparando com o snapshot anterior.
 */
export async function processarVarreduraCnpj(db, cnpjRaw, { fnConsultarCnpj, usuario = 'Robô de Monitoramento' }) {
  const cnpj = limpar(cnpjRaw);
  const d = garantirEstadoMonitoramento(db);
  const config = d.monitoramentoCnpj[cnpj];
  if (!config) throw new Error('CNPJ não cadastrado no monitoramento');

  const snapshotAnterior = config.ultimoSnapshot;

  // Consulta atualizada da Receita Federal + CGU + Sanções
  const dossieNovo = await fnConsultarCnpj(cnpj, { finalidade: 'pld_kyc', consentimento: true });
  const snapshotNovo = extrairSnapshotSocietario(dossieNovo.empresa, dossieNovo);

  // Executa o diff inteligente
  const novosAlertas = snapshotAnterior
    ? compararSnapshotsSocietarios(snapshotAnterior, snapshotNovo, { empresaId: config.empresaId })
    : [];

  // Registra alertas novos
  for (const alt of novosAlertas) {
    d.alertasMonitoramento.unshift(alt);
    registrarNotificacaoSino(d, alt);
    config.totalAlertasGerados = (config.totalAlertasGerados || 0) + 1;
    if (alt.categoria === 'SANCOES' || alt.tipo?.startsWith('SANCAO_')) {
      acionarBloqueioPreventivoAlcada(db, cnpj, alt);
    }
  }

  // Atualiza metadados do monitoramento
  config.ultimaVarredura = new Date().toISOString();
  config.ultimoSnapshot = snapshotNovo;
  if (novosAlertas.some((a) => a.severidade === 'critico')) {
    config.status = 'alerta_critico';
  } else if (novosAlertas.some((a) => a.severidade === 'alto')) {
    config.status = 'alerta_alto';
  } else if (novosAlertas.length > 0) {
    config.status = 'alerta_medio';
  } else {
    config.status = 'ok';
  }

  return {
    cnpj,
    cnpjFormatado: config.cnpjFormatado,
    razaoSocial: config.razaoSocial,
    alertasGerados: novosAlertas.length,
    novosAlertas,
    totalSocios: snapshotNovo.totalSocios,
    totalPep: snapshotNovo.totalPep,
  };
}

/**
 * Permite simulação segura de evento societário/regulatório (ideal para testes, homologação e auditoria).
 */
export function simularEventoMonitoramento(db, cnpjRaw, { tipoEvento, dados = {}, usuario = 'Auditoria Interna' }) {
  const cnpj = limpar(cnpjRaw);
  const d = garantirEstadoMonitoramento(db);
  const config = d.monitoramentoCnpj[cnpj];
  if (!config || !config.ultimoSnapshot) {
    // Se ainda não existia, cria snapshot base com a empresa Banco do Brasil ou Holding BancoFé
    ativarMonitoramento(db, cnpj, { frequencia: 'diario', usuario });
  }

  const mon = d.monitoramentoCnpj[cnpj];
  const baseSnap = mon.ultimoSnapshot || {
    cnpj,
    razaoSocial: mon.razaoSocial || 'Empresa Monitorada',
    capitalSocial: 1000000,
    socios: [],
    totalSocios: 0,
    totalAdministradores: 0,
    totalPep: 0,
    totalSancoes: 0,
    dataSnapshot: new Date().toISOString(),
  };
  const snapAnterior = JSON.parse(JSON.stringify(baseSnap));
  const snapNovo = JSON.parse(JSON.stringify(baseSnap));
  snapNovo.socios = snapNovo.socios || [];
  snapAnterior.socios = snapAnterior.socios || [];

  // Garantir que haja ao menos um sócio base no snapshot para mutações
  if (snapNovo.socios.length === 0 && (tipoEvento.includes('PEP') || tipoEvento.includes('SANCAO') || tipoEvento.includes('CARGO') || tipoEvento.includes('SAINTE'))) {
    const socioBase = {
      nome: dados.nomeSocio || dados.nome || 'CARLOS EDUARDO MENDES',
      qualificacao: dados.cargo || 'Diretor Vice-Presidente',
      entrada: '2023-01-15',
      faixaEtaria: 'Entre 41 a 50 anos',
      documentoMascarado: dados.cpfSocio || dados.documentoMascarado || '***.456.789-**',
      pessoaJuridica: false,
      administrador: true,
      ehPep: false,
      pep: [],
      sancoes: [],
    };
    snapAnterior.socios.push(JSON.parse(JSON.stringify(socioBase)));
    snapAnterior.totalSocios = 1;
    snapAnterior.totalAdministradores = 1;
    snapNovo.socios.push(JSON.parse(JSON.stringify(socioBase)));
    snapNovo.totalSocios = 1;
    snapNovo.totalAdministradores = 1;
  }

  if (tipoEvento === 'NOVO_SOCIO_ADMIN' || tipoEvento === 'QSA_NOVO_SOCIO') {
    const novoSocio = {
      nome: dados.nomeSocio || dados.nome || 'CARLOS EDUARDO DE ALBUQUERQUE',
      qualificacao: dados.cargo || dados.qualificacao || 'Sócio-Administrador',
      entrada: new Date().toISOString().split('T')[0],
      faixaEtaria: 'Entre 41 a 50 anos',
      documentoMascarado: dados.cpfSocio || dados.documentoMascarado || '***.892.118-**',
      pessoaJuridica: false,
      administrador: true,
      ehPep: false,
      pep: [],
      sancoes: [],
    };
    snapNovo.socios.push(novoSocio);
    snapNovo.totalSocios += 1;
    snapNovo.totalAdministradores += 1;
  } else if (tipoEvento === 'SOCIO_VIROU_PEP' || tipoEvento === 'PEP_INCLUSAO_SOCIO') {
    // Pega o primeiro sócio e o transforma em PEP
    if (snapNovo.socios.length > 0) {
      const s = snapNovo.socios[0];
      if (dados.nomeSocio || dados.nome) s.nome = dados.nomeSocio || dados.nome;
      s.ehPep = true;
      s.pep = [
        {
          funcao: dados.detalhes || dados.funcao || 'Secretário Municipal de Finanças',
          orgao: dados.orgao || 'Prefeitura Municipal de Tangará da Serra / MT',
          inicio: '2025-01-01',
          fim: null,
        },
      ];
      snapNovo.totalPep += 1;
    }
  } else if (tipoEvento === 'SOCIO_SANCAO_CEIS' || tipoEvento === 'SANCAO_GOVERNAMENTAL_SOCIO') {
    // Pega o primeiro sócio e aplica sanção CEIS
    if (snapNovo.socios.length > 0) {
      const s = snapNovo.socios[0];
      if (dados.nomeSocio || dados.nome) s.nome = dados.nomeSocio || dados.nome;
      s.sancoes = [
        {
          codigo: 'CEIS_IMPEDIMENTO_LICITAR',
          tipo: 'SANCAO_CEIS_INCLUSAO',
          descricao: dados.detalhes || 'Suspensão temporária de participação em licitação e impedimento de contratar com a Administração Pública.',
          orgao: 'Controladoria-Geral da União',
          dataPublicacao: '2026-11-20',
        },
      ];
      snapNovo.totalSancoes += 1;
    }
  } else if (tipoEvento === 'SOCIO_SAINTE' || tipoEvento === 'QSA_SOCIO_SAINTE') {
    if (snapNovo.socios.length > 1) {
      const removido = snapNovo.socios.pop();
      snapNovo.totalSocios -= 1;
      if (removido.administrador) snapNovo.totalAdministradores -= 1;
    } else if (snapNovo.socios.length === 1) {
      snapNovo.socios = [];
      snapNovo.totalSocios = 0;
      snapNovo.totalAdministradores = 0;
    }
  } else if (tipoEvento === 'MUDANCA_CARGO' || tipoEvento === 'QSA_ALTERACAO_CARGO') {
    if (snapNovo.socios.length > 0) {
      const s = snapNovo.socios[0];
      s.qualificacao = dados.cargo || 'Diretor-Presidente Estatutário (Administrador)';
      s.administrador = true;
    }
  }

  const alertas = compararSnapshotsSocietarios(snapAnterior, snapNovo, { empresaId: mon.empresaId });
  for (const alt of alertas) {
    d.alertasMonitoramento.unshift(alt);
    registrarNotificacaoSino(d, alt);
    mon.totalAlertasGerados = (mon.totalAlertasGerados || 0) + 1;
    if (alt.categoria === 'SANCOES' || alt.tipo?.startsWith('SANCAO_')) {
      acionarBloqueioPreventivoAlcada(db, cnpj, alt);
    }
  }

  mon.ultimoSnapshot = snapNovo;
  mon.ultimaVarredura = new Date().toISOString();
  if (alertas.some((a) => a.severidade === 'critico')) mon.status = 'alerta_critico';
  else if (alertas.some((a) => a.severidade === 'alto')) mon.status = 'alerta_alto';
  else if (alertas.length > 0) mon.status = 'alerta_medio';

  return {
    simulacao: tipoEvento,
    alertasGerados: alertas.length,
    alertas,
  };
}

/**
 * Aciona o bloqueio preventivo automático de alçada de crédito para a empresa/contraparte.
 */
export function acionarBloqueioPreventivoAlcada(db, cnpjRaw, alerta, { autor = 'Motor de Compliance & Sanções BancoFé' } = {}) {
  const cnpj = limpar(cnpjRaw);
  const d = garantirEstadoMonitoramento(db);
  d.bloqueiosAlcada = d.bloqueiosAlcada || {};
  const agora = new Date().toISOString();

  const bloqueioRegistro = {
    id: `bloq-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    cnpj,
    cnpjFormatado: formatarCnpj(cnpj),
    razaoSocial: alerta?.razaoSocial || (d.monitoramentoCnpj?.[cnpj]?.razaoSocial) || 'Empresa Bloqueada',
    status: 'BLOQUEADO_PREVENTIVO_SANCAO',
    ativo: true,
    dataBloqueio: agora,
    bloqueadoPor: autor,
    motivo: alerta?.descricao || 'Detecção de Sanção Governamental Ativa (CEIS/CNEP/TCU/Governo)',
    sancao: {
      tipo: alerta?.tipo || 'SANCAO_GOVERNAMENTAL_SOCIO',
      orgao: alerta?.detalhesDiff?.depois?.orgao || 'Controladoria-Geral da União / TCU',
      descricao: alerta?.detalhesDiff?.depois?.descricao || alerta?.descricao || 'Sanção restritiva ativa identificada',
      dataPublicacao: alerta?.detalhesDiff?.depois?.dataPublicacao || agora.split('T')[0],
      processo: alerta?.detalhesDiff?.depois?.processo || 'PROCESSO-SANC-BFE',
      sancionado: alerta?.socioAfetado?.nome || alerta?.razaoSocial || 'Contraparte',
    },
    alertaOrigemId: alerta?.id,
    overrideAdmin: null,
    historico: [
      {
        data: agora,
        evento: 'BLOQUEIO_PREVENTIVO_AUTOMATICO',
        autor,
        detalhes: `Alçada de crédito suspensa preventivamente pelo sistema devido à detecção de sanção governamental ativa. Operações cautelarmente congeladas.`,
      },
    ],
  };

  d.bloqueiosAlcada[cnpj] = bloqueioRegistro;

  if (alerta) {
    alerta.bloqueioAlcadaPreventivoAtivo = true;
    alerta.statusAlcada = 'BLOQUEADO_PREVENTIVO_SANCAO';
    alerta.bloqueioAlcadaId = bloqueioRegistro.id;
    alerta.acaoRecomendada = 'BLOQUEIO PREVENTIVO DE ALÇADA ATIVADO AUTOMATICAMENTE: Concessão de crédito, limites e emissão de CCB congelados. Requer override com justificativa formal de Administrador.';
  }

  // Notificação urgente no sino do ERP
  d.notificacoes = d.notificacoes || [];
  d.notificacoes.unshift({
    id: `notif-bloq-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    tipo: 'BLOQUEIO_ALCADA_SANCAO',
    icone: '⛔',
    titulo: `⛔ Alçada de Crédito Bloqueada Preventivamente: ${bloqueioRegistro.razaoSocial}`,
    mensagem: `Sanção governamental ativa detectada (${bloqueioRegistro.sancao.tipo}). As alçadas de crédito e emissão de CCB foram suspensas preventivamente. Pendente de deliberação executiva de Administrador.`,
    lida: false,
    criadoEm: agora,
    link: `/admin/consulta-cpf?aba=vigilancia&cnpj=${cnpj}`,
    severidade: 'critico',
  });

  return bloqueioRegistro;
}

/**
 * Executa a liberação excepcional (override) da alçada de crédito pelo Administrador com justificativa formal.
 */
export function aprovarOverrideAlcadaAdmin(db, cnpjRaw, { adminNome, justificativa, limiteRestabelecido, condicoes = [] }) {
  const cnpj = limpar(cnpjRaw);
  const d = garantirEstadoMonitoramento(db);

  if (!justificativa || justificativa.trim().length < 15) {
    throw new Error('Justificativa formal do Administrador é obrigatória e deve conter fundamentação detalhada (mínimo 15 caracteres).');
  }

  d.bloqueiosAlcada = d.bloqueiosAlcada || {};
  const bloqueio = d.bloqueiosAlcada[cnpj];
  const agora = new Date().toISOString();

  const hashAuditoria = crypto
    .createHash('sha256')
    .update(`OVERRIDE_ADMIN_${cnpj}_${adminNome}_${agora}_${justificativa}`)
    .digest('hex');

  const overrideInfo = {
    aprovado: true,
    aprovadoPor: adminNome,
    dataAprovacao: agora,
    justificativa,
    limiteRestabelecido: Number(limiteRestabelecido) || 1000000,
    condicoes,
    hashAuditoria,
  };

  if (bloqueio) {
    bloqueio.ativo = false;
    bloqueio.status = 'APROVADO_OVERRIDE_ADMIN';
    bloqueio.overrideAdmin = overrideInfo;
    bloqueio.historico.push({
      data: agora,
      evento: 'OVERRIDE_ADMIN_APROVADO',
      autor: adminNome,
      detalhes: `Alçada desbloqueada excepcionalmente pelo Administrador. Justificativa: "${justificativa}". Hash Auditoria: ${hashAuditoria.substring(0, 16)}...`,
    });
  } else {
    d.bloqueiosAlcada[cnpj] = {
      id: `bloq-lib-${Date.now()}`,
      cnpj,
      cnpjFormatado: formatarCnpj(cnpj),
      razaoSocial: d.monitoramentoCnpj?.[cnpj]?.razaoSocial || 'Empresa',
      status: 'APROVADO_OVERRIDE_ADMIN',
      ativo: false,
      dataBloqueio: agora,
      bloqueadoPor: 'Sistema',
      motivo: 'Alçada liberada preventivamente por Override',
      sancao: { tipo: 'NENHUMA_OU_LIBERADA' },
      overrideAdmin: overrideInfo,
      historico: [],
    };
  }

  // Atualiza alertas correlatos
  for (const alt of d.alertasMonitoramento || []) {
    if (limpar(alt.cnpj || '') === cnpj && (alt.categoria === 'SANCOES' || alt.tipo?.startsWith('SANCAO_'))) {
      alt.statusAlcada = 'APROVADO_OVERRIDE_ADMIN';
      alt.bloqueioAlcadaPreventivoAtivo = false;
      alt.overrideAdmin = overrideInfo;
      alt.historico = alt.historico || [];
      alt.historico.push({
        acao: 'OVERRIDE_ADMIN_APROVADO',
        em: agora,
        por: adminNome,
        observacao: `Alçada de crédito desbloqueada excepcionalmente pelo Administrador com justificativa formal registrada.`,
      });
    }
  }

  // Notificação no sino
  d.notificacoes = d.notificacoes || [];
  d.notificacoes.unshift({
    id: `notif-lib-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    tipo: 'OVERRIDE_ALCADA_APROVADO',
    icone: '🔓',
    titulo: `🔓 Alçada de Crédito Desbloqueada por Admin: ${d.bloqueiosAlcada[cnpj].razaoSocial}`,
    mensagem: `O Administrador ${adminNome} aprovou o desbloqueio excepcional da alçada com justificativa formal registrada em auditoria.`,
    lida: false,
    criadoEm: agora,
    link: `/admin/consulta-cpf?aba=vigilancia&cnpj=${cnpj}`,
    severidade: 'informativo',
  });

  return d.bloqueiosAlcada[cnpj];
}

/**
 * Lista todos os bloqueios preventivos de alçada cadastrados no ERP.
 */
export function listarBloqueiosAlcada(db) {
  const d = garantirEstadoMonitoramento(db);
  return Object.values(d.bloqueiosAlcada || {});
}

/**
 * Retorna o status de alçada para um CNPJ específico.
 */
export function obterStatusAlcada(db, cnpjRaw) {
  const cnpj = limpar(cnpjRaw);
  const d = garantirEstadoMonitoramento(db);
  const bloq = d.bloqueiosAlcada?.[cnpj];
  if (bloq) return bloq;
  return {
    cnpj,
    cnpjFormatado: formatarCnpj(cnpj),
    status: 'ATIVO',
    ativo: false,
    bloqueado: false,
    motivo: 'Sem bloqueios de alçada ativos.',
  };
}
