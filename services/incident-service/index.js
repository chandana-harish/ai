const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Attempt to load Azure OpenAI client SDK
let OpenAIClient = null;
try {
  const { OpenAIClient: Client } = require('@azure/openai');
  OpenAIClient = Client;
} catch (e) {
  console.log('[Incident Service] Azure OpenAI SDK not loaded.');
}

const app = express();
const PORT = process.env.PORT || 5006;

app.use(cors());
app.use(express.json());

// Azure OpenAI Configuration
const azureOpenAiKey = process.env.AZURE_OPENAI_API_KEY;
const azureOpenAiEndpoint = process.env.AZURE_OPENAI_ENDPOINT;
const azureDeploymentId = process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4';

// In-Memory Incident database seeded with realistic enterprise incidents
const incidents = [
  {
    id: 'inc_101',
    service: 'payment-service',
    severity: 'CRITICAL',
    title: 'OOMKilled - Memory Limit Exceeded',
    symptom: 'Container exited with status 137. Standard health checks failing persistently.',
    logs: 'FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory\n<--- Last few GCs --->\n[1:0x7fb508]   12450 ms: Mark-sweep 63.8 (64.2) -> 63.8 (64.2) MB, 45.2 / 0.0 ms  (average GCT = 24.1 ms) allocation failure; Gc requests latency spike.',
    status: 'Investigating',
    createdAt: new Date(Date.now() - 7200000).toISOString() // 2 hours ago
  },
  {
    id: 'inc_102',
    service: 'auth-service',
    severity: 'HIGH',
    title: 'Database connection timeout spike',
    symptom: 'Auth APIs returning 504 Gateway Timeout. Redis cache-miss rates at 98%.',
    logs: 'MongooseServerSelectionError: connection timed out at connectionPool.js:298:12\n  at processTicksAndRejections (node:internal/process/task_queues:95:5)\n  [WARNING] Max connections pool size of 100 reached. Enqueued requests overflowing backlog.',
    status: 'Resolved',
    createdAt: new Date(Date.now() - 86400000).toISOString() // 1 day ago
  },
  {
    id: 'inc_103',
    service: 'k8s-automation-service',
    severity: 'MEDIUM',
    title: 'Kubernetes Client API throttling warning',
    symptom: 'API server responded with HTTP 429 Too Many Requests on watch loops.',
    logs: 'RequestException: HTTP/1.1 429 Too Many Requests\nHeaders: Retry-After: 30\nBody: {"status":"Failure","message":"Too many requests on endpoint /api/v1/namespaces/default/pods"}',
    status: 'Active',
    createdAt: new Date(Date.now() - 18000000).toISOString() // 5 hours ago
  }
];

// In-memory RCA report storage
const rcaReports = {};

// Route: Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'incident-service',
    aiIntegration: azureOpenAiKey && azureOpenAiEndpoint ? 'Azure OpenAI Active' : 'Rule-Engine Local Analyzer',
    timestamp: new Date()
  });
});

// Route: List all incidents
app.get('/api/incidents', (req, res) => {
  res.json(incidents);
});

// Route: Get single incident
app.get('/api/incidents/:id', (req, res) => {
  const inc = incidents.find(i => i.id === req.params.id);
  if (!inc) return res.status(404).json({ error: 'Incident not found' });
  res.json(inc);
});

// Helper for high-quality deterministic incident reports when offline
const generateDeterministicRca = (incident) => {
  let summary = '';
  let rootCause = '';
  let optimizationReport = '';
  let recommendedFix = '';
  let remediationSuggestion = '';

  if (incident.title.includes('OOMKilled')) {
    summary = `The microservice \`${incident.service}\` terminated abruptly due to memory depletion. The process exceeded its assigned container boundary limits in Kubernetes, resulting in a Sigkill (Exit 137) issued by the Linux kernel Out-Of-Memory Killer.`;
    
    rootCause = `1. **Heap Exhaustion**: The Node.js v8 garbage collector failed to reclaim memory because of persistent open sockets or memory leaks in database cursor handling.
2. **Under-provisioned Resource Bounds**: The container resources spec defines a hard memory limit of \`64Mi\`. Standard Node.js processes require a minimum baseline heap of \`128Mi-256Mi\` during traffic peaks.`;
    
    optimizationReport = `- Increase container memory allocation in Helm values to \`256Mi\` request and \`512Mi\` limit.
- Enable Node.js environment flag \`--max-old-space-size=400\` to allow proper garbage collector headroom inside the container.`;
    
    recommendedFix = `\`\`\`yaml
# Edit kubernetes/helm/values.yaml resources block:
resources:
  requests:
    memory: "256Mi"
    cpu: "100m"
  limits:
    memory: "512Mi"
    cpu: "300m"
\`\`\``;

    remediationSuggestion = `Run the following commands to execute an automated Hot-Patch restart and verify pod status:
\`\`\`bash
kubectl set resources deployment/${incident.service} -c=${incident.service} --limits=memory=512Mi,cpu=300m --requests=memory=256Mi,cpu=100m
kubectl rollout status deployment/${incident.service}
\`\`\``;
  } else if (incident.title.includes('Database')) {
    summary = `The \`${incident.service}\` suffered a cascading failure as database connection sockets exceeded safe threshold limits, yielding general 504 gateway timeouts across APIs.`;
    
    rootCause = `1. **Unclosed Connection Sockets**: Database pools were not being closed inside API routing catch-blocks, causing connection starvation.
2. **Missing Retry Back-offs**: Client requests retried connection targets immediately without exponential back-off jittering, overloading MongoDB sockets.`;
    
    optimizationReport = `- Refactor Mongo pool configuration to use dynamic pooling values (\`maxPoolSize=50\`).
- Implement Redis cache fallback rules to serve lookup requests during database reconnect cycles.`;
    
    recommendedFix = `\`\`\`javascript
// Configure database connection parameters securely:
const dbOptions = {
  maxPoolSize: 50,
  wtimeoutMS: 2500,
  connectTimeoutMS: 5000,
  socketTimeoutMS: 45000,
};
await mongoose.connect(process.env.MONGO_URI, dbOptions);
\`\`\``;

    remediationSuggestion = `Execute database health-check scaling commands to distribute read-load:
\`\`\`bash
# Scale auth service replicas to spread connection spikes
kubectl scale deployment/${incident.service} --replicas=3
\`\`\``;
  } else {
    summary = `The service \`${incident.service}\` suffered high API throttling from the AKS api-server due to high polling frequencies in control loops.`;
    rootCause = `The watch loops are querying Kubernetes namespaces too frequently without a cache informer mechanism.`;
    optimizationReport = `Refactor the control loop to utilize a SharedInformer instead of polling raw API endpoints every 5 seconds.`;
    recommendedFix = `\`\`\`javascript
// Use informers to cache resources locally and listen to changes instead of polling:
const informer = k8s.makeInformer(kubeConfig, '/api/v1/namespaces/default/pods', () => k8sApi.listPodForAllNamespaces());
informer.on('add', (obj) => { console.log('Added:', obj.metadata.name); });
informer.start();
\`\`\``;
    remediationSuggestion = `Restart the deployment to flush enqueued request locks:
\`\`\`bash
kubectl rollout restart deployment/${incident.service}
\`\`\``;
  }

  return {
    incidentId: incident.id,
    severity: incident.severity,
    title: incident.title,
    summary,
    rootCause,
    optimizationReport,
    recommendedFix,
    remediationSuggestion,
    generatedAt: new Date().toISOString(),
    modelUsed: 'DevOps-Telemetry-Analyzer-v2'
  };
};

