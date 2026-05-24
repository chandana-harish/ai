# AetherOps - AI-Powered Deployment Failure Prediction & DevOps Intelligence Platform

AetherOps is an enterprise-grade, cloud-native DevOps reliability platform designed to predict and prevent Kubernetes workload deployment failures *before* they are released into production. By correlating Git commits, build logs, resource thresholds, and historical metrics, the platform uses **Azure OpenAI Service (GPT-4)** to gate deployments, execute automated self-healing, and conduct intelligent Root Cause Analysis (RCA).

---

## 1. System Architecture Design

AetherOps uses a highly decoupled microservices architecture running on **Azure Kubernetes Service (AKS)**, backed by **Azure OpenAI Service**, **MongoDB**, and **Azure Service Bus**.

### Architectural Flowchart
```mermaid
graph TD
    User([Platform Engineer / Git Push]) -->|HTTPS| Ingress[NGINX Ingress Controller]
    
    subgraph AKS Cluster Cluster
        Ingress -->|/api/auth| AuthSvc[Authentication Service]
        Ingress -->|/api/cicd| CicdSvc[CI/CD Integration Service]
        Ingress -->|/api/risk| AiRiskSvc[AI Risk Analysis Service]
        Ingress -->|/api/monitoring| MonSvc[Monitoring & Metrics Service]
        Ingress -->|/api/k8s| K8sSvc[Kubernetes Automation Service]
        Ingress -->|/api/incidents| IncSvc[Incident Intelligence Service]
        
        %% Messaging Broker
        CicdSvc -->|Publish Trigger| MsgBus[(Azure Service Bus)]
        MsgBus -->|Consume Event| AiRiskSvc
        MsgBus -->|Auto Healing Directives| K8sSvc
        
        %% Backend Engines
        AiRiskSvc -->|Verify Manifests| OpenAi[Azure OpenAI Service]
        IncSvc -->|Generate RCA Logs| OpenAi
        K8sSvc -->|Orchestrate canaries| K8sApi[AKS API Server]
        MonSvc -->|Scrape metrics| Prom[Prometheus Server]
    end

    subgraph Data Layer
        AuthSvc --> DB[(MongoDB)]
        CicdSvc --> DB
        AiRiskSvc --> DB
    end
```

---

## 2. Core Architectural Explanations

### A. AKS Architecture & Networking
The production environment is provisioned via **Terraform** using **Azure CNI (Advanced Networking)**:
* **System Node Pool**: Hosts core system infrastructure pods (CoreDNS, Nginx Ingress, Azure Monitor metrics collectors) to guarantee control-plane stability.
* **User Node Pool**: Parameterized dynamically (Standard_D2s_v5 VMs) with Horizontal Autoscaler scaling from 2 to 5 nodes. Serves AetherOps application microservices.
* **Ingress Networking**: Integrated Nginx Ingress controller backed by an Azure Application Gateway acting as a Web Application Firewall (WAF) to block malicious HTTP payloads.

### B. Microservices Communication Model
A hybrid communication strategy ensures system resiliency:
* **Synchronous REST APIs**: Employed for user authentication, fetching metrics timeline graphs, and real-time dashboard updates.
* **Asynchronous Event-Driven Messaging**: Pipeline events (e.g. `deployment.triggered`) are dispatched to **Azure Service Bus**. Microservices consume these events concurrently to decouple heavy processing (like AI analysis or log diagnostics) from the main API loops.

### C. AI Failure Prediction Workflow
1. A Git push triggers the **CI/CD Pipeline** (GitHub Actions / Azure DevOps).
2. The pipeline compiles and archives build outputs and linter checks.
3. Before pushing to production, the pipeline hits the **AetherOps CI/CD Integration Service**.
4. The **AI Risk Analysis Service** correlates the proposed Kubernetes Deployment YAML, Git diff changes, and historical pod metrics, formulating a structured prompt for **Azure OpenAI GPT-4**.
5. The AI returns a structured JSON payload detailing:
   * **0-100% Risk Score**: Outlining probability of failure.
   * **Probable Failure Reasons**: e.g., memory limits too low for the new dependency imports.
   * **Directives**: Specific replica configurations and rolling update parameters.
6. If the score exceeds 75%, the pipeline halts and rejects the deployment.

### D. Autonomic Self-Healing & Autoscaling
The **Kubernetes Automation Service** maintains active watchers on the AKS API:
* **CrashLoopBackOff Watcher**: Inspects pod status. On crash detection, it extracts container logs and pushes them to the **Incident Intelligence Service** which invokes OpenAI to analyze the crash and write the exact hot-patch commands.
* **Automated Rollback**: Canary releases are managed progressively (e.g. 10% traffic). If live latency metrics or telemetry reports spike, the system automatically reroutes 100% traffic back to the stable release.

---

## 3. Directory Layout

