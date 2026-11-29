# Bancofe Intelligence Engine (OSINT + Fiscal + Processos + Grafo 360°)

Microsserviço corporativo distribuído de inteligência pericial e enriquecimento de dados de pessoas físicas e jurídicas para o **Bancofe ERP**.

---

## 1. Visão Geral da Arquitetura

1. **API Gateway (FastAPI):** Exposto na porta `8000`, recebe requisições de `/admin/consulta-cpf` e `/admin/consulta-cnpj`, consulta cache no PostgreSQL e expõe `/api/v1/dossie/iniciar`, `/api/v1/dossie/{job_id}`, `/api/v1/investigar` e `/api/v1/health`.
2. **Orquestrador de Filas (Celery + Redis):** Executa em paralelo as coletas de OSINT pesadas com soft timeout de 45s e hard timeout de 60s, com isolamento por task e política "zero erros".
3. **Motores OSINT & Dados Abertos:**
   - **Maigret & Sherlock:** Mapeamento cruzado de usernames em +3.000 sites com classificação de tags e hobbies.
   - **Holehe:** Verificação assíncrona de contas ativas por e-mail em +120 plataformas (Spotify, Amazon, LinkedIn, etc.).
   - **SpiderFoot:** Container dedicado para pegada digital profunda e vazamentos na porta `5001`.
   - **SearXNG:** Metabuscador self-hosted na porta `8080` com output JSON estruturado.
   - **Minha Receita & BrasilAPI:** Base completa de CNPJs, QSA e capitais sociais.
   - **DataJud (CNJ):** Metadados de processos judiciais em tribunais brasileiros.
   - **PGFN:** Dívida ativa da União.
   - **Querido Diário:** Menções em diários oficiais municipais.
   - **Google News RSS:** Monitoramento de notícias adversas e termos de risco.
4. **Servidor MCP Unificado (`bancofe-osint-mcp`):** Servidor FastMCP na porta `8090` via SSE para agentes de IA autônomos.
5. **Grafo de Relacionamentos React Flow (`@xyflow/react`):** Gera automaticamente nós e arestas 2D conectando Titular -> Empresas -> Sócios -> Processos -> Hábitos/Redes.

---

## 2. Inicialização Rápida com Docker Compose

```bash
# 1. Clone o repositório e acesse a pasta
cd bancofe-intelligence

# 2. Configure as variáveis de ambiente
cp .env.example .env

# 3. Suba todos os containers em produção
docker compose up -d --build

# 4. Verifique a saúde dos serviços
curl -f http://localhost:8000/api/v1/health
```

---

## 3. Execução de Testes Automatizados (Pytest)

```bash
cd bancofe-intelligence
PYTHONPATH=. pytest -v tests/
```

---

## 4. Scripts ETL de Sincronização Mensal

```bash
# Sincronizar Dívida Ativa da União (PGFN)
python scripts/sync_pgfn.py

# Sincronizar Pessoas Expostas Politicamente e Sanções (CGU / PEP / CEIS / CNEP)
python scripts/sync_pep_cgu.py
```

---

## 5. Exemplos de Requisições (cURL)

### Iniciar Investigação Assíncrona (Fila)
```bash
curl -X POST http://localhost:8000/api/v1/dossie/iniciar \
  -H "Content-Type: application/json" \
  -d '{
    "documento": "305.871.628-13",
    "nome": "RODRIGO RIBEIRO GONÇALVES",
    "email": "rodrigo@exemplo.com.br",
    "username": "rodrigoribgoncalves",
    "empresa": "USINAS ITAMARATI S/A",
    "modo": "rapido"
  }'
```
Retorno:
```json
{
  "job_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "status": "queued",
  "mensagem": "Investigação pericial enfileirada com sucesso"
}
```

### Consultar Status e Obter Dossiê Completo
```bash
curl http://localhost:8000/api/v1/dossie/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d
```

### Investigação Síncrona Imediata
```bash
curl -X POST http://localhost:8000/api/v1/investigar \
  -H "Content-Type: application/json" \
  -d '{
    "documento": "305.871.628-13",
    "nome": "RODRIGO RIBEIRO GONÇALVES",
    "email": "rodrigo@exemplo.com.br",
    "username": "rodrigoribgoncalves"
  }'
```

---

## 6. Integração com o Frontend Bancofe (`/admin/consulta-cpf`)

O componente React Flow (`@xyflow/react`) consome diretamente o objeto `grafo: { nodes, edges }` retornado pela API, permitindo zoom interativo, arraste, nós customizados e inspeção lateral com clique em qualquer entidade do dossiê pericial.