// Route: Get Root Cause Analysis (RCA) Report for an incident
app.post('/api/incidents/rca/:id', async (req, res) => {
  const incident = incidents.find(i => i.id === req.params.id);
  if (!incident) {
    return res.status(404).json({ error: 'Incident not found' });
  }

  // Return cached report if exists
  if (rcaReports[incident.id]) {
    return res.json(rcaReports[incident.id]);
  }

  // 1. If Azure OpenAI credentials are configured, execute Azure OpenAI Analysis
  if (azureOpenAiKey && azureOpenAiEndpoint && OpenAIClient) {
    try {
      console.log(`[Incident Service] Requesting AI RCA from Azure OpenAI for incident: ${incident.id}`);
      
      const { AzureKeyCredential } = require('@azure/openai');
      const client = new OpenAIClient(azureOpenAiEndpoint, new AzureKeyCredential(azureOpenAiKey));

      const systemPrompt = `You are a Principal Cloud-Native SRE AI specialized in Kubernetes and Azure.
Your task is to analyze application logs and symptoms, and generate a structured JSON Root Cause Analysis (RCA).
You MUST respond with a valid JSON object matching the following structure:
{
  "summary": "Detailed overall summary of what happened in plain terms",
  "rootCause": "Structured root cause bullet points explaining step by step why it failed (Markdown formatting enabled)",
  "optimizationReport": "Detailed architectural suggestions to prevent recurrence (Markdown formatting enabled)",
  "recommendedFix": "Code block (YAML or JavaScript/etc.) representing the exact file patch needed to repair this bug",
  "remediationSuggestion": "Exact shell scripts/kubectl commands to hot-patch this issue on the live cluster (Markdown code blocks allowed)"
}`;

      const userPrompt = `
Analyze the following incident for the microservice: "${incident.service}".
---
Incident Title: ${incident.title}
Severity Level: ${incident.severity}
Observed Symptoms: ${incident.symptom}

Stack Traces & Logs Collected:
${incident.logs}
---
Review and generate the JSON RCA report. Make it extremely technical, accurate, and professional.`;

      const response = await client.getChatCompletions(azureDeploymentId, [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ], {
        responseFormat: { type: "json_object" }
      });

      const choice = response.choices[0];
      const parsedRca = JSON.parse(choice.message.content);

      const finalReport = {
        incidentId: incident.id,
        severity: incident.severity,
        title: incident.title,
        summary: parsedRca.summary,
        rootCause: parsedRca.rootCause,
        optimizationReport: parsedRca.optimizationReport,
        recommendedFix: parsedRca.recommendedFix,
        remediationSuggestion: parsedRca.remediationSuggestion,
        generatedAt: new Date().toISOString(),
        modelUsed: `Azure OpenAI RCA Engine (${azureDeploymentId})`
      };

      rcaReports[incident.id] = finalReport;
      incident.status = 'Resolved';
      return res.json(finalReport);

    } catch (openaiError) {
      console.error('[Incident Service] Azure OpenAI error occurred. Falling back to internal engine:', openaiError.message);
      const fallbackReport = generateDeterministicRca(incident);
      fallbackReport.fallbackNotice = 'Azure OpenAI Service error. Defaulted to rule-engine fallback.';
      rcaReports[incident.id] = fallbackReport;
      incident.status = 'Resolved';
      return res.json(fallbackReport);
    }
  } else {
    // 2. Otherwise run offline deterministic rule engine analysis
    console.log(`[Incident Service] Simulating RCA report offline for incident: ${incident.id}`);
    const report = generateDeterministicRca(incident);
    rcaReports[incident.id] = report;
    incident.status = 'Resolved';
    return res.json(report);
  }
});

app.listen(PORT, () => {
  console.log(`[Incident Intelligence Service] running on port ${PORT}`);
});
