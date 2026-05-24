variable "location" {
  type        = string
  default     = "eastus"
  description = "Primary Azure region for all resources"
}

variable "resource_group_name" {
  type        = string
  default     = "rg-aetherops-production"
  description = "Target Resource Group name"
}

variable "cluster_name" {
  type        = string
  default     = "aks-prod-failure-prediction-cluster"
  description = "Name of the Azure Kubernetes Service cluster"
}

variable "dns_prefix" {
  type        = string
  default     = "aetherops-k8s"
  description = "DNS naming prefix for Kubernetes cluster API server"
}

variable "vm_size" {
  type        = string
  default     = "Standard_D2s_v5"
  description = "Virtual Machine sizes assigned to worker nodes (2 vCPUs, 8GB Ram)"
}

variable "node_count" {
  type        = number
  default     = 3
  description = "Default sizing of the AKS worker node pool"
}

variable "key_vault_sku" {
  type        = string
  default     = "standard"
  description = "Pricing model assigned to Key Vault instance"
}
