"""Testes de deduplicação de URLs, cálculo de confiança e geração de nós e arestas React Flow."""
import pytest
from services.worker.tasks.normalizer import (
    normalizar_url,
    deduplicar_perfis,
    enriquecer_confianca_com_holehe,
    detectar_vinculos_familiares,
    construir_grafo_react_flow
)


def test_normalizar_url():
    assert normalizar_url("https://www.instagram.com/usuario/") == "instagram.com/usuario"
    assert normalizar_url("http://github.com/dev") == "github.com/dev"
    assert normalizar_url("https://LINKEDIN.COM/in/executivo/") == "linkedin.com/in/executivo"


def test_deduplicar_perfis():
    perfis_brutos = [
        {"plataforma": "Instagram", "url": "https://instagram.com/teste", "origem": ["maigret"]},
        {"plataforma": "Instagram", "url": "https://www.instagram.com/teste/", "origem": ["sherlock"]},
        {"plataforma": "GitHub", "url": "https://github.com/teste", "origem": ["maigret"]}
    ]
    dedup = deduplicar_perfis(perfis_brutos)
    assert len(dedup) == 2
    insta = [p for p in dedup if p["plataforma"] == "Instagram"][0]
    assert "maigret" in insta["origem"]
    assert "sherlock" in insta["origem"]


def test_enriquecer_confianca_com_holehe():
    perfis = [
        {"plataforma": "Spotify", "url": "https://open.spotify.com/user/123", "confianca": "medio", "origem": ["maigret"]},
        {"plataforma": "Twitter", "url": "https://twitter.com/teste", "confianca": "medio", "origem": ["sherlock"]}
    ]
    servicos_email = [
        {"servico": "Spotify", "email_verificado": True}
    ]
    enriquecidos = enriquecer_confianca_com_holehe(perfis, servicos_email)
    spotify = [p for p in enriquecidos if p["plataforma"] == "Spotify"][0]
    twitter = [p for p in enriquecidos if p["plataforma"] == "Twitter"][0]
    
    assert spotify["confianca"] == "alta"
    assert "holehe_match" in spotify["origem"]
    assert twitter["confianca"] == "medio"


def test_detectar_vinculos_familiares():
    qsa = [
        {"nome_socio": "PATRICIA FERRARI PAULINO GONÇALVES"},
        {"nome_socio": "JOAO DA SILVA"}
    ]
    parentes, alertas = detectar_vinculos_familiares(qsa, "RODRIGO RIBEIRO GONÇALVES")
    assert len(parentes) == 1
    assert "GONÇALVES" in parentes[0]["nome"].upper()
    assert len(alertas) == 1
    assert alertas[0]["tipo"] == "vinculo_familiar"


def test_construir_grafo_react_flow():
    dados_alvo = {"nome": "RODRIGO GONÇALVES", "documento": "305.871.628-13"}
    empresas = [{"razao_social": "EMPRESA X LTDA", "cnpj": "11.222.333/0001-44", "qsa": [{"nome_socio": "SOCIO Y"}]}]
    processos = [{"numero_processo": "0001234-55.2024.5.02.0000", "tribunal": "TRT2", "polo": "Passivo"}]
    perfis = [{"plataforma": "LinkedIn", "username": "rodrigo", "confianca": "alta"}]
    servicos = [{"servico": "Spotify", "categoria": "musica"}]
    
    grafo = construir_grafo_react_flow(dados_alvo, empresas, processos, perfis, servicos)
    assert "nodes" in grafo and "edges" in grafo
    assert len(grafo["nodes"]) >= 5
    assert len(grafo["edges"]) >= 4
    
    # Valida nó alvo
    alvo_node = [n for n in grafo["nodes"] if n["id"] == "node-alvo"][0]
    assert alvo_node["position"]["x"] == 0.0
    assert alvo_node["position"]["y"] == 0.0
