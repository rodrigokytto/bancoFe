"""Servidor MCP Unificado de OSINT e Compliance do Bancofe (bancofe-osint-mcp)."""
import os
import json
import asyncio
from typing import List, Optional

try:
    from mcp.server.mcpserver import MCPServer as FastMCP
except (ImportError, ModuleNotFoundError):
    from mcp.server.fastmcp import FastMCP

# Instancia o servidor FastMCP / MCPServer
mcp = FastMCP("bancofe-osint-mcp")


@mcp.tool()
async def osint_username_lookup(username: str) -> str:
    """Orquestra Maigret e Sherlock para encontrar perfis em redes sociais e deduplicar resultados."""
    from services.worker.tasks.osint_maigret import executar_maigret_async
    from services.worker.tasks.osint_sherlock import executar_sherlock_async
    from services.worker.tasks.normalizer import deduplicar_perfis
    
    res_m, res_s = await asyncio.gather(
        executar_maigret_async(username, timeout=15),
        executar_sherlock_async(username, timeout=12)
    )
    
    todos = []
    todos.extend(res_m.get("perfis", []))
    todos.extend(res_s.get("perfis", []))
    dedup = deduplicar_perfis(todos)
    
    return json.dumps({
        "username": username,
        "total_encontrados": len(dedup),
        "perfis": dedup
    }, ensure_ascii=False, indent=2)


@mcp.tool()
async def osint_email_footprint(email: str) -> str:
    """Executa Holehe para mapear cadastros ativos por e-mail em mais de 120 plataformas."""
    from services.worker.tasks.osint_holehe import executar_holehe_async
    res = await executar_holehe_async(email, timeout=15)
    return json.dumps(res, ensure_ascii=False, indent=2)


@mcp.tool()
async def osint_spiderfoot_scan(target: str, target_type: str = "HUMAN_NAME", modules: Optional[List[str]] = None) -> str:
    """Dispara e coleta scan profundo de pegada digital no SpiderFoot."""
    from services.worker.tasks.osint_spiderfoot import disparar_scan_spiderfoot
    sf_url = os.getenv("SPIDERFOOT_URL", "http://spiderfoot:5001")
    res = await disparar_scan_spiderfoot(sf_url, target, target_type)
    return json.dumps(res, ensure_ascii=False, indent=2)


@mcp.tool()
async def osint_web_dork(query: str, category: Optional[str] = "general") -> str:
    """Executa busca estruturada no SearXNG para dorks e menções na web aberta."""
    from services.worker.tasks.osint_searxng import consultar_searxng
    sx_url = os.getenv("SEARXNG_URL", "http://searxng:8080")
    res = await consultar_searxng(sx_url, query, categorias=[category] if category else None)
    return json.dumps(res, ensure_ascii=False, indent=2)


@mcp.tool()
async def br_compliance_check(nome: str, documento: str) -> str:
    """Consulta Minha Receita, PGFN, DataJud, Querido Diário e Google News para conformidade e risco."""
    from services.worker.tasks.br_receita_pgfn import consultar_minha_receita_ou_brasilapi, consultar_divida_ativa_pgfn
    from services.worker.tasks.br_juridico_midia import consultar_datajud_cnj, consultar_querido_diario, consultar_google_news_rss
    
    doc_limpo = "".join(filter(str.isdigit, documento))
    apiKey = os.getenv("DATAJUD_API_KEY", "cDZHYzlZa0JadVREZDJCendQbXY6SkJlTklyTVFtQlBhQ2g0RHNJREV3UQ==")
    
    t_datajud = consultar_datajud_cnj(nome, documento, apiKey, timeout=8)
    t_qd = consultar_querido_diario(nome, documento, timeout=8)
    
    datajud_res, qd_res = await asyncio.gather(t_datajud, t_qd)
    noticias = consultar_google_news_rss(nome)
    dividas = await consultar_divida_ativa_pgfn(documento)
    
    return json.dumps({
        "alvo": {"nome": nome, "documento": documento},
        "processos_datajud": datajud_res.get("processos", []),
        "publicacoes_diarios": qd_res.get("publicacoes", []),
        "noticias_adversas": noticias,
        "divida_ativa_pgfn": dividas
    }, ensure_ascii=False, indent=2)


@mcp.tool()
async def br_generate_full_dossier(nome: str, cpf: str, email: Optional[str] = None, username: Optional[str] = None, empresa: Optional[str] = None) -> str:
    """Gera o dossiê pericial consolidado completo com alertas e grafo de relacionamentos React Flow."""
    import uuid
    from services.worker.tasks.orchestrator import executar_pipeline_completo
    
    job_id = str(uuid.uuid4())
    res = await executar_pipeline_completo(
        job_id=job_id,
        documento=cpf,
        nome=nome,
        email=email,
        username=username,
        empresa=empresa
    )
    return json.dumps(res, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    # Exposição via SSE na porta 8090
    if hasattr(mcp, "run_sse_async"):
        asyncio.run(mcp.run_sse_async(port=8090))
    else:
        mcp.run(transport="sse", port=8090)
