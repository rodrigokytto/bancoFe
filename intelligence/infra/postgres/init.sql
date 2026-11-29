-- Bancofe Intelligence Engine - PostgreSQL Initialization Script
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Tabela de Dossiês Persistidos
CREATE TABLE IF NOT EXISTS dossies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID UNIQUE NOT NULL,
    documento VARCHAR(20) NOT NULL,
    tipo_documento VARCHAR(10) NOT NULL DEFAULT 'CPF',
    nome VARCHAR(255),
    email VARCHAR(255),
    telefone VARCHAR(30),
    username VARCHAR(100),
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    cobertura_percentual NUMERIC(5,2) DEFAULT 0.00,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    grafo JSONB NOT NULL DEFAULT '{"nodes": [], "edges": []}'::jsonb,
    telemetria JSONB NOT NULL DEFAULT '{}'::jsonb,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dossies_documento ON dossies(documento);
CREATE INDEX IF NOT EXISTS idx_dossies_job_id ON dossies(job_id);
CREATE INDEX IF NOT EXISTS idx_dossies_status ON dossies(status);
CREATE INDEX IF NOT EXISTS idx_dossies_criado_em ON dossies(criado_em);

-- Tabela de Cache com TTL
CREATE TABLE IF NOT EXISTS cache_consultas (
    chave VARCHAR(255) PRIMARY KEY,
    tipo VARCHAR(50) NOT NULL,
    dados JSONB NOT NULL,
    expira_em TIMESTAMP WITH TIME ZONE NOT NULL,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_cache_expira_em ON cache_consultas(expira_em);

-- Tabela de Dívida Ativa da União (PGFN)
CREATE TABLE IF NOT EXISTS pgfn_divida_ativa (
    id BIGSERIAL PRIMARY KEY,
    documento VARCHAR(20) NOT NULL,
    nome_devedor VARCHAR(255) NOT NULL,
    numero_inscricao VARCHAR(50) NOT NULL UNIQUE,
    tipo_divida VARCHAR(100),
    orgao_origem VARCHAR(100),
    situacao_inscricao VARCHAR(50),
    valor_consolidado NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    data_inscricao DATE,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pgfn_documento ON pgfn_divida_ativa(documento);

-- Tabela de PEP (Pessoas Expostas Politicamente - CGU)
CREATE TABLE IF NOT EXISTS pep_cgu (
    id BIGSERIAL PRIMARY KEY,
    cpf_mascarado VARCHAR(20) NOT NULL,
    nome VARCHAR(255) NOT NULL,
    funcao VARCHAR(255),
    orgao VARCHAR(255),
    dt_inicio_exercicio DATE,
    dt_fim_exercicio DATE,
    dt_fim_carencia DATE,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pep_nome ON pep_cgu(nome);
CREATE INDEX IF NOT EXISTS idx_pep_cpf ON pep_cgu(cpf_mascarado);

-- Tabela de Sanções (CEIS e CNEP - CGU)
CREATE TABLE IF NOT EXISTS sancoes_ceis_cnep (
    id BIGSERIAL PRIMARY KEY,
    documento VARCHAR(20) NOT NULL,
    nome_sancionado VARCHAR(255) NOT NULL,
    tipo_cadastro VARCHAR(10) NOT NULL, -- 'CEIS' ou 'CNEP'
    motivo_sancao TEXT,
    orgao_sancionador VARCHAR(255),
    data_inicio_sancao DATE,
    data_fim_sancao DATE,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sancoes_documento ON sancoes_ceis_cnep(documento);

-- Inserção de dados de validação para teste de resiliência e integridade
INSERT INTO pgfn_divida_ativa (documento, nome_devedor, numero_inscricao, tipo_divida, orgao_origem, situacao_inscricao, valor_consolidado, data_inscricao)
VALUES 
('12345678909', 'EXEMPLO TESTE DEVEDOR', 'DA-2024-998811', 'TRIBUTARIA IR', 'RECEITA FEDERAL', 'ATIVA EM COBRANCA', 14500.50, '2024-03-15')
ON CONFLICT (numero_inscricao) DO NOTHING;
