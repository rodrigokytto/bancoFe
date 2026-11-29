import { describe, it, expect, beforeEach } from 'vitest';
import {
  extrairSnapshotSocietario,
  compararSnapshotsSocietarios,
  ativarMonitoramento,
  desativarMonitoramento,
  listarEmpresasMonitoradas,
  listarAlertas,
  despacharAlerta,
  simularEventoMonitoramento,
  STATUS_ALERTA,
  TIPOS_ALERTA,
} from './monitoramentoQsa.js';

describe('Motor de Monitoramento Automático QSA, PEP e Sanções', () => {
  let dbMock: any;

  beforeEach(() => {
    const estado = {
      monitoramentoCnpj: {},
      alertasMonitoramento: [],
      notificacoes: [],
      cadastrosCnpj: {},
      consultasCpf: [],
    };
    dbMock = () => estado;
  });

  it('deve extrair snapshot canônico com identificação de administradores e PEP', () => {
    const empresa = {
      cnpj: '00000000000191',
      razaoSocial: 'EMPRESA EXEMPLO S.A.',
      capitalSocial: 1000000,
      situacao: 'ATIVA',
      socios: [
        {
          nome: 'RODRIGO GONCALVES',
          qualificacao: 'Diretor-Presidente',
          documentoMascarado: '***.871.628-**',
          faixaEtaria: 'Entre 41 a 50 anos',
          ehPep: false,
        },
        {
          nome: 'MARIA SILVA',
          qualificacao: 'Sócio-Cotista',
          documentoMascarado: '***.123.456-**',
          ehPep: true,
          pep: [{ funcao: 'Vereadora', orgao: 'Câmara Municipal' }],
        },
      ],
    };

    const snap = extrairSnapshotSocietario(empresa);
    expect(snap).toBeDefined();
    expect(snap.cnpj).toBe('00000000000191');
    expect(snap.totalSocios).toBe(2);
    expect(snap.totalAdministradores).toBe(1);
    expect(snap.totalPep).toBe(1);
    expect(snap.socios[0].administrador).toBe(true);
    expect(snap.socios[1].administrador).toBe(false);
  });

  it('deve detectar novo sócio entrante e gerar alerta com severidade correta', () => {
    const snapAnterior = {
      cnpj: '00000000000191',
      razaoSocial: 'HOLDING BANCOFE S.A.',
      capitalSocial: 5000000,
      socios: [
        {
          nome: 'RODRIGO GONCALVES',
          qualificacao: 'Diretor-Presidente',
          documentoMascarado: '***.871.628-**',
          administrador: true,
          ehPep: false,
        },
      ],
    };

    const snapNovo = {
      cnpj: '00000000000191',
      razaoSocial: 'HOLDING BANCOFE S.A.',
      capitalSocial: 5000000,
      socios: [
        {
          nome: 'RODRIGO GONCALVES',
          qualificacao: 'Diretor-Presidente',
          documentoMascarado: '***.871.628-**',
          administrador: true,
          ehPep: false,
        },
        {
          nome: 'CARLOS ALBERTO MEDEIROS',
          qualificacao: 'Diretor Financeiro',
          documentoMascarado: '***.555.444-**',
          administrador: true,
          ehPep: false,
          sancoes: [],
        },
      ],
    };

    const alertas = compararSnapshotsSocietarios(snapAnterior, snapNovo);
    expect(alertas.length).toBe(1);
    expect(alertas[0].tipo).toBe(TIPOS_ALERTA.QSA_NOVO_SOCIO.tipo);
    expect(alertas[0].severidade).toBe('alto'); // Novo administrador tem severidade alta
    expect(alertas[0].socioAfetado.nome).toBe('CARLOS ALBERTO MEDEIROS');
    expect(alertas[0].status).toBe(STATUS_ALERTA.PENDENTE);
  });

  it('deve detectar saída de sócio (sócio sainte)', () => {
    const snapAnterior = {
      cnpj: '00000000000191',
      razaoSocial: 'HOLDING BANCOFE S.A.',
      capitalSocial: 5000000,
      socios: [
        {
          nome: 'RODRIGO GONCALVES',
          qualificacao: 'Diretor-Presidente',
          documentoMascarado: '***.871.628-**',
          administrador: true,
        },
        {
          nome: 'FERNANDO ALMEIDA',
          qualificacao: 'Sócio-Cotista',
          documentoMascarado: '***.999.888-**',
          administrador: false,
        },
      ],
    };

    const snapNovo = {
      cnpj: '00000000000191',
      razaoSocial: 'HOLDING BANCOFE S.A.',
      capitalSocial: 5000000,
      socios: [
        {
          nome: 'RODRIGO GONCALVES',
          qualificacao: 'Diretor-Presidente',
          documentoMascarado: '***.871.628-**',
          administrador: true,
        },
      ],
    };

    const alertas = compararSnapshotsSocietarios(snapAnterior, snapNovo);
    expect(alertas.length).toBe(1);
    expect(alertas[0].tipo).toBe(TIPOS_ALERTA.QSA_SOCIO_SAINTE.tipo);
    expect(alertas[0].socioAfetado.nome).toBe('FERNANDO ALMEIDA');
  });

  it('deve detectar promoção a cargo de administração/direção', () => {
    const snapAnterior = {
      cnpj: '00000000000191',
      razaoSocial: 'HOLDING BANCOFE S.A.',
      capitalSocial: 5000000,
      socios: [
        {
          nome: 'JOAO SOUZA',
          qualificacao: 'Sócio',
          documentoMascarado: '***.111.222-**',
          administrador: false,
        },
      ],
    };

    const snapNovo = {
      cnpj: '00000000000191',
      razaoSocial: 'HOLDING BANCOFE S.A.',
      capitalSocial: 5000000,
      socios: [
        {
          nome: 'JOAO SOUZA',
          qualificacao: 'Administrador',
          documentoMascarado: '***.111.222-**',
          administrador: true,
        },
      ],
    };

    const alertas = compararSnapshotsSocietarios(snapAnterior, snapNovo);
    expect(alertas.length).toBe(1);
    expect(alertas[0].tipo).toBe(TIPOS_ALERTA.QSA_ALTERACAO_CARGO.tipo);
    expect(alertas[0].severidade).toBe('alto');
    expect(alertas[0].detalhesDiff.antes).toBe('Sócio');
    expect(alertas[0].detalhesDiff.depois).toBe('Administrador');
  });

  it('deve detectar inclusão de sócio existente em lista oficial de PEP (CGU)', () => {
    const snapAnterior = {
      cnpj: '00000000000191',
      razaoSocial: 'EMPRESA PARCEIRA LTDA',
      capitalSocial: 100000,
      socios: [
        {
          nome: 'MARCOS OLIVEIRA',
          qualificacao: 'Sócio-Administrador',
          documentoMascarado: '***.333.444-**',
          administrador: true,
          ehPep: false,
          pep: [],
        },
      ],
    };

    const snapNovo = {
      cnpj: '00000000000191',
      razaoSocial: 'EMPRESA PARCEIRA LTDA',
      capitalSocial: 100000,
      socios: [
        {
          nome: 'MARCOS OLIVEIRA',
          qualificacao: 'Sócio-Administrador',
          documentoMascarado: '***.333.444-**',
          administrador: true,
          ehPep: true,
          pep: [
            {
              funcao: 'Secretário de Estado de Infraestrutura',
              orgao: 'Governo do Estado de Mato Grosso',
            },
          ],
        },
      ],
    };

    const alertas = compararSnapshotsSocietarios(snapAnterior, snapNovo);
    expect(alertas.length).toBe(1);
    expect(alertas[0].tipo).toBe(TIPOS_ALERTA.PEP_INCLUSAO_SOCIO.tipo);
    expect(alertas[0].severidade).toBe('alto');
    expect(alertas[0].titulo).toContain('PEP (CGU)');
    expect(alertas[0].descricao).toContain('Secretário de Estado de Infraestrutura');
  });

  it('deve gerenciar ativação, simulação e despacho de alertas para a mesa de crédito', () => {
    // 1. Ativar monitoramento
    const mon = ativarMonitoramento(dbMock, '00000000000191', {
      frequencia: 'diario',
      usuario: 'Administrador Bancofe',
    });
    expect(mon.ativo).toBe(true);
    expect(mon.frequencia).toBe('diario');

    // 2. Simular inclusão de novo sócio administrador
    const resSimulacao = simularEventoMonitoramento(dbMock, '00000000000191', {
      tipoEvento: 'NOVO_SOCIO_ADMIN',
      dados: {
        nome: 'ALEXANDRE DE BARROS',
        qualificacao: 'Diretor Executivo',
      },
    });

    expect(resSimulacao.alertasGerados).toBe(1);
    const alertas = listarAlertas(dbMock);
    expect(alertas.length).toBe(1);
    const alertaId = alertas[0].id;
    expect(alertas[0].status).toBe(STATUS_ALERTA.PENDENTE);

    // 3. Notificação no sino foi criada automaticamente
    const d = dbMock();
    expect(d.notificacoes.length).toBe(1);
    expect(d.notificacoes[0].title).toContain('Novo Sócio no QSA');

    // 4. Despachar alerta para a Mesa de Crédito & Compliance
    const alertaDespachado = despacharAlerta(dbMock, alertaId, {
      decisao: STATUS_ALERTA.DESPACHADO_MESA_CREDITO,
      observacao: 'Encaminhado para a Mesa de Crédito analisar poderes de assinatura.',
      usuario: 'Analista de Compliance',
    });

    expect(alertaDespachado.status).toBe(STATUS_ALERTA.DESPACHADO_MESA_CREDITO);
    expect(alertaDespachado.despachadoPara).toBe('Mesa de Crédito & Compliance');
    expect(alertaDespachado.historico.length).toBe(2);
  });
});
