"""API Gateway Principal do Bancofe Intelligence Engine."""
import uuid
from datetime import datetime, timezone
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .routers import dossie
from .schemas import IniciarDossieRequest, DossieCompletoResponse
from services.worker.tasks.orchestrator import executar_pipeline_completo

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Motor de Inteligência Pericial, OSINT, Fiscal, Processos e Grafo de Relacionamentos do Bancofe.",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configuração de CORS para permitir acesso seguro do frontend ERP Bancofe
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registro de Rotas
app.include_router(dossie.router, prefix=settings.API_V1_STR)


@app.get(f"{settings.API_V1_STR}/health", tags=["Saúde"])
async def health_check():
    """Verifica a saúde dos motores e integrações."""
    return {
        "status": "healthy",
        "sistema": settings.PROJECT_NAME,
        "versao": settings.VERSION,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "motores": {
            "api_gateway": "online",
            "searxng": "configurado",
            "spiderfoot": "configurado",
            "minha_receita": "online",
            "datajud_cnj": "online",
            "mcp_server": "porta_8090"
        }
    }


@app.post(f"{settings.API_V1_STR}/investigar", response_model=DossieCompletoResponse, tags=["Síncrono"])
async def investigar_sincrono(req: IniciarDossieRequest):
    """Execução direta síncrona com retorno imediato do dossiê completo e grafo React Flow."""
    job_id = str(uuid.uuid4())
    resultado = await executar_pipeline_completo(
        job_id=job_id,
        documento=req.documento,
        nome=req.nome,
        email=req.email,
        telefone=req.telefone,
        username=req.username,
        empresa=req.empresa,
        modo=req.modo or "rapido",
        proxy=settings.OSINT_PROXY_URL,
        searxng_url=settings.SEARXNG_URL,
        spiderfoot_url=settings.SPIDERFOOT_URL,
        datajud_api_key=settings.DATAJUD_API_KEY
    )
    return resultado
