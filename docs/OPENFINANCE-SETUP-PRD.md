# Guia Técnico de Configuração de Produção: Open Finance Brasil (mTLS & Credenciais)
**Ecossistema BancoFé / Kytto**  
*Ambiente de Produção: GCP Cloud Run (`erp-bancofe-verde`) — Projeto `bancofe-plataforma-kytto`*

---

## 1. Visão Geral e Arquitetura de Segurança

A integração do BancoFé com o ecossistema do **Open Finance Brasil** (regulado pelo Banco Central do Brasil - BACEN) segue o perfil de segurança internacional **FAPI 1.0 Advanced / FAPI 2.0 (Financial-grade API)**, exigindo comunicação autenticada em dois níveis:

1. **Camada de Transporte (mTLS - Mutual TLS):**
   - Handshake TLS mútuo obrigatório em todas as requisições para as APIs das instituições financeiras transmissoras.
   - Requer certificado digital **ICP-Brasil A1 (Pessoa Jurídica)** emitido por Autoridade Certificadora credenciada na cadeia do Open Finance Brasil.
   
2. **Camada de Aplicação (JWS - JSON Web Signature):**
   - Assinatura criptográfica de payloads e cabeçalhos (`x-jws-signature`) utilizando algoritmo assimétrico **PS256** (RSA-PSS SHA-256) ou **ES256** (ECDSA P-256).
   - Requer certificado de assinatura dedicado registrado no Diretório de Participantes.

3. **Armazenamento e Injeção em Nuvem:**
   - As chaves privadas **nunca** devem ser commitadas no repositório Git ou inseridas em variáveis de ambiente em texto plano.
   - O armazenamento oficial é realizado via **Google Cloud Secret Manager** no projeto `bancofe-plataforma-kytto` e injetado diretamente como volumes ou segredos na revisão do serviço Cloud Run `erp-bancofe-verde`.

---

## 2. Checklist Técnico de Pré-requisitos

| Item | Descrição | Responsável | Status |
| :--- | :--- | :--- | :---: |
| **01** | CNPJ da instituição participante com situação ativa na Receita Federal | Jurídico / Kytto | [ ] |
| **02** | Cadastro ativo no **Diretório de Participantes do Open Finance Brasil** | Compliance / TI | [ ] |
| **03** | Obtenção do `Organisation ID` e criação do `Software Statement` (SSA) | Administrador do Diretório | [ ] |
| **04** | Emissão do **Certificado de Transporte (mTLS)** ICP-Brasil A1 com OIDs de OFB | Autoridade Certificadora (Soluti/Certisign/Serasa) | [ ] |
| **05** | Emissão do **Certificado de Assinatura (Signing)** com OIDs de OFB | Autoridade Certificadora | [ ] |
| **06** | Upload das chaves públicas (`.pem` / `.cer`) no portal do Diretório de Participantes | Administrador do Diretório | [ ] |
| **07** | Criação das Secrets no **GCP Secret Manager** (`bancofe-plataforma-kytto`) | DevOps / SRE | [ ] |
| **08** | Concessão de permissões IAM (`roles/secretmanager.secretAccessor`) para a Service Account do Cloud Run | DevOps / SRE | [ ] |
| **09** | Deploy e amarração das secrets no serviço `erp-bancofe-verde` | DevOps / SRE | [ ] |
| **10** | Execução do DCR (Dynamic Client Registration) junto às instituições alvo | Engenharia de Software | [ ] |
| **11** | Teste de ponta a ponta de consentimento e leitura de saldo/extrato | Homologação / QA | [ ] |

---

## 3. Especificação dos Certificados Digitais

### 3.1. Certificado de Transporte (mTLS)
- **Tipo:** ICP-Brasil PJ A1 (sem token físico, arquivo de software `.pfx` ou `.p12`).
- **Uso de Chave (Key Usage):** `Digital Signature`, `Key Encipherment`.
- **Uso Estendido (Extended Key Usage):** `Client Authentication` (`1.3.6.1.5.5.7.3.2`).
- **Extensões Específicas do Open Finance:**
  - OID `2.16.76.1.3.3` (CNPJ do titular).
  - OID `2.16.76.1.3.8` (Nome empresarial).
  - Extensão do Diretório: `Software Statement ID` vinculado ao software do BancoFé.

### 3.2. Certificado de Assinatura (Signing)
- **Tipo:** ICP-Brasil PJ A1.
- **Uso de Chave (Key Usage):** `Digital Signature`, `Non Repudiation`.
- **Finalidade:** Assinatura do payload JWS e tokens JWT de autenticação mTLS/DCR.

---

## 4. Extração e Preparação dos Arquivos PEM

Normalmente a AC fornece os certificados no formato criptografado `.pfx` ou `.p12`. É necessário extrair a chave privada e a cadeia pública em arquivos `.pem` sem senha de exportação para injeção no container:

