import React, { useState, useMemo } from 'react';
import { useLocation } from 'wouter';
import {
  MapPin,
  Building2,
  TrendingUp,
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
  Copy,
  DollarSign,
  Landmark,
  Layers,
  Sparkles,
  BarChart3,
  Users,
  ChevronRight,
  Info,
  RefreshCw,
  Download,
  Share2
} from 'lucide-react';
import { toast } from 'sonner';
import { ESTADOS_BRASIL_SVG, EstadoSvgData } from '../data/mapaBrasilSvgData';
import { EMPRESAS_BRASIL, EmpresaTerritorial, getResumoNacional } from '../data/empresasBrasilData';

export const MapaBrasilPage: React.FC = () => {
  const [, setLocation] = useLocation();

  // Estados de Filtro e Interação
  const [regiaoFiltro, setRegiaoFiltro] = useState<string>('todas');
  const [ufFiltro, setUfFiltro] = useState<string>('todas');
  const [statusFiltro, setStatusFiltro] = useState<string>('todos');
  const [segmentoFiltro, setSegmentoFiltro] = useState<string>('todos');
  const [termoBusca, setTermoBusca] = useState<string>('');
  const [estadoHover, setEstadoHover] = useState<EstadoSvgData | null>(null);
  const [empresaSelecionada, setEmpresaSelecionada] = useState<EmpresaTerritorial | null>(null);

  // Métrica consolidada
  const metricasNacionais = useMemo(() => getResumoNacional(EMPRESAS_BRASIL), []);

  // Filtro de Empresas
  const empresasFiltradas = useMemo(() => {
    return EMPRESAS_BRASIL.filter((emp) => {
      // Filtro de Região
      if (regiaoFiltro !== 'todas' && emp.regiao !== regiaoFiltro) return false;
      // Filtro de UF
      if (ufFiltro !== 'todas' && emp.uf !== ufFiltro) return false;
      // Filtro de Status
      if (statusFiltro === 'ativas' && emp.situacaoCadastral !== 'ATIVA') return false;
      if (statusFiltro === 'inativas' && emp.situacaoCadastral === 'ATIVA') return false;
      if (statusFiltro === 'sancao' && emp.statusAlcada !== 'BLOQUEADO_PREVENTIVO_SANCAO') return false;
      // Filtro de Segmento
      if (segmentoFiltro !== 'todos' && emp.segmento !== segmentoFiltro) return false;
      // Busca em texto
      if (termoBusca.trim()) {
        const q = termoBusca.toLowerCase().replace(/[^a-z0-9]/g, '');
        const cnpjLimpo = emp.cnpj.replace(/\D/g, '');
        const matchRazao = emp.razaoSocial.toLowerCase().includes(termoBusca.toLowerCase());
        const matchFantasia = emp.nomeFantasia.toLowerCase().includes(termoBusca.toLowerCase());
        const matchCidade = emp.municipio.toLowerCase().includes(termoBusca.toLowerCase());
        const matchCnpj = cnpjLimpo.includes(q);
        const matchSocio = emp.socios.some((s) => s.nome.toLowerCase().includes(termoBusca.toLowerCase()));
        if (!matchRazao && !matchFantasia && !matchCidade && !matchCnpj && !matchSocio) return false;
      }
      return true;
    });
  }, [regiaoFiltro, ufFiltro, statusFiltro, segmentoFiltro, termoBusca]);

  // Estatísticas por Estado (para cores do mapa)
  const statsPorEstado = useMemo(() => {
    const mapa: Record<string, { total: number; ativas: number; capital: number; limite: number }> = {};
    Object.keys(ESTADOS_BRASIL_SVG).forEach((uf) => {
      mapa[uf] = { total: 0, ativas: 0, capital: 0, limite: 0 };
    });
    EMPRESAS_BRASIL.forEach((emp) => {
      if (mapa[emp.uf]) {
        mapa[emp.uf].total += 1;
        if (emp.situacaoCadastral === 'ATIVA') mapa[emp.uf].ativas += 1;
        mapa[emp.uf].capital += emp.capitalSocial;
        mapa[emp.uf].limite += emp.limiteCreditoSugerido;
      }
    });
    return mapa;
  }, []);

  // Cor do Estado no Mapa SVG
  const getCorEstado = (uf: string) => {
    const isSelected = ufFiltro === uf;
    const isHover = estadoHover?.uf === uf;
    const stats = statsPorEstado[uf] || { total: 0, ativas: 0 };

    if (isSelected) return '#059669'; // Verde esmeralda vivo selecionado
    if (isHover) return '#10b981'; // Verde claro hover

    // Destaque para Mato Grosso
    if (uf === 'MT') return '#047857';

    // Se pertence à região filtrada
    if (regiaoFiltro !== 'todas') {
      const reg = ESTADOS_BRASIL_SVG[uf]?.regiao;
      if (reg !== regiaoFiltro) return '#334155'; // esmaecido
    }

    if (stats.total > 0) {
      if (stats.total >= 4) return '#065f46';
      if (stats.total >= 2) return '#047857';
      return '#0f766e';
    }

    return '#1e293b'; // Base padrão escuro / ardósia
  };

  const copiarCnpj = (cnpjFormatado: string) => {
    navigator.clipboard.writeText(cnpjFormatado);
    toast.success(`CNPJ ${cnpjFormatado} copiado para a área de transferência!`);
  };

  const abrirConsulta360 = (cnpj: string) => {
    setLocation(`/admin/consulta-cpf?doc=${cnpj}`);
  };

  const abrirMesaCredito = () => {
    setLocation('/mesa-credito');
  };

  const brl = (v: number) => {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  return (
    <div className="w-full min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* =====================================================================
          1. HEADER INSTITUCIONAL & CONTROLES EXECUTIVOS
          ===================================================================== */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Inteligência Territorial • Brasil & Polo Regional MT
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Dados Oficiais RFB, JUCEMAT & SCR Bacen
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <Landmark className="w-8 h-8 text-emerald-400" />
            Mapa do Brasil & Ecossistema de Empresas (CNPJs)
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-3xl">
            Visualização territorial de estabelecimentos ativos e inaptos, monitoramento contínuo de sócios (QSA), capital social agregado, alçadas de crédito corporativo e expansão estratégica a partir de Tangará da Serra (MT).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => {
              setRegiaoFiltro('Centro-Oeste');
              setUfFiltro('MT');
              toast.info('Foco territorial ajustado para Mato Grosso & Polo Tangará da Serra.');
            }}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg transition"
          >
            <MapPin className="w-4 h-4" />
            Foco Tangará da Serra (MT)
          </button>
          <button
            onClick={() => {
              setRegiaoFiltro('todas');
              setUfFiltro('todas');
              setStatusFiltro('todos');
              setSegmentoFiltro('todos');
              setTermoBusca('');
              toast.success('Filtros territoriais redefinidos para visão Brasil completa.');
            }}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center gap-1.5 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Visão Geral
          </button>
        </div>
      </div>

      {/* =====================================================================
          2. CARDS DE KPIS CONSOLIDADOS (TERRITÓRIO NACIONAL & REGIONAL)
          ===================================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Empresas Mapeadas</span>
            <Building2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-white font-mono">{metricasNacionais.total}</span>
            <span className="text-[11px] text-emerald-400 block font-semibold mt-0.5">
              100% integradas à Consulta 360°
            </span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Empresas Ativas na RFB</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-emerald-400 font-mono">
              {metricasNacionais.percentualAtivas}%
            </span>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              {metricasNacionais.ativas} ativas • {metricasNacionais.inativas} inativas/sancionadas
            </span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Capital Social Mapeado</span>
            <DollarSign className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2">
            <span className="text-xl sm:text-2xl font-black text-amber-300 font-mono">
              {brl(metricasNacionais.capitalSocialTotal)}
            </span>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              Patrimônio líquido territorial
            </span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Alçadas de Crédito</span>
            <ShieldCheck className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-2">
            <span className="text-xl sm:text-2xl font-black text-blue-300 font-mono">
              {brl(metricasNacionais.limiteCreditoTotal)}
            </span>
            <span className="text-[11px] text-blue-400 block mt-0.5 font-semibold">
              Mesa de Crédito & SCR Bacen
            </span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-emerald-500/30 bg-emerald-950/20 rounded-2xl p-4 shadow-sm flex flex-col justify-between col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-emerald-300 text-xs font-bold">
            <span>Polo Tangará da Serra (MT)</span>
            <MapPin className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-emerald-300 font-mono">
              {metricasNacionais.poloTangaraTotal} Âncoras
            </span>
            <span className="text-[11px] text-emerald-400/90 block mt-0.5">
              Usinas UISA, Coprodia, JBS, Amaggi
            </span>
          </div>
        </div>
      </div>

      {/* =====================================================================
          3. SELETOR DE MACRORREGIÕES & FILTROS GEOGRÁFICOS
          ===================================================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">
              Macrorregião:
            </span>
            {[
              { id: 'todas', label: '🇧🇷 Brasil Inteiro (27 UFs)' },
              { id: 'Centro-Oeste', label: '🌾 Centro-Oeste (MT, MS, GO, DF)' },
              { id: 'Sudeste', label: '🏭 Sudeste (SP, RJ, MG, ES)' },
              { id: 'Sul', label: '🚜 Sul (PR, SC, RS)' },
              { id: 'Nordeste', label: '☀️ Nordeste (BA, CE, PE...)' },
              { id: 'Norte', label: '🌲 Norte (PA, AM, RO...)' },
            ].map((reg) => (
              <button
                key={reg.id}
                onClick={() => {
                  setRegiaoFiltro(reg.id);
                  setUfFiltro('todas');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  regiaoFiltro === reg.id
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {reg.label}
              </button>
            ))}
          </div>

          {/* Seletor específico de UF */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-semibold">Estado (UF):</span>
            <select
              value={ufFiltro}
              onChange={(e) => setUfFiltro(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-xs rounded-xl px-3 py-1.5 text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="todas">Todos os Estados</option>
              {Object.keys(ESTADOS_BRASIL_SVG)
                .sort()
                .map((uf) => {
                  const est = ESTADOS_BRASIL_SVG[uf];
                  const qtd = statsPorEstado[uf]?.total || 0;
                  return (
                    <option key={uf} value={uf}>
                      {uf} - {est.nome} ({qtd} empresas)
                    </option>
                  );
                })}
            </select>
          </div>
        </div>

        {/* Linha 2 de Filtros: Status Cadastral, Segmento e Busca */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={termoBusca}
              onChange={(e) => setTermoBusca(e.target.value)}
              placeholder="Buscar CNPJ, Razão, Sócio ou Cidade..."
              className="w-full bg-slate-950 border border-slate-700 text-xs rounded-xl pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <select
              value={statusFiltro}
              onChange={(e) => setStatusFiltro(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-xs rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="todos">Situação: Todas as Empresas</option>
              <option value="ativas">✅ Apenas Ativas (Regular na Receita)</option>
              <option value="inativas">⚠️ Inativas / Baixadas / Suspensas</option>
              <option value="sancao">🔒 Com Sanção / Alçada Retida</option>
            </select>
          </div>

          <div>
            <select
              value={segmentoFiltro}
              onChange={(e) => setSegmentoFiltro(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-xs rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="todos">Segmento: Todos os Setores</option>
              <option value="AGRO">🌾 Agronegócio & Grãos</option>
              <option value="USINAS_INDUSTRIA">🏭 Usinas & Biorrefinarias</option>
              <option value="IMOBILIARIO">🏢 Imobiliário & Incorporação</option>
              <option value="COMERCIO_PME">🏬 Comércio & PME</option>
              <option value="LOGISTICA">🚚 Logística & Transporte</option>
              <option value="SERVICOS_TECH">💻 Serviços Financeiros & Tech</option>
            </select>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 bg-slate-950 px-3 py-2 rounded-xl border border-slate-800">
            <span>Resultados:</span>
            <strong className="text-emerald-400 font-mono text-sm">{empresasFiltradas.length} CNPJs</strong>
          </div>
        </div>
      </div>

      {/* =====================================================================
          4. LAYOUT EM 2 COLUNAS: MAPA SVG INTERATIVO (ESQ) + PAINEL TERRITORIAL (DIR)
          ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLUNA ESQUERDA: O MAPA SVG DO BRASIL */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-5 flex flex-col justify-between shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Mapa Geográfico Interativo do Brasil
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              {ufFiltro !== 'todas' ? `Foco: ${ufFiltro}` : 'Clique no estado para filtrar'}
            </span>
          </div>

          {/* Container do SVG Interativo */}
          <div className="relative w-full flex items-center justify-center py-2 min-h-[380px]">
            <svg
              version="1.1"
              viewBox="0 0 353.845 367.766"
              className="w-full max-w-[420px] h-auto drop-shadow-2xl select-none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <filter id="glow-mt" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Renderização de todos os 27 estados da federação */}
              {Object.keys(ESTADOS_BRASIL_SVG).map((uf) => {
                const est = ESTADOS_BRASIL_SVG[uf];
                const cor = getCorEstado(uf);
                const isSelected = ufFiltro === uf;
                const isHover = estadoHover?.uf === uf;

                return (
                  <g
                    key={uf}
                    onClick={() => {
                      if (ufFiltro === uf) {
                        setUfFiltro('todas');
                        toast.info('Filtro de estado removido.');
                      } else {
                        setUfFiltro(uf);
                        setRegiaoFiltro(est.regiao);
                        toast.success(`Filtro aplicado: ${est.nome} (${uf})`);
                      }
                    }}
                    onMouseEnter={() => setEstadoHover(est)}
                    onMouseLeave={() => setEstadoHover(null)}
                    className="cursor-pointer transition-all duration-200"
                  >
                    {est.tag === 'polygon' ? (
                      <polygon
                        points={est.geom}
                        fill={cor}
                        stroke="#0f172a"
                        strokeWidth={isSelected ? '1.8' : '0.8'}
                        className="transition-colors duration-150 hover:brightness-125"
                      />
                    ) : (
                      <path
                        d={est.geom}
                        fill={cor}
                        stroke="#0f172a"
                        strokeWidth={isSelected ? '1.8' : '0.8'}
                        className="transition-colors duration-150 hover:brightness-125"
                      />
                    )}

                    {/* Destaque pulsante e marcador em Tangará da Serra (Mato Grosso) */}
                    {uf === 'MT' && (
                      <g className="pointer-events-none">
                        <circle cx="160" cy="170" r="4.5" fill="#10b981" filter="url(#glow-mt)" />
                        <circle cx="160" cy="170" r="2.5" fill="#ffffff" />
                        <text
                          x="167"
                          y="173"
                          fill="#ecfdf5"
                          fontSize="7"
                          fontWeight="bold"
                          fontFamily="sans-serif"
                        >
                          Tangará da Serra
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Tooltip flutuante de estado em hover */}
            {estadoHover && (
              <div className="absolute top-2 right-2 bg-slate-900/95 border border-emerald-500/50 p-3 rounded-xl shadow-2xl backdrop-blur-md text-xs space-y-1 pointer-events-none z-20 max-w-[200px] animate-in fade-in duration-150">
                <div className="flex items-center justify-between font-bold text-white border-b border-slate-800 pb-1">
                  <span>{estadoHover.nome} ({estadoHover.uf})</span>
                  <span className="text-[10px] text-emerald-400 font-mono">{estadoHover.regiao}</span>
                </div>
                <div className="text-[11px] text-slate-300 space-y-0.5 pt-0.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Capital:</span>
                    <strong>{estadoHover.capital}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Empresas:</span>
                    <strong className="text-emerald-400 font-mono">
                      {statsPorEstado[estadoHover.uf]?.total || 0}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Ativas:</span>
                    <strong className="text-emerald-300 font-mono">
                      {statsPorEstado[estadoHover.uf]?.ativas || 0}
                    </strong>
                  </div>
                  {estadoHover.uf === 'MT' && (
                    <div className="text-[10px] text-emerald-300 font-bold pt-1 border-t border-slate-800 mt-1">
                      ⭐ Polo Tangará da Serra (Sede BancoFe)
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Legenda do Mapa */}
          <div className="mt-3 pt-3 border-t border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2 text-slate-400">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#047857]" />
              <span className="text-[11px]">Alta Densidade (MT/Polo)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#0f766e]" />
              <span className="text-[11px]">Empresas Mapeadas</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#1e293b] border border-slate-700" />
              <span className="text-[11px]">Disponível para Prospecção</span>
            </div>
          </div>
        </div>

        {/* COLUNA DIREITA: DETALHE DO ESTADO SELECIONADO & EMPRESAS-CHAVE */}
        <div className="lg:col-span-7 space-y-4">
          {/* Card Resumo do Estado Selecionado */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div>
                <span className="text-[11px] text-emerald-400 font-mono font-bold uppercase tracking-wider block">
                  {ufFiltro === 'todas'
                    ? regiaoFiltro === 'todas'
                      ? 'Visão Consolidada Nacional'
                      : `Região ${regiaoFiltro}`
                    : `Estado: ${ESTADOS_BRASIL_SVG[ufFiltro]?.nome} (${ufFiltro})`}
                </span>
                <h3 className="text-xl font-black text-white mt-0.5">
                  {ufFiltro === 'MT'
                    ? 'Mato Grosso • Polo Agroindustrial de Tangará da Serra'
                    : ufFiltro === 'todas'
                    ? 'Ecossistema Corporativo BancoFe no Brasil'
                    : `Estabelecimentos e Operações em ${ESTADOS_BRASIL_SVG[ufFiltro]?.nome}`}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-mono font-bold">
                  {empresasFiltradas.length} empresas exibidas
                </span>
              </div>
            </div>

            {/* Métricas rápidas da seleção */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 block">Ativas:</span>
                <span className="text-base font-bold text-emerald-400 font-mono">
                  {empresasFiltradas.filter((e) => e.situacaoCadastral === 'ATIVA').length}
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 block">Inativas/Sanção:</span>
                <span className="text-base font-bold text-amber-400 font-mono">
                  {empresasFiltradas.filter((e) => e.situacaoCadastral !== 'ATIVA').length}
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 block">Capital Social:</span>
                <span className="text-xs sm:text-sm font-bold text-white font-mono truncate block">
                  {brl(empresasFiltradas.reduce((s, e) => s + e.capitalSocial, 0))}
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 block">Alçadas Aprovadas:</span>
                <span className="text-xs sm:text-sm font-bold text-emerald-400 font-mono truncate block">
                  {brl(empresasFiltradas.reduce((s, e) => s + e.limiteCreditoSugerido, 0))}
                </span>
              </div>
            </div>
          </div>

          {/* Listagem em Cards de Empresas */}
          <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
            {empresasFiltradas.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 space-y-3">
                <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
                <p className="text-sm font-semibold">Nenhuma empresa encontrada com os filtros selecionados.</p>
                <button
                  onClick={() => {
                    setUfFiltro('todas');
                    setRegiaoFiltro('todas');
                    setStatusFiltro('todos');
                    setSegmentoFiltro('todos');
                    setTermoBusca('');
                  }}
                  className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl"
                >
                  Restaurar Todos os Filtros
                </button>
              </div>
            ) : (
              empresasFiltradas.map((emp) => {
                const ehAtiva = emp.situacaoCadastral === 'ATIVA';
                const temSancao = emp.statusAlcada === 'BLOQUEADO_PREVENTIVO_SANCAO';

                return (
                  <div
                    key={emp.id}
                    className="bg-slate-900/90 border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-4 transition shadow-md space-y-3 group"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                              ehAtiva
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-red-500/20 text-red-400 border border-red-500/30'
                            }`}
                          >
                            {emp.situacaoCadastral}
                          </span>

                          <span className="text-xs text-slate-400 font-mono flex items-center gap-1">
                            <span className="text-white font-semibold">{emp.cnpjFormatado}</span>
                            <button
                              onClick={() => copiarCnpj(emp.cnpjFormatado)}
                              className="text-slate-500 hover:text-emerald-400 transition"
                              title="Copiar CNPJ"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </span>

                          <span className="text-[10px] text-slate-500">
                            • Aberta em {emp.dataAbertura.split('-').reverse().join('/')}
                          </span>
                        </div>

                        <h4 className="text-base font-bold text-white group-hover:text-emerald-400 transition">
                          {emp.razaoSocial}
                        </h4>
                        {emp.nomeFantasia && emp.nomeFantasia !== emp.razaoSocial && (
                          <p className="text-xs text-slate-400 italic">
                            Nome Fantasia: {emp.nomeFantasia}
                          </p>
                        )}
                      </div>

                      {/* Rating e Badge de Alçada */}
                      <div className="flex sm:flex-col items-end gap-1.5 shrink-0">
                        <span className="px-2.5 py-0.5 rounded-md bg-blue-500/10 text-blue-300 border border-blue-500/30 text-xs font-mono font-bold">
                          Rating {emp.ratingCredito}
                        </span>
                        {temSancao && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                            Alçada Retida (Sanção)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Linha com Cidade, Segmento, Capital e Limite */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-500 block">Município / UF:</span>
                        <span className="font-semibold text-slate-200 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-emerald-400" />
                          {emp.municipio}/{emp.uf}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] text-slate-500 block">Segmento:</span>
                        <span className="font-semibold text-slate-300">
                          {emp.segmento.replace('_', ' ')}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] text-slate-500 block">Capital Social:</span>
                        <span className="font-mono font-bold text-amber-300">
                          {brl(emp.capitalSocial)}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] text-slate-500 block">Limite Sugerido:</span>
                        <span className="font-mono font-bold text-emerald-400">
                          {brl(emp.limiteCreditoSugerido)}
                        </span>
                      </div>
                    </div>

                    {/* Quadro Societário (QSA) Compacto */}
                    <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 text-xs flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-slate-400 text-[11px]">Sócios Administradores (QSA):</span>
                        <span className="text-slate-200 font-semibold text-[11px]">
                          {emp.socios.map((s) => `${s.nome} (${s.cargo})`).join(' • ')}
                        </span>
                      </div>

                      {/* Botões de Ação Rápida */}
                      <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                        <button
                          onClick={() => abrirConsulta360(emp.cnpj)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-[11px] font-bold transition flex items-center gap-1"
                          title="Abrir Dossiê 360° Completo"
                        >
                          <Search className="w-3 h-3" />
                          Consulta 360°
                        </button>
                        <button
                          onClick={abrirMesaCredito}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold transition flex items-center gap-1"
                          title="Avaliar na Mesa de Crédito"
                        >
                          <ShieldCheck className="w-3 h-3 text-blue-400" />
                          Mesa de Crédito
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MapaBrasilPage;
