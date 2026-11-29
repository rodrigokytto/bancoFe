import { describe, it, expect, beforeEach } from 'vitest';
import {
  acionarBloqueioPreventivoAlcada,
  aprovarOverrideAlcadaAdmin,
  listarBloqueiosAlcada,
  obterStatusAlcada,
  simularEventoMonitoramento,
} from './monitoramentoQsa.js';
import { ServicoMesaCredito } from '../../src/credito/servico-mesa-credito.js';
import { Cadastro360Store } from '../cadastro360Store.js';

describe('Bloqueio Preventivo Automático de Alçada de Crédito e Override de Administrador', () => {
  let dbMock: any;

  beforeEach(() => {
    const estado = {
      monitoramentoCnpj: {},
      alertasMonitoramento: [],
      notificacoes: [],
      cadastrosCnpj: {},
      consultasCpf: [],
      bloqueiosAlcada: {},
    };
    dbMock = () => estado;
  });

  it('1. Deve registrar bloqueio preventivo automático de alçada com status BLOQUEADO_PREVENTIVO_SANCAO e notificação no sino', () => {
    const alertaMock = {
      id: 'alt-sancao-001',
      tipo: 'SANCAO_CEIS_INCLUSAO',
      categoria: 'SANCOES',
      razaoSocial: 'AGROPECUARIA MATO GROSSO LTDA',
      descricao: 'Inclusão da contraparte no cadastro CEIS da CGU (impedimento de licitar e contratar)',
      detalhesDiff: {
        depois: {
          tipo: 'SANCAO_CEIS_INCLUSAO',
          orgao: 'Controladoria-Geral da União',
          descricao: 'Suspensão temporária pelo prazo de 2 anos.',
          dataPublicacao: '2026-11-20',
          processo: 'PROC-CGU-2026-9921',
        },
      },
    };

    const bloq = acionarBloqueioPreventivoAlcada(dbMock, '53.338.003/0001-04', alertaMock);

    expect(bloq).toBeDefined();
    expect(bloq.status).toBe('BLOQUEADO_PREVENTIVO_SANCAO');
    expect(bloq.ativo).toBe(true);
    expect(bloq.cnpj).toBe('53338003000104');
    expect(bloq.sancao.tipo).toBe('SANCAO_CEIS_INCLUSAO');
    expect(bloq.historico.length).toBe(1);

    // Verifica que o alerta recebeu o bloqueio
    expect(alertaMock.bloqueioAlcadaPreventivoAtivo).toBe(true);
    expect(alertaMock.statusAlcada).toBe('BLOQUEADO_PREVENTIVO_SANCAO');

    // Verifica que gerou notificação no sino do ERP
    const notificacoes = dbMock().notificacoes;
    expect(notificacoes.length).toBeGreaterThan(0);
    expect(notificacoes[0].tipo).toBe('BLOQUEIO_ALCADA_SANCAO');
    expect(notificacoes[0].severidade).toBe('critico');

    // Verifica listagem e consulta de status
    const status = obterStatusAlcada(dbMock, '53.338.003/0001-04');
    expect(status.status).toBe('BLOQUEADO_PREVENTIVO_SANCAO');
    expect(status.ativo).toBe(true);

    const todos = listarBloqueiosAlcada(dbMock);
    expect(todos.length).toBe(1);
  });

  it('2. Deve rejeitar aprovação de override se a justificativa formal for omitida ou muito curta', () => {
    // Aplica bloqueio prévio
    acionarBloqueioPreventivoAlcada(dbMock, '53338003000104', {
      descricao: 'Sanção CNEP identificada',
    });

    // Tentativa com justificativa vazia
    expect(() => {
      aprovarOverrideAlcadaAdmin(dbMock, '53338003000104', {
        adminNome: 'Rodrigo Gonçalves',
        justificativa: '',
      });
    }).toThrow(/Justificativa formal do Administrador é obrigatória/);

    // Tentativa com justificativa menor que 15 caracteres
    expect(() => {
      aprovarOverrideAlcadaAdmin(dbMock, '53338003000104', {
        adminNome: 'Rodrigo Gonçalves',
        justificativa: 'Ok aprovado',
      });
    }).toThrow(/mínimo 15 caracteres/);
  });

  it('3. Deve liberar a alçada de crédito quando o Administrador aprovar com justificativa formal registrada e hash de auditoria', () => {
    // Aplica bloqueio inicial
    const alertaMock = {
      id: 'alt-tcu-002',
      cnpj: '53338003000104',
      tipo: 'SANCAO_TCU_INCLUSAO',
      categoria: 'SANCOES',
      razaoSocial: 'CONSTRUTORA E INCORPORADORA BANCOFE',
      descricao: 'Apontamento em acórdão do TCU com efeito suspensivo concedido em mandado de segurança',
    };
    dbMock().alertasMonitoramento.push(alertaMock);
    acionarBloqueioPreventivoAlcada(dbMock, '53338003000104', alertaMock);

    // Executa o override formal
    const res = aprovarOverrideAlcadaAdmin(dbMock, '53338003000104', {
      adminNome: 'Rodrigo Ribeiro Gonçalves (Admin)',
      justificativa: 'Decisão judicial liminar concedeu efeito suspensivo à sanção do TCU no Mandado de Segurança nº 100234-88.2026.4.01. Operação garantida por penhor agrícola com cobertura de 180%.',
      limiteRestabelecido: 2500000,
      condicoes: ['Garantia real CPR registrada em cartório', 'Revisão quinzenal pelo Comitê de Risco'],
    });

    expect(res.status).toBe('APROVADO_OVERRIDE_ADMIN');
    expect(res.ativo).toBe(false);
    expect(res.overrideAdmin).toBeDefined();
    expect(res.overrideAdmin.aprovado).toBe(true);
    expect(res.overrideAdmin.aprovadoPor).toBe('Rodrigo Ribeiro Gonçalves (Admin)');
    expect(res.overrideAdmin.limiteRestabelecido).toBe(2500000);
    expect(res.overrideAdmin.hashAuditoria).toBeDefined();
    expect(res.overrideAdmin.hashAuditoria.length).toBe(64); // SHA-256

    // Verifica que o alerta associado foi atualizado
    expect(alertaMock.statusAlcada).toBe('APROVADO_OVERRIDE_ADMIN');
    expect(alertaMock.bloqueioAlcadaPreventivoAtivo).toBe(false);

    // Notificação de desbloqueio no sino
    const ultNotif = dbMock().notificacoes[0];
    expect(ultNotif.tipo).toBe('OVERRIDE_ALCADA_APROVADO');
  });

  it('4. Na Mesa de Crédito: deve bloquear proposta por sanção e impedir emissão de CCB Digital', () => {
    const servico = ServicoMesaCredito.getInstance();
    const docCliente = '00.000.000/0001-91';

    // Cria ou garante proposta
    const novaProp = servico.criarPropostaAvulsa({
      clienteNome: 'EMPRESA INDUSTRIAL BANCOFE S.A.',
      clienteDocumento: docCliente,
      clienteTipo: 'PJ',
      rendaMensalDeclarada: 80000,
      patrimonioDeclarado: 4000000,
      empresaOrigemId: 'bancofe_financeira',
      empresaOrigemNome: 'BancoFe — Operações Financeiras & CRM',
      produtoId: 'prod_giro_pj',
      produtoNome: 'Capital de Giro PJ — CCB',
      finalidadeCredito: 'Expansão de linha de produção',
      valorSolicitado: 350000,
      prazoMeses: 36,
      sistemaAmortizacao: 'PRICE',
    });

    expect(novaProp).toBeDefined();

    // Aplica o bloqueio preventivo de alçada por sanção governamental
    const bloqueadas = servico.bloquearPropostasPorCpfCnpj(docCliente, {
      fonte: 'CNEP / Lei Anticorrupção',
      orgaoSancionador: 'Ministério Público Federal / CGU',
      descricao: 'Inclusão em acordo de leniência pendente de homologação judicial.',
    });

    expect(bloqueadas.length).toBeGreaterThan(0);
    const propBloqueada = servico.obterPropostaPorId(novaProp.id);
    expect(propBloqueada?.status).toBe('BLOQUEADO_PREVENTIVO_SANCAO');
    expect(propBloqueada?.bloqueioPreventivoSancao?.bloqueado).toBe(true);

    // Tentativa de emissão ordinária de CCB deve ser rejeitada com erro
    expect(() => {
      servico.emitirCcbDigital(novaProp.id);
    }).toThrow(/alçada bloqueada preventivamente por sanção governamental ativa/);

    // Tentativa de deliberação normal para APROVADO_MESA deve ser rejeitada
    expect(() => {
      servico.deliberarProposta({
        id: novaProp.id,
        novoStatus: 'APROVADO_MESA',
        parecerOperador: 'Aprovando normalmente',
      });
    }).toThrow(/BLOQUEIO PREVENTIVO DE ALÇADA por sanção governamental ativa/);
  });

  it('5. Na Mesa de Crédito: Administrador deve conseguir desbloquear e aprovar proposta mediante Override formal', () => {
    const servico = ServicoMesaCredito.getInstance();
    const docCliente = '11.222.333/0001-44';

    const prop = servico.criarPropostaAvulsa({
      clienteNome: 'AGRO COMMODITIES EXPORT LTDA',
      clienteDocumento: docCliente,
      clienteTipo: 'PJ',
      rendaMensalDeclarada: 120000,
      patrimonioDeclarado: 8500000,
      empresaOrigemId: 'bancofe_agro',
      empresaOrigemNome: 'BancoFe Agro',
      produtoId: 'cpr_agro',
      produtoNome: 'CPR Financeira Soja 2026/2027',
      finalidadeCredito: 'Custeio safra',
      valorSolicitado: 800000,
      prazoMeses: 24,
      sistemaAmortizacao: 'SAC',
    });

    // Bloqueia preventivamente
    servico.bloquearPropostasPorCpfCnpj(docCliente, {
      fonte: 'CEIS / CGU',
      descricao: 'Inscrição temporária por penalidade contratual municipal.',
    });

    // Override formal do Administrador
    const propLiberada = servico.aprovarOverrideAdmin({
      id: prop.id,
      adminNome: 'Rodrigo Gonçalves (Administrador Geral)',
      justificativa: 'Certidão positiva com efeitos de negativa anexada aos autos do comitê. Aval com garantia hipotecária de imóvel rural avaliado em R$ 3,2 milhões.',
      novoValorAprovado: 750000,
      condicoes: ['Hipoteca de primeiro grau averbada', 'Monitoramento semanal de certidões'],
    });

    expect(propLiberada.status).toBe('APROVADO_OVERRIDE_ADMIN');
    expect(propLiberada.bloqueioPreventivoSancao?.bloqueado).toBe(false);
    expect(propLiberada.bloqueioPreventivoSancao?.overrideAdmin?.aprovado).toBe(true);
    expect(propLiberada.valorAprovado).toBe(750000);

    // Agora a emissão de CCB Digital deve funcionar com sucesso!
    const ccbEmitida = servico.emitirCcbDigital(prop.id, 'Diretoria de Crédito BancoFé');
    expect(ccbEmitida.status).toBe('FORMALIZADO_CCB');
    expect(ccbEmitida.numeroCcbDigital).toBeDefined();
    expect(ccbEmitida.hashCcbSha256).toBeDefined();
  });

  it('6. No Cadastro 360: deve congelar limites operacionais no bloqueio e restaurar no override de Admin', () => {
    const store = Cadastro360Store.getInstance();
    const clientes = store.listarClientes();
    expect(clientes.length).toBeGreaterThan(0);

    const clienteTeste = clientes[0];
    const limiteOriginal = clienteTeste.limitesOperacionais.limiteDisponivelTotal;

    // 1. Aplica bloqueio preventivo de alçada
    const bloq = store.aplicarBloqueioPreventivoSancao(
      clienteTeste.id,
      {
        fonte: 'CEIS / CGU',
        orgaoSancionador: 'CGU',
        descricao: 'Empresa suspensa temporariamente de licitar.',
      },
      'Motor de Risco BancoFé'
    );

    expect(bloq.limitesOperacionais.statusAlcada).toBe('BLOQUEADO_PREVENTIVO_SANCAO');
    expect(bloq.limitesOperacionais.limiteDisponivelTotal).toBe(0);
    expect(bloq.limitesOperacionais.bloqueioPreventivo?.bloqueado).toBe(true);
    expect(bloq.limitesOperacionais.bloqueioPreventivo?.limiteAnterior).toBe(limiteOriginal);

    // 2. Aprova override de Administrador com justificativa
    const liberado = store.aprovarOverrideAlcadaAdmin(clienteTeste.id, {
      adminNome: 'Rodrigo Gonçalves (Administrador)',
      justificativa: 'Comitê Executivo deliberou favoravelmente com mitigação por trava bancária de 100% dos recebíveis de cartão e duplicatas.',
      limiteRestabelecido: limiteOriginal,
    });

    expect(liberado.limitesOperacionais.statusAlcada).toBe('APROVADO_OVERRIDE_ADMIN');
    expect(liberado.limitesOperacionais.limiteDisponivelTotal).toBe(limiteOriginal);
    expect(liberado.limitesOperacionais.bloqueioPreventivo?.bloqueado).toBe(false);
    expect(liberado.limitesOperacionais.bloqueioPreventivo?.overrideAdmin?.aprovado).toBe(true);
  });

  it('7. Ao simular sanção governamental no monitoramento contínuo QSA, deve acionar bloqueio preventivo de alçada automaticamente', () => {
    const r = simularEventoMonitoramento(dbMock, '53.338.003/0001-04', {
      tipoEvento: 'SANCAO_GOVERNAMENTAL_SOCIO',
      dados: {
        nomeSocio: 'Carlos Eduardo Mendes de Alencar',
        detalhes: 'Inclusão em lista restritiva CEIS por sanção de improbidade administrativa.',
      },
      usuario: 'Compliance BancoFé',
    });

    expect(r.alertasGerados).toBeGreaterThan(0);
    const alertaCriado = r.alertas[0];
    expect(alertaCriado.categoria).toBe('SANCOES');

    // Verifica que o bloqueio preventivo foi acionado automaticamente
    expect(alertaCriado.bloqueioAlcadaPreventivoAtivo).toBe(true);
    expect(alertaCriado.statusAlcada).toBe('BLOQUEADO_PREVENTIVO_SANCAO');

    const statusAlcada = obterStatusAlcada(dbMock, '53.338.003/0001-04');
    expect(statusAlcada.status).toBe('BLOQUEADO_PREVENTIVO_SANCAO');
    expect(statusAlcada.ativo).toBe(true);
  });
});
