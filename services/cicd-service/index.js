const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5002;
const AI_RISK_SERVICE_URL = process.env.AI_RISK_SERVICE_URL || 'http://localhost:5003';

app.use(cors());
app.use(express.json());

// In-Memory Database for Deployments (Seeded with realistic historical pipeline data)
const deployments = [
  {
    id: 'dep_1',
    pipelineId: 'pipe_8821',
    service: 'auth-service',
    env: 'production',
    status: 'succeeded',
    commit: {
      hash: 'a98f42d',
      author: 'Harish Chandana',
      message: 'feat: add role-based authorization verification checks'
    },
    metrics: {
      riskScore: 12,
      analysisTime: '2026-05-20T10:15:30Z'
    },
    buildLogs: 'Step 1/5: Build source code... Success.\nStep 2/5: Linter validation... Passed.\nStep 3/5: Running tests... 48 tests passed.\nStep 4/5: Build Docker image... Success.\nStep 5/5: Push to ACR... Success.',
    k8sConfig: 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: auth-service\nspec:\n  replicas: 3\n  template:\n    spec:\n      containers:\n      - name: auth-service\n        image: predictionregistry.azurecr.io/auth-service:a98f42d\n        resources:\n          limits:\n            cpu: "500m"\n            memory: "512Mi"\n          requests:\n            cpu: "200m"\n            memory: "256Mi"',
    createdAt: '2026-05-20T10:14:00Z',
    finishedAt: '2026-05-20T10:16:10Z'
  },
  {
    id: 'dep_2',
    pipelineId: 'pipe_8829',
    service: 'payment-service',
    env: 'production',
    status: 'failed',
    commit: {
      hash: 'fb518ac',
      author: 'Junior Dev',
      message: 'fix: patch database connection pooling leaks'
    },
    metrics: {
      riskScore: 88,
      analysisTime: '2026-05-22T14:22:15Z'
    },
    buildLogs: 'Step 1/5: Build source... Success.\nStep 2/5: Linter validation... Passed.\nStep 3/5: Running tests... 12 tests failed.\nWARNING: Jest connection leaks detected!\nStep 4/5: Build Docker image... Success.\nStep 5/5: Push to ACR... Success.',
    k8sConfig: 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: payment-service\nspec:\n  replicas: 1\n  template:\n    spec:\n      containers:\n      - name: payment-service\n        image: predictionregistry.azurecr.io/payment-service:fb518ac\n        resources:\n          limits:\n            cpu: "100m"\n            memory: "64Mi"\n          requests:\n            cpu: "50m"\n            memory: "32Mi"',
    createdAt: '2026-05-22T14:20:00Z',
    finishedAt: '2026-05-22T14:23:45Z',
    failureReason: 'CrashLoopBackOff: OOMKilled - Container exceeded memory limits (64Mi)'
  },
  {
    id: 'dep_3',
    pipelineId: 'pipe_8835',
    service: 'inventory-service',
    env: 'production',
    status: 'pending_validation',
    commit: {
      hash: 'd2d140e',
      author: 'Alex DevOps',
      message: 'perf: optimize sql indexing and cluster autoscaler'
    },
    metrics: null,
    buildLogs: 'Step 1/5: Build source... Success.\nStep 2/5: Linter validation... Passed.\nStep 3/5: Running tests... 112 tests passed.\nStep 4/5: Build Docker image... Success.\nStep 5/5: Push to ACR... Success.',
    k8sConfig: 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: inventory-service\nspec:\n  replicas: 2\n  template:\n    spec:\n      containers:\n      - name: inventory-service\n        image: predictionregistry.azurecr.io/inventory-service:d2d140e\n        resources:\n          limits:\n            cpu: "1000m"\n            memory: "1024Mi"\n          requests:\n            cpu: "500m"\n            memory: "512Mi"',
    createdAt: '2026-05-24T22:30:00Z',
    finishedAt: null
  }
];

