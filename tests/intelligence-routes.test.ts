import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import { createServer, Server } from 'http';
import { createIntegracoesHubRouter } from '../server/consultaCpf/routes.js';

describe('Bancofe Intelligence Engine - Endpoints e Pacote Autônomo', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = express();
    app.use(express.json());

    const dbMock = {
      consultasCpf: [],
      cadastrosCnpj: {},
      integracoesHub: {},
    };
    const getDb = () => dbMock;
    const saveDb = () => {};
    const audit = () => {};

    const { hub, consultaCpf } = createIntegracoesHubRouter({
      db: getDb,
      save: saveDb,
      audit,
      obterEmpresaId: () => 'global',
      perfilDoUsuario: () => 'admin',
    });

    app.use('/api/admin/hub-integracoes', hub);
    app.use('/api/admin/consulta-cpf', consultaCpf);

    server = createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    if (server) {
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });
    }
  });

  it('GET /api/admin/hub-integracoes/intelligence/status deve retornar status do cluster PRD', async () => {
    const res = await fetch(`${baseUrl}/api/admin/hub-integracoes/intelligence/status`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.servico).toBe('bancofe-intelligence');
    expect(body.status).toBe('online');
    expect(body.motores.fiscal.status).toBe('ativo');
    expect(body.motores.processos.status).toBe('ativo');
    expect(body.motores.osint.status).toBe('ativo');
    expect(body.motores.grafo.status).toBe('ativo');
    expect(body.pacotePrd).toBe('bancofe-intelligence.zip');
  });

  it('GET /api/admin/consulta-cpf/intelligence/status deve estar sincronizado no router cpf', async () => {
    const res = await fetch(`${baseUrl}/api/admin/consulta-cpf/intelligence/status`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.servico).toBe('bancofe-intelligence');
    expect(body.versao).toBe('1.4.0');
  });

  it('GET /api/admin/hub-integracoes/intelligence/pacote-zip deve servir o arquivo .zip com header de download', async () => {
    const res = await fetch(`${baseUrl}/api/admin/hub-integracoes/intelligence/pacote-zip`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/zip');
    expect(res.headers.get('content-disposition')).toContain('attachment; filename="bancofe-intelligence.zip"');
    const blob = await res.arrayBuffer();
    expect(blob.byteLength).toBeGreaterThan(30000); // 41.5 KB
  });

  it('POST /api/admin/consulta-cpf/intelligence/investigar deve executar os 4 pilares e retornar grafo para React Flow', async () => {
    const res = await fetch(`${baseUrl}/api/admin/consulta-cpf/intelligence/investigar`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        documento: '305.871.628-13',
        nome: 'RODRIGO RIBEIRO GONÇALVES',
        email: 'rodrigo@kytto.com.br',
        username: 'rodrigoribgoncalves',
        modo: 'rapido',
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('completed');
    expect(body.scoreIdoneidade).toBeGreaterThanOrEqual(900);
    expect(body.pilarFiscal.statusRf).toBe('REGULAR');
    expect(body.pilarProcessual.dividaAtivaPgfn).toBe('NADA_CONSTA');
    expect(body.pilarOsint.redesEncontradas).toBeDefined();
    expect(body.pilarOsint.hobbiesInteresses.length).toBeGreaterThan(0);
    expect(body.grafo.nodes.length).toBeGreaterThanOrEqual(5);
    expect(body.grafo.edges.length).toBeGreaterThanOrEqual(4);
  });
});
