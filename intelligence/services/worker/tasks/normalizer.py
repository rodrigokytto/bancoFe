"""Normalizador, deduplicador de URLs, detector de vínculos e construtor de grafo React Flow."""
import math
import re
from typing import List, Dict, Any, Tuple
from urllib.parse import urlparse


def normalizar_url(url: str) -> str:
    """Normaliza URLs removendo protocolo, www e barras finais para deduplicação segura."""
    if not url:
        return ""
    u = url.strip().lower()
    u = re.sub(r"^https?://", "", u)
    u = re.sub(r"^www\.", "", u)
    u = u.rstrip("/")
    return u


def deduplicar_perfis(perfis: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Deduplica perfis de redes sociais vindos de Maigret, Sherlock e SearXNG."""
    vistos = {}
    dedup = []
    
    for p in perfis:
        raw_url = p.get("url", "")
        norm = normalizar_url(raw_url)
        if not norm:
            continue
            
        if norm in vistos:
            # Mescla origens
            existente = vistos[norm]
            origens_existentes = set(existente.get("origem", []))
            novas_origens = set(p.get("origem", []))
            existente["origem"] = list(origens_existentes.union(novas_origens))
            if p.get("bio") and not existente.get("bio"):
                existente["bio"] = p.get("bio")
            if p.get("confianca") == "alto" or existente.get("confianca") == "alto":
                existente["confianca"] = "alto"
        else:
            item = dict(p)
            if not isinstance(item.get("origem"), list):
                item["origem"] = [item["origem"]] if item.get("origem") else []
            vistos[norm] = item
            dedup.append(item)
            
    return dedup


def enriquecer_confianca_com_holehe(perfis: List[Dict[str, Any]], servicos_holehe: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Eleva a confiança para 'alta' se o serviço do perfil também tiver conta confirmada no Holehe."""
    servicos_confirmados = {
        s.get("servico", "").lower() for s in servicos_holehe if s.get("email_verificado")
    }
    
    for p in perfis:
        plat = p.get("plataforma", "").lower()
        # Se a plataforma bate com serviço confirmado pelo e-mail
        if any(sc in plat or plat in sc for sc in servicos_confirmados):
            p["confianca"] = "alta"
            if "holehe_match" not in p.get("origem", []):
                p["origem"].append("holehe_match")
                
    return perfis


def detectar_vinculos_familiares(qsa_list: List[Dict[str, Any]], nome_alvo: str) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """Detecta sócios com sobrenomes raros em comum ou possíveis vínculos familiares."""
    SOBRENOMES_COMUNS = {"silva", "santos", "oliveira", "souza", "pereira", "costa", "rodrigues", "almeida", "nascimento", "lima", "araujo", "fernandes", "carvalho", "gomes", "martins", "rocha", "ribeiro", "alves", "monteiro", "mendes", "barros", "freitas", "barbosa", "pinto", "moura", "cavalcanti", "dias", "castro", "campos", "cardoso"}
    
    if not nome_alvo:
        return [], []
        
    partes_alvo = [p.lower() for p in nome_alvo.split() if len(p) > 2]
    sobrenomes_alvo = [p for p in partes_alvo[1:] if p not in SOBRENOMES_COMUNS]
    
    alertas = []
    parentes = []
    
    for socio in qsa_list:
        nome_s = socio.get("nome_socio") or socio.get("nome") or ""
        if not nome_s or nome_s.strip().upper() == nome_alvo.strip().upper():
            continue
            
        partes_socio = [p.lower() for p in nome_s.split() if len(p) > 2]
        sobrenomes_em_comum = set(sobrenomes_alvo).intersection(set(partes_socio[1:]))
        
        if sobrenomes_em_comum:
            motivo = f"Compartilha o sobrenome incomum '{', '.join(sobrenomes_em_comum).title()}' com o titular."
            item = {
                "nome": nome_s,
                "vinculo": "Possível Vínculo Familiar / Parentesco",
                "detalhes": motivo,
                "sobrenomes": list(sobrenomes_em_comum)
            }
            parentes.append(item)
            alertas.append({
                "nivel": "baixo",
                "tipo": "vinculo_familiar",
                "mensagem": f"1 par(es) de pessoas do dossiê com sobrenome pouco comum em comum: {nome_s}."
            })
            
    return parentes, alertas


def construir_grafo_react_flow(
    dados_alvo: Dict[str, Any],
    empresas: List[Dict[str, Any]],
    processos: List[Dict[str, Any]],
    perfis_sociais: List[Dict[str, Any]],
    servicos_email: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """Gera nós e arestas no layout radial 2D estritamente compatível com React Flow (@xyflow/react)."""
    nodes = []
    edges = []
    
    # 1. Nó Central (Investigado)
    target_id = "node-alvo"
    nome_alvo = dados_alvo.get("nome") or "Alvo da Investigação"
    doc_alvo = dados_alvo.get("documento") or dados_alvo.get("cpf") or "Documento"
    
    nodes.append({
        "id": target_id,
        "type": "default",
        "position": {"x": 0.0, "y": 0.0},
        "data": {
            "label": f"👤 {nome_alvo}",
            "sublabel": doc_alvo,
            "tipo": "alvo",
            "detalhes": dados_alvo
        }
    })
    
    # Grupos radiais para o anel 1
    itens_nivel1 = []
    for emp in empresas:
        itens_nivel1.append(("empresa", emp))
    for proc in processos:
        itens_nivel1.append(("processo", proc))
    for perf in perfis_sociais[:8]:
        itens_nivel1.append(("perfil", perf))
    for serv in servicos_email[:6]:
        itens_nivel1.append(("servico", serv))
        
    total_l1 = len(itens_nivel1)
    raio_l1 = 320.0
    
    idx_empresa = 0
    idx_processo = 0
    idx_perfil = 0
    idx_servico = 0
    
    for i, (categoria, item) in enumerate(itens_nivel1):
        ang = (2 * math.pi * i) / max(total_l1, 1)
        x = round(raio_l1 * math.cos(ang), 1)
        y = round(raio_l1 * math.sin(ang), 1)
        
        if categoria == "empresa":
            idx_empresa += 1
            node_id = f"node-emp-{idx_empresa}"
            razao = item.get("razao_social") or item.get("nome_fantasia") or item.get("razaoSocial") or "Empresa"
            cnpj = item.get("cnpj", "")
            sit = item.get("situacao_cadastral") or item.get("situacao") or "ATIVA"
            
            nodes.append({
                "id": node_id,
                "type": "default",
                "position": {"x": x, "y": y},
                "data": {
                    "label": f"🏢 {razao[:28]}",
                    "sublabel": f"CNPJ: {cnpj} • {sit}",
                    "tipo": "empresa",
                    "detalhes": item
                }
            })
            edges.append({
                "id": f"edge-alvo-{node_id}",
                "source": target_id,
                "target": node_id,
                "label": "Sócio / Administrador",
                "animated": True,
                "style": {"stroke": "#10b981", "strokeWidth": 2}
            })
            
            # Sócios da Empresa (Anel 2 - Filhos)
            socios = item.get("qsa") or item.get("socios") or []
            for j, s in enumerate(socios[:3]):
                nome_s = s.get("nome_socio") or s.get("nome") or "Sócio"
                if nome_s.strip().upper() == nome_alvo.strip().upper():
                    continue
                socio_id = f"node-socio-{idx_empresa}-{j+1}"
                ang_s = ang + (j - 1) * 0.25
                xs = round((raio_l1 + 180.0) * math.cos(ang_s), 1)
                ys = round((raio_l1 + 180.0) * math.sin(ang_s), 1)
                
                nodes.append({
                    "id": socio_id,
                    "type": "default",
                    "position": {"x": xs, "y": ys},
                    "data": {
                        "label": f"🤝 {nome_s[:24]}",
                        "sublabel": s.get("qualificacao_socio") or s.get("qualificacao") or "Sócio",
                        "tipo": "socio",
                        "detalhes": s
                    }
                })
                edges.append({
                    "id": f"edge-{node_id}-{socio_id}",
                    "source": node_id,
                    "target": socio_id,
                    "label": "Co-sócio QSA",
                    "style": {"stroke": "#06b6d4"}
                })
                
        elif categoria == "processo":
            idx_processo += 1
            node_id = f"node-proc-{idx_processo}"
            npu = item.get("numero_processo") or item.get("numeroProcesso") or "Processo"
            trib = item.get("tribunal") or item.get("orgao") or "Justiça"
            polo = item.get("polo") or "Passivo"
            
            nodes.append({
                "id": node_id,
                "type": "default",
                "position": {"x": x, "y": y},
                "data": {
                    "label": f"⚖️ {npu[:24]}",
                    "sublabel": f"{trib} • Polo {polo}",
                    "tipo": "processo",
                    "detalhes": item
                }
            })
            edges.append({
                "id": f"edge-alvo-{node_id}",
                "source": target_id,
                "target": node_id,
                "label": f"Polo {polo}",
                "style": {"stroke": "#ef4444", "strokeWidth": 2}
            })
            
        elif categoria == "perfil":
            idx_perfil += 1
            node_id = f"node-perfil-{idx_perfil}"
            plat = item.get("plataforma", "Rede")
            user = item.get("username", "")
            conf = item.get("confianca", "medio")
            
            nodes.append({
                "id": node_id,
                "type": "default",
                "position": {"x": x, "y": y},
                "data": {
                    "label": f"🌐 {plat}",
                    "sublabel": f"@{user} (Confiança: {conf.upper()})",
                    "tipo": "perfil_social",
                    "detalhes": item
                }
            })
            edges.append({
                "id": f"edge-alvo-{node_id}",
                "source": target_id,
                "target": node_id,
                "label": f"Perfil OSINT ({conf})",
                "style": {"stroke": "#8b5cf6"}
            })
            
        elif categoria == "servico":
            idx_servico += 1
            node_id = f"node-serv-{idx_servico}"
            serv_nome = item.get("servico", "Serviço")
            cat = item.get("categoria", "digital")
            
            nodes.append({
                "id": node_id,
                "type": "default",
                "position": {"x": x, "y": y},
                "data": {
                    "label": f"📱 {serv_nome}",
                    "sublabel": f"Conta Ativa ({cat})",
                    "tipo": "habito_digital",
                    "detalhes": item
                }
            })
            edges.append({
                "id": f"edge-alvo-{node_id}",
                "source": target_id,
                "target": node_id,
                "label": "E-mail Registrado",
                "style": {"stroke": "#f59e0b", "strokeDasharray": "4 4"}
            })
            
    return {"nodes": nodes, "edges": edges}
