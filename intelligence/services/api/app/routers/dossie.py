"""Rotas de investigação e consulta de dossiês."""
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, BackgroundTasks
from ..schemas import IniciarDossieRequest, IniciarDossieResponse, DossieCompletoResponse
from ..database import get_db_pool, get_memory_store
from services.worker.tasks.orchestrator import executar_pipeline_completo

router = APIRouter(prefix="/dossie", tags=["Dossiê"])


async def processar_job_background(job_id: str, payload: dict):
    """Executa a investigação em background e atualiza o repositório de jobs."""
    jobs, _ = get_memory_store()
    try:
        resultado = await executar_pipeline_completo(
            job_id=job_id,
            documento=payload.get("documento"),
            nome=payload.get("nome"),
            email=payload.get("email"),
            telefone=payload.get("telefone"),
            username=payload.get("username"),
            empresa=payload.get("empresa"),
            modo=payload.get("modo", "rapido")
        )
        jobs[job_id] = resultado
    except Exception as e:
        jobs[job_id] = {
            "job_id": job_id,
            "status": "partial_error",
            "atualizado_em": datetime.now(timezone.utc).isoformat(),
            "erro": str(e),
            "alertas_criticos": [],
            "cards": {},
            "grafo": {"nodes": [], "edges": []},
            "telemetria_fontes": {}
        }


@router.post("/iniciar", response_model=IniciarDossieResponse)
async def iniciar_dossie(req: IniciarDossieRequest, background_tasks: BackgroundTasks):
    """Inicia uma varredura de inteligência assíncrona gerando um job_id."""
    job_id = str(uuid.uuid4())
    jobs, cache = get_memory_store()
    
    # 1. Verifica cache se não for force_refresh
    chave_cache = f"dossie_{req.documento}"
    if not req.force_refresh and chave_cache in cache:
        cache_hit = cache[chave_cache]
        jobs[job_id] = cache_hit
        return IniciarDossieResponse(job_id=job_id, status="completed", mensagem="Dossiê recuperado do cache inteligente")
        
    # 2. Registra status pending
    payload_dict = req.model_dump()
    jobs[job_id] = {
        "job_id": job_id,
        "status": "pending",
        "atualizado_em": datetime.now(timezone.utc).isoformat(),
        "alvo": payload_dict
    }
    
    # 3. Dispara processamento em background
    background_tasks.add_task(processar_job_background, job_id, payload_dict)
    
    return IniciarDossieResponse(
        job_id=job_id,
        status="queued",
        mensagem="Investigação pericial enfileirada com sucesso"
    )


@router.get("/{job_id}", response_model=DossieCompletoResponse)
async def obter_dossie(job_id: str):
    """Retorna o status e payload completo do dossiê."""
    jobs, cache = get_memory_store()
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job de investigação não encontrado")
        
    dado = jobs[job_id]
    if dado.get("status") == "pending":
        return DossieCompletoResponse(
            job_id=job_id,
            status="pending",
            atualizado_em=dado.get("atualizado_em", datetime.now(timezone.utc).isoformat()),
            alvo=dado.get("alvo", {})
        )
        
    return dado
