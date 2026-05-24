# AetherOps - Enterprise Cloud Deployment Guide

This guide details the step-by-step procedure for deploying the **AetherOps AI Deployment Failure Prediction Platform** to a production Microsoft Azure subscription.

---

## 1. Prerequisites Checklist
Ensure the following tools are installed and authenticated on your local machine or build runner:
- **Azure CLI** (>= 2.50.0)
- **Terraform** (>= 1.5.0)
- **kubectl** (>= 1.28.0)
- **Helm** (>= 3.12.0)
- An active **Azure Subscription** with permissions to create Resource Groups, Managed Identities, AKS Clusters, and Cognitive Services.

---

## 2. Authentication & Shell Setup

First, log in to your Azure account and select the target subscription:
```bash
# Log in to Azure
az login

# List subscriptions
az account list --output table

# Set active subscription
az account set --subscription "YOUR_SUBSCRIPTION_ID"
```

---

## 3. Infrastructure Provisioning (Terraform)

Navigate to the `terraform/` directory and initiate provisioning:
```bash
cd terraform

# Format and validate configurations
terraform fmt
terraform validate

# Initialize providers
terraform init

# Generate deployment dry-run execution plan
terraform plan -out=tfplan

# Apply the plan
terraform apply tfplan
```
Once completed, Terraform will output variables. Take note of:
- `aks_cluster_name`
- `container_registry_login_server`
- `key_vault_uri`
- `openai_endpoint`

---

## 4. ACR Container Image Preparation

Log in to your Azure Container Registry (ACR) and push your Docker containers. Run the following command from the root of the project:
```bash
cd ..

# Retrieve your ACR login server
ACR_LOGIN_SERVER=$(cd terraform && terraform output -raw container_registry_login_server)

# Log in to ACR
az acr login --name $ACR_LOGIN_SERVER

# Loop and build/tag/push each service container
SERVICES=(auth-service cicd-service ai-risk-service monitoring-service k8s-automation-service incident-service)

for SERVICE in "${SERVICES[@]}"; do
  echo "=== Building & Pushing $SERVICE ==="
  docker build -t $ACR_LOGIN_SERVER/$SERVICE:latest ./services/$SERVICE
  docker push $ACR_LOGIN_SERVER/$SERVICE:latest
done

# Build and Push React Frontend
echo "=== Building & Pushing Frontend ==="
docker build -t $ACR_LOGIN_SERVER/frontend:latest ./frontend
docker push $ACR_LOGIN_SERVER/frontend:latest
```

---

## 5. Kubernetes & Helm Chart Installation

First, connect your local `kubectl` to the newly provisioned AKS cluster:
```bash
CLUSTER_NAME=$(cd terraform && terraform output -raw aks_cluster_name)
RG_NAME=$(cd terraform && terraform output -raw resource_group_name)

az aks get-credentials --resource-group $RG_NAME --name $CLUSTER_NAME
```

Now, deploy the application using the dynamic Helm chart under `kubernetes/helm`:
```bash
cd kubernetes/helm

# Retrieve OpenAI details from Terraform state
OPENAI_ENDPOINT=$(cd ../../terraform && terraform output -raw openai_endpoint)
# Since the primary key is sensitive, fetch it explicitly
OPENAI_KEY=$(az cognitiveServices account keys list --name $(cd ../../terraform && terraform state show azurerm_cognitive_account.openai | grep 'name ' | head -n 1 | cut -d'"' -f2) --resource-group $RG_NAME --query "key1" -o tsv)

# Deploy to 'aetherops' namespace
helm upgrade --install aetherops ./ \
  --namespace aetherops \
  --create-namespace \
  --set global.registry=$ACR_LOGIN_SERVER \
  --set secrets.azureOpenAiKey=$OPENAI_KEY \
  --set secrets.azureOpenAiEndpoint=$OPENAI_ENDPOINT
```

---

## 6. Accessing the Dashboard UI

Once deployed, retrieve the external IP address of the Ingress Controller:
```bash
kubectl get ingress aetherops-ingress -n aetherops
```
Update your corporate DNS records to map to this IP, or add it to your local `/etc/hosts` file for testing:
```text
EXTERNAL_IP  aetherops.company.com
```
Navigate to `http://aetherops.company.com` to access the dashboard!

---

## 7. Verification & Troubleshooting Checks

### Check Pod Status:
Ensure all pods are in the `Running` state:
```bash
kubectl get pods -n aetherops
```

### Inspect Pod Logs:
In case of any service connection failures:
```bash
kubectl logs -l app=ai-risk-service -n aetherops --tail=100
```

### Inspect Ingress Controller Annotations:
Verify ingress controller binding works correctly:
```bash
kubectl describe ingress aetherops-ingress -n aetherops
```
