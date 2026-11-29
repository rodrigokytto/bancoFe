"""Testes de resiliência do pipeline e validação do schema Pydantic."""
import pytest
from services.api.app.schemas import DossieCompletoResponse, IniciarDossieRequest
from services.worker.tasks.orchestrator import executar_pipeline_completo


@pytest.mark.asyncio
async def test_execucao_pipeline_resiliente():
    """Valida que o pipeline executa com sucesso e gera schema válido mesmo sem fontes externas ativas."""
    resultado = await executar_pipeline_completo(
        job_id="test-job-uuid-1234",
        documento="305.871.628-13",
        nome="RODRIGO RIBEIRO GONÇALVES",
        email="rodrigo@exemplo.com.br",
        username="rodrigoribgoncalves",
        modo="rapido"
    )
    
    # 1. Validação estrita do schema Pydantic
    dossie_validado = DossieCompletoResponse(**resultado)
    assert dossie_validado.job_id == "test-job-uuid-1234"
    assert dossie_validado.status == "completed"
    assert "redes_sociais" in dossie_validado.cards.model_dump()
    assert "contas_e_habitos_digitais" in dossie_validado.cards.model_dump()
    assert "juridico_midia_adversa" in dossie_validado.cards.model_dump()
    assert len(dossie_validado.grafo.nodes) >= 1


@pytest.mark.asyncio
async def test_resiliencia_com_timeout_parcial():
    """Simula falhas ou timeouts externos e garante que o resultado global não quebre."""
    # Chamada com parâmetros com timeout forçado em host inexistente
    resultado = await executar_pipeline_completo(
        job_id="test-resilience-5678",
        documento="000.000.000-00",
        nome="ALVO SIMULADO FALHA",
        searxng_url="http://host-invalido-para-timeout:9999",
        spiderfoot_url="http://host-invalido-para-timeout:9999"
    )
    
    assert resultado["status"] == "completed"
    assert "telemetria_fontes" in resultado
    # Verifica que telemetria registrou a fonte com erro sem derrubar o payload
    assert isinstance(resultado["cards"], dict)
    assert isinstance(resultado["grafo"]["nodes"], list)
