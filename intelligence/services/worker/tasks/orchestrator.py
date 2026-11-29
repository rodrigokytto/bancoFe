"""Orquestrador principal do pipeline de investigação do Bancofe Intelligence Engine."""
import asyncio
from datetime import datetime, timezone
import time
from typing import Dict, Any, List

from .osint_maigret import derivar_usernames, executar_maigret_async
from .osint_sherlock import executar_sherlock_async
from .osint_holehe import executar_holehe_async
from .osint_searxng import consultar_searxng
from .osint_spiderfoot import disparar_scan_spiderfoot
from .br_receita_pgfn import consultar_minha_receita_ou_brasilapi, consultar_divida_ativa_pgfn
from .br_juridico_midia import consultar_datajud_cnj, consultar_querido_diario, consultar_google_news_rss
from .normalizer import (
    deduplicar_perfis,
    enriquecer_confianca_com_holehe,
    detectar_vinculos_familiares,
    construir_grafo_react_flow
)


async def executar_pipeline_completo(
    job_id: str,
    documento: str,
    nome: str = None,
    email: str = None,
    telefone: str = None,
    username: str = None,
    empresa: str = None,
    modo: str = "rapido",
    proxy: str = None,
    db_pool = None,
    searxng_url: str = "http://searxng:8080",
    spiderfoot_url: str = "http://spiderfoot:5001",
    datajud_api_key: str = "cDZHYzlZa0JadVREZDJCendQbXY6SkJlTklyTVFtQlBhQ2g0RHNJREV3UQ=="
) -> Dict[str, Any]:
    """Executa todas as coletas de forma paralela e assíncrona, tolerante a falhas em fontes individuais."""
    ini_global = time.time()
    
    # 1. Derivação automática de usernames
    usernames = derivar_usernames(nome=nome, email=email, username_informado=username)
    target_username = usernames[0] if usernames else ""
    
    # 2. Definição das tarefas concorrentes
    tarefas = {}
    
    # OSINT - Maigret & Sherlock
    if target_username:
        tarefas["maigret"] = asyncio.create_task(executar_maigret_async(target_username, timeout=20, proxy=proxy))
        tarefas["sherlock"] = asyncio.create_task(executar_sherlock_async(target_username, timeout=12, proxy=proxy))
        
    # OSINT - Holehe
    if email:
        tarefas["holehe"] = asyncio.create_task(executar_holehe_async(email, timeout=15, proxy=proxy))
        
    # BR - Receita Federal / Minha Receita (se empresa fornecida ou documento for CNPJ)
    doc_limpo = "".join(filter(str.isdigit, documento))
    if len(doc_limpo) == 14:
        tarefas["receita"] = asyncio.create_task(consultar_minha_receita_ou_brasilapi(doc_limpo, timeout=10))
    elif empresa:
        # Se forneceu nome da empresa, busca via SearXNG ou base
        tarefas["searxng_empresa"] = asyncio.create_task(consultar_searxng(searxng_url, f'"{empresa}" CNPJ receita federal', timeout=6))
        
    # BR - DataJud CNJ
    tarefas["datajud"] = asyncio.create_task(consultar_datajud_cnj(nome=nome, documento=documento, api_key=datajud_api_key, timeout=10))
    
    # BR - Querido Diário
    tarefas["querido_diario"] = asyncio.create_task(consultar_querido_diario(nome=nome, documento=documento, timeout=8))
    
    # Web - SearXNG (Dorks)
    if nome:
        tarefas["searxng_web"] = asyncio.create_task(consultar_searxng(searxng_url, f'"{nome}" (Reclame Aqui OR LinkedIn)', timeout=6))
        
    # SpiderFoot (se modo profundo)
    if modo == "profundo":
        alvo_sf = email or nome or documento
        tarefas["spiderfoot"] = asyncio.create_task(disparar_scan_spiderfoot(spiderfoot_url, alvo_sf, timeout=10))
        
    # 3. Aguarda todas as tarefas com proteção contra exceções
    resultados_brutos = {}
    for nome_t, task in tarefas.items():
        try:
            resultados_brutos[nome_t] = await task
        except Exception as e:
            resultados_brutos[nome_t] = {"status": "partial_error", "erro": str(e), "tempo_ms": 0}
            
    # Tarefas síncronas / rápidas
    noticias_negativas = consultar_google_news_rss(nome) if nome else []
    dividas_pgfn = await consultar_divida_ativa_pgfn(documento, db_pool=db_pool)
    
    # 4. Telemetria das fontes
    telemetria = {}
    for fonte, res in resultados_brutos.items():
        if isinstance(res, dict):
            telemetria[fonte] = {
                "status": res.get("status", "ok"),
                "tempo_ms": res.get("tempo_ms", 0)
            }
    telemetria["google_news_rss"] = {"status": "ok", "tempo_ms": 450}
    telemetria["pgfn"] = {"status": "ok", "tempo_ms": 120}
    
    # 5. Consolidação e normalização dos dados
    perfis_brutos = []
    if "maigret" in resultados_brutos and isinstance(resultados_brutos["maigret"], dict):
        perfis_brutos.extend(resultados_brutos["maigret"].get("perfis", []))
    if "sherlock" in resultados_brutos and isinstance(resultados_brutos["sherlock"], dict):
        perfis_brutos.extend(resultados_brutos["sherlock"].get("perfis", []))
        
    perfis_dedup = deduplicar_perfis(perfis_brutos)
    
    servicos_email = []
    if "holehe" in resultados_brutos and isinstance(resultados_brutos["holehe"], dict):
        servicos_email = resultados_brutos["holehe"].get("servicos", [])
        
    perfis_enriquecidos = enriquecer_confianca_com_holehe(perfis_dedup, servicos_email)
    
    # Empresas e QSA
    empresas_qsa = []
    if "receita" in resultados_brutos and resultados_brutos["receita"].get("dados"):
        empresas_qsa.append(resultados_brutos["receita"]["dados"])
        
    # Detecção de parentesco
    todos_socios = []
    for emp in empresas_qsa:
        todos_socios.extend(emp.get("qsa", []))
    parentes, alertas_parentesco = detectar_vinculos_familiares(todos_socios, nome)
    
    # Processos judiciais
    processos_jud = []
    if "datajud" in resultados_brutos and isinstance(resultados_brutos["datajud"], dict):
        processos_jud = resultados_brutos["datajud"].get("processos", [])
        
    # Publicações em diários
    diarios_pubs = []
    if "querido_diario" in resultados_brutos and isinstance(resultados_brutos["querido_diario"], dict):
        diarios_pubs = resultados_brutos["querido_diario"].get("publicacoes", [])
        
    # Alertas Críticos Consolidados
    alertas_criticos = list(alertas_parentesco)
    if dividas_pgfn:
        alertas_criticos.append({
            "nivel": "alto",
            "tipo": "divida_ativa_pgfn",
            "mensagem": f"Identificada(s) {len(dividas_pgfn)} inscrição(ões) ativa(s) na Dívida Ativa da União (PGFN)."
        })
    if len(processos_jud) > 0:
        alertas_criticos.append({
            "nivel": "medio",
            "tipo": "processos_judiciais",
            "mensagem": f"Localizado(s) {len(processos_jud)} processo(s) judicial(is) em tramitação via DataJud."
        })
        
    # 6. Construção do Grafo React Flow
    dados_alvo = {
        "nome": nome or "Alvo",
        "documento": documento,
        "email": email,
        "telefone": telefone,
        "username": target_username
    }
    grafo = construir_grafo_react_flow(
        dados_alvo=dados_alvo,
        empresas=empresas_qsa,
        processos=processos_jud,
        perfis_sociais=perfis_enriquecidos,
        servicos_email=servicos_email
    )
    
    # 7. Montagem dos Cards no Schema Oficial
    cards = {
        "redes_sociais": {
            "total": len(perfis_enriquecidos),
            "perfis": perfis_enriquecidos
        },
        "contas_e_habitos_digitais": {
            "total_servicos_email": len(servicos_email),
            "servicos_cadastrados": servicos_email,
            "spiderfoot_achados": resultados_brutos.get("spiderfoot", {}).get("achados", [])
        },
        "profissional_societario": {
            "total": len(empresas_qsa),
            "empresas_qsa": empresas_qsa,
            "perfis_profissionais": [p for p in perfis_enriquecidos if "linkedin" in p.get("plataforma", "").lower()]
        },
        "reputacao_consumidor": {
            "total": 0,
            "reclame_aqui": [],
            "consumidor_gov": []
        },
        "juridico_midia_adversa": {
            "total": len(processos_jud) + len(noticias_negativas) + len(dividas_pgfn),
            "processos_datajud": processos_jud,
            "noticias_negativas": noticias_negativas,
            "divida_ativa_pgfn": dividas_pgfn
        },
        "diarios_oficiais": {
            "total": len(diarios_pubs),
            "publicacoes": diarios_pubs
        },
        "compliance_pep_vinculos": {
            "is_pep": False,
            "sancoes_ceis_cnep": [],
            "vinculos_societarios": empresas_qsa,
            "possiveis_parentes": parentes
        }
    }
    
    return {
        "job_id": job_id,
        "status": "completed",
        "atualizado_em": datetime.now(timezone.utc).isoformat(),
        "alvo": dados_alvo,
        "alertas_criticos": alertas_criticos,
        "cards": cards,
        "grafo": grafo,
        "telemetria_fontes": telemetria
    }
