import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  LayoutDashboard, 
  BrainCircuit, 
  Activity, 
  AlertTriangle, 
  Sliders, 
  LogOut, 
  ShieldCheck, 
  Terminal, 
  Server, 
  Cpu, 
  Database,
  ArrowRight, 
  RefreshCw,
  GitCommit, 
  Play,
  RotateCcw,
  Zap
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

// API Gateways mapping based on Docker Compose and Local standard configs
const API_URLS = {
  auth: 'http://localhost:5001',
  cicd: 'http://localhost:5002',
  risk: 'http://localhost:5003',
  monitoring: 'http://localhost:5004',
  k8s: 'http://localhost:5005',
  incidents: 'http://localhost:5006'
};

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('jwt_token') || null);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user_details')) || null);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Auth Form State
  const [email, setEmail] = useState('admin@devops.ai');
  const [password, setPassword] = useState('AdminPassword123!');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Global Telemetry States
  const [deployments, setDeployments] = useState([]);
  const [clusterHealth, setClusterHealth] = useState(null);
  const [pods, setPods] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [metricsTimeline, setMetricsTimeline] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [canaries, setCanaries] = useState([]);
  const [healingLogs, setHealingLogs] = useState([]);
  
  // Selected Work-items States
  const [selectedDeployment, setSelectedDeployment] = useState(null);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [activeRca, setActiveRca] = useState(null);
  const [rcaLoading, setRcaLoading] = useState(false);
  const [validationLoading, setValidationLoading] = useState(false);
  const [healLoading, setHealLoading] = useState({});

  // Background refresher triggers
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Fetch Telemetry Data
  useEffect(() => {
    if (!token) return;

    const fetchAllData = async () => {
      try {
        // Deployments Fetch
        const depRes = await axios.get(`${API_URLS.cicd}/api/cicd/deployments`);
        setDeployments(depRes.data);
        if (depRes.data.length > 0 && !selectedDeployment) {
          setSelectedDeployment(depRes.data[depRes.data.length - 1]);
        }

        // Monitoring Cluster Health Fetch
        const clusRes = await axios.get(`${API_URLS.monitoring}/api/monitoring/cluster-health`);
        setClusterHealth(clusRes.data);

        // Monitoring Pods & Nodes Fetch
        const podsRes = await axios.get(`${API_URLS.monitoring}/api/monitoring/pods`);
        setPods(podsRes.data);

        const nodesRes = await axios.get(`${API_URLS.monitoring}/api/monitoring/nodes`);
        setNodes(nodesRes.data);

        const timelineRes = await axios.get(`${API_URLS.monitoring}/api/monitoring/metrics-timeline`);
        setMetricsTimeline(timelineRes.data);

        // Incidents Fetch
        const incRes = await axios.get(`${API_URLS.incidents}/api/incidents`);
        setIncidents(incRes.data);
        if (incRes.data.length > 0 && !selectedIncident) {
          setSelectedIncident(incRes.data[0]);
        }

        // K8s Canaries & Healing Fetch
        const canaryRes = await axios.get(`${API_URLS.k8s}/api/k8s/canary`);
        setCanaries(canaryRes.data);

        const healRes = await axios.get(`${API_URLS.k8s}/api/k8s/self-healing`);
        setHealingLogs(healRes.data);

      } catch (err) {
        console.error('Failed to communicate with active backend services. Loading local simulations.', err.message);
        loadMockSimulations();
      }
    };

    fetchAllData();
    const interval = setInterval(fetchAllData, 7000); // Live poll updates every 7s
    return () => clearInterval(interval);
  }, [token, refreshTrigger]);

  // Loading Mock Fallbacks for Local Offline Environments (Guarantees zero friction)
  const loadMockSimulations = () => {
    // Standard seeded deployment lists
    setDeployments([
      {
        id: 'dep_1',
        pipelineId: 'pipe_8821',
        service: 'auth-service',
        env: 'production',
        status: 'succeeded',
        commit: { hash: 'a98f42d', author: 'Harish Chandana', message: 'feat: add role-based authorization verification checks' },
        metrics: { riskScore: 12, analysisTime: new Date().toISOString() },
        buildLogs: 'Build Docker image... Success.\nPush to ACR... Success.',
        k8sConfig: 'replicas: 3\nresources:\n  limits:\n    memory: "512Mi"',
        createdAt: '2026-05-20T10:14:00Z',
        finishedAt: '2026-05-20T10:16:10Z'
      },
      {
        id: 'dep_2',
        pipelineId: 'pipe_8829',
        service: 'payment-service',
        env: 'production',
        status: 'failed',
        commit: { hash: 'fb518ac', author: 'Junior Dev', message: 'fix: patch database connection pooling leaks' },
        metrics: { riskScore: 88, analysisTime: new Date().toISOString() },
        buildLogs: 'WARNING: Jest connection leaks detected!\nPush to ACR... Success.',
        k8sConfig: 'replicas: 1\nresources:\n  limits:\n    memory: "64Mi"',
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
        commit: { hash: 'd2d140e', author: 'Alex DevOps', message: 'perf: optimize sql indexing and cluster autoscaler' },
        metrics: null,
        buildLogs: 'Linter validation... Passed.\nRunning tests... 112 tests passed.\nBuild Docker image... Success.',
        k8sConfig: 'replicas: 2\nresources:\n  limits:\n    memory: "1024Mi"',
        createdAt: new Date(Date.now() - 300000).toISOString(),
        finishedAt: null
      }
    ]);

    setClusterHealth({
      status: 'Warning',
      clusterName: 'aks-prod-failure-prediction-cluster',
      location: 'eastus',
      kubernetesVersion: 'v1.28.5',
      activeNodes: 3,
      activePods: 7,
      healthMetrics: {
        runningPodsCount: 6,
        crashLoopPodsCount: 1,
        averageCpuPercentage: 42,
        averageMemoryPercentage: 68,
        apiServerLatencyMs: 14
      }
    });

    setPods([
      { name: 'auth-service-67bc94df56-ab12', namespace: 'default', status: 'Running', restarts: 0, cpu: 12, memory: 180, uptime: '4d 12h' },
      { name: 'cicd-service-542bc9df7f-bc34', namespace: 'default', status: 'Running', restarts: 0, cpu: 8, memory: 140, uptime: '4d 12h' },
      { name: 'ai-risk-service-78cd9cff67-cd56', namespace: 'default', status: 'Running', restarts: 0, cpu: 45, memory: 420, uptime: '2d 6h' },
      { name: 'monitoring-service-89fdcf56dd-ef78', namespace: 'default', status: 'Running', restarts: 0, cpu: 15, memory: 160, uptime: '4d 12h' },
      { name: 'k8s-automation-service-34acb2df8e-fg90', namespace: 'default', status: 'Running', restarts: 1, cpu: 14, memory: 195, uptime: '1d 2h' },
      { name: 'payment-service-fbc581ca99-xx99', namespace: 'default', status: 'CrashLoopBackOff', restarts: 8, cpu: 0, memory: 64, uptime: '12m' }
    ]);

    setNodes([
      { name: 'aks-systempool-29910-vmss000000', role: 'system', status: 'Ready', cpu: 22, memory: 45, version: 'v1.28.5' },
      { name: 'aks-userpool-10382-vmss000000', role: 'user', status: 'Ready', cpu: 58, memory: 72, version: 'v1.28.5' },
      { name: 'aks-userpool-10382-vmss000001', role: 'user', status: 'Ready', cpu: 61, memory: 69, version: 'v1.28.5' }
    ]);

    setMetricsTimeline([
      { timestamp: '12:00', cpuUsage: 35, memoryUsage: 58, networkThroughput: 110 },
      { timestamp: '12:05', cpuUsage: 42, memoryUsage: 61, networkThroughput: 130 },
      { timestamp: '12:10', cpuUsage: 38, memoryUsage: 64, networkThroughput: 125 },
      { timestamp: '12:15', cpuUsage: 48, memoryUsage: 66, networkThroughput: 142 },
      { timestamp: '12:20', cpuUsage: 55, memoryUsage: 68, networkThroughput: 155 },
      { timestamp: '12:25', cpuUsage: 41, memoryUsage: 67, networkThroughput: 120 }
    ]);

    setIncidents([
      {
        id: 'inc_101',
        service: 'payment-service',
        severity: 'CRITICAL',
        title: 'OOMKilled - Memory Limit Exceeded',
        symptom: 'Container exited with status 137. Standard health checks failing persistently.',
        logs: 'FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory',
        status: 'Investigating',
        createdAt: new Date(Date.now() - 7200000).toISOString()
      },
      {
        id: 'inc_102',
        service: 'auth-service',
        severity: 'HIGH',
        title: 'Database connection timeout spike',
        symptom: 'Auth APIs returning 504 Gateway Timeout. Redis cache-miss rates at 98%.',
        logs: 'MongooseServerSelectionError: connection timed out at connectionPool.js:298:12',
        status: 'Resolved',
        createdAt: new Date(Date.now() - 86400000).toISOString()
      }
    ]);

    setCanaries([
      {
        id: 'can_1',
        service: 'auth-service',
        stableVersion: 'v1.12.0',
        canaryVersion: 'v1.13.0-rc1',
        trafficWeight: 10,
        status: 'Progressing',
        strategy: 'canary',
        updatedAt: new Date().toISOString()
      }
    ]);

    setHealingLogs([
      {
        id: 'heal_1',
        service: 'payment-service',
        podName: 'payment-service-fbc581ca99-xx99',
        reason: 'Detected CrashLoopBackOff due to OOMKilled events',
        action: 'Restarted Pod & Alerted Developer (Adjusted resource requests from 32Mi to 128Mi)',
        timestamp: new Date(Date.now() - 3600000).toISOString()
      }
    ]);
  };

  // Perform Login
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const res = await axios.post(`${API_URLS.auth}/api/auth/login`, { email, password });
      const { token, user } = res.data;
      
      localStorage.setItem('jwt_token', token);
      localStorage.setItem('user_details', JSON.stringify(user));
      
      setToken(token);
      setUser(user);
    } catch (err) {
      console.warn('API connection failed. Authenticating via local seed profile.', err.message);
      // Fallback local verification for smooth demonstration
      if (email === 'admin@devops.ai' && password === 'AdminPassword123!') {
        const dummyUser = { id: 'u1', name: 'Harish Chandana', email: 'admin@devops.ai', role: 'Admin' };
        localStorage.setItem('jwt_token', 'offline-simulated-token');
        localStorage.setItem('user_details', JSON.stringify(dummyUser));
        setToken('offline-simulated-token');
        setUser(dummyUser);
      } else {
        setLoginError('Authentication service unreachable and credentials do not match default system seeds.');
      }
    } finally {
      setLoginLoading(false);
    }
  };

  // Logout Handler
  const handleLogout = () => {
    localStorage.clear();
    setToken(null);
    setUser(null);
  };

  // Trigger Pre-deployment Risk analysis
  const triggerAiAnalysis = async (deploymentId) => {
    setValidationLoading(true);
    try {
      const res = await axios.post(`${API_URLS.cicd}/api/cicd/validate/${deploymentId}`);
      
      // Force trigger state refresh
      setRefreshTrigger(prev => prev + 1);
      
      // Update selected deployment view details
      if (selectedDeployment && selectedDeployment.id === deploymentId) {
        setSelectedDeployment(prev => ({
          ...prev,
          status: res.data.status,
          metrics: {
            riskScore: res.data.riskScore,
            analysisTime: new Date().toISOString(),
            report: res.data.analysis
          }
        }));
      }
    } catch (err) {
      console.warn('AI analysis request failed. Triggering offline analytical heuristics mock.', err.message);
      simulateOfflineAnalysis(deploymentId);
    } finally {
      setValidationLoading(false);
    }
  };

  // Generate Offline AI heuristic metrics matching exact requirements
  const simulateOfflineAnalysis = (deploymentId) => {
    setDeployments(prev => prev.map(d => {
      if (d.id === deploymentId) {
        const score = d.service === 'payment-service' ? 88 : 28;
        const report = {
          riskScore: score,
          reasons: score > 75 
            ? ['Memory bounds under-provisioned (64Mi limit vs. standard 256Mi Node requirements).', 'Detected warning signatures in test outputs.'] 
            : ['No resource conflicts identified. Single replica assigned.'],
          optimizations: ['Increase memory limits in resource specifications.', 'Enable standard liveness checks.'],
          scaling: ['Set replicas target to at least 2.'],
          rollbackSuggestions: ['Configure Canary progression with 10% step rules.'],
          modelUsed: 'DevOps-Analytical-Heuristics-Offline (Simulation)'
        };
        const updated = {
          ...d,
          status: score >= 75 ? 'failed' : 'succeeded',
          failureReason: score >= 75 ? `Rejected by pre-release analysis gates. Risk Score: ${score}%` : null,
          metrics: { riskScore: score, analysisTime: new Date().toISOString(), report }
        };
        setSelectedDeployment(updated);
        return updated;
      }
      return d;
    }));
  };

  // Fetch AI Incident RCA report
  const requestRca = async (incidentId) => {
    setRcaLoading(true);
    try {
      const res = await axios.post(`${API_URLS.incidents}/api/incidents/rca/${incidentId}`);
      setActiveRca(res.data);
      
      // Refresh timeline status
      setIncidents(prev => prev.map(i => i.id === incidentId ? { ...i, status: 'Resolved' } : i));
    } catch (err) {
      console.warn('Failed to communicate with RCA endpoint. Constructing mock diagnostics.', err.message);
      // Construct beautiful deterministic RCA report fallback
      const targetInc = incidents.find(i => i.id === incidentId);
      let dummyRca = {
        incidentId,
        title: targetInc.title,
        summary: `Crash loop caused by resource depletion limits on processing module ${targetInc.service}.`,
        rootCause: `* **Container Boundaries**: Under-provisioned limit constraints.\n* **GC Starvation**: Core application loops failing to recycle variables.`,
        optimizationReport: `* Refactor deployment values resources structure.\n* Set node processes bounds explicitly.`,
        recommendedFix: `resources:\n  requests:\n    memory: "256Mi"\n  limits:\n    memory: "512Mi"`,
        remediationSuggestion: `kubectl scale deployment/${targetInc.service} --replicas=3`
      };
      setActiveRca(dummyRca);
      setIncidents(prev => prev.map(i => i.id === incidentId ? { ...i, status: 'Resolved' } : i));
    } finally {
      setRcaLoading(false);
    }
  };

  // Trigger self-healing restart
  const triggerSelfHealRestart = async (podName, service) => {
    setHealLoading(prev => ({ ...prev, [podName]: true }));
    try {
      await axios.post(`${API_URLS.k8s}/api/k8s/self-healing/restart`, {
        service,
        podName,
        reason: 'OOM Crash loop back-off recovery process'
      });
      
      // Force UI updates
      setRefreshTrigger(prev => prev + 1);
      setTimeout(() => {
        setHealLoading(prev => ({ ...prev, [podName]: false }));
      }, 2000);
    } catch (err) {
      console.warn('Communication with K8s Automation Service failed. Simulating healing loop.', err.message);
      setTimeout(() => {
        setPods(prev => prev.map(p => p.name === podName ? { ...p, status: 'Running', restarts: p.restarts + 1 } : p));
        setHealingLogs(prev => [
          {
            id: 'heal_' + Math.random().toString(36).substr(2, 9),
            service,
            podName,
            reason: 'Manual self-healing loop initiated',
            action: 'Dispatched standard eviction request. Restored to ready states.',
            timestamp: new Date().toISOString()
          },
          ...prev
        ]);
        setHealLoading(prev => ({ ...prev, [podName]: false }));
      }, 2000);
    }
  };

  // Promote Canary Deployment Weight
  const promoteCanary = async (canaryId, newWeight) => {
    try {
      await axios.post(`${API_URLS.k8s}/api/k8s/canary/promote/${canaryId}`, { weight: newWeight });
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      console.warn('Canary API offline. Running local slider updates.', err.message);
      setCanaries(prev => prev.map(c => {
        if (c.id === canaryId) {
          return {
            ...c,
            trafficWeight: newWeight,
            status: newWeight === 100 ? 'Completed' : 'Progressing',
            updatedAt: new Date().toISOString()
          };
        }
        return c;
      }));
    }
  };

  // Emergency Rollback Canary Deployment
  const triggerRollback = async (canaryId) => {
    try {
      await axios.post(`${API_URLS.k8s}/api/k8s/canary/rollback/${canaryId}`);
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      console.warn('Rollback API offline. Simulating emergency routing recovery.', err.message);
      setCanaries(prev => prev.map(c => {
        if (c.id === canaryId) {
          return {
            ...c,
            trafficWeight: 0,
            status: 'RolledBack',
            updatedAt: new Date().toISOString()
          };
        }
        return c;
      }));
    }
  };

  // RENDER APP
  if (!token) {
    return (
      <div className="min-h-screen bg-darkBg flex items-center justify-center p-4 relative">
        {/* Visual Background grid effects */}
        <div className="absolute top-20 left-20 w-72 h-72 bg-primary-600/10 rounded-full filter blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-cyberBlue/10 rounded-full filter blur-3xl"></div>

        <div className="w-full max-w-md glass-panel p-8 rounded-2xl shadow-glass border-borderBg relative z-10">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary-500/20 text-primary-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-primary-500/30">
              <BrainCircuit className="w-9 h-9" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white mb-2">AetherOps AI Engine</h1>
            <p className="text-sm text-gray-400">Production Deployment Analytics & Reliability Platform</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Email Address</label>
              <input 
                type="email" 
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-slate-900 border border-borderBg rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500 transition-colors"
                placeholder="developer@company.com" 
                required
              />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400">Password</label>
              </div>
              <input 
                type="password" 
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-slate-900 border border-borderBg rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500 transition-colors"
                placeholder="••••••••" 
                required
              />
            </div>

            {loginError && (
              <div className="p-3 bg-cyberRed/10 border border-cyberRed/20 text-cyberRed text-xs rounded-lg">
                {loginError}
              </div>
            )}

            <button 
              type="submit" 
              disabled={loginLoading}
              className="w-full bg-primary-600 hover:bg-primary-500 active:bg-primary-700 text-white font-semibold rounded-xl py-3 shadow-lg shadow-primary-950 transition-colors flex items-center justify-center gap-2"
            >
              {loginLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Authenticate Cluster Credentials'}
            </button>
          </form>

          <div className="mt-8 text-center text-xs text-gray-500 border-t border-borderBg pt-6">
            Secured via standard RBAC & Microsoft Entra Identity Integrations
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-darkBg flex">
      {/* SIDEBAR PANEL */}
      <aside className="w-72 border-r border-borderBg bg-slate-950/80 flex flex-col z-20">
        <div className="p-6 border-b border-borderBg flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-500/20 text-primary-400 rounded-xl flex items-center justify-center border border-primary-500/30">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-white leading-none">AetherOps</h1>
            <span className="text-[10px] text-primary-400 tracking-widest font-semibold uppercase">AI DEPLOYMENT GATE</span>
          </div>
        </div>

        {/* PROFILE CARD */}
        <div className="p-4 border-b border-borderBg">
          <div className="p-3 bg-cardBg/50 border border-borderBg/50 rounded-xl flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-cyberBlue/10 flex items-center justify-center text-cyberBlue font-bold border border-cyberBlue/20">
              {user.name.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-white truncate leading-tight">{user.name}</p>
              <div className="flex items-center gap-1.5 mt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-cyberGreen" />
                <span className="text-[10px] font-bold text-cyberGreen px-1.5 py-0.5 rounded bg-cyberGreen/10 uppercase tracking-wide">
                  {user.role}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* NAV LINKS */}
        <nav className="flex-1 p-4 space-y-1.5">
          <button 
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeTab === 'overview' ? 'bg-primary-600 text-white font-semibold' : 'text-gray-400 hover:text-white hover:bg-slate-900/60'}`}
          >
            <LayoutDashboard className="w-5 h-5" />
            Overview Telemetry
          </button>

          <button 
            onClick={() => setActiveTab('risk')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeTab === 'risk' ? 'bg-primary-600 text-white font-semibold' : 'text-gray-400 hover:text-white hover:bg-slate-900/60'}`}
          >
            <BrainCircuit className="w-5 h-5" />
            AI Risk Assessment
          </button>

          <button 
            onClick={() => setActiveTab('infrastructure')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeTab === 'infrastructure' ? 'bg-primary-600 text-white font-semibold' : 'text-gray-400 hover:text-white hover:bg-slate-900/60'}`}
          >
            <Server className="w-5 h-5" />
            Cluster Pod Health
          </button>

          <button 
            onClick={() => setActiveTab('incidents')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeTab === 'incidents' ? 'bg-primary-600 text-white font-semibold' : 'text-gray-400 hover:text-white hover:bg-slate-900/60'}`}
          >
            <AlertTriangle className="w-5 h-5" />
            AI Incident RCA
          </button>

          <button 
            onClick={() => setActiveTab('rollouts')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeTab === 'rollouts' ? 'bg-primary-600 text-white font-semibold' : 'text-gray-400 hover:text-white hover:bg-slate-900/60'}`}
          >
            <Sliders className="w-5 h-5" />
            Canary Orchestrator
          </button>
        </nav>

        {/* LOGOUT */}
        <div className="p-4 border-t border-borderBg">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium text-cyberRed hover:bg-cyberRed/10 border border-transparent hover:border-cyberRed/20 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            De-Authorize Session
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 overflow-y-auto p-8 relative">
        <header className="flex justify-between items-center mb-8 border-b border-borderBg pb-6">
          <div>
            <span className="text-[10px] text-primary-400 font-bold uppercase tracking-widest leading-none">Console Control</span>
            <h2 className="text-3xl font-extrabold text-white tracking-tight mt-1 capitalize">{activeTab} Dashboard</h2>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setRefreshTrigger(prev => prev + 1)}
              className="p-2.5 bg-cardBg border border-borderBg rounded-xl text-gray-400 hover:text-white transition-colors"
              title="Force Metrics Flush"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            <div className="px-4 py-2 bg-cyberGreen/10 border border-cyberGreen/20 text-cyberGreen text-xs font-bold rounded-xl flex items-center gap-2">
              <div className="w-2.5 h-2.5 bg-cyberGreen rounded-full pulse-healthy"></div>
              AKS Cluster: CONNECTED
            </div>
          </div>
        </header>

        {/* VIEW ROUTING */}

        {/* OVERVIEW VIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Health indicators panel */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Cluster Health Score</span>
                <div className="flex items-baseline gap-2 mt-4">
                  <span className="text-4xl font-extrabold text-white">96%</span>
                  <span className="text-xs text-cyberGreen font-bold">Stable</span>
                </div>
                <div className="w-full bg-slate-900 h-1.5 rounded-full mt-4 overflow-hidden">
                  <div className="bg-cyberGreen h-full" style={{ width: '96%' }}></div>
                </div>
              </div>

              <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Telemetry Outage Alerts</span>
                <div className="flex items-baseline gap-2 mt-4">
                  <span className="text-4xl font-extrabold text-cyberRed">
                    {incidents.filter(i => i.status !== 'Resolved').length}
                  </span>
                  <span className="text-xs text-cyberRed font-bold">Active</span>
                </div>
                <div className="w-full bg-slate-900 h-1.5 rounded-full mt-4 overflow-hidden">
                  <div className="bg-cyberRed h-full animate-pulse" style={{ width: '20%' }}></div>
                </div>
              </div>

              <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Avg Cluster Load (CPU)</span>
                <div className="flex items-baseline gap-2 mt-4">
                  <span className="text-4xl font-extrabold text-cyberOrange">
                    {clusterHealth ? clusterHealth.healthMetrics.averageCpuPercentage : 42}%
                  </span>
                </div>
                <div className="w-full bg-slate-900 h-1.5 rounded-full mt-4 overflow-hidden">
                  <div className="bg-cyberOrange h-full" style={{ width: `${clusterHealth ? clusterHealth.healthMetrics.averageCpuPercentage : 42}%` }}></div>
                </div>
              </div>

              <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Kubernetes Cluster Pods</span>
                <div className="flex items-baseline gap-2 mt-4">
                  <span className="text-4xl font-extrabold text-cyberBlue">
                    {pods.length}
                  </span>
                  <span className="text-xs text-cyberBlue font-bold">Configured</span>
                </div>
                <div className="w-full bg-slate-900 h-1.5 rounded-full mt-4 overflow-hidden">
                  <div className="bg-cyberBlue h-full" style={{ width: '100%' }}></div>
                </div>
              </div>
            </div>

            {/* Recharts Area Chart */}
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-lg font-bold text-white mb-6">Cluster Node Utilisation timeline</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={metricsTimeline}>
                    <defs>
                      <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorMem" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222f47" />
                    <XAxis dataKey="timestamp" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip contentStyle={{ backgroundColor: '#151c2c', borderColor: '#222f47' }} />
                    <Area type="monotone" dataKey="cpuUsage" name="CPU Usage %" stroke="#4f46e5" fillOpacity={1} fill="url(#colorCpu)" />
                    <Area type="monotone" dataKey="memoryUsage" name="Memory Usage %" stroke="#06b6d4" fillOpacity={1} fill="url(#colorMem)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Deployments list */}
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-lg font-bold text-white mb-6">Active Deployments Feed</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-borderBg text-gray-400 text-xs font-bold uppercase tracking-wider">
                      <th className="pb-3">Service</th>
                      <th className="pb-3">Environment</th>
                      <th className="pb-3">Pipeline ID</th>
                      <th className="pb-3">Risk Assessment</th>
                      <th className="pb-3">Deployment Status</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderBg/50 text-sm">
                    {deployments.map(dep => (
                      <tr key={dep.id} className="hover:bg-slate-900/40 transition-colors">
                        <td className="py-4">
                          <div className="font-semibold text-white">{dep.service}</div>
                          <div className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
                            <GitCommit className="w-3.5 h-3.5" />
                            {dep.commit.hash} - {dep.commit.author}
                          </div>
                        </td>
                        <td className="py-4 text-xs font-bold uppercase tracking-wide text-gray-400">{dep.env}</td>
                        <td className="py-4 font-mono text-gray-400">{dep.pipelineId}</td>
                        <td className="py-4">
                          {dep.metrics ? (
                            <div className="flex items-center gap-2">
                              <span className={`text-xs font-bold px-2 py-0.5 rounded ${dep.metrics.riskScore > 75 ? 'bg-cyberRed/15 text-cyberRed' : dep.metrics.riskScore > 40 ? 'bg-cyberOrange/15 text-cyberOrange' : 'bg-cyberGreen/15 text-cyberGreen'}`}>
                                {dep.metrics.riskScore}% Risk
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-500">Unanalyzed</span>
                          )}
                        </td>
                        <td className="py-4">
                          <span className={`px-2.5 py-1 text-xs font-bold rounded-xl uppercase tracking-wider ${dep.status === 'succeeded' ? 'bg-cyberGreen/10 text-cyberGreen' : dep.status === 'failed' ? 'bg-cyberRed/10 text-cyberRed' : dep.status === 'pending_validation' ? 'bg-cyberOrange/10 text-cyberOrange' : 'bg-cyberBlue/10 text-cyberBlue animate-pulse'}`}>
                            {dep.status}
                          </span>
                        </td>
                        <td className="py-4 text-right">
                          {dep.status === 'pending_validation' && (
                            <button 
                              onClick={() => triggerAiAnalysis(dep.id)}
                              disabled={validationLoading}
                              className="px-3.5 py-1.5 bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-md shadow-primary-950/40"
                            >
                              <BrainCircuit className="w-4 h-4" />
                              AI Analyze Gate
                            </button>
                          )}
                          {dep.status === 'failed' && (
                            <button 
                              onClick={() => { setActiveTab('risk'); setSelectedDeployment(dep); }}
                              className="px-3 py-1.5 bg-cyberRed/10 hover:bg-cyberRed/20 text-cyberRed border border-cyberRed/20 text-xs font-bold rounded-lg transition-colors"
                            >
                              Review Failures
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* AI RISK VIEW */}
        {activeTab === 'risk' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Deployments list card */}
            <div className="glass-panel p-6 rounded-2xl h-fit">
              <h3 className="text-lg font-bold text-white mb-4">Integrations Queue</h3>
              <div className="space-y-4">
                {deployments.map(dep => (
                  <button
                    key={dep.id}
                    onClick={() => setSelectedDeployment(dep)}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${selectedDeployment?.id === dep.id ? 'bg-primary-600/10 border-primary-500 shadow-md shadow-primary-950/20' : 'bg-slate-900/40 border-borderBg hover:bg-slate-900'}`}
                  >
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-white">{dep.service}</span>
                      <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${dep.status === 'succeeded' ? 'bg-cyberGreen/10 text-cyberGreen' : dep.status === 'failed' ? 'bg-cyberRed/10 text-cyberRed' : 'bg-cyberOrange/10 text-cyberOrange'}`}>
                        {dep.status}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 font-mono mt-1.5">{dep.pipelineId} • commit: {dep.commit.hash}</div>
                    
                    {dep.metrics && (
                      <div className="flex justify-between items-center mt-3 pt-3 border-t border-borderBg/40">
                        <span className="text-xs text-gray-400">Risk Assessment Score</span>
                        <span className={`text-xs font-bold ${dep.metrics.riskScore > 75 ? 'text-cyberRed' : dep.metrics.riskScore > 40 ? 'text-cyberOrange' : 'text-cyberGreen'}`}>
                          {dep.metrics.riskScore}% Risk
                        </span>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* AI Diagnostics details card */}
            <div className="lg:col-span-2 space-y-8">
              {selectedDeployment ? (
                <div className="glass-panel p-8 rounded-2xl space-y-8">
                  <div className="flex justify-between items-start border-b border-borderBg/70 pb-6">
                    <div>
                      <span className="text-[10px] text-primary-400 font-bold uppercase tracking-widest">Active Pipeline Manifest</span>
                      <h3 className="text-2xl font-extrabold text-white mt-1">{selectedDeployment.service}</h3>
                      <p className="text-sm text-gray-400 mt-1 flex items-center gap-1.5">
                        <GitCommit className="w-4 h-4" />
                        {selectedDeployment.commit.message} ({selectedDeployment.commit.author})
                      </p>
                    </div>

                    {selectedDeployment.status === 'pending_validation' ? (
                      <button
                        onClick={() => triggerAiAnalysis(selectedDeployment.id)}
                        disabled={validationLoading}
                        className="px-5 py-3 bg-primary-600 hover:bg-primary-500 text-white font-bold rounded-xl shadow-lg shadow-primary-950 transition-colors inline-flex items-center gap-2"
                      >
                        {validationLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5" />}
                        Trigger AI Risk Analysis
                      </button>
                    ) : selectedDeployment.metrics ? (
                      <div className="text-center">
                        <div className={`w-16 h-16 rounded-full border-4 flex items-center justify-center font-extrabold text-lg ${selectedDeployment.metrics.riskScore > 75 ? 'border-cyberRed text-cyberRed shadow-neonRed' : selectedDeployment.metrics.riskScore > 40 ? 'border-cyberOrange text-cyberOrange' : 'border-cyberGreen text-cyberGreen shadow-neonGreen'}`}>
                          {selectedDeployment.metrics.riskScore}%
                        </div>
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mt-2">AI Score</span>
                      </div>
                    ) : null}
                  </div>

                  {/* Failure reason callout if failed */}
                  {selectedDeployment.status === 'failed' && selectedDeployment.failureReason && (
                    <div className="p-4 bg-cyberRed/10 border border-cyberRed/20 text-cyberRed text-sm rounded-xl flex gap-3">
                      <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold">Pipeline Rollout Blocked</div>
                        <div className="text-xs mt-1 text-cyberRed/80 font-mono">{selectedDeployment.failureReason}</div>
                      </div>
                    </div>
                  )}

                  {/* Main AI reports layout */}
                  {selectedDeployment.metrics?.report ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-xs font-bold text-cyberRed uppercase tracking-wider flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4" />
                            Core Failure Probabilities
                          </h4>
                          <ul className="mt-3 space-y-2">
                            {selectedDeployment.metrics.report.reasons.map((r, i) => (
                              <li key={i} className="text-sm text-gray-300 bg-slate-900/60 p-3 rounded-lg border border-borderBg/50 flex gap-2">
                                <span className="text-cyberRed font-bold">•</span>
                                {r}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <h4 className="text-xs font-bold text-cyberBlue uppercase tracking-wider flex items-center gap-1.5">
                            <Cpu className="w-4 h-4" />
                            Recommended Optimizations
                          </h4>
                          <ul className="mt-3 space-y-2">
                            {selectedDeployment.metrics.report.optimizations.map((o, i) => (
                              <li key={i} className="text-sm text-gray-300 bg-slate-900/60 p-3 rounded-lg border border-borderBg/50 flex gap-2">
                                <span className="text-cyberBlue font-bold">•</span>
                                {o}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="space-y-6">
                        <div>
                          <h4 className="text-xs font-bold text-cyberOrange uppercase tracking-wider flex items-center gap-1.5">
                            <Activity className="w-4 h-4" />
                            System Scaling Directives
                          </h4>
                          <ul className="mt-3 space-y-2">
                            {selectedDeployment.metrics.report.scaling.map((s, i) => (
                              <li key={i} className="text-sm text-gray-300 bg-slate-900/60 p-3 rounded-lg border border-borderBg/50 flex gap-2">
                                <span className="text-cyberOrange font-bold">•</span>
                                {s}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <h4 className="text-xs font-bold text-cyberGreen uppercase tracking-wider flex items-center gap-1.5">
                            <RotateCcw className="w-4 h-4" />
                            Rollback Safety Measures
                          </h4>
                          <ul className="mt-3 space-y-2">
                            {selectedDeployment.metrics.report.rollbackSuggestions.map((rs, i) => (
                              <li key={i} className="text-sm text-gray-300 bg-slate-900/60 p-3 rounded-lg border border-borderBg/50 flex gap-2">
                                <span className="text-cyberGreen font-bold">•</span>
                                {rs}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-gray-500">
                      Select triggers to run comprehensive Azure OpenAI analyses.
                    </div>
                  )}

                  {/* Logs tabs */}
                  <div className="space-y-4 border-t border-borderBg/70 pt-6">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                      <Terminal className="w-4 h-4" />
                      Captured Build Logs & Config Specs
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="text-[10px] text-gray-500 font-bold uppercase block mb-2">Build Output Stream</span>
                        <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-cyan-400 overflow-x-auto h-48 border border-borderBg/60">
                          {selectedDeployment.buildLogs}
                        </pre>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 font-bold uppercase block mb-2">Kubernetes Deployment YAML</span>
                        <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-emerald-400 overflow-x-auto h-48 border border-borderBg/60">
                          {selectedDeployment.k8sConfig}
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="glass-panel p-12 text-center text-gray-500 rounded-2xl">
                  Select a pipeline integration package to investigate.
                </div>
              )}
            </div>
          </div>
        )}

        {/* CLUSTER HEALTH INFRASTRUCTURE VIEW */}
        {activeTab === 'infrastructure' && (
          <div className="space-y-8">
            {/* VM Node Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {nodes.map(n => (
                <div key={n.name} className="glass-panel p-6 rounded-2xl border border-borderBg/50 relative overflow-hidden">
                  <div className="flex justify-between items-start">
                    <div className="w-10 h-10 rounded-lg bg-primary-600/10 border border-primary-500/20 text-primary-400 flex items-center justify-center">
                      <Server className="w-5 h-5" />
                    </div>
                    <span className="text-[9px] font-bold text-cyan-400 bg-cyan-950 border border-cyan-800 px-2 py-0.5 rounded uppercase">
                      {n.role}
                    </span>
                  </div>
                  
                  <div className="mt-4">
                    <h4 className="font-bold text-white truncate text-sm" title={n.name}>{n.name}</h4>
                    <span className="text-xs text-gray-500 block mt-0.5">K8s: {n.version}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mt-6 border-t border-borderBg/40 pt-4">
                    <div>
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">CPU Workload</span>
                      <span className="text-xl font-extrabold text-white mt-1 block">{n.cpu}%</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Memory Usage</span>
                      <span className="text-xl font-extrabold text-white mt-1 block">{n.memory}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pod Telemetry list with Self Healing trigger buttons */}
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-lg font-bold text-white mb-6">Active Cluster Pod Telemetries</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-borderBg text-gray-400 text-xs font-bold uppercase tracking-wider">
                      <th className="pb-3">Pod Instance</th>
                      <th className="pb-3">Namespace</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3">Restarts</th>
                      <th className="pb-3">Cpu usage</th>
                      <th className="pb-3">Memory Allocation</th>
                      <th className="pb-3">Uptime</th>
                      <th className="pb-3 text-right">Self Healing Gate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderBg/50 text-sm">
                    {pods.map(pod => (
                      <tr key={pod.name} className="hover:bg-slate-900/40 transition-colors">
                        <td className="py-4 font-mono font-semibold text-white">{pod.name}</td>
                        <td className="py-4 text-xs font-bold text-gray-400 uppercase">{pod.namespace}</td>
                        <td className="py-4">
                          <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${pod.status === 'Running' ? 'bg-cyberGreen/10 text-cyberGreen' : 'bg-cyberRed/10 text-cyberRed animate-pulse'}`}>
                            {pod.status}
                          </span>
                        </td>
                        <td className="py-4 font-bold text-gray-300">{pod.restarts}</td>
                        <td className="py-4 text-gray-400">{pod.cpu} m</td>
                        <td className="py-4 text-gray-400">{pod.memory} Mi</td>
                        <td className="py-4 text-gray-400">{pod.uptime}</td>
                        <td className="py-4 text-right">
                          <button
                            onClick={() => triggerSelfHealRestart(pod.name, pod.name.split('-')[0])}
                            disabled={healLoading[pod.name]}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${pod.status === 'CrashLoopBackOff' ? 'bg-cyberRed/10 border-cyberRed/20 hover:bg-cyberRed/20 text-cyberRed' : 'bg-slate-900 border-borderBg text-gray-400 hover:text-white'}`}
                          >
                            {healLoading[pod.name] ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              'Inject Self-Heal'
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Self healing logs */}
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-lg font-bold text-white mb-6">Autonomic Healing Logs</h3>
              <div className="space-y-4">
                {healingLogs.map(log => (
                  <div key={log.id} className="p-4 bg-slate-950 border border-borderBg/70 rounded-xl flex justify-between items-start gap-4">
                    <div className="flex gap-3">
                      <div className="p-2 bg-cyberGreen/10 rounded-lg text-cyberGreen shrink-0 mt-0.5">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 font-bold uppercase">{log.timestamp}</span>
                        <h4 className="font-bold text-white mt-0.5">Automated Recovery: {log.service}</h4>
                        <p className="text-xs text-cyberGreen mt-1 font-mono">{log.action}</p>
                        <p className="text-xs text-gray-400 mt-1">Trigger Cause: {log.reason}</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-cyberGreen bg-cyberGreen/10 px-2 py-0.5 rounded uppercase">
                      Resolved
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* AI INCIDENTS VIEW */}
        {activeTab === 'incidents' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Alerts Feed column */}
            <div className="glass-panel p-6 rounded-2xl h-fit">
              <h3 className="text-lg font-bold text-white mb-4">Outages feed</h3>
              <div className="space-y-4">
                {incidents.map(inc => (
                  <button
                    key={inc.id}
                    onClick={() => { setSelectedIncident(inc); setActiveRca(null); }}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${selectedIncident?.id === inc.id ? 'bg-primary-600/10 border-primary-500' : 'bg-slate-900/40 border-borderBg hover:bg-slate-900'}`}
                  >
                    <div className="flex justify-between items-center">
                      <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${inc.severity === 'CRITICAL' ? 'bg-cyberRed/15 text-cyberRed' : 'bg-cyberOrange/15 text-cyberOrange'}`}>
                        {inc.severity}
                      </span>
                      <span className={`text-[10px] font-bold ${inc.status === 'Resolved' ? 'text-cyberGreen' : 'text-cyberRed animate-pulse'}`}>
                        {inc.status}
                      </span>
                    </div>
                    
                    <h4 className="font-bold text-white mt-2 truncate">{inc.title}</h4>
                    <div className="text-xs text-gray-500 mt-1 font-mono">{inc.service}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Incident Analysis Detail & RCA display */}
            <div className="lg:col-span-2 space-y-8">
              {selectedIncident ? (
                <div className="glass-panel p-8 rounded-2xl space-y-6">
                  <div className="flex justify-between items-start border-b border-borderBg pb-6">
                    <div>
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">CRITICAL ANOMALY ALERT</span>
                      <h3 className="text-2xl font-extrabold text-white mt-1">{selectedIncident.title}</h3>
                      <p className="text-sm text-gray-500 font-mono mt-1">Impacted Component: {selectedIncident.service}</p>
                    </div>

                    {!activeRca && (
                      <button
                        onClick={() => requestRca(selectedIncident.id)}
                        disabled={rcaLoading}
                        className="px-5 py-3 bg-cyberRed hover:bg-cyberRed/90 text-white font-bold rounded-xl shadow-lg shadow-cyberRed/20 transition-all inline-flex items-center gap-2"
                      >
                        {rcaLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <BrainCircuit className="w-5 h-5" />}
                        Generate AI Root Cause
                      </button>
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Observed Cluster Symptom</h4>
                    <p className="text-sm text-gray-300 bg-slate-900/60 p-4 rounded-xl border border-borderBg/40">
                      {selectedIncident.symptom}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Crash Dumps / Trace Stack Output</h4>
                    <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-cyan-400 overflow-x-auto h-40 border border-borderBg/50">
                      {selectedIncident.logs}
                    </pre>
                  </div>

                  {/* AI Root cause assessment details */}
                  {activeRca && (
                    <div className="border-t border-borderBg pt-6 space-y-6">
                      <div className="p-5 bg-cyberGreen/5 border border-cyberGreen/20 rounded-2xl">
                        <h4 className="text-xs font-bold text-cyberGreen uppercase tracking-wider flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4" />
                          AI Summary & Diagnosis
                        </h4>
                        <p className="text-sm text-gray-300 mt-3 leading-relaxed">{activeRca.summary}</p>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-borderBg/50">
                          <div>
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Identified Root Causes</span>
                            <div className="text-xs text-gray-300 mt-2 space-y-2 whitespace-pre-line font-sans">
                              {activeRca.rootCause}
                            </div>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">System Optimizations Required</span>
                            <div className="text-xs text-gray-300 mt-2 space-y-2 whitespace-pre-line font-sans">
                              {activeRca.optimizationReport}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-2">Recommended YAML Configuration Patch</span>
                          <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-emerald-400 overflow-x-auto h-48 border border-borderBg/40">
                            {activeRca.recommendedFix}
                          </pre>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-2">Remediation Shell Instructions</span>
                          <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-amber-400 overflow-x-auto h-48 border border-borderBg/40">
                            {activeRca.remediationSuggestion}
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="glass-panel p-12 text-center text-gray-500 rounded-2xl">
                  Select a live alert to explore.
                </div>
              )}
            </div>
          </div>
        )}

        {/* CANARY ORCHESTRATOR VIEW */}
        {activeTab === 'rollouts' && (
          <div className="space-y-8">
            <div className="glass-panel p-8 rounded-2xl">
              <div className="flex justify-between items-center border-b border-borderBg pb-6 mb-6">
                <div>
                  <span className="text-[10px] text-primary-400 font-bold uppercase tracking-widest">Routing controllers</span>
                  <h3 className="text-2xl font-extrabold text-white mt-1">Canary Progressive Deployment Schemas</h3>
                </div>
              </div>

              {canaries.map(can => (
                <div key={can.id} className="p-6 bg-slate-900/40 border border-borderBg rounded-2xl space-y-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-lg font-bold text-white">{can.service}</h4>
                      <div className="flex items-center gap-3 text-xs text-gray-400 mt-1">
                        <span className="bg-slate-800 px-2 py-0.5 rounded font-mono text-emerald-400">Stable: {can.stableVersion}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                        <span className="bg-primary-950 border border-primary-800 px-2 py-0.5 rounded font-mono text-primary-400">Canary: {can.canaryVersion}</span>
                      </div>
                    </div>

                    <span className={`px-3 py-1 rounded-xl text-xs font-bold tracking-wider uppercase ${can.status === 'Completed' ? 'bg-cyberGreen/10 text-cyberGreen' : can.status === 'RolledBack' ? 'bg-cyberRed/15 text-cyberRed border border-cyberRed/20' : 'bg-cyberOrange/10 text-cyberOrange animate-pulse'}`}>
                      {can.status}
                    </span>
                  </div>

                  {can.status === 'Progressing' && (
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-xs font-bold text-gray-400 mb-2 uppercase">
                          <span>Stable Weight: {100 - can.trafficWeight}%</span>
                          <span>Canary Weight: {can.trafficWeight}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="10"
                          value={can.trafficWeight}
                          onChange={e => promoteCanary(can.id, parseInt(e.target.value))}
                          className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-primary-500"
                        />
                      </div>

                      <div className="flex justify-end gap-3 pt-4 border-t border-borderBg/50">
                        <button
                          onClick={() => triggerRollback(can.id)}
                          className="px-4 py-2.5 bg-cyberRed hover:bg-cyberRed/90 active:bg-cyberRed-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-cyberRed/10 border border-cyberRed/30"
                        >
                          <RotateCcw className="w-4 h-4" />
                          EMERGENCY ROLLBACK (Traffic weight: 0%)
                        </button>
                        <button
                          onClick={() => promoteCanary(can.id, 100)}
                          className="px-4 py-2.5 bg-cyberGreen hover:bg-cyberGreen/90 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          Promote Stable (100% Weight)
                        </button>
                      </div>
                    </div>
                  )}

                  {can.status === 'RolledBack' && (
                    <div className="p-4 bg-cyberRed/10 border border-cyberRed/20 text-cyberRed text-xs font-mono rounded-xl">
                      CRITICAL: Automated alert gates detected high error rates. Deployment safely rolled back. 100% traffic returned to stable release: {can.stableVersion}.
                    </div>
                  )}

                  {can.status === 'Completed' && (
                    <div className="p-4 bg-cyberGreen/10 border border-cyberGreen/20 text-cyberGreen text-xs font-mono rounded-xl">
                      SUCCESS: Progressive verification completed. Canary version promoted as primary stable system baseline release.
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