// Route: Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'cicd-service', timestamp: new Date() });
});

// Route: Get all deployments
app.get('/api/cicd/deployments', (req, res) => {
  res.json(deployments);
});

// Route: Get specific deployment by ID
app.get('/api/cicd/deployments/:id', (req, res) => {
  const dep = deployments.find(d => d.id === req.params.id);
  if (!dep) return res.status(404).json({ error: 'Deployment not found' });
  res.json(dep);
});

// Route: Receive Webhook from pipeline (GitHub / Azure DevOps)
app.post('/api/cicd/webhook', (req, res) => {
  const { pipelineId, service, env, commitHash, author, message, buildLogs, k8sConfig } = req.body;

  if (!service || !env || !commitHash) {
    return res.status(400).json({ error: 'Missing mandatory webhook metadata fields (service, env, commitHash)' });
  }

  const newDeployment = {
    id: 'dep_' + Math.random().toString(36).substr(2, 9),
    pipelineId: pipelineId || 'pipe_' + Math.floor(1000 + Math.random() * 9000),
    service,
    env,
    status: 'pending_validation',
    commit: {
      hash: commitHash.substring(0, 7),
      author: author || 'Automated Pipeline',
      message: message || 'No commit message specified'
    },
    metrics: null,
    buildLogs: buildLogs || 'Build output matches standard Node.js workflow...\nAll integration validations passed.',
    k8sConfig: k8sConfig || `apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: ${service}\nspec:\n  replicas: 2\n  template:\n    spec:\n      containers:\n      - name: ${service}\n        image: predictionregistry.azurecr.io/${service}:${commitHash.substring(0, 7)}`,
    createdAt: new Date().toISOString(),
    finishedAt: null
  };

  deployments.push(newDeployment);
  
  console.log(`[CI/CD Service] Pipeline Webhook Received for deployment: ${newDeployment.id}`);
  
  res.status(201).json({
    message: 'Webhook processed. Deployment queued for pre-release AI validation.',
    deployment: newDeployment
  });
});

// Route: Trigger AI deployment validation manually or via pipeline
app.post('/api/cicd/validate/:id', async (req, res) => {
  const dep = deployments.find(d => d.id === req.params.id);
  if (!dep) {
    return res.status(404).json({ error: 'Deployment not found' });
  }

  dep.status = 'validating';

  try {
    console.log(`[CI/CD Service] Triggering AI pre-deployment risk analysis for ${dep.id}`);
    
    // Call AI Risk Analysis Service
    const response = await axios.post(`${AI_RISK_SERVICE_URL}/api/risk/analyze`, {
      deploymentId: dep.id,
      service: dep.service,
      buildLogs: dep.buildLogs,
      k8sConfig: dep.k8sConfig,
      commit: dep.commit
    });

    const analysis = response.data;
    
    // Update deployment record
    dep.metrics = {
      riskScore: analysis.riskScore,
      analysisTime: new Date().toISOString(),
      report: analysis
    };

    // If Risk Score exceeds safety limit (e.g. 75), mark deployment as aborted
    if (analysis.riskScore >= 75) {
      dep.status = 'failed';
      dep.failureReason = `AI pre-deployment check rejected due to high risk score: ${analysis.riskScore}%. Reason: ${analysis.reasons[0]}`;
    } else {
      dep.status = 'succeeded';
    }
    
    dep.finishedAt = new Date().toISOString();

    res.json({
      message: 'AI deployment analysis completed',
      status: dep.status,
      riskScore: analysis.riskScore,
      analysis
    });

  } catch (error) {
    console.error(`[CI/CD Service] AI Risk analysis call failed:`, error.message);
    dep.status = 'failed';
    dep.failureReason = 'Internal validation subsystem communication timeout';
    dep.finishedAt = new Date().toISOString();
    
    res.status(500).json({
      error: 'Failed to communicate with AI Risk Service',
      details: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`[CI/CD Integration Service] running on port ${PORT}`);
});