```text
/
├── services/
│   ├── auth-service/                  # JWT auth & RBAC provider (Port 5001)
│   ├── cicd-service/                  # Webhook receiver & event router (Port 5002)
│   ├── ai-risk-service/               # OpenAI pre-deployment risk analyzer (Port 5003)
│   ├── monitoring-service/            # Cluster metrics aggregator & timeline provider (Port 5004)
│   ├── k8s-automation-service/        # Canary routing, self-healing controller (Port 5005)
│   └── incident-service/              # Outage detector & RCA generator (Port 5006)
├── frontend/                          # React + Tailwind CSS Dashboard (Port 3000 -> Nginx 80)
├── terraform/                         # IaC modules for Azure (AKS, ACR, Key Vault, OpenAI)
├── kubernetes/
│   ├── base/                          # Declarative base YAML manifests (aetherops-base.yaml)
│   └── helm/                          # Parameterized multi-env Helm chart templates
├── pipelines/                         # GitHub Actions & Azure DevOps YAML workflows
└── docs/                              # Detailed deployment guides
```

---

## 4. REST API Documentation

### 🔑 Authentication Service (`auth-service`)
* `POST /api/auth/register`
  * Registers a new cluster engineer profile.
  * Body: `{"name": "String", "email": "String", "password": "String", "role": "Admin|DevOps|Developer|Viewer"}`
* `POST /api/auth/login`
  * Body: `{"email": "String", "password": "String"}`
  * Returns: `{"token": "JWT_TOKEN", "user": { ... }}`
* `GET /api/auth/users`
  * Retrieves all system profiles. Requires **Admin** or **DevOps** role tokens.

### ⛓️ CI/CD Integration Service (`cicd-service`)
* `POST /api/cicd/webhook`
  * Webhook hook for pipeline executors.
  * Body: `{"service": "String", "env": "String", "commitHash": "String", "buildLogs": "String", "k8sConfig": "String"}`
* `POST /api/cicd/validate/:id`
  * Triggers AI risk analysis for a queued deployment.
  * Returns: `{"status": "succeeded|failed", "riskScore": 12, "analysis": { ... }}`

### 🧠 AI Risk Analysis Service (`ai-risk-service`)
* `POST /api/risk/analyze`
  * Request pre-deployment Azure OpenAI check.
  * Body: `{"service": "String", "buildLogs": "String", "k8sConfig": "String", "commit": "Object"}`

### 📊 Monitoring Service (`monitoring-service`)
* `GET /api/monitoring/cluster-health`
  * Overall health percentages, active counts, and API response latencies.
* `GET /api/monitoring/metrics-timeline`
  * Returns timeline arrays for telemetry graph visualization.

### ☸️ Kubernetes Automation Service (`k8s-automation-service`)
* `POST /api/k8s/canary/promote/:id`
  * Body: `{"weight": 0-100}` - Sets Canary split.
* `POST /api/k8s/canary/rollback/:id`
  * Immediate emergency route rollback to stable tag version.

---

## 5. Local Setup & Verification Guide

You can launch and explore the **entire platform** locally using Docker Compose. Out of the box, all services are configured with elegant **heuristic analytical fallbacks** so they run beautifully offline without requiring active Azure OpenAI endpoints!

### Run Locally with Docker Compose:
1. Ensure Docker Desktop is running.
2. In the root directory, launch the compose stack:
   ```bash
   docker-compose up --build
   ```
3. Once running, access the services:
   * **React Dashboard**: `http://localhost:3000`
   * **Auth API**: `http://localhost:5001`
   * **CI/CD API**: `http://localhost:5002`
   * **AI Risk API**: `http://localhost:5003`
   * **Telemetry metrics**: `http://localhost:5004`
4. **Log in** to the dashboard using the default seeded cluster DevOps profile:
   * **Email**: `admin@devops.ai`
   * **Password**: `AdminPassword123!`

---

## 6. Cloud Production Deployment Guide

To deploy the infrastructure and application into your corporate Azure subscription:

### 1. Provision Azure Infrastructure via Terraform
```bash
cd terraform
terraform init
terraform plan -out=tfplan
terraform apply tfplan
```
*Note: Make sure to capture the outputs (e.g. `openai_endpoint` and `key_vault_uri`).*

### 2. Connect Kubernetes context
```bash
az aks get-credentials --resource-group rg-aetherops-production --name aks-prod-failure-prediction-cluster
```

### 3. Deploy via Helm Charts
Create a custom production values file `prod-values.yaml` containing your Azure credentials:
```yaml
secrets:
  azureOpenAiKey: "YOUR-AZURE-OPENAI-KEY"
  azureOpenAiEndpoint: "YOUR-AZURE-OPENAI-ENDPOINT"
```
Deploy the chart to the cluster:
```bash
cd ../kubernetes/helm
helm upgrade --install aetherops ./ \
  --namespace aetherops \
  --create-namespace \
  -f values.yaml \
  -f prod-values.yaml
```

---

## 7. Production Best Practices
1. **Managed Identities**: All pods use Azure Pod Identity (Workload Identity) to pull secrets from Azure Key Vault, eliminating hardcoded environment credentials.
2. **Network Isolation**: Restrict AKS API server public access. Use Private Endpoints within the VNet.
3. **OpenAI Cost Gates**: Implement caching in the AI Risk service to prevent repetitive OpenAI completions on unchanged Docker configurations.
4. **HPA Scaling Safety**: Ensure minimum readiness checks on HPAs to avoid rolling updates terminating stable pod instances prematurely.
