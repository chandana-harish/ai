const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5004;

app.use(cors());
app.use(express.json());

// In-Memory status representation (dynamic simulation parameters)
let clusterStatus = 'Healthy';
let nodes = [
  { name: 'aks-systempool-29910-vmss000000', role: 'system', status: 'Ready', cpu: 22, memory: 45, version: 'v1.28.5' },
  { name: 'aks-userpool-10382-vmss000000', role: 'user', status: 'Ready', cpu: 58, memory: 72, version: 'v1.28.5' },
  { name: 'aks-userpool-10382-vmss000001', role: 'user', status: 'Ready', cpu: 61, memory: 69, version: 'v1.28.5' }
];

let pods = [
  { name: 'auth-service-67bc94df56-ab12', namespace: 'default', status: 'Running', restarts: 0, cpu: 12, memory: 180, uptime: '4d 12h' },
  { name: 'cicd-service-542bc9df7f-bc34', namespace: 'default', status: 'Running', restarts: 0, cpu: 8, memory: 140, uptime: '4d 12h' },
  { name: 'ai-risk-service-78cd9cff67-cd56', namespace: 'default', status: 'Running', restarts: 0, cpu: 45, memory: 420, uptime: '2d 6h' },
  { name: 'monitoring-service-89fdcf56dd-ef78', namespace: 'default', status: 'Running', restarts: 0, cpu: 15, memory: 160, uptime: '4d 12h' },
  { name: 'k8s-automation-service-34acb2df8e-fg90', namespace: 'default', status: 'Running', restarts: 1, cpu: 14, memory: 195, uptime: '1d 2h' },
  { name: 'incident-service-90cdbd78ee-gh12', namespace: 'default', status: 'Running', restarts: 0, cpu: 25, memory: 280, uptime: '4d 12h' },
  { name: 'payment-service-fbc581ca99-xx99', namespace: 'default', status: 'CrashLoopBackOff', restarts: 8, cpu: 0, memory: 64, uptime: '12m' }
];

// Helper to generate dynamic series metrics for timeline graphs
const generateMetricsTimeline = (datapoints = 15) => {
  const timeline = [];
  const now = new Date();
  
  for (let i = datapoints - 1; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 60000); // 1-minute intervals
    
    // Add realistic CPU/Memory jittering
    const baseCpu = 40 + Math.sin(i * 0.5) * 10 + Math.random() * 5;
    const baseMemory = 62 + Math.cos(i * 0.5) * 4 + Math.random() * 2;
    const networkRate = 120 + Math.sin(i * 0.8) * 40 + Math.random() * 10;
    
    timeline.push({
      timestamp: time.toISOString().substring(11, 16), // Format: HH:MM
      cpuUsage: parseFloat(baseCpu.toFixed(1)),
      memoryUsage: parseFloat(baseMemory.toFixed(1)),
      networkThroughput: parseFloat(networkRate.toFixed(1))
    });
  }
  return timeline;
};

// Route: Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'monitoring-service', timestamp: new Date() });
});

// Route: Get cluster health summaries
app.get('/api/monitoring/cluster-health', (req, res) => {
  const healthyPods = pods.filter(p => p.status === 'Running').length;
  const crashLoopPods = pods.filter(p => p.status === 'CrashLoopBackOff').length;
  
  // Calculate average CPU and Memory of active nodes
  const avgCpu = Math.round(nodes.reduce((sum, n) => sum + n.cpu, 0) / nodes.length);
  const avgMemory = Math.round(nodes.reduce((sum, n) => sum + n.memory, 0) / nodes.length);

  res.json({
    status: crashLoopPods > 0 ? 'Warning' : 'Healthy',
    clusterName: 'aks-prod-failure-prediction-cluster',
    location: 'eastus',
    kubernetesVersion: 'v1.28.5',
    activeNodes: nodes.length,
    activePods: pods.length,
    healthMetrics: {
      runningPodsCount: healthyPods,
      crashLoopPodsCount: crashLoopPods,
      averageCpuPercentage: avgCpu,
      averageMemoryPercentage: avgMemory,
      apiServerLatencyMs: 14
    }
  });
});

// Route: Get nodes details
app.get('/api/monitoring/nodes', (req, res) => {
  // Update VMSS CPU and memory randomly to simulate real monitoring activity
  const updatedNodes = nodes.map(n => ({
    ...n,
    cpu: Math.min(Math.max(n.cpu + Math.floor(Math.random() * 9) - 4, 10), 95),
    memory: Math.min(Math.max(n.memory + Math.floor(Math.random() * 5) - 2, 20), 95)
  }));
  nodes = updatedNodes;
  res.json(nodes);
});

// Route: Get pods metrics
app.get('/api/monitoring/pods', (req, res) => {
  // Update container pod parameters periodically to simulate live CPU/Memory utilization
  const updatedPods = pods.map(p => {
    if (p.status === 'CrashLoopBackOff') {
      return p;
    }
    return {
      ...p,
      cpu: Math.min(Math.max(p.cpu + Math.floor(Math.random() * 5) - 2, 2), 85),
      memory: Math.min(Math.max(p.memory + Math.floor(Math.random() * 11) - 5, 50), 600)
    };
  });
  pods = updatedPods;
  res.json(pods);
});

// Route: Get real-time charts timeline metric data
app.get('/api/monitoring/metrics-timeline', (req, res) => {
  const timelineData = generateMetricsTimeline(15);
  res.json(timelineData);
});

app.listen(PORT, () => {
  console.log(`[Monitoring & Metrics Service] running on port ${PORT}`);
});
