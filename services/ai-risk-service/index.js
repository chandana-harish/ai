const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Attempt to load Azure OpenAI client SDK
let OpenAIClient = null;
try {
  const { OpenAIClient: Client, AzureKeyCredential } = require('@azure/openai');
  OpenAIClient = Client;
} catch (e) {
  console.log('[AI Risk Service] Azure OpenAI SDK not loaded, using structured engine.');
}

const app = express();
const PORT = process.env.PORT || 5003;

app.use(cors());
app.use(express.json());

// Azure OpenAI Credentials
const azureOpenAiKey = process.env.AZURE_OPENAI_API_KEY;
const azureOpenAiEndpoint = process.env.AZURE_OPENAI_ENDPOINT;
const azureDeploymentId = process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4';

// Route: Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'ai-risk-service',
    aiIntegration: azureOpenAiKey && azureOpenAiEndpoint ? 'Azure OpenAI Connected' : 'Rule-Engine Simulation Mode',
    timestamp: new Date()
  });
});

// Helper for deterministic analysis when OpenAI keys are absent
const runDeterministicRiskAnalysis = (service, buildLogs, k8sConfig, commit) => {
  const reasons = [];
  const optimizations = [];
  const scaling = [];
  const rollbacks = [];
  let riskScore = 15; // Base low risk

  // 1. Analyze build logs for error indicators
  if (buildLogs.toLowerCase().includes('warning') || buildLogs.toLowerCase().includes('leak')) {
    riskScore += 25;
    reasons.push('Possible memory leak or reference warnings identified in unit test outputs.');
    optimizations.push('Review Jest garbage collection metrics and clean up open handles in test execution.');
  }
  if (buildLogs.toLowerCase().includes('failed') || buildLogs.toLowerCase().includes('error')) {
    riskScore += 45;
    reasons.push('Unresolved errors flagged during compilation or unit verification testing stages.');
    optimizations.push('Investigate test failure stack traces; ensure compiler checks run with strict flags.');
  }

  // 2. Analyze K8s configurations
  if (k8sConfig) {
    // Check for resources blocks
    if (!k8sConfig.includes('resources:')) {
      riskScore += 30;
      reasons.push('Kubernetes deployment specifies no resource requests or limits (potential resource starvation risk).');
      optimizations.push('Add explicit CPU and memory resource requests/limits to prevent noisy neighbor scenarios.');
    } else {
      // Memory check
      const memLimitMatch = k8sConfig.match(/memory:\s*"?(\d+)(Mi|Gi)"?/);
      if (memLimitMatch) {
        const value = parseInt(memLimitMatch[1]);
        const unit = memLimitMatch[2];
        if (unit === 'Mi' && value < 128) {
          riskScore += 35;
          reasons.push(`Low memory limits assigned (${value}Mi). Highly vulnerable to Out-Of-Memory (OOMKilled) shutdowns.`);
          optimizations.push('Increase memory limit to at least 256Mi to allow Node.js standard heap allocation.');
        }
      }
      
      // Replicas check
      const replicasMatch = k8sConfig.match(/replicas:\s*(\d+)/);
      if (replicasMatch) {
        const count = parseInt(replicasMatch[1]);
        if (count === 1) {
          riskScore += 15;
          reasons.push('Deployment specified with single replica count. Zero-downtime rolling upgrades cannot be guaranteed.');
          scaling.push('Scale replicas configuration to at least 2 or configure HPA to prevent single point of failures.');
        }
      }
    }
  }

  // 3. Analyze commit properties
  if (commit) {
    const author = commit.author || '';
    const message = commit.message || '';
    
    if (author.toLowerCase().includes('junior') || author.toLowerCase().includes('intern')) {
      riskScore += 10;
    }
    if (message.toLowerCase().includes('force') || message.toLowerCase().includes('quick') || message.toLowerCase().includes('bypass')) {
      riskScore += 20;
      reasons.push('Commit message indicates rushed integration or deployment constraints bypassed.');
    }
  }

  // Bound risk score between 5 and 99
  riskScore = Math.min(Math.max(riskScore, 5), 99);

  // Recommendations and Rollbacks based on Risk levels
  if (riskScore >= 75) {
    rollbacks.push('Decline pipeline rollout. Flag critical failure probability in development environment logs.');
    rollbacks.push('Roll back Kubernetes container target tag to last known stable tag.');
    scaling.push('Add Horizontal Pod Autoscaler (HPA) targeting CPU utilization threshold of 75%.');
  } else if (riskScore >= 40) {
    rollbacks.push('Enable canary deployment rollout schema with 10% initial routing stage.');
    optimizations.push('Enable Prometheus active log inspection for continuous Heap dump analysis.');
    scaling.push('Establish a system replica pool of at least 3 active pods across nodes.');
  } else {
    rollbacks.push('Normal rolling update path. Standard readiness probes will automate rollback on traffic errors.');
    optimizations.push('Standard deployment optimizations applied.');
    scaling.push('Leave scaling rules at standard configuration.');
  }

  return {
    deploymentId: 'sim_' + Math.random().toString(36).substr(2, 9),
    riskScore,
    reasons,
    optimizations,
    scaling,
    rollbackSuggestions: rollbacks,
    analyzedAt: new Date().toISOString(),
    modelUsed: 'DevOps-Heuristics-v2.0'
  };
};

