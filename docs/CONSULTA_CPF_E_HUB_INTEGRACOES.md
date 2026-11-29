# Consulta CPF completa e Módulo Único de Integrações (BancoFe)

Rotas SPA: `/admin/consulta-cpf` (também `/consulta-cpf`) e `/admin/hub-integracoes`.
Menu: seção "BancoFé Core Bancário & Liquidação" (itens "Consulta CPF Completa" e "Integrações (Módulo Único)").
Open Finance Brasil: rota `/admin/open-finance` (ou aba dedicada no Hub de Integrações).

API (exige sessão): `/api/admin/consulta-cpf/{finalidades,consultar,historico,:id}` e
`/api/admin/hub-integracoes/{catalogo,:id/testar,:id/unidade,unidade/habilitar-recomendadas}` e `/api/admin/open-finance/*`.

Catálogo: 77 integrações em 12 categorias (ERP, Consulta360, Imob Fácil, BancoFe git/MCP/skills). Cada fonte informa o
status real: `consultada`, `aguardando credencial`, `planejada`. Nada é simulado.

Credenciais (somente variáveis de ambiente / Secret Manager no Cloud Run):
`INFOSIMPLES_TOKEN` (Receita/PGFN), `TRANSPARENCIA_API_KEY` (CGU: CEIS/CNEP/PEP/CEAF), `DATAJUD_API_KEY`, `GEMINI_API_KEY`,
`OPENFINANCE_CERT`, `OPENFINANCE_CLIENT_ID` (Open Finance Brasil / mTLS BancoFe ISPB 52889341),
`CONSULTA_CPF_RETENCAO_DIAS` (padrão 90), `CONSULTA_CPF_TIMEOUT_MS`, `CONSULTA_CPF_CACHE_MS`.

Uso específico: unidades `bancofe`, `bancofe_credito` e `operacoes_financeiras_crm` (Operações Financeiras & CRM 360°).
Persistência: `data/consulta-cpf-hub.json` (histórico com CPF mascarado, retenção de 90 dias — LGPD).
Código: `server/consultaCpf/*`, `server/consultaCpfHub.ts`, `client/src/pages/hub/*`, `client/src/lib/hubApi.ts`.
Testes: `npx vitest run server/consultaCpf`.

## Sistema de Alertas Automáticos (QSA & PEP / Sanções Governamentais)

Vigilância contínua 24/7 sobre a base societária de empresas sob monitoramento:
- **Detecção de Mudanças no QSA:** Identifica novos sócios entrantes (`QSA_NOVO_SOCIO`), saídas de administradores (`QSA_SOCIO_SAINTE`) e alteração de poderes/qualificação societária (`QSA_ALTERACAO_CARGO`).
- **Detecção Regulatória de PEP:** Monitora inclusão de sócios em listas de Pessoas Expostas Politicamente da CGU (`PEP_INCLUSAO_SOCIO`), com severidade dinâmica (crítica para administradores/diretores conforme Circular BACEN 3.978/2020 e alta para sócios cotistas).
- **Sanções Governamentais:** Detecção imediata de penalidades e impedimentos licitatórios/administrativos em CEIS, CNEP, CEPIM, TCU e listas internacionais ONU/OFAC (`SANCAO_GOVERNAMENTAL_SOCIO`).
- **Notificações em Tempo Real:** Alertas disparados automaticamente para a Central de Notificações do sino (`🔔`) do ERP BancoFé.
- **Fluxo de Despacho Operacional:** Botões diretos para despachar o alerta para a Mesa de Compliance & PLD/FT ou Mesa de Análise de Crédito, com registro de auditoria, notas e responsável.
- **Endpoints de Monitoramento:**
  - `GET /api/admin/consulta-cpf/monitoramento/resumo`: Métricas de vigilância, empresas ativas e contadores por severidade.
  - `GET /api/admin/consulta-cpf/monitoramento/empresas`: Listagem de empresas sob monitoramento e seus sócios.
  - `POST /api/admin/consulta-cpf/monitoramento/empresas/:cnpj/ativar`: Ativação do monitoramento diário.
  - `POST /api/admin/consulta-cpf/monitoramento/empresas/:cnpj/desativar`: Pausa do monitoramento.
  - `GET /api/admin/consulta-cpf/monitoramento/alertas`: Consulta de alertas com filtros por severidade, status e empresa.
  - `POST /api/admin/consulta-cpf/monitoramento/alertas/:id/despachar`: Despacho formal para Mesa de Crédito ou Compliance.
  - `POST /api/admin/consulta-cpf/monitoramento/executar-varredura`: Execução forçada de varredura geral em todas as empresas.
  - `POST /api/admin/consulta-cpf/monitoramento/simular-evento`: Simulador homologatório de eventos societários e regulatórios.
