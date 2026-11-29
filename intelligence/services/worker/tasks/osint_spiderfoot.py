"""Integração com SpiderFoot REST API para investigação profunda de pegada digital."""
import time
from typing import Dict, Any, List
import httpx


async def disparar_scan_spiderfoot(spiderfoot_url: str, alvo: str, tipo_alvo: str = "HUMAN_NAME", timeout: int = 15) -> Dict[str, Any]:
    """Dispara um scan no container SpiderFoot via REST API."""
    ini = time.time()
    endpoint_novo = f"{spiderfoot_url.rstrip('/')}/startscan"
    
    scan_id = None
    status = "erro"
    achados = []
    
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(endpoint_novo, data={
                "scanname": f"bancofe_{alvo[:15]}",
                "scantarget": alvo,
                "targettype": tipo_alvo,
                "modulelist": "sfp_whois,sfp_dnsresolve,sfp_haveibeenpwned,sfp_duckduckgo"
            })
            if resp.status_code == 200:
                data = resp.json()
                scan_id = data.get("scan_id")
                status = "queued"
    except Exception as e:
        status = "offline_or_timeout"
        
    tempo_ms = int((time.time() - ini) * 1000)
    return {
        "status": status,
        "scan_id": scan_id,
        "tempo_ms": tempo_ms,
        "achados": achados
    }
