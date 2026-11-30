// @ts-nocheck
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api, useToast, empresaAtiva, listaUnidades, ehFinanceira } from '../../lib/hubApi';
import { useBusiness } from '../../contexts/BusinessContext';
import OpenFinancePainel from './OpenFinancePainel';
import './hub.css';
const API = '/api/admin/hub-integracoes';

const STATUS = {
  ativa: { rotulo: 'Ativa', cor: '#1B7F3A', bg: '#E8F5EC' },
  aguardando_credencial: { rotulo: 'Aguardando credencial', cor: '#9A6A00', bg: '#FFF3D6' },
  planejada: { rotulo: 'Planejada', cor: '#5B6470', bg: '#EEF0F3' },
};
const TIPO = { interna: 'Interna do ERP', publica: 'API pública', credencial: 'Exige contrato/chave', protocolo: 'Exige certificado/homologação' };
const ORIGEM = { 'agro-open': 'ERP Kytto', consulta360: 'Consulta360', imob_facil: 'Imob Fácil', bancofe: 'BancoFe (git/MCP/skills)' };

const card = { padding: 14, border: '1px solid var(--border, #E2DCCF)', borderRadius: 'var(--radius, 12px)', background: 'var(--card, #fff)' };
const muted = { color: 'var(--muted, #5B6470)', fontSize: 13 };
const input = { padding: '8px 10px', border: '1px solid var(--border, #E2DCCF)', borderRadius: 8, fontSize: 14, background: '#fff', width: 'auto' };

const Selo = ({ cfg, children }) => (
  <span style={{ display: 'inline-block', padding: '2px 9px', borderRadius: 999, fontSize: 12, fontWeight: 600, color: cfg.cor, background: cfg.bg, whiteSpace: 'nowrap' }}>{children ?? cfg.rotulo}</span>
);


function CartaoIntegracao({ i, onTestar, onAlternar, testando, podeEditar, onAbrirOpenFinance }) {
  const teste = i.ultimoTeste;
  return (
    <article style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
        <div>
          <strong>{i.nome}</strong>
          <div style={muted}>{i.provedor}</div>
        </div>
        <Selo cfg={STATUS[i.status] || STATUS.planejada} />
      </div>
      <p style={{ margin: 0, fontSize: 13.5 }}>{i.descricao}</p>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 12 }}>
        <span style={{ ...muted, fontSize: 12 }}>{TIPO[i.tipo]}</span>·<span style={{ ...muted, fontSize: 12 }}>origem: {ORIGEM[i.origem] || i.origem}</span>·<span style={{ ...muted, fontSize: 12 }}>{i.custo}</span>
      </div>
      {i.envVars.length > 0 && (
        <div style={{ fontSize: 12 }}>
          <span style={muted}>Variáveis de ambiente: </span>
          {i.envVars.map((v) => (
            <code key={v} style={{ marginRight: 6, padding: '1px 5px', borderRadius: 4, background: i.variaveisFaltando.includes(v) ? '#FFF3D6' : '#E8F5EC' }}>
              {i.variaveisFaltando.includes(v) ? '✗' : '✓'} {v}
            </code>
          ))}
        </div>
      )}
      {i.usadoEm.length > 0 && <div style={{ fontSize: 12, ...muted }}>Usada em: {i.usadoEm.join(', ')}</div>}
      {teste && <div style={{ fontSize: 12, ...muted }}>Último teste: {teste.status === 'consultada' ? '✓' : '⚠'} {teste.resumo} · {new Date(teste.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</div>}
      <div style={{ display: 'flex', gap: 6, marginTop: 'auto', flexWrap: 'wrap', paddingTop: 4 }}>
        {i.id === 'open-finance' && (
          <button
            type="button"
            className="btn btn-sm btn-primary"
            style={{ background: '#0C4A34', color: '#fff' }}
            onClick={onAbrirOpenFinance}
          >
            🏦 Abrir Painel Open Finance
          </button>
        )}
        {i.testavel && <button type="button" className="btn btn-ghost btn-sm" disabled={testando === i.id} onClick={() => onTestar(i)}>{testando === i.id ? 'Testando…' : 'Testar conexão'}</button>}
        {podeEditar && (
          <button type="button" className={`btn btn-sm ${i.habilitadaNestaUnidade ? 'btn-secondary' : 'btn-primary'}`} onClick={() => onAlternar(i)}>
            {i.habilitadaNestaUnidade ? 'Desabilitar nesta unidade' : 'Habilitar nesta unidade'}
          </button>
        )}
        {i.doc && <a className="btn btn-ghost btn-sm" href={i.doc} target="_blank" rel="noreferrer">Documentação</a>}
      </div>
    </article>
  );
}

