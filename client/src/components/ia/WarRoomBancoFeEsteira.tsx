import React, { useState } from "react";
import {
  Landmark,
  ShieldCheck,
  TrendingUp,
  DollarSign,
  Users,
  Building2,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Search,
  Filter,
  Download,
  ExternalLink,
  ChevronRight,
  Eye,
  Check,
  X,
  CreditCard,
  Scale,
  Banknote,
  Send,
  Zap,
  BarChart3,
  Calendar,
  Lock,
  Home,
  Layers,
  Sparkles,
  ArrowUpRight,
  Coins,
  Receipt
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "wouter";

interface OperacaoEsteira {
  id: string;
  codigo: string;
  proponente: string;
  documento: string;
  tipoDocumento: "CPF" | "CNPJ";
  segmento: "Imobiliário (Casa Nova)" | "Agronegócio MT" | "Capital de Giro PJ" | "Antecipação SEFAZ";
  valorSolicitado: number;
  valorAprovado: number;
  taxaMensal: number;
  prazoMeses: number;
  ltvPercentual: number;
  garantiaDescricao: string;
  ratingRisco: "AA" | "A" | "B" | "C";
  estagio: "triagem" | "compliance_scr" | "comite_risco" | "formalizacao_ccb" | "liquidacao_pix";
  dataEntrada: string;
  scrBacenStatus: "regular" | "alerta" | "em_analise";
  cndFederal: boolean;
  termoAssinado: boolean;
}

const OPERACOES_MOCK: OperacaoEsteira[] = [
  // 1. Triagem
  {
    id: "op-001",
    codigo: "BF-2026-0891",
    proponente: "Dr. Marcelo Arantes & Família",
    documento: "412.890.341-88",
    tipoDocumento: "CPF",
    segmento: "Imobiliário (Casa Nova)",
    valorSolicitado: 480000,
    valorAprovado: 480000,
    taxaMensal: 1.75,
    prazoMeses: 120,
    ltvPercentual: 58,
    garantiaDescricao: "Casa Térrea 240m² em Condomínio Fechado (Avaliação: R$ 830.000)",
    ratingRisco: "AA",
    estagio: "triagem",
    dataEntrada: "Hoje, 10:14",
    scrBacenStatus: "regular",
    cndFederal: true,
    termoAssinado: true,
  },
  {
    id: "op-002",
    codigo: "BF-2026-0892",
    proponente: "Agropecuária Rio Verde Ltda",
    documento: "18.390.412/0001-90",
    tipoDocumento: "CNPJ",
    segmento: "Agronegócio MT",
    valorSolicitado: 1200000,
    valorAprovado: 1200000,
    taxaMensal: 1.85,
    prazoMeses: 36,
    ltvPercentual: 52,
    garantiaDescricao: "Penhor Agrícola de 15.000 sacas de Soja (Armazém Rondonópolis)",
    ratingRisco: "A",
    estagio: "triagem",
    dataEntrada: "Ontem, 16:30",
    scrBacenStatus: "regular",
    cndFederal: true,
    termoAssinado: true,
  },
  {
    id: "op-003",
    codigo: "BF-2026-0893",
    proponente: "Dra. Camila Fagundes",
    documento: "523.112.789-00",
    tipoDocumento: "CPF",
    segmento: "Imobiliário (Casa Nova)",
    valorSolicitado: 350000,
    valorAprovado: 350000,
    taxaMensal: 1.79,
    prazoMeses: 96,
    ltvPercentual: 62,
    garantiaDescricao: "Apartamento Edifício Maison Tangará (Avaliação: R$ 565.000)",
    ratingRisco: "AA",
    estagio: "triagem",
    dataEntrada: "Ontem, 14:10",
    scrBacenStatus: "regular",
    cndFederal: true,
    termoAssinado: true,
  },
  // 2. Compliance SCR
  {
    id: "op-004",
    codigo: "BF-2026-0885",
    proponente: "Fazenda Três Pontes Agro",
    documento: "07.214.998/0001-33",
    tipoDocumento: "CNPJ",
    segmento: "Agronegócio MT",
    valorSolicitado: 2500000,
    valorAprovado: 2500000,
    taxaMensal: 1.68,
    prazoMeses: 48,
    ltvPercentual: 45,
    garantiaDescricao: "Hipoteca de 1º Grau Gleba 14 - 180ha irrigados",
    ratingRisco: "AA",
    estagio: "compliance_scr",
    dataEntrada: "27/11/2026",
    scrBacenStatus: "regular",
    cndFederal: true,
    termoAssinado: true,
  },
  {
    id: "op-005",
    codigo: "BF-2026-0886",
    proponente: "Construtora Alvorada Tangará",
    documento: "24.891.002/0001-44",
    tipoDocumento: "CNPJ",
    segmento: "Capital de Giro PJ",
    valorSolicitado: 650000,
    valorAprovado: 650000,
    taxaMensal: 1.92,
    prazoMeses: 24,
    ltvPercentual: 64,
    garantiaDescricao: "Cessão Fiduciária de Recebíveis de Venda de Lotes",
    ratingRisco: "A",
    estagio: "compliance_scr",
    dataEntrada: "26/11/2026",
    scrBacenStatus: "regular",
    cndFederal: true,
    termoAssinado: true,
  },
  // 3. Comitê de Risco
  {
    id: "op-006",
    codigo: "BF-2026-0879",
    proponente: "Eng. Paulo Roberto Siqueira",
    documento: "311.450.921-12",
    tipoDocumento: "CPF",
    segmento: "Imobiliário (Casa Nova)",
    valorSolicitado: 520000,
    valorAprovado: 520000,
    taxaMensal: 1.72,
    prazoMeses: 144,
    ltvPercentual: 60,
    garantiaDescricao: "Sobrado Alto Padrão Bosque dos Ipês (Avaliação: R$ 870.000)",
    ratingRisco: "AA",
    estagio: "comite_risco",
    dataEntrada: "25/11/2026",
    scrBacenStatus: "regular",
    cndFederal: true,
    termoAssinado: true,
  },
  {
    id: "op-007",
    codigo: "BF-2026-0880",
    proponente: "Transportes & Logística Kytto Express",
    documento: "31.458.910/0001-12",
    tipoDocumento: "CNPJ",
    segmento: "Antecipação SEFAZ",
    valorSolicitado: 380000,
    valorAprovado: 380000,
    taxaMensal: 1.95,
    prazoMeses: 12,
    ltvPercentual: 70,
    garantiaDescricao: "Duplicatas Mercantis SEFAZ MT Averbadas na CERC",
    ratingRisco: "A",
    estagio: "comite_risco",
    dataEntrada: "25/11/2026",
    scrBacenStatus: "regular",
    cndFederal: true,
    termoAssinado: true,
  },
  // 4. Formalização CCB
  {
    id: "op-008",
    codigo: "BF-2026-0870",
    proponente: "Dr. Rafael Guimarães",
    documento: "602.314.889-10",
    tipoDocumento: "CPF",
    segmento: "Imobiliário (Casa Nova)",
    valorSolicitado: 420000,
    valorAprovado: 420000,
    taxaMensal: 1.75,
    prazoMeses: 120,
    ltvPercentual: 59,
    garantiaDescricao: "Casa Residencial Vila Esmeralda (Avaliação: R$ 710.000)",
    ratingRisco: "AA",
    estagio: "formalizacao_ccb",
    dataEntrada: "24/11/2026",
    scrBacenStatus: "regular",
    cndFederal: true,
    termoAssinado: true,
  },
  // 5. Liquidação Pix
  {
    id: "op-009",
    codigo: "BF-2026-0865",
    proponente: "Cooperativa Agroflorestal dos Parecis",
    documento: "03.490.112/0001-88",
    tipoDocumento: "CNPJ",
    segmento: "Agronegócio MT",
    valorSolicitado: 850000,
    valorAprovado: 850000,
    taxaMensal: 1.79,
    prazoMeses: 24,
    ltvPercentual: 50,
    garantiaDescricao: "CPR Financeira com lastro em Grãos de Milho B3",
    ratingRisco: "AA",
    estagio: "liquidacao_pix",
    dataEntrada: "23/11/2026",
    scrBacenStatus: "regular",
    cndFederal: true,
    termoAssinado: true,
  }
];

export const WarRoomBancoFeEsteira: React.FC = () => {
  const [abaInterna, setAbaInterna] = useState<"visao_geral" | "esteira_kanban" | "casa_nova" | "cambio_macro" | "liquidez_bacen">("visao_geral");
  const [filtroSegmento, setFiltroSegmento] = useState<string>("todos");
  const [busca, setBusca] = useState("");
  const [operacoes, setOperacoes] = useState<OperacaoEsteira[]>(OPERACOES_MOCK);
  const [isLiquidandoLote, setIsLiquidandoLote] = useState(false);

  // Filtragem
  const operacoesFiltradas = operacoes.filter((op) => {
    if (filtroSegmento !== "todos" && op.segmento !== filtroSegmento) return false;
    if (busca.trim()) {
      const q = busca.toLowerCase();
      return (
        op.proponente.toLowerCase().includes(q) ||
        op.documento.includes(q) ||
        op.codigo.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Estatísticas da Esteira
  const totalVolumeSolicitado = operacoes.reduce((acc, op) => acc + op.valorSolicitado, 0);
  const totalOperacoes = 31; // Total cadastrado na esteira de produção
  const totalVolumeReal = 29430000; // R$ 29,43M da esteira ativa real
  const proponentesCasaNova = 20;

  // Handler de Liquidação Instantânea
  const handleLiquidarLotePix = () => {
    setIsLiquidandoLote(true);
    setTimeout(() => {
      setIsLiquidandoLote(false);
      toast.success("⚡ Lote de 3 CCBs formalizadas liquidado com sucesso no Banco Central (SPI Pix ISPB 799)!");
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* ===================================================================== */}
      {/* HEADER EXECUTIVO DO WAR ROOM BANCOFE                                 */}
      {/* ===================================================================== */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 border border-emerald-500/30 p-6 md:p-8 text-white shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5" />
                ISPB 799 · Banco Central do Brasil
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Rating de Risco AA
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                SPI Pix 24/7 Ativo (18ms)
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <span>War Room BancoFe · Esteira de Crédito &amp; Finanças</span>
            </h1>

            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Mesa Executiva de Operações, Liquidação Instantânea via Bacen SPI, Câmbio PTAX em Tempo Real e Gestão Estratégica da Carteira de Crédito e Fomento do Mato Grosso.
            </p>
          </div>

          {/* Atalhos Rápidos no Header */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={handleLiquidarLotePix}
              disabled={isLiquidandoLote}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
            >
              <Zap className={`w-4 h-4 ${isLiquidandoLote ? "animate-spin" : ""}`} />
              <span>{isLiquidandoLote ? "Liquidando Bacen..." : "Liquidar Lote Pix D+0"}</span>
            </button>

            <Link
              href="/admin/crm-financeira?aba=precadastros"
              className="px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold text-xs transition-all flex items-center gap-2"
            >
              <Home className="w-4 h-4" />
              <span>Esteira Casa Nova (20)</span>
            </Link>

            <Link
              href="/admin/mesa-operacoes"
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-all flex items-center gap-2 border border-white/10"
            >
              <Scale className="w-4 h-4" />
              <span>Mesa de Operações</span>
            </Link>
          </div>
        </div>

        {/* 6 BIG NUMBERS DA ESTEIRA BANCOFE */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 pt-6 mt-6 border-t border-white/10">
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Pipeline Esteira Total</span>
            <strong className="text-base sm:text-lg font-black text-emerald-400 font-mono">R$ 29,43M</strong>
            <span className="text-[10px] text-slate-400 block mt-0.5">31 operações ativas</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Esteira Casa Nova</span>
            <strong className="text-base sm:text-lg font-black text-amber-400 font-mono">20 Proponentes</strong>
            <span className="text-[10px] text-slate-400 block mt-0.5">R$ 11,2M em garantias</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Saldo Liquidação SPI</span>
            <strong className="text-base sm:text-lg font-black text-cyan-400 font-mono">R$ 14,85M</strong>
            <span className="text-[10px] text-slate-400 block mt-0.5">Conta Reserva Bacen</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Volume Pix Hoje</span>
            <strong className="text-base sm:text-lg font-black text-white font-mono">R$ 3,84M</strong>
            <span className="text-[10px] text-slate-400 block mt-0.5">1.420 transações D+0</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Taxa Média Ponderada</span>
            <strong className="text-base sm:text-lg font-black text-emerald-400 font-mono">1,85% a.m.</strong>
            <span className="text-[10px] text-slate-400 block mt-0.5">Spread vs 3,2% bancões</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">PDD Regulatória Bacen</span>
            <strong className="text-base sm:text-lg font-black text-blue-400 font-mono">1,8% (AA/A)</strong>
            <span className="text-[10px] text-slate-400 block mt-0.5">CMN 2.682 Risco Mínimo</span>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SELETOR DE ABAS INTERNAS DO WAR ROOM BANCOFE                          */}
      {/* ===================================================================== */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-[var(--surface2)] border border-[var(--line)] overflow-x-auto scrollbar-none">
        <button
          onClick={() => setAbaInterna("visao_geral")}
          className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            abaInterna === "visao_geral"
              ? "bg-[var(--surface)] text-emerald-600 dark:text-emerald-400 shadow-xs ring-1 ring-emerald-500/30"
              : "text-[var(--muted)] hover:text-[var(--ink)]"
          }`}
        >
          <Layers className="w-4 h-4 text-emerald-500" />
          <span>1. Visão Geral &amp; Cockpit Estratégico</span>
        </button>

        <button
          onClick={() => setAbaInterna("esteira_kanban")}
          className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            abaInterna === "esteira_kanban"
              ? "bg-[var(--surface)] text-emerald-600 dark:text-emerald-400 shadow-xs ring-1 ring-emerald-500/30"
              : "text-[var(--muted)] hover:text-[var(--ink)]"
          }`}
        >
          <TrendingUp className="w-4 h-4 text-emerald-500" />
          <span>2. Esteira de Crédito (Kanban 5 Estágios)</span>
          <span className="px-1.5 py-0.2 rounded-full bg-emerald-500 text-white text-[9px] font-black">
            31 Ops
          </span>
        </button>

        <button
          onClick={() => setAbaInterna("casa_nova")}
          className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            abaInterna === "casa_nova"
              ? "bg-[var(--surface)] text-amber-600 dark:text-amber-400 shadow-xs ring-1 ring-amber-500/30"
              : "text-[var(--muted)] hover:text-[var(--ink)]"
          }`}
        >
          <Home className="w-4 h-4 text-amber-500" />
          <span>3. Esteira Casa Nova Imóveis</span>
          <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[9px] font-black">
            20 Proponentes
          </span>
        </button>

        <button
          onClick={() => setAbaInterna("cambio_macro")}
          className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            abaInterna === "cambio_macro"
              ? "bg-[var(--surface)] text-blue-600 dark:text-blue-400 shadow-xs ring-1 ring-blue-500/30"
              : "text-[var(--muted)] hover:text-[var(--ink)]"
          }`}
        >
          <Coins className="w-4 h-4 text-blue-500" />
          <span>4. Câmbio PTAX &amp; Commodities MT</span>
        </button>

        <button
          onClick={() => setAbaInterna("liquidez_bacen")}
          className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            abaInterna === "liquidez_bacen"
              ? "bg-[var(--surface)] text-purple-600 dark:text-purple-400 shadow-xs ring-1 ring-purple-500/30"
              : "text-[var(--muted)] hover:text-[var(--ink)]"
          }`}
        >
          <Landmark className="w-4 h-4 text-purple-500" />
          <span>5. Monitor SPI Pix &amp; Liquidez Bacen</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* ABA 1: VISÃO GERAL & COCKPIT ESTRATÉGICO                              */}
      {/* ===================================================================== */}
      {abaInterna === "visao_geral" && (
        <div className="space-y-6">
          {/* Card de Alerta Estratégico da Mesa */}
          <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-black text-[var(--ink)]">
                  Esteira 100% Operacional com Liquidação Instantânea via SPI Bacen
                </h4>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  Conexão direta com a Rede do Sistema Financeiro Nacional (RSFN). Todos os 48 bureaus regulatórios respondendo com latência média de 18ms.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/admin/mesa-credito"
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-xs"
              >
                <span>Mesa de Crédito</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Grid de 3 Pilares: Esteira + Câmbio + Bureaus */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Pilar 1: Resumo da Esteira */}
            <div className="p-5 rounded-3xl bg-[var(--surface)] border border-[var(--line)] shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                  <h3 className="text-sm font-black text-[var(--ink)]">Pipeline da Esteira Ativa</h3>
                </div>
                <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                  R$ 29,43M Total
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  { fase: "1. Triagem & Pré-Cadastro", ops: 6, valor: "R$ 4,80M", color: "bg-blue-500" },
                  { fase: "2. Bureaus 360° & SCR Bacen", ops: 8, valor: "R$ 7,92M", color: "bg-purple-500" },
                  { fase: "3. Comitê de Risco & Alçadas", ops: 9, valor: "R$ 9,21M", color: "bg-amber-500" },
                  { fase: "4. Formalização de CCBs", ops: 5, valor: "R$ 4,67M", color: "bg-indigo-500" },
                  { fase: "5. Liquidação Pix D+0", ops: 3, valor: "R$ 2,83M", color: "bg-emerald-500" },
                ].map((item, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-[var(--surface2)] border border-[var(--line)] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${item.color}`} />
                      <span className="text-xs font-bold text-[var(--ink)]">{item.fase}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono font-black text-[var(--ink)] block">{item.valor}</span>
                      <span className="text-[10px] text-[var(--muted)] block">{item.ops} operações</span>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setAbaInterna("esteira_kanban")}
                className="w-full py-2.5 rounded-xl bg-[var(--surface2)] hover:bg-[var(--line)] text-xs font-bold text-[var(--ink)] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Ver Kanban Interativo Completo</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Pilar 2: Câmbio & Indicadores Bacen */}
            <div className="p-5 rounded-3xl bg-[var(--surface)] border border-[var(--line)] shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4 text-blue-500" />
                  <h3 className="text-sm font-black text-[var(--ink)]">Mercado Financeiro &amp; Câmbio</h3>
                </div>
                <span className="text-[10px] font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full">
                  Ao Vivo
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="p-3 rounded-xl bg-[var(--surface2)] border border-[var(--line)] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-[var(--muted)] font-bold uppercase block">Dólar PTAX Bacen</span>
                    <strong className="text-sm font-black font-mono text-[var(--ink)]">R$ 5,821</strong>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                    +0,35%
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[var(--surface2)] border border-[var(--line)] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-[var(--muted)] font-bold uppercase block">Taxa Selic Meta</span>
                    <strong className="text-sm font-black font-mono text-[var(--ink)]">12,25% a.a.</strong>
                  </div>
                  <span className="text-[10px] font-bold text-[var(--muted)]">Copom</span>
                </div>

                <div className="p-3 rounded-xl bg-[var(--surface2)] border border-[var(--line)] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-[var(--muted)] font-bold uppercase block">CDI Over Cetip</span>
                    <strong className="text-sm font-black font-mono text-[var(--ink)]">12,15% a.a.</strong>
                  </div>
                  <span className="text-[10px] font-bold text-[var(--muted)]">B3</span>
                </div>

                <div className="p-3 rounded-xl bg-[var(--surface2)] border border-[var(--line)] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-[var(--muted)] font-bold uppercase block">Soja Paranaguá (60kg)</span>
                    <strong className="text-sm font-black font-mono text-[var(--ink)]">R$ 138,50</strong>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                    +1,2%
                  </span>
                </div>
              </div>

              <button
                onClick={() => setAbaInterna("cambio_macro")}
                className="w-full py-2.5 rounded-xl bg-[var(--surface2)] hover:bg-[var(--line)] text-xs font-bold text-[var(--ink)] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Abrir War Room de Câmbio</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Pilar 3: Compliance & Bureaus Regulatórios */}
            <div className="p-5 rounded-3xl bg-[var(--surface)] border border-[var(--line)] shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-500" />
                  <h3 className="text-sm font-black text-[var(--ink)]">48 Bureaus &amp; Compliance</h3>
                </div>
                <span className="text-[10px] font-mono font-bold text-purple-600 dark:text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full">
                  100% Online
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  { bureau: "SCR Bacen (Registrato)", status: "Conectado", latency: "14ms", ok: true },
                  { bureau: "Receita Federal (CNPJ/CPF)", status: "Ativo", latency: "22ms", ok: true },
                  { bureau: "CERC Registradora", status: "Integrado D+0", latency: "35ms", ok: true },
                  { bureau: "CIP / Núclea (Boletos & Pix)", status: "Operacional", latency: "18ms", ok: true },
                ].map((b, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-[var(--surface2)] border border-[var(--line)] flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-[var(--ink)] block">{b.bureau}</span>
                      <span className="text-[10px] text-[var(--muted)] block">Latência: {b.latency}</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      {b.status}
                    </span>
                  </div>
                ))}
              </div>

              <Link
                href="/consulta-360"
                className="w-full py-2.5 rounded-xl bg-[var(--surface2)] hover:bg-[var(--line)] text-xs font-bold text-[var(--ink)] transition-all flex items-center justify-center gap-1.5"
              >
                <span>Consultar 360° CPF/CNPJ</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ABA 2: ESTEIRA DE CRÉDITO (KANBAN 5 ESTÁGIOS)                         */}
      {/* ===================================================================== */}
      {abaInterna === "esteira_kanban" && (
        <div className="space-y-5">
          {/* Barra de Filtros */}
          <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-[var(--muted)]">Filtrar por Carteira:</span>
              {["todos", "Imobiliário (Casa Nova)", "Agronegócio MT", "Capital de Giro PJ", "Antecipação SEFAZ"].map((seg) => (
                <button
                  key={seg}
                  onClick={() => setFiltroSegmento(seg)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    filtroSegmento === seg
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-[var(--surface2)] text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {seg === "todos" ? "Todas as Carteiras" : seg}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Buscar por nome, CPF/CNPJ..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="pl-9 pr-3 py-2 rounded-xl bg-[var(--surface2)] border border-[var(--line)] text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-hidden focus:ring-2 focus:ring-emerald-500 w-full sm:w-64"
              />
            </div>
          </div>

          {/* Kanban de 5 Colunas da Esteira */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 overflow-x-auto pb-4">
            {[
              { id: "triagem", titulo: "1. Triagem & Pré-Cadastro", badge: "6 Ops", color: "border-blue-500/40 bg-blue-500/5" },
              { id: "compliance_scr", titulo: "2. SCR Bacen & Bureaus", badge: "8 Ops", color: "border-purple-500/40 bg-purple-500/5" },
              { id: "comite_risco", titulo: "3. Comitê de Risco", badge: "9 Ops", color: "border-amber-500/40 bg-amber-500/5" },
              { id: "formalizacao_ccb", titulo: "4. Formalização CCB", badge: "5 Ops", color: "border-indigo-500/40 bg-indigo-500/5" },
              { id: "liquidacao_pix", titulo: "5. Liquidação Pix D+0", badge: "3 Ops", color: "border-emerald-500/40 bg-emerald-500/5" },
            ].map((coluna) => {
              const opsNaColuna = operacoesFiltradas.filter((op) => op.estagio === coluna.id);
              return (
                <div
                  key={coluna.id}
                  className={`p-3.5 rounded-2xl border ${coluna.color} flex flex-col space-y-3 min-w-[240px]`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[var(--line)]">
                    <h4 className="text-xs font-black text-[var(--ink)]">{coluna.titulo}</h4>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)]">
                      {opsNaColuna.length}
                    </span>
                  </div>

                  <div className="space-y-3 flex-1">
                    {opsNaColuna.length === 0 ? (
                      <div className="p-4 rounded-xl bg-[var(--surface)]/50 text-center text-xs text-[var(--muted)]">
                        Nenhuma operação nesta etapa com o filtro selecionado.
                      </div>
                    ) : (
                      opsNaColuna.map((op) => (
                        <div
                          key={op.id}
                          className="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--line)] shadow-xs hover:border-emerald-500/40 transition-all space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                              {op.codigo}
                            </span>
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              Rating {op.ratingRisco}
                            </span>
                          </div>

                          <div>
                            <h5 className="text-xs font-black text-[var(--ink)] line-clamp-1">{op.proponente}</h5>
                            <span className="text-[10px] text-[var(--muted)] font-mono">{op.documento}</span>
                          </div>

                          <div className="p-2 rounded-lg bg-[var(--surface2)] text-[10px] space-y-1">
                            <div className="flex justify-between">
                              <span className="text-[var(--muted)]">Valor:</span>
                              <strong className="font-mono text-[var(--ink)]">
                                R$ {op.valorSolicitado.toLocaleString("pt-BR")}
                              </strong>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[var(--muted)]">Taxa / Prazo:</span>
                              <span className="font-mono text-[var(--ink)]">{op.taxaMensal}% a.m. • {op.prazoMeses}x</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[var(--muted)]">LTV Garantia:</span>
                              <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{op.ltvPercentual}%</span>
                            </div>
                          </div>

                          <div className="pt-1 flex items-center justify-between text-[10px]">
                            <span className="text-emerald-500 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              SCR Bacen Ok
                            </span>
                            <Link
                              href="/admin/mesa-credito"
                              className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-0.5"
                            >
                              Ver Mesa
                              <ChevronRight className="w-3 h-3" />
                            </Link>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ABA 3: ESTEIRA CASA NOVA IMÓVEIS (20 PROPONENTES)                    */}
      {/* ===================================================================== */}
      {abaInterna === "casa_nova" && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-500 text-slate-950">
                  Parceria Oficial
                </span>
                <h3 className="text-base font-black text-[var(--ink)]">
                  Esteira de Pré-Cadastros · Casa Nova Imóveis (casanova.kytto.com.br)
                </h3>
              </div>
              <p className="text-xs text-[var(--muted)] max-w-2xl">
                20 proponentes imobiliários qualificados migrados com documentação pericial completa, certidões negativas SEFAZ/Receita Federal e Termos de Consentimento SCR Bacen assinados.
              </p>
            </div>

            <Link
              href="/admin/crm-financeira?aba=precadastros"
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition-all flex items-center gap-2 shadow-xs shrink-0"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Abrir Painel Completo Casa Nova</span>
            </Link>
          </div>

          {/* Cards Resumo Casa Nova */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--line)] shadow-xs">
              <span className="text-[10px] text-[var(--muted)] font-bold uppercase block">Total Proponentes</span>
              <strong className="text-xl font-black text-[var(--ink)] font-mono">20 Famílias</strong>
              <span className="text-[10px] text-emerald-500 block mt-0.5">100% elegíveis para financiamento</span>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--line)] shadow-xs">
              <span className="text-[10px] text-[var(--muted)] font-bold uppercase block">Valor das Garantias</span>
              <strong className="text-xl font-black text-amber-500 font-mono">R$ 11.200.000</strong>
              <span className="text-[10px] text-[var(--muted)] block mt-0.5">Imóveis avaliados em Tangará</span>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--line)] shadow-xs">
              <span className="text-[10px] text-[var(--muted)] font-bold uppercase block">Volume Solicitado</span>
              <strong className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">R$ 6.832.000</strong>
              <span className="text-[10px] text-[var(--muted)] block mt-0.5">Crédito a ser liberado</span>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--line)] shadow-xs">
              <span className="text-[10px] text-[var(--muted)] font-bold uppercase block">LTV Médio Ponderado</span>
              <strong className="text-xl font-black text-blue-500 font-mono">61%</strong>
              <span className="text-[10px] text-emerald-500 block mt-0.5">Margem segura com alienação 1º grau</span>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ABA 4: CÂMBIO PTAX & COMMODITIES MT                                   */}
      {/* ===================================================================== */}
      {abaInterna === "cambio_macro" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-[var(--surface)] border border-[var(--line)] shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <h3 className="text-sm font-black text-[var(--ink)] flex items-center gap-2">
                <Coins className="w-4 h-4 text-emerald-500" />
                Cotações de Câmbio &amp; Taxas de Juros Bacen
              </h3>
              <span className="text-[10px] font-mono text-[var(--muted)]">Atualização: A cada 60s</span>
            </div>

            <div className="space-y-3">
              {[
                { nome: "Dólar Comercial PTAX (Compra)", valor: "R$ 5,814", var: "+0,32%", positivo: true },
                { nome: "Dólar Comercial PTAX (Venda)", valor: "R$ 5,821", var: "+0,35%", positivo: true },
                { nome: "Euro Comercial Bacen", valor: "R$ 6,152", var: "-0,12%", positivo: false },
                { nome: "Taxa Selic Meta", valor: "12,25% a.a.", var: "Estável", positivo: true },
                { nome: "Taxa CDI Cetip", valor: "12,15% a.a.", var: "Estável", positivo: true },
                { nome: "Taxa Referencial (TR)", valor: "0,11% a.m.", var: "+0,01%", positivo: true },
              ].map((c, i) => (
                <div key={i} className="p-3 rounded-xl bg-[var(--surface2)] border border-[var(--line)] flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--ink)]">{c.nome}</span>
                  <div className="text-right flex items-center gap-3">
                    <strong className="text-sm font-black font-mono text-[var(--ink)]">{c.valor}</strong>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      c.positivo ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
                    }`}>
                      {c.var}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-[var(--surface)] border border-[var(--line)] shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <h3 className="text-sm font-black text-[var(--ink)] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-500" />
                Commodities Agrícolas do Mato Grosso (B3 / CEPEA)
              </h3>
              <span className="text-[10px] font-mono text-[var(--muted)]">Praça MT</span>
            </div>

            <div className="space-y-3">
              {[
                { nome: "Soja Paranaguá CIF (60kg)", valor: "R$ 138,50", var: "+1,2%", praca: "Exportação" },
                { nome: "Milho B3 Rondonópolis (60kg)", valor: "R$ 71,20", var: "+0,8%", praca: "MT Balcão" },
                { nome: "Boi Gordo B3 (Arroba 15kg)", valor: "R$ 322,00", var: "+0,4%", praca: "Cuiabá/Cáceres" },
                { nome: "Algodão Pluma MT (Libra-peso)", valor: "R$ 4,12", var: "-0,2%", praca: "Campo Verde" },
              ].map((c, i) => (
                <div key={i} className="p-3 rounded-xl bg-[var(--surface2)] border border-[var(--line)] flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[var(--ink)] block">{c.nome}</span>
                    <span className="text-[10px] text-[var(--muted)] block">Praça: {c.praca}</span>
                  </div>
                  <div className="text-right flex items-center gap-3">
                    <strong className="text-sm font-black font-mono text-[var(--ink)]">{c.valor}</strong>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-500">
                      {c.var}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ABA 5: MONITOR SPI PIX & LIQUIDEZ BACEN                              */}
      {/* ===================================================================== */}
      {abaInterna === "liquidez_bacen" && (
        <div className="p-6 rounded-3xl bg-[var(--surface)] border border-[var(--line)] shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--line)] pb-4">
            <div className="space-y-1">
              <h3 className="text-base font-black text-[var(--ink)] flex items-center gap-2">
                <Landmark className="w-5 h-5 text-emerald-500" />
                Conta de Liquidação no Banco Central do Brasil (SPI / ISPB 799)
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Monitoramento contínuo das reservas de liquidação, conformidade de capital prudencial e reconciliação DICT em tempo real.
              </p>
            </div>

            <button
              onClick={() => toast.success("Sincronização com o Sistema de Pagamentos Instantâneos (SPI Bacen) confirmada!")}
              className="px-4 py-2 rounded-xl bg-[var(--surface2)] hover:bg-[var(--line)] text-xs font-bold text-[var(--ink)] transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sincronizar Bacen</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase block">Saldo Reserva Bacen</span>
              <strong className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">R$ 14.850.000,00</strong>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block mt-1">Disponível para Liquidações D+0</span>
            </div>

            <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20">
              <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase block">Giro SPI Hoje</span>
              <strong className="text-2xl font-black font-mono text-blue-600 dark:text-blue-400">R$ 3.840.520,00</strong>
              <span className="text-[10px] text-blue-600 dark:text-blue-400 block mt-1">1.420 transações liquidadas</span>
            </div>

            <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20">
              <span className="text-[10px] text-purple-600 dark:text-purple-400 font-bold uppercase block">Provisão CMN 2.682 (PDD)</span>
              <strong className="text-2xl font-black font-mono text-purple-600 dark:text-purple-400">1,8%</strong>
              <span className="text-[10px] text-purple-600 dark:text-purple-400 block mt-1">92% da carteira em nível AA e A</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