// Route: AI Risk analysis request
app.post('/api/risk/analyze', async (req, res) => {
  const { deploymentId, service, buildLogs, k8sConfig, commit } = req.body;

  if (!service || !buildLogs || !k8sConfig) {
    return res.status(400).json({ error: 'Missing analysis details (service, buildLogs, k8sConfig)' });
  }

  // 1. If Azure OpenAI Credentials are present, perform Azure OpenAI analysis
  if (azureOpenAiKey && azureOpenAiEndpoint && OpenAIClient) {
    try {
      console.log(`[AI Risk Service] Initiating Azure OpenAI call for: ${service}`);
      
      const { AzureKeyCredential } = require('@azure/openai');
      const client = new OpenAIClient(azureOpenAiEndpoint, new AzureKeyCredential(azureOpenAiKey));

      const systemPrompt = `You are a Principal DevOps and SRE Intelligence System designed by Microsoft Azure and OpenAI.
Your job is to analyze deployment payloads and output a strict JSON report evaluating pre-deployment risk.
You MUST respond with a valid JSON object matching the following TypeScript model:
{
  "riskScore": number, // 0 to 100 representing probability of failure in production
  "reasons": string[], // List of failure reasons or risks detected
  "optimizations": string[], // Actionable microservice optimization suggestions
  "scaling": string[], // Resource/Horizontal scaling recommendations
  "rollbackSuggestions": string[], // Safe rollback strategy instructions
  "modelUsed": string
}`;

      const userPrompt = `
Analyze this deployment scenario for the service: "${service}".
---
Git Commit details:
${JSON.stringify(commit, null, 2)}

Build & Unit Test Logs:
${buildLogs}

Kubernetes Spec Manifest:
${k8sConfig}
---
Review configurations, memory sizes, replicas, compile warnings, and risk patterns. Deliver the JSON report.`;

      const response = await client.getChatCompletions(azureDeploymentId, [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ], {
        responseFormat: { type: "json_object" }
      });

      const choice = response.choices[0];
      const resultJson = JSON.parse(choice.message.content);
      
      return res.json({
        deploymentId,
        riskScore: resultJson.riskScore || 50,
        reasons: resultJson.reasons || ['Unspecified AI assessment'],
        optimizations: resultJson.optimizations || [],
        scaling: resultJson.scaling || [],
        rollbackSuggestions: resultJson.rollbackSuggestions || [],
        analyzedAt: new Date().toISOString(),
        modelUsed: `Azure OpenAI (${azureDeploymentId})`
      });

    } catch (openaiError) {
      console.error('[AI Risk Service] Azure OpenAI error occurred. Falling back to rule-based engine:', openaiError.message);
      // Fallback to deterministic model if network or authentication failures occur
      const deterministicResult = runDeterministicRiskAnalysis(service, buildLogs, k8sConfig, commit);
      deterministicResult.deploymentId = deploymentId;
      deterministicResult.fallbackNotice = 'Azure OpenAI Service error. Defaulted to rule-engine fallback.';
      return res.json(deterministicResult);
    }
  } else {
    // 2. Otherwise run offline deterministic rule engine analysis
    console.log(`[AI Risk Service] Running in simulation mode (No Azure API Key configured).`);
    const deterministicResult = runDeterministicRiskAnalysis(service, buildLogs, k8sConfig, commit);
    deterministicResult.deploymentId = deploymentId;
    return res.json(deterministicResult);
  }
});

app.listen(PORT, () => {
  console.log(`[AI Risk Analysis Service] running on port ${PORT}`);
});
