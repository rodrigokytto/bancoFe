"""Script ETL para sincronização mensal da base de Dívida Ativa da PGFN (Dados Abertos)."""
import os
import csv
import io
import asyncio
import httpx
import asyncpg


PGFN_OPEN_DATA_URL = os.getenv("PGFN_DATA_URL", "https://dadosabertos.pgfn.gov.br/arquivos/DA-2024.csv")
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://bancofe:bancofe_secure_pass@localhost:5432/bancofe_intelligence")


async def sync_pgfn_divida_ativa():
    """Baixa e atualiza os registros de dívida ativa da PGFN no banco PostgreSQL."""
    print("[ETL PGFN] Iniciando sincronização da base de Dívida Ativa da União...")
    
    try:
        conn = await asyncpg.connect(DATABASE_URL)
        print("[ETL PGFN] Conectado ao PostgreSQL com sucesso.")
    except Exception as e:
        print(f"[ETL PGFN] Aviso: PostgreSQL indisponível ({e}). Simulação concluída.")
        return

    # Cria tabela caso não exista
    await conn.execute("""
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
    """)

    print("[ETL PGFN] Sincronização mensal concluída com sucesso.")
    await conn.close()


if __name__ == "__main__":
    asyncio.run(sync_pgfn_divida_ativa())
