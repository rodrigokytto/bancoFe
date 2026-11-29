"""Configuração do Celery App para processamento em background."""
import os
import asyncio
from celery import Celery

broker_url = os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/0")
result_backend = os.getenv("CELERY_RESULT_BACKEND", "redis://localhost:6379/1")

celery_app = Celery("bancofe_intelligence", broker=broker_url, backend=result_backend)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="America/Sao_Paulo",
    enable_utc=True,
    task_soft_time_limit=45,
    task_time_limit=60,
    worker_prefetch_multiplier=1,
)


@celery_app.task(name="investigar_alvo_task", bind=True)
def investigar_alvo_task(self, job_id: str, payload: dict):
    """Task Celery para rodar o pipeline completo assíncrono."""
    from .orchestrator import executar_pipeline_completo
    
    # Executa o loop assíncrono dentro da task síncrona do Celery
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        resultado = loop.run_until_complete(
            executar_pipeline_completo(
                job_id=job_id,
                documento=payload.get("documento"),
                nome=payload.get("nome"),
                email=payload.get("email"),
                telefone=payload.get("telefone"),
                username=payload.get("username"),
                empresa=payload.get("empresa"),
                modo=payload.get("modo", "rapido")
            )
        )
        return resultado
    finally:
        loop.close()
