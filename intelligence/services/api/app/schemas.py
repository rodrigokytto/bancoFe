"""Schemas Pydantic estritos para entrada e saída do Bancofe Intelligence Engine."""
from typing import List, Optional, Dict, Any, Union
from pydantic import BaseModel, Field


# ─────────────────────────────────────────────────────────────
# Requisições
# ─────────────────────────────────────────────────────────────

class IniciarDossieRequest(BaseModel):
    documento: str = Field(..., description="CPF ou CNPJ do investigado")
    nome: Optional[str] = Field(None, description="Nome completo")
    email: Optional[str] = Field(None, description="Endereço de e-mail")
    telefone: Optional[str] = Field(None, description="Telefone com DDD")
    username: Optional[str] = Field(None, description="Username/handle em redes sociais")
    empresa: Optional[str] = Field(None, description="Nome da empresa ou razão social vinculada")
    force_refresh: bool = Field(False, description="Ignorar cache e forçar nova varredura completa")
    modo: Optional[str] = Field("rapido", description="Modo: 'rapido' ou 'profundo'")


class IniciarDossieResponse(BaseModel):
    job_id: str
    status: str = "queued"
    mensagem: str = "Investigação enfileirada com sucesso"


# ─────────────────────────────────────────────────────────────
# Sub-estruturas do Dossiê (Cards padronizados)
# ─────────────────────────────────────────────────────────────

class AlertaCritico(BaseModel):
    nivel: str = Field("medio", description="baixo, medio, alto, critico")
    tipo: str = Field(..., description="ex: vinculo_familiar, divida_ativa, pep, processo_trabalhista")
    mensagem: str


class PerfilSocial(BaseModel):
    plataforma: str
    username: str
    url: str
    bio: Optional[str] = None
    origem: List[str] = Field(default_factory=list)
    confianca: str = "medio"  # alto, medio, baixo


class CardRedesSociais(BaseModel):
    total: int = 0
    perfis: List[PerfilSocial] = Field(default_factory=list)


class ServicoEmail(BaseModel):
    servico: str
    categoria: str = "geral"
    email_verificado: bool = True
    origem: str = "holehe"


class CardContasEHabitos(BaseModel):
    total_servicos_email: int = 0
    servicos_cadastrados: List[ServicoEmail] = Field(default_factory=list)
    spiderfoot_achados: List[Dict[str, Any]] = Field(default_factory=list)


class CardProfissionalSocietario(BaseModel):
    total: int = 0
    empresas_qsa: List[Dict[str, Any]] = Field(default_factory=list)
    perfis_profissionais: List[Dict[str, Any]] = Field(default_factory=list)


class CardReputacaoConsumidor(BaseModel):
    total: int = 0
    reclame_aqui: List[Dict[str, Any]] = Field(default_factory=list)
    consumidor_gov: List[Dict[str, Any]] = Field(default_factory=list)


class CardJuridicoMidiaAdversa(BaseModel):
    total: int = 0
    processos_datajud: List[Dict[str, Any]] = Field(default_factory=list)
    noticias_negativas: List[Dict[str, Any]] = Field(default_factory=list)
    divida_ativa_pgfn: List[Dict[str, Any]] = Field(default_factory=list)


class CardDiariosOficiais(BaseModel):
    total: int = 0
    publicacoes: List[Dict[str, Any]] = Field(default_factory=list)


class CardCompliancePepVinculos(BaseModel):
    is_pep: bool = False
    sancoes_ceis_cnep: List[Dict[str, Any]] = Field(default_factory=list)
    vinculos_societarios: List[Dict[str, Any]] = Field(default_factory=list)
    possiveis_parentes: List[Dict[str, Any]] = Field(default_factory=list)


class CardsContainer(BaseModel):
    redes_sociais: CardRedesSociais = Field(default_factory=CardRedesSociais)
    contas_e_habitos_digitais: CardContasEHabitos = Field(default_factory=CardContasEHabitos)
    profissional_societario: CardProfissionalSocietario = Field(default_factory=CardProfissionalSocietario)
    reputacao_consumidor: CardReputacaoConsumidor = Field(default_factory=CardReputacaoConsumidor)
    juridico_midia_adversa: CardJuridicoMidiaAdversa = Field(default_factory=CardJuridicoMidiaAdversa)
    diarios_oficiais: CardDiariosOficiais = Field(default_factory=CardDiariosOficiais)
    compliance_pep_vinculos: CardCompliancePepVinculos = Field(default_factory=CardCompliancePepVinculos)


# Grafo React Flow
class ReactFlowNodeData(BaseModel):
    label: str
    sublabel: Optional[str] = None
    tipo: str
    detalhes: Dict[str, Any] = Field(default_factory=dict)


class ReactFlowNode(BaseModel):
    id: str
    type: str = "default"
    position: Dict[str, float]
    data: ReactFlowNodeData


class ReactFlowEdge(BaseModel):
    id: str
    source: str
    target: str
    label: Optional[str] = None
    animated: bool = False
    style: Optional[Dict[str, Any]] = None


class GrafoReactFlow(BaseModel):
    nodes: List[ReactFlowNode] = Field(default_factory=list)
    edges: List[ReactFlowEdge] = Field(default_factory=list)


# Resposta Completa do Dossiê
class DossieCompletoResponse(BaseModel):
    job_id: str
    status: str  # pending, processing, completed, partial_error
    atualizado_em: str
    alvo: Dict[str, Any] = Field(default_factory=dict)
    alertas_criticos: List[AlertaCritico] = Field(default_factory=list)
    cards: CardsContainer = Field(default_factory=CardsContainer)
    grafo: GrafoReactFlow = Field(default_factory=GrafoReactFlow)
    telemetria_fontes: Dict[str, Dict[str, Any]] = Field(default_factory=dict)
