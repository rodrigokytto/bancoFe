// Validação completa de ponta a ponta das funcionalidades de Alçada de Crédito & Override de Admin
import assert from 'assert';

const BASE_URL = 'http://127.0.0.1:3000';
const CNPJ_TESTE = '53.338.003/0001-04';
const CNPJ_LIMPO = '53338003000104';

async function rodarValidacao() {
  console.log('🚀 Iniciando Validação Completa de Alçadas de Crédito & Override Admin...\n');

  // 1. Obter cookie de autenticação Admin
  const resHome = await fetch(`${BASE_URL}/`);
  const cookie = resHome.headers.get('set-cookie') || '';
  console.log('✓ 1. Sessão autenticada obtida com sucesso.');

  const headers = {
    'Content-Type': 'application/json',
    'Cookie': cookie,
  };

  // 2. Teste GET /api/admin/consulta-cpf/monitoramento/alcada-credito/bloqueios
  const resBloq = await fetch(`${BASE_URL}/api/admin/consulta-cpf/monitoramento/alcada-credito/bloqueios`, { headers });
  assert.strictEqual(resBloq.status, 200, 'Deve retornar status 200');
  const dataBloq = await resBloq.json();
  assert.strictEqual(dataBloq.sucesso, true, 'Deve ter sucesso: true');
  console.log(`✓ 2. Endpoint de listagem de bloqueios operacional (Total: ${dataBloq.total}).`);

  // 3. Teste POST /api/admin/consulta-cpf/monitoramento/alcada-credito/bloquear-preventivo
  const resAplicar = await fetch(`${BASE_URL}/api/admin/consulta-cpf/monitoramento/alcada-credito/bloquear-preventivo`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      cnpj: CNPJ_TESTE,
      motivo: 'Detecção de penalidade no CEIS/CGU para sócio administrador.',
      alerta: {
        tipo: 'SANCAO_CEIS_INCLUSAO',
        descricao: 'Penalidade de impedimento de licitar e contratar com o Poder Público.',
        razaoSocial: 'EMPRESA VALIDACAO TESTE S.A.',
        detalhesDiff: {
          depois: {
            orgao: 'CGU / Transparência Federal',
            descricao: 'Suspensão pelo prazo de 24 meses.',
            dataPublicacao: '2026-11-25',
            processo: 'PROC-CGU-VALIDA-2026',
          },
        },
      },
    }),
  });
  assert.strictEqual(resAplicar.status, 200, 'Bloqueio preventivo deve retornar 200');
  const dataAplicar = await resAplicar.json();
  assert.strictEqual(dataAplicar.sucesso, true);
  assert.strictEqual(dataAplicar.bloqueio.status, 'BLOQUEADO_PREVENTIVO_SANCAO');
  assert.strictEqual(dataAplicar.bloqueio.ativo, true);
  console.log('✓ 3. Bloqueio preventivo automático aplicado com sucesso com status BLOQUEADO_PREVENTIVO_SANCAO.');

  // 4. Teste GET /api/admin/consulta-cpf/monitoramento/alcada-credito/status/:cnpj
  const resStatus = await fetch(`${BASE_URL}/api/admin/consulta-cpf/monitoramento/alcada-credito/status/${CNPJ_LIMPO}`, { headers });
  assert.strictEqual(resStatus.status, 200);
  const dataStatus = await resStatus.json();
  assert.strictEqual(dataStatus.status, 'BLOQUEADO_PREVENTIVO_SANCAO');
  assert.strictEqual(dataStatus.ativo, true);
  console.log('✓ 4. Status de alçada verificado: Alçada cautelarmente bloqueada por sanção governamental.');

  // 5. Teste rejeição de override sem justificativa mínima
  const resOverrideInvalido = await fetch(`${BASE_URL}/api/admin/consulta-cpf/monitoramento/alcada-credito/aprovar-override`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      cnpj: CNPJ_TESTE,
      justificativa: 'curta',
    }),
  });
  assert.strictEqual(resOverrideInvalido.status, 400, 'Deve rejeitar justificativa insuficiente com 400');
  const dataInvalido = await resOverrideInvalido.json();
  assert.match(dataInvalido.error, /Justificativa formal do Administrador é obrigatória/i);
  console.log('✓ 5. Trava de segurança validada: Override rejeitado com justificativa inferior a 15 caracteres.');

  // 6. Teste POST /api/admin/consulta-cpf/monitoramento/alcada-credito/aprovar-override (com sucesso)
  const resOverrideValido = await fetch(`${BASE_URL}/api/admin/consulta-cpf/monitoramento/alcada-credito/aprovar-override`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      cnpj: CNPJ_TESTE,
      justificativa: 'Comitê Executivo deliberou favoravelmente com mitigação por colateral real equivalente a 200% do limite e certidão judicial em vigor.',
      limiteRestabelecido: 1800000,
      condicoes: ['Apresentação de certidão negativa a cada 30 dias', 'Trava de recebíveis em 100%'],
    }),
  });
  assert.strictEqual(resOverrideValido.status, 200, 'Override deve retornar 200');
  const dataOverride = await resOverrideValido.json();
  assert.strictEqual(dataOverride.sucesso, true);
  assert.strictEqual(dataOverride.bloqueio.status, 'APROVADO_OVERRIDE_ADMIN');
  assert.strictEqual(dataOverride.bloqueio.ativo, false);
  assert.strictEqual(dataOverride.bloqueio.overrideAdmin.limiteRestabelecido, 1800000);
  assert.strictEqual(dataOverride.bloqueio.overrideAdmin.hashAuditoria.length, 64);
  console.log(`✓ 6. Override de Administrador aprovado com sucesso! Hash SHA-256 gerado: ${dataOverride.bloqueio.overrideAdmin.hashAuditoria.substring(0, 16)}...`);

  // 7. Teste Mesa de Crédito: criação de proposta
  const resNovaProp = await fetch(`${BASE_URL}/api/v1/mesa-credito/nova-proposta`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      clienteNome: 'TRANSPORTADORA E LOGISTICA BANCOFE LTDA',
      clienteDocumento: '77.888.999/0001-22',
      clienteTipo: 'PJ',
      rendaMensalDeclarada: 95000,
      patrimonioDeclarado: 5200000,
      empresaOrigemId: 'bancofe_financeira',
      empresaOrigemNome: 'BancoFe — Operações Financeiras & CRM',
      produtoId: 'prod_giro_pj',
      produtoNome: 'Capital de Giro PJ',
      valorSolicitado: 450000,
      prazoMeses: 36,
      sistemaAmortizacao: 'PRICE',
    }),
  });
  assert.strictEqual(resNovaProp.status, 200);
  const dataNovaProp = await resNovaProp.json();
  const propId = dataNovaProp.proposta.id;
  console.log(`✓ 7. Proposta criada na Mesa de Crédito (ID: ${propId}, Protocolo: ${dataNovaProp.proposta.codigoProtocolo}).`);

  // 8. Teste Mesa de Crédito: bloquear proposta por sanção
  const resBloqMesa = await fetch(`${BASE_URL}/api/v1/mesa-credito/bloquear-sancao`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      documento: '77.888.999/0001-22',
      fonte: 'CEIS / CGU',
      orgao: 'Controladoria-Geral da União',
      descricao: 'Apontamento sancionador governamental detectado em auditoria.',
    }),
  });
  assert.strictEqual(resBloqMesa.status, 200);
  const dataBloqMesa = await resBloqMesa.json();
  assert.strictEqual(dataBloqMesa.totalBloqueadas >= 1, true);
  console.log('✓ 8. Proposta na Mesa de Crédito bloqueada preventivamente com status BLOQUEADO_PREVENTIVO_SANCAO.');

  // 9. Teste Mesa de Crédito: trava contra emissão de CCB para proposta bloqueada
  const resCcbBloqueada = await fetch(`${BASE_URL}/api/v1/mesa-credito/emitir-ccb/${propId}`, {
    method: 'POST',
    headers,
  });
  assert.strictEqual(resCcbBloqueada.status, 500, 'Deve rejeitar emissão de CCB com erro 500');
  const dataCcbBloq = await resCcbBloqueada.json();
  assert.match(dataCcbBloq.erro, /alçada bloqueada preventivamente por sanção/i);
  console.log('✓ 9. Trava de emissão de CCB validada: Emissão rejeitada cautelarmente por sanção governamental ativa.');

  // 10. Teste Mesa de Crédito: Aprovação de Override por Administrador
  const resOverrideMesa = await fetch(`${BASE_URL}/api/v1/mesa-credito/override-admin`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      id: propId,
      justificativa: 'Aprovação executiva extraordinária mediante oferecimento de colateral fiduciário com LTV de 40% e termo de adesão ao comitê de compliance.',
      novoValorAprovado: 400000,
      condicoes: ['Averbação de alienação fiduciária em até 10 dias'],
      operadorNome: 'Rodrigo Gonçalves (Administrador Geral)',
    }),
  });
  assert.strictEqual(resOverrideMesa.status, 200);
  const dataOverrideMesa = await resOverrideMesa.json();
  assert.strictEqual(dataOverrideMesa.sucesso, true);
  assert.strictEqual(dataOverrideMesa.proposta.status, 'APROVADO_OVERRIDE_ADMIN');
  console.log('✓ 10. Override de Administrador aprovado na Mesa de Crédito com parecer formal registrado.');

  // 11. Teste Mesa de Crédito: Emissão de CCB liberada após override
  const resCcbLiberada = await fetch(`${BASE_URL}/api/v1/mesa-credito/emitir-ccb/${propId}`, {
    method: 'POST',
    headers,
  });
  assert.strictEqual(resCcbLiberada.status, 200);
  const dataCcbLib = await resCcbLiberada.json();
  assert.strictEqual(dataCcbLib.sucesso, true);
  assert.strictEqual(dataCcbLib.proposta.status, 'FORMALIZADO_CCB');
  assert.match(dataCcbLib.proposta.numeroCcbDigital, /^CCB-BFE-/);
  assert.strictEqual(dataCcbLib.proposta.hashCcbSha256.length, 64);
  console.log(`✓ 11. CCB Digital emitida com sucesso após override! Número: ${dataCcbLib.proposta.numeroCcbDigital}, SHA-256: ${dataCcbLib.proposta.hashCcbSha256.substring(0, 16)}...`);

  // 12. Teste SSR Mesa de Crédito
  const resSsr = await fetch(`${BASE_URL}/ssr/mesa-credito`, { headers });
  assert.strictEqual(resSsr.status, 200);
  const htmlSsr = await resSsr.text();
  assert.match(htmlSsr, /Mesa de Crédito/i);
  assert.match(htmlSsr, /modalOverrideAdmin/i);
  console.log('✓ 12. Cockpit SSR da Mesa de Crédito renderizado com modal de Override de Administrador ativo.');

  console.log('\n======================================================');
  console.log('🎉 TODOS OS 12 TESTES DE VALIDAÇÃO PASSARAM COM SUCESSO!');
  console.log('======================================================\n');
}

rodarValidacao().catch((err) => {
  console.error('❌ Erro na validação:', err);
  process.exit(1);
});
