import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, detectSecrets, resolveZellaSourcePath } from '../lib.mjs';

export const INT_GENERATED_DIR = path.join(ROOT_DIR, 'docs', 'generated', 'integrations');

const EXTERNAL_INTEGRATIONS = [
  {
    id: 'sap-faturamento-nodered',
    name: 'SAP Faturamento via Node-RED (Rodoviário & Ferroviário)',
    externalSystem: 'SAP ERP / Middleware Node-RED',
    category: 'HTTP_REST',
    direction: 'BIDIRECTIONAL',
    ownerModule: 'Integracao / Processos',
    state: 'ACTIVE_IN_CODE',
    clients: ['API/SmartZ.API/Services/Integracao/NodeRedFaturamentoSapClient.cs', 'API/SmartZ.API/Services/Integracao/OrdemPesagemIntegracaoSapClient.cs'],
    workers: ['ProcessarOutboxFaturamentoSapWorker', 'ProcessarOutboxFaturamentoFerroviarioSapWorker', 'ReconciliacaoFaturamentoSapFerroviarioWorker'],
    endpoints: ['/api/v1/FaturamentoSap', '/api/v1/CriarSolicitacaoFaturamentoSapFerroviario', '/api/v1/IntegracaoParceirosSap'],
    configKeys: ['IntegraSAP', 'HashIntegracao', 'NodeRedFaturamentoSap'],
    authMechanism: 'Header/Token + HashIntegracao (configurado por ambiente)',
    resilience: 'Outbox transacional (DispararEventoOutbox) + Worker de reconciliação + Timeout infinito no client HTTP',
    observability: 'FaturamentoSapLogsEndpoints, FaturamentoSapFerroviarioLogsEndpoints, CorrelationIdPropagationHandler',
    modularizationLink: 'Central de Integrações / FuncionalidadesEstabelecimento',
  },
  {
    id: 'rumo-logistica',
    name: 'Rumo Logística (Ferroviário)',
    externalSystem: 'Rumo Malha Ferroviária',
    category: 'HTTP_REST',
    direction: 'OUTBOUND',
    ownerModule: 'Integracao / Processos (Transbordo)',
    state: 'ACTIVE_IN_CODE',
    clients: ['API/SmartZ.API/Services/Integracao/RumoIntegracaoClient.cs'],
    workers: ['EnvioRumoOutboxWorker'],
    endpoints: ['/api/v1/RumoLogs'],
    configKeys: ['IntegracaoRumo'],
    authMechanism: 'OAuth2 Client Credentials (ClientCredentialsTokenClient)',
    resilience: 'Outbox transacional (EnvioRumoOutboxWorker)',
    observability: 'RumoLogsEndpoints + Serilog + CorrelationId',
    modularizationLink: 'Central de Integrações',
  },
  {
    id: 'saomartinho-frota',
    name: 'São Martinho — Cadastros de Frota',
    externalSystem: 'API Externa São Martinho',
    category: 'HTTP_REST',
    direction: 'OUTBOUND',
    ownerModule: 'Integracao / Frota',
    state: 'CONDITIONALLY_ENABLED',
    clients: ['API/SmartZ.API/Services/Integracao/SaomartinhoCadastroFrotaClient.cs'],
    workers: ['ProcessarCadastroFrotaSaomartinhoWorker'],
    endpoints: ['/api/v1/SaomartinhoCadastrosFrotaLogs'],
    configKeys: ['Integracao:saomartinho:*'],
    authMechanism: 'BearerLoginAuthHandler (login dinâmico em saomartinho.Login)',
    resilience: 'AddStandardResilienceHandler (15s attempt / 45s total / circuit breaker 50% / retry desativado especificamente para saomartinho)',
    observability: 'SaomartinhoCadastrosFrotaLogsEndpoints + Serilog',
    modularizationLink: 'Central de Integrações',
  },
  {
    id: 'bembrasil-external-api',
    name: 'BemBrasil — API Externa Genérica',
    externalSystem: 'API Externa BemBrasil',
    category: 'HTTP_REST',
    direction: 'BIDIRECTIONAL',
    ownerModule: 'Integracao',
    state: 'CONDITIONALLY_ENABLED',
    clients: ['API/SmartZ.Data/HttpRequests/ExternalApiHttpClient.cs', 'API/SmartZ.Data/HttpRequests/Handlers/Responses/BemBrasilResponseHandler.cs'],
    workers: [],
    endpoints: ['/api/v1/IntegraAgendamento', '/api/v2/IntegraAgendamento'],
    configKeys: ['Integracao:BemBrasil:*'],
    authMechanism: 'BearerLoginAuthHandler / NoOpAuthHandler conforme AuthType',
    resilience: 'AddStandardResilienceHandler (3 retries exponenciais 2s, 15s attempt, 45s total, Circuit Breaker 50% / 60s)',
    observability: 'LogIntegracaoEndpoints + CorrelationIdPropagationHandler',
    modularizationLink: 'Central de Integrações',
  },
  {
    id: 'blip-whatsapp',
    name: 'Blip / WhatsApp (Mensageria & Autoatendimento)',
    externalSystem: 'Take Blip / WhatsApp Business API',
    category: 'HTTP_REST',
    direction: 'BIDIRECTIONAL',
    ownerModule: 'Configuracao (Mensageria / Escalation) / IA (Autoatendimento)',
    state: 'ACTIVE_IN_CODE',
    clients: ['API/SmartZ.Data/External/Messaging/BlipWhatsAppMessageTransport.cs', 'API/SmartZ.Data/External/Messaging/WhatsAppSender.cs'],
    workers: ['OutboxMensageriaWorker', 'DisparoMensageriaWorker'],
    endpoints: ['/api/v1/IntegracaoBlipAutoatendimento', '/api/v1/Mensageria'],
    configKeys: ['Blip:*', 'Autoatendimento:Blip:*'],
    authMechanism: 'Header Authorization Key (resolvido via ConfigurationSecretResolver)',
    resilience: 'OutboxMensageria + Timeout 20s + AllowAutoRedirect=false + ProviderEndpointPolicy (anti-SSRF) + RateLimit 30 req/min no inbound Blip',
    observability: 'MensageriaObservabilityRepository + MensageriaBacklogMetricsWorker + Central de Escalation',
    modularizationLink: 'Central de Escalation (Canais) + FuncionalidadesEstabelecimento (Autoatendimento)',
  },
  {
    id: 'smtp-email',
    name: 'Servidor SMTP Corporativo (E-mail)',
    externalSystem: 'Provedor SMTP Configurado',
    category: 'SMTP',
    direction: 'OUTBOUND',
    ownerModule: 'Configuracao (Mensageria / Escalation / Segurança)',
    state: 'ACTIVE_IN_CODE',
    clients: ['API/SmartZ.Data/External/Messaging/SmtpMessageTransport.cs', 'API/SmartZ.Data/External/Clients/EmailDeliveryClient.cs'],
    workers: ['DisparoMensageriaWorker', 'NotificacaoEscalationEmailWorker', 'AvisoExpiracaoSenhaWorker'],
    endpoints: ['/api/v1/Mensageria', '/api/v1/MensageriaAdmin'],
    configKeys: ['EmailSettings:*', 'SMTP:*'],
    authMechanism: 'SMTP UserName/Password + SSL/TLS (EnableSsl)',
    resilience: 'OutboxMensageria + Polling 1 min (NotificacaoEscalationEmailWorker)',
    observability: 'MensageriaObservabilityRepository + Serilog',
    modularizationLink: 'Central de Escalation (Canais)',
  },
  {
    id: 'zeca-ia',
    name: 'ZECA — Assistente de IA e Access Tickets',
    externalSystem: 'Serviço Externo ZECA IA',
    category: 'HTTP_REST',
    direction: 'BIDIRECTIONAL',
    ownerModule: 'IA',
    state: 'ACTIVE_IN_CODE',
    clients: ['API/SmartZ.Data/External/Clients/ZecaChatClient.cs', 'API/SmartZ.Data/External/Clients/ZecaAccessTicketClient.cs'],
    workers: [],
    endpoints: ['/api/v1/ZecaProxy', '/api/v1/ZecaAccessTicket', '/api/v1/Chat', '/api/v1/IaConsulta'],
    configKeys: ['Zeca:BaseUrl', 'Zeca:ZellaBaseUrl', 'Zeca:ClientId', 'WEB:iaZeca'],
    authMechanism: 'Access Tickets efêmeros (ADR-2026-10-zeca-access-tickets) + JWT',
    resilience: 'ZecaProxy timeout 5 min (ResilienceHandler removido para streaming), ZecaChat 3 min, AccessTicket 15s + ZecaMaintenanceCache',
    observability: 'Serilog + OpenTelemetry + CorrelationIdPropagationHandler',
    modularizationLink: 'Perfis IA / FuncionalidadesEstabelecimento',
  },
  {
    id: 'document-ocr',
    name: 'Serviço de OCR de Documentos',
    externalSystem: 'Serviço Externo Document OCR',
    category: 'HTTP_REST',
    direction: 'OUTBOUND',
    ownerModule: 'Documentos',
    state: 'CONDITIONALLY_ENABLED',
    clients: ['API/SmartZ.Data/External/Clients/DocumentOcrClient.cs'],
    workers: [],
    endpoints: ['/api/v1/Documentos'],
    configKeys: ['DocumentOcr:Enabled', 'DocumentOcr:BaseUrl', 'DocumentOcr:TimeoutSeconds'],
    authMechanism: 'HTTP interno / AllowAutoRedirect=false / UseCookies=false',
    resilience: 'Timeout controlado por CancellationToken (HttpClient InfiniteTimeSpan, ResilienceHandler removido)',
    observability: 'Serilog + CorrelationIdPropagationHandler',
    modularizationLink: 'FuncionalidadesEstabelecimento (Leitura OCR)',
  },
  {
    id: 'datavalid-serpro',
    name: 'DataValid (Serpro — Validação Biométrica/Cadastral)',
    externalSystem: 'Serpro DataValid API',
    category: 'HTTP_REST',
    direction: 'OUTBOUND',
    ownerModule: 'Integracao / Frota (Motorista)',
    state: 'CONDITIONALLY_ENABLED',
    clients: ['API/SmartZ.API/Services/Integracao/DataValidClient.cs'],
    workers: [],
    endpoints: ['/api/v1/Facial'],
    configKeys: ['DataValid:ConsumerKey', 'DataValid:ConsumerSecret'],
    authMechanism: 'OAuth2 Client Credentials (ConsumerKey / ConsumerSecret)',
    resilience: 'HttpClient padrão via IHttpClientFactory',
    observability: 'Serilog + CorrelationIdPropagationHandler',
    modularizationLink: 'FuncionalidadesEstabelecimento (Validação Facial/Motorista)',
  },
  {
    id: 'sefaz-nfe-cte',
    name: 'SEFAZ (Consulta NF-e e CT-e)',
    externalSystem: 'SEFAZ / Webservices Fiscais',
    category: 'SOAP',
    direction: 'OUTBOUND',
    ownerModule: 'Integracao / Documentos',
    state: 'IMPLEMENTED_NOT_CONFIRMED_ACTIVE',
    clients: ['API/SmartZ.Data/External/Clients/SefazNfeClient.cs', 'API/SmartZ.Data/External/Clients/SefazCteClient.cs'],
    workers: [],
    endpoints: ['/api/v1/IntegraOrdemPesagem'],
    configKeys: ['Certificados/Configuração fiscal em banco'],
    authMechanism: 'Certificado digital ICP-Brasil (quando configurado)',
    resilience: 'Sem Polly explícito no client (validação no handler)',
    observability: 'LogIntegracaoEndpoints + Serilog',
    modularizationLink: 'FuncionalidadesEstabelecimento (Validação NF-e/CT-e)',
  },
  {
    id: 'conecta-checklist',
    name: 'Conecta Checklist (Checklist Externo)',
    externalSystem: 'API Externa Conecta Checklist',
    category: 'HTTP_REST',
    direction: 'BIDIRECTIONAL',
    ownerModule: 'Processos (Checklists)',
    state: 'ACTIVE_IN_CODE',
    clients: ['API/SmartZ.Data/External/Clients/ExternalConectaChecklistClient.cs'],
    workers: ['ValidacaoChecklistWorker', 'ReconciliacaoChecklistVagaoWorker', 'ReenvioChecklistVagaoWorker'],
    endpoints: ['/api/v1/ChecklistVagao'],
    configKeys: ['ExtApi:BaseUrl', 'ExtApi:TokenUrl', 'Checklist:*'],
    authMechanism: 'Bearer Token via ExtApi:TokenUrl (Email/Password)',
    resilience: 'Timeout 2 min + Workers dedicados de reconciliação e reenvio',
    observability: 'LogChecklistAgendamentoEndpoints + Serilog',
    modularizationLink: 'Central de Integrações / FuncionalidadesEstabelecimento',
  },
  {
    id: 'zio-telemetria',
    name: 'ZIO (Telemetria e Indicadores de Pátio/IoT)',
    externalSystem: 'Serviço ZIO IoT',
    category: 'HTTP_REST',
    direction: 'BIDIRECTIONAL',
    ownerModule: 'Integracao / Dashboards / IoT',
    state: 'ACTIVE_IN_CODE',
    clients: ['API/SmartZ.Data/Repository/ZIO/ZioRepository.cs'],
    workers: [],
    endpoints: ['/api/v1/Zio'],
    configKeys: ['ZIO:Url'],
    authMechanism: 'Configuração por URL interna',
    resilience: 'Sem Polly explícito no ZioRepository',
    observability: 'Serilog + LogIntegracao',
    modularizationLink: 'Central de Integrações',
  },
  {
    id: 'automacao-balanca-tolflux-tulha',
    name: 'Automação de Pátio, Balança, Tolflux, Tulha e Impressora de Tickets',
    externalSystem: 'Equipamentos de Balança, Tolflux, Tulha, Monitor Automação e Impressora',
    category: 'DEVICE',
    direction: 'BIDIRECTIONAL',
    ownerModule: 'Balanca / Processos / IoT',
    state: 'ACTIVE_IN_CODE',
    clients: [
      'API/SmartZ.API/Services/Integracao/TolfluxClient.cs',
      'API/SmartZ.API/Services/Integracao/TulhaClient.cs',
      'API/SmartZ.Data/External/Clients/MonitorAutomacaoClient.cs',
      'API/SmartZ.API/Services/Impressao/TicketPrinterClient.cs',
    ],
    workers: [],
    endpoints: ['/api/v1/RegistroPeso', '/api/v1/OrdensPesagem', '/api/v1/TicketImpressao'],
    configKeys: ['UrlControladorBalanca', 'WEB:urlBalanca'],
    authMechanism: 'Rede industrial local (AllowAutoRedirect=false em Tolflux/Tulha)',
    resilience: 'Timeout 15s (Tolflux/Tulha) e 5s (MonitorAutomacao)',
    observability: 'LogOrdemPesagemEndpoints + LogComandoAutonomo',
    modularizationLink: 'FuncionalidadesEstabelecimento / TicketImpressao',
  },
  {
    id: 'talend-contratos',
    name: 'Talend — Integração de Contratos (Inbound)',
    externalSystem: 'Talend ESB / ETL',
    category: 'WEBHOOK',
    direction: 'INBOUND',
    ownerModule: 'Integracao / Logistica',
    state: 'ACTIVE_IN_CODE',
    clients: ['API/SmartZ.API/Endpoints/Integracao/Talend/Contratos/TalendContratosEndpoints.cs'],
    workers: [],
    endpoints: ['/api/v1/Talend/Contratos'],
    configKeys: ['AuthenticationSettings / Claims de integração'],
    authMechanism: 'JWT Bearer / Claims',
    resilience: 'Validação FluentValidation + ProblemDetails',
    observability: 'LogIntegracaoEndpoints + Serilog',
    modularizationLink: 'Central de Integrações',
  },
  {
    id: 'smartz-log-externo',
    name: 'SmartZLogClient (Envio de Logs Externo)',
    externalSystem: 'Serviço LogsSmartz',
    category: 'HTTP_REST',
    direction: 'OUTBOUND',
    ownerModule: 'Observability',
    state: 'CONDITIONALLY_ENABLED',
    clients: ['API/SmartZ.Data/External/Clients/SmartZLogClient.cs'],
    workers: [],
    endpoints: [],
    configKeys: ['LogsSmartz:Url', 'LogsSmartz:TipoLog'],
    authMechanism: 'URL interna configurada',
    resilience: 'Fire-and-forget / tratamento de erro no client',
    observability: 'Serilog interno',
    modularizationLink: 'Nenhuma',
  },
  {
    id: 'esri-arcgis-maps',
    name: 'Esri ArcGIS (Mapas no Frontend WEB)',
    externalSystem: 'ArcGIS Location Services',
    category: 'SDK',
    direction: 'OUTBOUND',
    ownerModule: 'WEB (Logística / Localização)',
    state: 'ACTIVE_IN_CODE',
    clients: ['WEB/src/environments/environment.common.ts'],
    workers: [],
    endpoints: [],
    configKeys: ['WEB:esriApiKey'],
    authMechanism: 'API Key embutida no bundle Angular (pública client-side)',
    resilience: 'SDK client-side',
    observability: 'Console / GlobalErrorHandler WEB',
    modularizationLink: 'Nenhuma',
  },
  {
    id: 'entra-id-sso',
    name: 'Microsoft Entra ID (SSO Corporativo)',
    externalSystem: 'Microsoft Entra ID (Azure AD)',
    category: 'SDK',
    direction: 'BIDIRECTIONAL',
    ownerModule: 'Seguranca / Autenticacao',
    state: 'CONDITIONALLY_ENABLED',
    clients: ['WEB/src/environments/environment.common.ts'],
    workers: [],
    endpoints: ['/api/v1/Autenticacao'],
    configKeys: ['WEB:entra.clientId', 'WEB:entra.tenantId', 'WEB:entra.apiScope'],
    authMechanism: 'OAuth 2.0 / OIDC',
    resilience: 'Fallback para autenticação padrão JWT',
    observability: 'Serilog + Auditoria Sessao',
    modularizationLink: 'modoAutenticacao',
  },
];

