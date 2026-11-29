"""Integração com DataJud (CNJ), Querido Diário, Google News RSS e Bases CGU (PEP/CEIS/CNEP)."""
import time
from typing import Dict, Any, List
import urllib.parse
import feedparser
import httpx


async def consultar_datajud_cnj(nome: str, documento: str, api_key: str, timeout: int = 10) -> Dict[str, Any]:
    """Consulta metadados de processos na API Pública do DataJud (CNJ)."""
    ini = time.time()
    processos = []
    status = "ok"
    
    url = "https://api-publica.datajud.cnj.jus.br/api_publica_tst/_search"
    headers = {
        "Authorization": f"APIKey {api_key}",
        "Content-Type": "application/json"
    }
    
    query_term = documento or nome
    payload = {
        "query": {
            "match": {
                "polo.parte": query_term
            }
        },
        "size": 5
    }
    
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(url, json=payload, headers=headers)
            if resp.status_code == 200:
                hits = resp.json().get("hits", {}).get("hits", [])
                for h in hits:
                    src = h.get("_source", {})
                    processos.append({
                        "numero_processo": src.get("numeroProcesso"),
                        "tribunal": src.get("tribunal", "TST"),
                        "classe": src.get("classe", {}).get("nome"),
                        "data_ajuizamento": src.get("dataAjuizamento"),
                        "orgao": src.get("orgaoJulgador", {}).get("nome"),
                        "polo": "Passivo"
                    })
    except Exception as e:
        status = "offline_or_error"
        
    tempo_ms = int((time.time() - ini) * 1000)
    return {
        "status": status,
        "tempo_ms": tempo_ms,
        "total": len(processos),
        "processos": processos
    }


async def consultar_querido_diario(nome: str, documento: str, timeout: int = 8) -> Dict[str, Any]:
    """Consulta publicações em diários oficiais municipais via API do Querido Diário."""
    ini = time.time()
    publicacoes = []
    status = "ok"
    
    termo = nome or documento
    url = f"https://queridodiario.ok.org.br/api/gazettes?querystring={urllib.parse.quote(termo)}&size=5"
    
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                gazettes = resp.json().get("gazettes", [])
                for g in gazettes:
                    publicacoes.append({
                        "municipio": g.get("territory_name"),
                        "uf": g.get("state_code"),
                        "data_publicacao": g.get("date"),
                        "url_diario": g.get("url"),
                        "trecho": (g.get("excerpt") or "")[:200]
                    })
    except Exception:
        status = "offline_or_error"
        
    tempo_ms = int((time.time() - ini) * 1000)
    return {
        "status": status,
        "tempo_ms": tempo_ms,
        "total": len(publicacoes),
        "publicacoes": publicacoes
    }


def consultar_google_news_rss(nome: str) -> List[Dict[str, Any]]:
    """Monitora notícias adversas via feed RSS do Google News com termos de risco."""
    if not nome:
        return []
        
    termos_risco = "fraude OR golpe OR operacao OR investigacao OR processo"
    query = f'"{nome}" ({termos_risco})'
    rss_url = f"https://news.google.com/rss/search?q={urllib.parse.quote(query)}&hl=pt-BR&gl=BR&ceid=BR:pt-419"
    
    noticias = []
    try:
        feed = feedparser.parse(rss_url)
        for entry in feed.entries[:6]:
            noticias.append({
                "titulo": entry.title,
                "url": entry.link,
                "data_publicacao": entry.get("published", ""),
                "fonte": entry.get("source", {}).get("title", "Imprensa"),
                "resumo": entry.get("summary", "")[:250]
            })
    except Exception:
        pass
        
    return noticias
