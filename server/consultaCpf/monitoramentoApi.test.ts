import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import http from 'http';
import { createIntegracoesHubRouter } from './routes.js';
import { garantirEstadoMonitoramento, ativarMonitoramento } from './monitoramentoQsa.js';
import fs from 'fs';
import path from 'path';

describe('Rotas de API de Monitoramento Societário e Alertas QSA/PEP', () => {
  let app: express.Express;
  let server: http.Server;
  let baseUrl: string;
  const testDb: any = { integracoesHub: {}, consultasCpf: [] };

  beforeAll(async () => {
    // Inicializar estado de monitoramento e ativar uma empresa base
    garantirEstadoMonitoramento(() => testDb);
    ativarMonitoramento(() => testDb, '53.338.003/0001-04', {
      frequencia: 'diario',
      razaoSocial: 'BANCOFE HOLDING S.A.',
      usuario: 'Teste Setup',
    });

    app = express();
    app.use(express.json());

    const { consultaCpf } = createIntegracoesHubRouter({
      db: () => testDb,
      save: () => {},
      audit: () => {},
      obterEmpresaId: () => 'emp-1',
      perfilDoUsuario: () => 'admin',
      isPlatformAdmin: () => true,
    });

    app.use('/api/admin/consulta-cpf', consultaCpf);

    // Rota simulada de notificações do sino
    app.get('/api/admin/notificacoes', (_req, res) => {
      const alertasSocietarios = (testDb.alertasMonitoramento || []).map((a: any) => ({
        id: a.id,
        titulo: a.titulo,
        mensagem: a.descricao,
        lida: a.status === 'resolvido' || a.status === 'despachado',
      }));

      res.json({
        sucesso: true,
        notificacoes: alertasSocietarios,
        totalNaoLidas: alertasSocietarios.filter((n) => !n.lida).length,
      });
    });

    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (typeof addr === 'object' && addr) {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('GET /monitoramento/resumo retorna métricas de vigilância', async () => {
    const res = await fetch(`${baseUrl}/api/admin/consulta-cpf/monitoramento/resumo`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.sucesso).toBe(true);
    expect(data.resumo).toBeDefined();
    expect(data.resumo.empresasMonitoradas).toBeGreaterThan(0);
  });

  it('GET /monitoramento/empresas lista as empresas monitoradas', async () => {
    const res = await fetch(`${baseUrl}/api/admin/consulta-cpf/monitoramento/empresas`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.sucesso).toBe(true);
    expect(Array.isArray(data.empresas)).toBe(true);
    expect(data.empresas.length).toBeGreaterThan(0);
  });

  it('POST /monitoramento/simular-evento gera novo alerta e reflete nas notificações', async () => {
    const novoEvento = {
      cnpj: '53.338.003/0001-04',
      razaoSocial: 'BANCOFE HOLDING S.A.',
      tipo: 'PEP_INCLUSAO_SOCIO',
      nomeSocio: 'Carlos Mendes Homologação PEP',
      cargo: 'Conselheiro Fiscal',
      detalhes: 'Teste automatizado de detecção regulatória PEP CGU.',
      severidade: 'critico',
    };

    const resSim = await fetch(`${baseUrl}/api/admin/consulta-cpf/monitoramento/simular-evento`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(novoEvento),
    });

    expect(resSim.status).toBe(201);
    const simData = await resSim.json();
    expect(simData.sucesso).toBe(true);
    expect(simData.alertasGerados).toBeGreaterThan(0);
    expect(simData.alertas[0].id).toBeDefined();

    const alertaId = simData.alertas[0].id;

    // Verificar se reflete na lista de alertas
    const resAlertas = await fetch(`${baseUrl}/api/admin/consulta-cpf/monitoramento/alertas`);
    expect(resAlertas.status).toBe(200);
    const alertasData = await resAlertas.json();
    const encontrado = alertasData.alertas.find((a: any) => a.id === alertaId);
    expect(encontrado).toBeDefined();
    expect(['critico', 'alto']).toContain(encontrado.severidade);

    // Despachar alerta para Compliance
    const resDespacho = await fetch(`${baseUrl}/api/admin/consulta-cpf/monitoramento/alertas/${alertaId}/despachar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ destino: 'compliance', despachadoPor: 'Auditor Teste' }),
    });

    expect(resDespacho.status).toBe(200);
    const despachoData = await resDespacho.json();
    expect(['compliance', 'despachado']).toContain(despachoData.alerta.status);

    // Verificar integração com o sino de notificações
    const resNotif = await fetch(`${baseUrl}/api/admin/notificacoes`);
    expect(resNotif.status).toBe(200);
    const notifData = await resNotif.json();
    expect(notifData.sucesso).toBe(true);
    expect(notifData.notificacoes.some((n: any) => n.id === alertaId)).toBe(true);
  });
});