```bash
# 1. Extrair a chave privada de transporte (mTLS)
openssl pkcs12 -in openfinance_transporte.pfx -nocerts -nodes -out openfinance_mtls.key

# 2. Extrair o certificado público de transporte com a cadeia intermediária
openssl pkcs12 -in openfinance_transporte.pfx -clcerts -nokeys -out openfinance_mtls.crt
openssl pkcs12 -in openfinance_transporte.pfx -cacerts -nokeys -out openfinance_chain.crt
cat openfinance_mtls.crt openfinance_chain.crt > openfinance_mtls_bundle.pem

# 3. Extrair a chave privada de assinatura (Signing)
openssl pkcs12 -in openfinance_assinatura.pfx -nocerts -nodes -out openfinance_signing.key

# 4. Extrair o certificado público de assinatura
openssl pkcs12 -in openfinance_assinatura.pfx -clcerts -nokeys -out openfinance_signing.crt
```

---

## 5. Provisionamento no GCP Secret Manager

Execute os comandos abaixo a partir do Google Cloud Shell conectado ao projeto `bancofe-plataforma-kytto`:

```bash
# Definir variáveis de ambiente da sessão
export PROJECT_ID="bancofe-plataforma-kytto"
export REGION="southamerica-east1"

# 1. Ativar a API do Secret Manager (caso ainda não esteja ativa)
gcloud services enable secretmanager.googleapis.com --project="${PROJECT_ID}"

# 2. Criar a secret para a Chave Privada mTLS
gcloud secrets create openfinance-mtls-key \
    --project="${PROJECT_ID}" \
    --replication-policy="automatic"
gcloud secrets versions add openfinance-mtls-key \
    --project="${PROJECT_ID}" \
    --data-file="./openfinance_mtls.key"

# 3. Criar a secret para o Bundle de Certificados mTLS (Público + Cadeia)
gcloud secrets create openfinance-mtls-cert \
    --project="${PROJECT_ID}" \
    --replication-policy="automatic"
gcloud secrets versions add openfinance-mtls-cert \
    --project="${PROJECT_ID}" \
    --data-file="./openfinance_mtls_bundle.pem"

# 4. Criar a secret para a Chave Privada de Assinatura (Signing JWS)
gcloud secrets create openfinance-signing-key \
    --project="${PROJECT_ID}" \
    --replication-policy="automatic"
gcloud secrets versions add openfinance-signing-key \
    --project="${PROJECT_ID}" \
    --data-file="./openfinance_signing.key"

# 5. Criar a secret para o Certificado Público de Assinatura
gcloud secrets create openfinance-signing-cert \
    --project="${PROJECT_ID}" \
    --replication-policy="automatic"
gcloud secrets versions add openfinance-signing-cert \
    --project="${PROJECT_ID}" \
    --data-file="./openfinance_signing.crt"

# 6. Criar segredos com os identificadores do Diretório
gcloud secrets create openfinance-client-id \
    --project="${PROJECT_ID}" \
    --replication-policy="automatic"
echo -n "SEU_CLIENT_ID_DO_DIRETORIO" | gcloud secrets versions add openfinance-client-id \
    --project="${PROJECT_ID}" --data-file=-

gcloud secrets create openfinance-org-id \
    --project="${PROJECT_ID}" \
    --replication-policy="automatic"
echo -n "SEU_ORGANISATION_ID" | gcloud secrets versions add openfinance-org-id \
    --project="${PROJECT_ID}" --data-file=-

gcloud secrets create openfinance-ssa \
    --project="${PROJECT_ID}" \
    --replication-policy="automatic"
echo -n "CONTEUDO_DO_SOFTWARE_STATEMENT_JWT" | gcloud secrets versions add openfinance-ssa \
    --project="${PROJECT_ID}" --data-file=-
```

---

## 6. Permissões IAM para o Cloud Run

O Cloud Run executa sob a identidade de uma Service Account (por padrão a Compute Engine default SA ou uma SA dedicada). Precisamos garantir que essa identidade consiga ler os segredos:

```bash
# Identificar a Service Account do serviço erp-bancofe-verde
SERVICE_ACCOUNT=$(gcloud run services describe erp-bancofe-verde \
    --project="${PROJECT_ID}" \
    --region="${REGION}" \
    --format="value(spec.template.spec.serviceAccountName)")

# Caso não haja uma personalizada, usa a default compute SA:
if [ -z "${SERVICE_ACCOUNT}" ]; then
  PROJECT_NUMBER=$(gcloud projects describe "${PROJECT_ID}" --format="value(projectNumber)")
  SERVICE_ACCOUNT="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
fi

echo "Concedendo permissões para: ${SERVICE_ACCOUNT}"

# Conceder acesso de leitura às secrets para a Service Account
for SECRET in openfinance-mtls-key openfinance-mtls-cert openfinance-signing-key openfinance-signing-cert openfinance-client-id openfinance-org-id openfinance-ssa; do
  gcloud secrets add-iam-policy-binding "${SECRET}" \
      --project="${PROJECT_ID}" \
      --member="serviceAccount:${SERVICE_ACCOUNT}" \
      --role="roles/secretmanager.secretAccessor"
done
```

