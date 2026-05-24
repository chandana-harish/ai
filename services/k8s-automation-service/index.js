const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Attempt to load Kubernetes SDK
let k8s = null;
try {
  k8s = require('@kubernetes/client-node');
} catch (e) {
  console.log('[K8s Automation Service] Kubernetes SDK not loaded, using fallback.');
}

const app = express();
const PORT = process.env.PORT || 5005;

app.use(cors());
app.use(express.json());

// In-Memory Representation of active Canaries and Autonomic Actions
let canaries = [
  {
    id: 'can_1',
    service: 'auth-service',
    stableVersion: 'v1.12.0',
    canaryVersion: 'v1.13.0-rc1',
    trafficWeight: 10, // 10% canary, 90% stable
    status: 'Progressing',
    strategy: 'canary',
    updatedAt: new Date().toISOString()
  }
];

let autoHealingLogs = [
  {
    id: 'heal_1',
    service: 'payment-service',
    podName: 'payment-service-fbc581ca99-xx99',
    reason: 'Detected CrashLoopBackOff due to OOMKilled events',
    action: 'Restarted Pod & Alerted Developer (Adjusted resource requests from 32Mi to 128Mi)',
    timestamp: new Date(Date.now() - 3600000).toISOString() // 1 hour ago
  }
];

// Initialize Kubernetes API client if running inside cluster
let k8sApi = null;
if (k8s) {
  try {
    const kc = new k8s.KubeConfig();
    kc.loadFromDefault();
    k8sApi = kc.makeApiClient(k8s.AppsV1Api);
    console.log('[K8s Automation Service] Loaded KubeConfig successfully');
  } catch (err) {
    console.log('[K8s Automation Service] Failed to load local KubeConfig (Running in Mock API Mode)');
  }
}

// Route: Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'k8s-automation-service',
    kubeContext: k8sApi ? 'Connected to Kubernetes Cluster' : 'Mock Cluster Execution Context',
    timestamp: new Date()
  });
});

// Route: Get active canaries
app.get('/api/k8s/canary', (req, res) => {
  res.json(canaries);
});

// Route: Start canary deployment
app.post('/api/k8s/canary/deploy', (req, res) => {
  const { service, stableVersion, canaryVersion, strategy } = req.body;

  if (!service || !stableVersion || !canaryVersion) {
    return res.status(400).json({ error: 'Missing canary parameters (service, stableVersion, canaryVersion)' });
  }

  const newCanary = {
    id: 'can_' + Math.random().toString(36).substr(2, 9),
    service,
    stableVersion,
    canaryVersion,
    trafficWeight: 10,
    status: 'Progressing',
    strategy: strategy || 'canary',
    updatedAt: new Date().toISOString()
  };

  canaries.push(newCanary);
  console.log(`[K8s Automation Service] Initiated canary deployment for ${service}`);
  res.status(201).json(newCanary);
});

// Route: Adjust traffic weights (Promote Canary)
app.post('/api/k8s/canary/promote/:id', (req, res) => {
  const canary = canaries.find(c => c.id === req.params.id);
  if (!canary) return res.status(404).json({ error: 'Canary deployment not found' });

  const { weight } = req.body;
  if (weight === undefined || weight < 0 || weight > 100) {
    return res.status(400).json({ error: 'Weight must be an integer between 0 and 100' });
  }

  canary.trafficWeight = weight;
  canary.updatedAt = new Date().toISOString();
  
  if (weight === 100) {
    canary.status = 'Completed';
    console.log(`[K8s Automation Service] Canary fully promoted for ${canary.service}. Weight is now 100% stable.`);
  } else {
    console.log(`[K8s Automation Service] Canary traffic weight promoted to ${weight}% for ${canary.service}`);
  }

  res.json(canary);
});

// Route: Trigger manual/automated rollback of canary deployment
app.post('/api/k8s/canary/rollback/:id', (req, res) => {
  const canary = canaries.find(c => c.id === req.params.id);
  if (!canary) return res.status(404).json({ error: 'Canary deployment not found' });

  canary.trafficWeight = 0;
  canary.status = 'RolledBack';
  canary.updatedAt = new Date().toISOString();

  console.log(`[K8s Automation Service] CRITICAL: Triggered rollback for ${canary.service}. Restored 100% traffic to stable version ${canary.stableVersion}`);

  res.json({
    message: 'Canary rolled back immediately. Traffic rerouted entirely to stable release.',
    canary
  });
});

// Route: Get active self-healing logs
app.get('/api/k8s/self-healing', (req, res) => {
  res.json(autoHealingLogs);
});

// Route: Trigger self-healing restart manually
app.post('/api/k8s/self-healing/restart', (req, res) => {
  const { service, podName, reason } = req.body;

  if (!service || !podName) {
    return res.status(400).json({ error: 'Missing self-healing targets (service, podName)' });
  }

  const logEntry = {
    id: 'heal_' + Math.random().toString(36).substr(2, 9),
    service,
    podName,
    reason: reason || 'Manual user-triggered validation repair',
    action: `Graceful pod termination signal dispatched. Spawning new instance of container under namespace default.`,
    timestamp: new Date().toISOString()
  };

  autoHealingLogs.unshift(logEntry);
  console.log(`[K8s Automation Service] Self-healing sequence executed for pod: ${podName}`);
  res.status(201).json({
    message: 'Self-healing trigger dispatched successfully',
    log: logEntry
  });
});

app.listen(PORT, () => {
  console.log(`[Kubernetes Automation Service] running on port ${PORT}`);
});
