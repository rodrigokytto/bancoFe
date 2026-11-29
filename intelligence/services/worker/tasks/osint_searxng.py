"""Integração com SearXNG para dorks e varredura de menções na web aberta."""
import time
from typing import Dict, Any, List
import httpx


async def consultar_searxng(searxng_url: str, query: str, categorias: List[str] = None, timeout: int = 6) -> Dict[str, Any]:
    """Consulta o motor SearXNG retornando resultados em formato JSON estruturado."""
    ini = time.time()
    url = f"{searxng_url.rstrip('/')}/search"
    params = {
        "q": query,
        "format": "json",
        "language": "pt-BR"
    }
    if categorias:
        params["categories"] = ",".join(categorias)
        
    resultados = []
    status = "ok"
    
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.get(url, params=params)
            if resp.status_code == 200:
                data = resp.json()
                for item in data.get("results", [])[:10]:
                    resultados.append({
                        "titulo": item.get("title"),
                        "url": item.get("url"),
                        "conteudo": item.get("content"),
                        "motor": item.get("engine")
                    })
            else:
                status = f"http_{resp.status_code}"
    except Exception as e:
        status = "offline_or_timeout"
        
    tempo_ms = int((time.time() - ini) * 1000)
    return {
        "status": status,
        "query": query,
        "tempo_ms": tempo_ms,
        "total": len(resultados),
        "resultados": resultados
    }