---

## 7. Amarração das Secrets no Cloud Run (`erp-bancofe-verde`)

Podemos montar os certificados como arquivos no sistema de arquivos do container (método mais seguro e recomendado para arquivos criptográficos `.pem` e `.key`) e as variáveis escalares como variáveis de ambiente:

```bash
gcloud run services update erp-bancofe-verde \
    --project="bancofe-plataforma-kytto" \
    --region="southamerica-east1" \
    --set-secrets="\
/etc/secrets/openfinance/mtls.key=openfinance-mtls-key:latest,\
/etc/secrets/openfinance/mtls.pem=openfinance-mtls-cert:latest,\
/etc/secrets/openfinance/signing.key=openfinance-signing-key:latest,\
/etc/secrets/openfinance/signing.crt=openfinance-signing-cert:latest,\
OPENFINANCE_CLIENT_ID=openfinance-client-id:latest,\
OPENFINANCE_ORG_ID=openfinance-org-id:latest,\
OPENFINANCE_SSA=openfinance-ssa:latest" \
    --update-env-vars="\
OPENFINANCE_ENV=production,\
OPENFINANCE_KEY_PATH=/etc/secrets/openfinance/mtls.key,\
OPENFINANCE_CERT_PATH=/etc/secrets/openfinance/mtls.pem,\
OPENFINANCE_SIGN_KEY_PATH=/etc/secrets/openfinance/signing.key,\
OPENFINANCE_SIGN_CERT_PATH=/etc/secrets/openfinance/signing.crt"
```

---

## 8. Código de Conexão mTLS e Assinador JWS (Node.js)

Na camada de backend (`apps/erp/app/modules/open-finance/`), o conector consome os arquivos montados pelo Cloud Run:

```javascript
import fs from 'node:fs';
import https from 'node:https';
import crypto from 'node:crypto';
import axios from 'axios';

// 1. Carregar os certificados montados pelo Secret Manager
const certPath = process.env.OPENFINANCE_CERT_PATH || '/etc/secrets/openfinance/mtls.pem';
const keyPath = process.env.OPENFINANCE_KEY_PATH || '/etc/secrets/openfinance/mtls.key';

let httpsAgent = null;
if (fs.existsSync(certPath) && fs.existsSync(keyPath)) {
  const cert = fs.readFileSync(certPath, 'utf8');
  const key = fs.readFileSync(keyPath, 'utf8');

  // Criar o agente HTTPS com autenticação mTLS
  httpsAgent = new https.Agent({
    cert,
    key,
    rejectUnauthorized: true, // Validação estrita das ACs dos bancos
    minVersion: 'TLSv1.2',
  });
}

// 2. Cliente HTTP configurado para Open Finance
export const openFinanceClient = axios.create({
  timeout: 30000,
  httpsAgent,
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  }
});

// 3. Gerador de cabeçalhos regulatórios FAPI
export function gerarHeadersFapi(interactionId = null) {
  return {
    'x-fapi-auth-date': new Date().toUTCString(),
    'x-fapi-customer-ip-address': '127.0.0.1',
    'x-fapi-interaction-id': interactionId || crypto.randomUUID(),
    'x-idempotency-key': crypto.randomUUID(),
  };
}
```

---

## 9. Procedimento de Validação em Produção

Após atualizar a revisão do Cloud Run:

1. **Acessar a tela do Hub:**
   `https://bancofe.kytto.com.br/admin/hub-integracoes`
2. **Checar o Status do Card Open Finance Brasil:**
   - O card indicará **Conectado** se os certificados estiverem presentes em `/etc/secrets/openfinance/`.
   - Caso falte algum dos arquivos ou chaves, o indicador exibirá o alerta com os nomes dos segredos pendentes.
3. **Disparar Teste de Health Check mTLS:**
   - Execute uma chamada de teste para o endpoint de Discovery / Well-Known da instituição financeira parceira utilizando o cliente mTLS configurado.
   - Verifique os logs no Cloud Logging com o filtro:
     ```
     resource.type="cloud_run_revision"
     resource.labels.service_name="erp-bancofe-verde"
     textPayload=~"Open Finance"
     ```

---

## 10. Calendário de Manutenção e Rotação

- **Validade do Certificado ICP-Brasil:** 12 meses.
- **Janela de Renovação Recomendada:** 45 dias antes do vencimento.
- **Procedimento de Rotação Sem Downtime:**
  1. Emitir o novo par de certificados na Autoridade Certificadora.
  2. Adicionar o novo certificado no Diretório de Participantes do Open Finance.
  3. Adicionar uma nova versão no Secret Manager (`gcloud secrets versions add ...`).
  4. O Cloud Run atualiza automaticamente a referência `:latest` na próxima inicialização de instância ou ao disparar um novo deploy.