export function buildIntegrationCatalog(options = {}) {
  const zellaRoot = options.sourcePath ?? resolveZellaSourcePath();

  const integrations = EXTERNAL_INTEGRATIONS.map((item) => {
    const verifiedClients = item.clients.map((c) => ({
      path: c,
      exists: fs.existsSync(path.join(zellaRoot, c)),
    }));
    const existingCount = verifiedClients.filter((c) => c.exists).length;
    return {
      ...item,
      verifiedClients,
      coverageStatus: existingCount === verifiedClients.length ? 'MAPPED' : existingCount > 0 ? 'PARTIALLY_MAPPED' : 'UNRESOLVED',
    };
  });

  const dependencies = integrations.map((i) => ({
    integrationId: i.id,
    name: i.name,
    ownerModule: i.ownerModule,
    category: i.category,
    direction: i.direction,
    state: i.state,
    workers: i.workers,
    endpoints: i.endpoints,
    modularizationLink: i.modularizationLink,
  }));

  const configLinks = integrations.map((i) => ({
    integrationId: i.id,
    name: i.name,
    configKeys: i.configKeys,
    authMechanism: i.authMechanism,
  }));

  const catalogPayload = {
    generatedAt: new Date().toISOString(),
    summary: {
      totalIntegrations: integrations.length,
      activeInCode: integrations.filter((i) => i.state === 'ACTIVE_IN_CODE').length,
      conditionallyEnabled: integrations.filter((i) => i.state === 'CONDITIONALLY_ENABLED').length,
      implementedNotConfirmed: integrations.filter((i) => i.state === 'IMPLEMENTED_NOT_CONFIRMED_ACTIVE').length,
      mapped: integrations.filter((i) => i.coverageStatus === 'MAPPED').length,
    },
    integrations,
  };

  if (!options.dryRun) {
    fs.mkdirSync(INT_GENERATED_DIR, { recursive: true });
    fs.writeFileSync(path.join(INT_GENERATED_DIR, 'integration-catalog.json'), JSON.stringify(catalogPayload, null, 2));
    fs.writeFileSync(path.join(INT_GENERATED_DIR, 'integration-dependencies.json'), JSON.stringify({ generatedAt: new Date().toISOString(), dependencies }, null, 2));
    fs.writeFileSync(path.join(INT_GENERATED_DIR, 'integration-configuration-links.json'), JSON.stringify({ generatedAt: new Date().toISOString(), configLinks }, null, 2));
  }

  return { catalog: catalogPayload, dependencies, configLinks };
}

