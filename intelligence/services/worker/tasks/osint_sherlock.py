"""Integração com Sherlock para validação cruzada rápida de usernames."""
import asyncio
import json
import time
from typing import Dict, Any, List


async def executar_sherlock_async(username: str, timeout: int = 15, proxy: str = None) -> Dict[str, Any]:
    """Executa o Sherlock com timeout e retorno estruturado em JSON."""
    ini = time.time()
    perfis = []
    
    cmd = ["sherlock", username, "--timeout", "10", "--print-found"]
    if proxy:
        cmd.extend(["--proxy", proxy])
        
    try:
        proc = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        try:
            stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=timeout)
            out_str = stdout.decode("utf-8", errors="ignore")
            for line in out_str.splitlines():
                if "[+]" in line and ":" in line:
                    partes = line.replace("[+]", "").strip().split(":", 1)
                    if len(partes) == 2:
                        rede = partes[0].strip()
                        url = partes[1].strip()
                        perfis.append({
                            "plataforma": rede,
                            "username": username,
                            "url": url,
                            "origem": ["sherlock"],
                            "confianca": "medio"
                        })
        except asyncio.TimeoutError:
            try:
                proc.kill()
            except Exception:
                pass
    except Exception:
        pass
        
    tempo_ms = int((time.time() - ini) * 1000)
    return {
        "status": "ok",
        "tempo_ms": tempo_ms,
        "username": username,
        "perfis": perfis
    }
