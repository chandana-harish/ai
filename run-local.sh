#!/bin/bash

# AetherOps Platform - Local Host Startup Script
# This script starts all backend microservices and the Vite React frontend on your local host using Node.js.

PID_FILE=".aetherops.pids"
echo "" > $PID_FILE

# Function to clean up on exit
cleanup() {
    echo "Stopping all AetherOps services..."
    if [ -f $PID_FILE ]; then
        while read -r pid; do
            if [ -n "$pid" ]; then
                kill $pid 2>/dev/null
            fi
        done < $PID_FILE
        rm -f $PID_FILE
    fi
    echo "Services stopped successfully."
    exit 0
}

# Trap ctrl+c and call cleanup
trap cleanup INT

echo "=========================================================="
echo " Starting AetherOps AI Platform on Local Host (No Docker)"
echo "=========================================================="

# 1. Start Backend Services
SERVICES=(auth-service cicd-service ai-risk-service monitoring-service k8s-automation-service incident-service)
PORTS=(5001 5002 5003 5004 5005 5006)

for i in "${!SERVICES[@]}"; do
    SERVICE="${SERVICES[$i]}"
    PORT="${PORTS[$i]}"
    
    echo "Starting $SERVICE on port $PORT..."
    cd services/$SERVICE
    
    # Run npm install if node_modules doesn't exist
    if [ ! -d "node_modules" ]; then
        echo "Installing dependencies for $SERVICE..."
        npm install --production &>/dev/null
    fi
    
    PORT=$PORT node index.js > /tmp/$SERVICE.log 2>&1 &
    PID=$!
    echo $PID >> ../../$PID_FILE
    cd ../..
done

# 2. Start Frontend
echo "Starting React Frontend on port 3000..."
cd frontend

if [ ! -d "node_modules" ]; then
    echo "Installing dependencies for React frontend..."
    npm install &>/dev/null
fi

npm run dev -- --port 3000 --host > /tmp/frontend.log 2>&1 &
PID=$!
echo $PID >> ../$PID_FILE
cd ..

echo "=========================================================="
echo " 🎉 All Services are launching in the background!"
echo "=========================================================="
echo " Access the platforms at:"
echo " - React Dashboard: http://localhost:3000"
echo " - Auth Service:    http://localhost:5001"
echo " - CI/CD Service:   http://localhost:5002"
echo " - AI Risk Service: http://localhost:5003"
echo " - Monitoring Service: http://localhost:5004"
echo "=========================================================="
echo " Press [Ctrl+C] at any time to shut down all processes."
echo "=========================================================="

# Keep script running to listen to Ctrl+C
while true; do
    sleep 1
done