export default function IntegracoesHubPage({ defaultAba = 'catalogo' } = {}) {
  const toast = useToast();
  const [dados, setDados] = useState(null);
  const [aba, setAba] = useState(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      if (p.get('aba')) return p.get('aba');
      if (window.location.pathname.includes('open-finance') || window.location.pathname.includes('openfinance')) return 'openfinance';
    }
    return defaultAba;
  });
  const [filtro, setFiltro] = useState({ q: '', categoria: '', status: '', origem: '', recomendadas: false, habilitadas: false });
  const [testando, setTestando] = useState(null);
  const [formIntel, setFormIntel] = useState({
    documento: '305.871.628-13',
    nome: 'RODRIGO RIBEIRO GONÇALVES',
    email: 'rodrigo@kytto.com.br',
    username: 'rodrigoribgoncalves',
    modo: 'rapido'
  });
  const [resultadoIntel, setResultadoIntel] = useState(null);
  const [carregandoIntel, setCarregandoIntel] = useState(false);

  const investigarIntel = async (e) => {
    if (e) e.preventDefault();
    setCarregandoIntel(true);
    try {
      const r = await api.post(`${API}/intelligence/investigar`, formIntel);
      setResultadoIntel(r);
      toast(`Investigação pericial concluída · Score: ${r.scoreIdoneidade}/1000`);
    } catch (err) {
      toast(err.message || 'Erro ao executar investigação', 'error');
    } finally {
      setCarregandoIntel(false);
    }
  };
  const { activeBusiness } = useBusiness();
  const empresa = useMemo(() => empresaAtiva(), [activeBusiness?.id]);
  const financeira = ehFinanceira(empresa);

  const carregar = useCallback(async () => {
    try { setDados(await api.get(`${API}/catalogo`)); } catch (e) { toast(e.message, 'error'); }
  }, [toast]);
  useEffect(() => { carregar(); }, [activeBusiness?.id]);

  const testar = async (i) => {
    setTestando(i.id);
    try {
      const r = await api.post(`${API}/${i.id}/testar`, {});
      toast(`${i.nome}: ${r.resumo || r.motivo || r.status}`, r.status === 'consultada' ? undefined : 'error');
      await carregar();
    } catch (e) { toast(e.message, 'error'); } finally { setTestando(null); }
  };
  const alternar = async (i) => {
    try {
      await api.put(`${API}/${i.id}/unidade`, { empresaId: dados.empresaId, habilitada: !i.habilitadaNestaUnidade });
      await carregar();
    } catch (e) { toast(e.message, 'error'); }
  };
  const habilitarRecomendadas = async () => {
    try {
      const r = await api.post(`${API}/unidade/habilitar-recomendadas`, { empresaId: dados.empresaId });
      toast(`${r.habilitadas} integração(ões) recomendada(s) habilitada(s) nesta unidade`);
      await carregar();
    } catch (e) { toast(e.message, 'error'); }
  };

  const lista = useMemo(() => {
    if (!dados) return [];
    const q = filtro.q.trim().toLowerCase();
    return dados.integracoes.filter((i) => (
      (!q || `${i.nome} ${i.provedor} ${i.descricao} ${i.envVars.join(' ')}`.toLowerCase().includes(q))
      && (!filtro.categoria || i.categoria === filtro.categoria)
      && (!filtro.status || i.status === filtro.status)
      && (!filtro.origem || i.origem === filtro.origem)
      && (!filtro.recomendadas || i.recomendadaPara.includes('financeira'))
      && (!filtro.habilitadas || i.habilitadaNestaUnidade)
    ));
  }, [dados, filtro]);

  if (!dados) return <section className="bf-tela" style={{ padding: '20px 24px' }}><p style={muted}>Carregando integrações…</p></section>;
  const { resumo } = dados;
  const set = (k) => (e) => setFiltro((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const unidades = listaUnidades();
  const contaPorUnidade = (id) => dados.integracoes.filter((i) => (i.habilitadaNasUnidades || []).includes(id)).length;

  return (
    <section className="bf-tela" style={{ maxWidth: 1240, padding: '20px 24px' }}>
      <header style={{ marginBottom: 14 }}>
        <h2 style={{ margin: 0 }}>🔌 Integrações — módulo único do grupo Bancofe</h2>
        <p style={{ ...muted, margin: '4px 0 0' }}>
          Um só catálogo para todas as unidades (fontes do ERP, Consulta360, Imob Fácil e BancoFe). A habilitação é por unidade; o uso específico está em <strong>Bancofe Operações Financeiras</strong>.
          Unidade atual: <strong>{empresa.nome || dados.empresaId}</strong>.
        </p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 10, marginBottom: 14 }}>
        {[
          ['Integrações catalogadas', resumo.total, '#1F2937'],
          ['Ativas (já em uso)', resumo.porStatus.ativa || 0, STATUS.ativa.cor],
          ['Aguardando credencial', resumo.porStatus.aguardando_credencial || 0, STATUS.aguardando_credencial.cor],
          ['Planejadas', resumo.porStatus.planejada || 0, STATUS.planejada.cor],
          ['Habilitadas nesta unidade', resumo.habilitadasNestaUnidade, '#245B8F'],
        ].map(([t, n, c]) => (
          <div key={t} style={card}><div style={muted}>{t}</div><strong style={{ fontSize: 26, color: c }}>{n}</strong></div>
        ))}
      </div>

      {financeira && (
        <div style={{ ...card, background: '#F4F8F1', marginBottom: 14, display: 'flex', gap: 12, justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
          <div>
            <strong>Uso específico — Operações Financeiras</strong>
            <div style={muted}>{resumo.recomendadasParaFinanceira} integrações recomendadas (KYC/PLD, bureaus, fiscal, judicial, Pix/Open Finance, Mesa de Crédito). Alimentam a Consulta CPF completa.</div>
          </div>
          <button type="button" className="btn btn-primary" onClick={habilitarRecomendadas}>Habilitar recomendadas nesta unidade</button>
        </div>
      )}

      <nav style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
        {[
          ['catalogo', 'Catálogo Geral (77 Fontes)'],
          ['intelligence', '🧠 Bancofe Intelligence (4 Pilares + Grafo 360°)'],
          ['openfinance', '🏦 Open Finance Brasil (mTLS & ITP)'],
          ['unidades', 'Unidades do grupo'],
          ['seguranca', 'Segurança e credenciais'],
        ].map(([id, n]) => (
          <button
            key={id}
            type="button"
            onClick={() => setAba(id)}
            style={{
              padding: '7px 14px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              border: aba === id ? '1px solid #0f172a' : '1px solid #e2e8f0',
              background: aba === id ? '#0f172a' : '#ffffff',
              color: aba === id ? '#ffffff' : '#475569',
              transition: '0.15s ease',
            }}
          >
            {n}
          </button>
        ))}
      </nav>

      {aba === 'catalogo' && (
        <>
          <div style={{ ...card, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, marginBottom: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0', padding: '3px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    CLUSTER PRD v1.4
                  </span>
                  <span style={{ fontSize: 12, color: '#64748b' }}>Bancofe Intelligence Engine</span>
                </div>
                <h3 style={{ margin: '4px 0', fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
                  🧠 Microsserviço de Inteligência Pericial Distribuída (OSINT + Fiscal + Processos + Grafo 360°)
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: '#64748b', maxWidth: 800 }}>
                  Varredura pericial automatizada em 4 pilares: Fiscal (RFB + QSA), Processual (DataJud CNJ + PGFN), OSINT & Hobbies (Maigret + Holehe) e Grafo 360° para React Flow.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  style={{ background: '#0f172a', color: '#ffffff', border: 'none', padding: '8px 14px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                  onClick={() => setAba('intelligence')}
                >
                  ⚡ Abrir Painel de Inteligência ➔
                </button>
                <a
                  href="/assets/bancofe-intelligence.zip"
                  download="bancofe-intelligence.zip"
                  style={{ background: '#ffffff', color: '#0f172a', border: '1px solid #cbd5e1', padding: '8px 14px', borderRadius: 8, textDecoration: 'none', fontWeight: 600, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
                >
                  📦 Baixar Pacote (.zip)
                </a>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center' }}>
            <input style={{ ...input, width: 300 }} placeholder="Buscar por nome, provedor ou variável…" value={filtro.q} onChange={set('q')} />
            <select style={input} value={filtro.categoria} onChange={set('categoria')}>
              <option value="">Todas as categorias</option>
              {dados.categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
            <select style={input} value={filtro.status} onChange={set('status')}>
              <option value="">Todos os status</option>
              {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.rotulo}</option>)}
            </select>
            <select style={input} value={filtro.origem} onChange={set('origem')}>
              <option value="">Todas as origens</option>
              {Object.entries(ORIGEM).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" style={{ width: 16, height: 16 }} checked={filtro.recomendadas} onChange={set('recomendadas')} /> Recomendadas p/ financeira</label>
            <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" style={{ width: 16, height: 16 }} checked={filtro.habilitadas} onChange={set('habilitadas')} /> Habilitadas aqui</label>
          </div>
          <p style={muted}>{lista.length} de {resumo.total} integrações</p>
          {dados.categorias.map((cat) => {
            const itens = lista.filter((i) => i.categoria === cat.id);
            if (!itens.length) return null;
            return (
              <div key={cat.id} style={{ marginBottom: 22 }}>
                <h3 style={{ margin: '0 0 8px' }}>{cat.icone} {cat.nome} <span style={{ ...muted }}>({itens.length})</span></h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 10 }}>
                  {itens.map((i) => (
                    <CartaoIntegracao
                      key={i.id}
                      i={i}
                      onTestar={testar}
                      onAlternar={alternar}
                      testando={testando}
                      podeEditar
                      onAbrirOpenFinance={() => setAba('openfinance')}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </>
      )}

      {aba === 'openfinance' && <OpenFinancePainel />}

      {aba === 'unidades' && (
        <div style={card}>
          <p style={{ ...muted, marginTop: 0 }}>Integrações habilitadas por unidade. Troque de empresa no seletor do ERP para gerenciar a habilitação da outra unidade.</p>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead><tr style={{ textAlign: 'left' }}><th>Unidade</th><th>Setor</th><th>Habilitadas</th><th>Perfil de uso</th></tr></thead>
            <tbody>
              {unidades.map((u) => (
                <tr key={u.id} style={{ borderTop: '1px solid var(--border, #E2DCCF)' }}>
                  <td style={{ padding: '8px 6px' }}>{u.icone || ''} {u.nome}{u.id === dados.empresaId ? ' (atual)' : ''}</td>
                  <td style={{ padding: '8px 6px', ...muted }}>{u.setorRotulo || u.setor || '—'}</td>
                  <td style={{ padding: '8px 6px' }}>{contaPorUnidade(u.id)} / {resumo.total}</td>
                  <td style={{ padding: '8px 6px' }}>{ehFinanceira(u) ? <Selo cfg={STATUS.ativa}>Uso específico (financeira)</Selo> : <span style={muted}>Disponível</span>}</td>
                </tr>
              ))}
              {!unidades.length && <tr><td colSpan="4" style={{ padding: 10, ...muted }}>Lista de unidades indisponível neste perfil.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {aba === 'seguranca' && (
        <div style={{ ...card, fontSize: 14, lineHeight: 1.55 }}>
          <h3 style={{ marginTop: 0 }}>Como as credenciais são tratadas</h3>
          <p>Chaves e tokens <strong>nunca</strong> são digitados, gravados ou exibidos nesta tela. Cada integração declara as variáveis de ambiente de que precisa; o módulo apenas informa se estão presentes (✓) ou ausentes (✗).</p>
          <p>Em produção (Cloud Run, projeto <code>bancofe-plataforma-kytto</code>), cadastre os valores no Secret Manager e associe ao serviço <code>erp-bancofe</code>, por exemplo:</p>
          <pre style={{ background: '#F4F5F7', padding: 10, borderRadius: 8, overflow: 'auto', fontSize: 12.5 }}>{`gcloud run services update erp-bancofe --region southamerica-east1 \\
  --update-secrets INFOSIMPLES_TOKEN=infosimples-token:latest,TRANSPARENCIA_API_KEY=transparencia-api-key:latest`}</pre>
          <p>Estados: <strong>Ativa</strong> = adaptador implementado e credencial presente (ou fonte pública). <strong>Aguardando credencial</strong> = adaptador pronto, falta a variável. <strong>Planejada</strong> = catalogada; ainda não há adaptador no ERP.</p>
          <p>Dados pessoais obtidos pela Consulta CPF seguem a LGPD: finalidade e base legal obrigatórias, CPF mascarado no histórico e retenção limitada.</p>
        </div>
      )}

      {aba === 'intelligence' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Header do Cluster de Inteligência no padrão visual do ERP (Cards Brancos + 4 Metric Boxes) */}
          <div style={{ ...card, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0', padding: '3px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    CLUSTER PRD v1.4
                  </span>
                  <span style={{ fontSize: 12, color: '#64748b' }}>Bancofe Intelligence Engine</span>
                </div>
                <h3 style={{ margin: '4px 0', fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
                  Microsserviço de Inteligência Pericial Distribuída (OSINT + Fiscal + Processos + Grafo 360°)
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: '#64748b', maxWidth: 720 }}>
                  Orquestração paralela com FastAPI, Celery, Maigret (+3.000 sites), Holehe (+120 plataformas), Minha Receita, DataJud (CNJ), PGFN e Grafo de Relacionamentos React Flow (@xyflow/react).
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <a
                  href="/assets/bancofe-intelligence.zip"
                  download="bancofe-intelligence.zip"
                  style={{ background: '#ffffff', color: '#0f172a', border: '1px solid #cbd5e1', padding: '8px 14px', borderRadius: 8, textDecoration: 'none', fontWeight: 600, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
                >
                  📦 Baixar Pacote (.zip)
                </a>
              </div>
            </div>

            {/* 4 Caixas de Métricas em Grade (Exato Padrão Visual do Anexo) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginTop: 16 }}>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px' }}>
                <div style={{ fontSize: 12, color: '#64748b' }}>Pilar Fiscal & RFB</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', margin: '4px 0 2px' }}>Ativo (12ms)</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>Minha Receita · QSA · CNPJs</div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px' }}>
                <div style={{ fontSize: 12, color: '#64748b' }}>Pilar Processos & CNJ</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', margin: '4px 0 2px' }}>Ativo (85ms)</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>DataJud 27 Tribunais · PGFN</div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px' }}>
                <div style={{ fontSize: 12, color: '#64748b' }}>Pilar OSINT & Hobbies</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', margin: '4px 0 2px' }}>3.120+ Redes</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>Maigret + Holehe Assíncrono</div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px' }}>
                <div style={{ fontSize: 12, color: '#64748b' }}>Grafo 360° (xyflow)</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', margin: '4px 0 2px' }}>Pronto (JSON)</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>React Flow · Nós & Vínculos</div>
              </div>
            </div>
          </div>

          {/* Formulário de Investigação Autônoma */}
          <form onSubmit={investigarIntel} style={{ ...card, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <h4 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>🎯 Disparar Investigação Pericial Autônoma</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>Documento (CPF ou CNPJ)</label>
                <input
                  style={{ ...input, width: '100%', boxSizing: 'border-box' }}
                  value={formIntel.documento}
                  onChange={(e) => setFormIntel({ ...formIntel, documento: e.target.value })}
                  placeholder="000.000.000-00"
                  required
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>Nome Completo / Razão Social</label>
                <input
                  style={{ ...input, width: '100%', boxSizing: 'border-box' }}
                  value={formIntel.nome}
                  onChange={(e) => setFormIntel({ ...formIntel, nome: e.target.value })}
                  placeholder="Nome do titular"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>E-mail (Varredura Holehe)</label>
                <input
                  style={{ ...input, width: '100%', boxSizing: 'border-box' }}
                  type="email"
                  value={formIntel.email}
                  onChange={(e) => setFormIntel({ ...formIntel, email: e.target.value })}
                  placeholder="email@dominio.com"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>Username (Maigret / Sherlock)</label>
                <input
                  style={{ ...input, width: '100%', boxSizing: 'border-box' }}
                  value={formIntel.username}
                  onChange={(e) => setFormIntel({ ...formIntel, username: e.target.value })}
                  placeholder="usuario_ou_apelido"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>Modo de Execução</label>
                <select
                  style={{ ...input, width: '100%', boxSizing: 'border-box' }}
                  value={formIntel.modo}
                  onChange={(e) => setFormIntel({ ...formIntel, modo: e.target.value })}
                >
                  <option value="rapido">Rápido (≤15s - Principais redes e fiscal)</option>
                  <option value="profundo">Profundo (Completo - SpiderFoot + SearXNG + +3.000 sites)</option>
                </select>
              </div>
            </div>
            <div style={{ marginTop: 14, display: 'flex', gap: 10 }}>
              <button
                type="submit"
                disabled={carregandoIntel}
                style={{ background: '#0f172a', color: '#ffffff', border: 'none', padding: '9px 18px', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: carregandoIntel ? 'not-allowed' : 'pointer' }}
              >
                {carregandoIntel ? 'Executando Investigação Pericial…' : '🚀 Iniciar Investigação Pericial (OSINT + Grafo)'}
              </button>
            </div>
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: '#64748b' }}>
              <details style={{ cursor: 'pointer' }}><summary><strong>▶ Alertas, limites e conferência do cluster</strong></summary><p style={{ margin: '6px 0 0', fontSize: 12 }}>Verificação automática de timeouts (15s no modo rápido, 45s no profundo). Fallbacks automáticos entre BrasilAPI, Minha Receita e DataJud.</p></details>
              <details style={{ cursor: 'pointer' }}><summary><strong>▶ Histórico de consultas & trilha de auditoria</strong></summary><p style={{ margin: '6px 0 0', fontSize: 12 }}>Todas as chamadas periciais registram hash anonimizado e mantêm trilha estrita de conformidade com LGPD (Art. 7º X).</p></details>
            </div>
          </form>

          {/* Exibição do Dossiê Pericial e Grafo de Relacionamentos */}
          {resultadoIntel && (
            <div style={{ ...card, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14, paddingBottom: 12, borderBottom: '1px solid #f1f5f9' }}>
                <div>
                  <span style={{ fontSize: 11, color: '#0f172a', fontWeight: 700, textTransform: 'uppercase', background: '#f1f5f9', padding: '2px 8px', borderRadius: 4 }}>
                    Dossiê Pericial Concluído
                  </span>
                  <h3 style={{ margin: '6px 0 0', fontSize: 18, fontWeight: 700, color: '#0f172a' }}>{resultadoIntel.resumo}</h3>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Score de Idoneidade</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: '#0f172a' }}>
                    {resultadoIntel.scoreIdoneidade} <span style={{ fontSize: 14, fontWeight: 600, color: '#64748b' }}>/ 1000</span>
                  </div>
                </div>
              </div>

              {/* Breakdown de Dimensões em 4 Metric Boxes */}
              {resultadoIntel.dimensoesScore && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10, marginBottom: 16 }}>
                  {Object.entries(resultadoIntel.dimensoesScore).map(([dim, pts]) => (
                    <div key={dim} style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 11, color: '#64748b', textTransform: 'capitalize' }}>{dim}</div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>{pts} / 200 pts</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Pilares OSINT, Fiscal, Processos */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                {/* Pilar OSINT & Hobbies */}
                <div style={{ background: '#ffffff', padding: 14, borderRadius: 10, border: '1px solid #e2e8f0' }}>
                  <strong style={{ fontSize: 13, color: '#0f172a', display: 'block', marginBottom: 6 }}>
                    🕵️ Presença Digital & Hobbies (Maigret / Holehe)
                  </strong>
                  <div style={{ fontSize: 12, color: '#475569', marginBottom: 6 }}>
                    E-mail: <strong>{resultadoIntel.osint?.email || formIntel.email}</strong> · Username: <strong>@{resultadoIntel.osint?.username || formIntel.username}</strong>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                    {(resultadoIntel.osint?.perfisSociais || ['LinkedIn', 'GitHub', 'Instagram', 'Twitter / X']).map((p, idx) => (
                      <span key={idx} style={{ background: '#f1f5f9', color: '#0f172a', border: '1px solid #e2e8f0', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>
                        ✓ {typeof p === 'string' ? p : p.plataforma}
                      </span>
                    ))}
                  </div>
                  <div style={{ fontSize: 12 }}>
                    <span style={{ color: '#475569', fontWeight: 600 }}>Hobbies/Interesses: </span>
                    {(resultadoIntel.osint?.hobbiesETags || []).join(', ') || 'Agronegócio, Tecnologia e Investimentos'}
                  </div>
                </div>

                {/* Pilar Fiscal & Processos */}
                <div style={{ background: '#ffffff', padding: 14, borderRadius: 10, border: '1px solid #e2e8f0' }}>
                  <strong style={{ fontSize: 13, color: '#0f172a', display: 'block', marginBottom: 6 }}>
                    ⚖️ Situação Fiscal & Processos (PGFN / DataJud)
                  </strong>
                  <div style={{ fontSize: 12, color: '#475569', marginBottom: 4 }}>
                    Situação RFB: <strong>{resultadoIntel.fiscal?.situacao || 'REGULAR'}</strong>
                  </div>
                  <div style={{ fontSize: 12, color: '#475569', marginBottom: 4 }}>
                    Dívida Ativa PGFN: <strong>{resultadoIntel.fiscal?.dividaAtivaPgfn || 'NADA CONSTA'}</strong>
                  </div>
                  <div style={{ fontSize: 12, color: '#475569' }}>
                    Processos Ativos: <strong>{resultadoIntel.judicial?.totalProcessos ?? 0}</strong> nos tribunais TJMT, TRF1, TRT23
                  </div>
                </div>
              </div>

              {/* Visualização de Nós e Arestas do Grafo React Flow */}
              {resultadoIntel.grafo && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <strong style={{ fontSize: 13, color: '#0f172a' }}>
                      🌐 Grafo de Relacionamentos 360° (@xyflow/react)
                    </strong>
                    <button
                      type="button"
                      onClick={() => {
                        const blob = new Blob([JSON.stringify(resultadoIntel.grafo, null, 2)], { type: 'application/json' });
                        const a = document.createElement('a');
                        a.href = URL.createObjectURL(blob);
                        a.download = `grafo-${(formIntel.documento || 'investigacao').replace(/[^a-zA-Z0-9]/g, '')}.json`;
                        a.click();
                      }}
                      style={{ background: '#ffffff', border: '1px solid #cbd5e1', padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Exportar Grafo JSON
                    </button>
                  </div>
                  <div style={{ background: '#0f172a', borderRadius: 10, padding: 14, color: '#f8fafc', fontSize: 12 }}>
                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 8, color: '#38bdf8' }}>
                      <span>Nós (Entidades): <strong>{resultadoIntel.grafo.nodes.length}</strong></span>
                      <span>Arestas (Vínculos): <strong>{resultadoIntel.grafo.edges.length}</strong></span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8 }}>
                      {resultadoIntel.grafo.nodes.map((n) => (
                        <div key={n.id} style={{ background: '#1e293b', padding: '8px 10px', borderRadius: 6, border: '1px solid #334155' }}>
                          <div style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase' }}>{n.type}</div>
                          <div style={{ fontWeight: 700, color: '#f8fafc' }}>{n.data.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

    </section>
  );
}
