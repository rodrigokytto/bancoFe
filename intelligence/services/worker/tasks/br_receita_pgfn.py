"""Integração com Minha Receita / BrasilAPI e Dívida Ativa PGFN."""
import time
from typing import Dict, Any, List
import httpx


async def consultar_minha_receita_ou_brasilapi(cnpj: str, base_url: str = "https://minhareceita.org", timeout: int = 8) -> Dict[str, Any]:
    """Consulta dados cadastrais e QSA de CNPJ na Minha Receita com fallback BrasilAPI."""
    ini = time.time()
    cnpj_limpo = "".join(filter(str.isdigit, cnpj))
    if len(cnpj_limpo) != 14:
        return {"status": "invalido", "dados": None}
        
    dados = None
    status = "ok"
    
    # 1. Tentativa Minha Receita
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.get(f"{base_url.rstrip('/')}/{cnpj_limpo}")
            if resp.status_code == 200:
                dados = resp.json()
    except Exception:
        pass
        
    # 2. Fallback BrasilAPI se Minha Receita falhar
    if not dados:
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                resp = await client.get(f"https://brasilapi.com.br/api/cnpj/v1/{cnpj_limpo}")
                if resp.status_code == 200:
                    dados = resp.json()
        except Exception:
            status = "offline"
            
    tempo_ms = int((time.time() - ini) * 1000)
    return {
        "status": status if dados else "nao_encontrado",
        "tempo_ms": tempo_ms,
        "cnpj": cnpj_limpo,
        "dados": dados
    }


async def consultar_divida_ativa_pgfn(documento: str, db_pool=None) -> List[Dict[str, Any]]:
    """Consulta inscrições na Dívida Ativa da PGFN (via banco de dados PostgreSQL sincronizado)."""
    doc_limpo = "".join(filter(str.isdigit, documento))
    dividas = []
    
    if db_pool:
        try:
            async with db_pool.acquire() as conn:
                rows = await conn.fetch(
                    "SELECT numero_inscricao, tipo_divida, orgao_origem, situacao_inscricao, valor_consolidado, data_inscricao "
                    "FROM pgfn_divida_ativa WHERE documento = $1",
                    doc_limpo
                )
                for r in rows:
                    dividas.append({
                        "numero_inscricao": r["numero_inscricao"],
                        "tipo_divida": r["tipo_divida"],
                        "orgao_origem": r["orgao_origem"],
                        "situacao": r["situacao_inscricao"],
                        "valor": float(r["valor_consolidado"]),
                        "data_inscricao": str(r["data_inscricao"])
                    })
        except Exception:
            pass
            
    return dividas