export function validateIntegrationCatalog(dir = INT_GENERATED_DIR) {
  const errors = [];
  for (const f of ['integration-catalog.json', 'integration-dependencies.json', 'integration-configuration-links.json']) {
    const full = path.join(dir, f);
    if (!fs.existsSync(full)) {
      errors.push(`Catálogo de integrações ausente: ${f}`);
      continue;
    }
    const raw = fs.readFileSync(full, 'utf8');
    for (const leak of detectSecrets(raw)) {
      errors.push(`Possível segredo em ${f}: ${leak}`);
    }
  }
  if (errors.length === 0) {
    const cat = JSON.parse(fs.readFileSync(path.join(dir, 'integration-catalog.json'), 'utf8'));
    const ids = new Set();
    for (const item of cat.integrations) {
      if (ids.has(item.id)) errors.push(`ID duplicado no catálogo de integrações: ${item.id}`);
      ids.add(item.id);
    }
  }
  return { errors };
}

if (process.argv[1]?.endsWith('scan-integrations.mjs')) {
  if (process.argv.includes('--validate')) {
    const res = validateIntegrationCatalog();
    if (res.errors.length > 0) {
      for (const e of res.errors) console.error(`[docs:integrations:validate] ERROR: ${e}`);
      process.exit(1);
    }
    console.log('[docs:integrations:validate] OK: catálogo de integrações externas íntegro e sem segredos.');
  } else {
    const { catalog } = buildIntegrationCatalog();
    console.log(
      `[docs:integrations:scan] OK: ${catalog.summary.totalIntegrations} integrações (${catalog.summary.activeInCode} ativas no código, ${catalog.summary.conditionallyEnabled} condicionais, ${catalog.summary.mapped} mapeadas).`,
    );
  }
}
