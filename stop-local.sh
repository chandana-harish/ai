#!/bin/bash

# AetherOps Platform - Local Host Shutdown Script
# Terminates all running background services started by run-local.sh

PID_FILE=".aetherops.pids"

if [ -f $PID_FILE ]; then
    echo "Stopping all active background processes..."
    while read -r pid; do
        if [ -n "$pid" ]; then
            echo "Terminating process: $pid"
            kill $pid 2>/dev/null
        fi
    done < $PID_FILE
    rm -f $PID_FILE
    echo "All AetherOps processes terminated successfully."
else
    echo "No active background process file (.aetherops.pids) found."
    echo "Attempting to terminate Node/Vite services by port bindings..."
    
    PORTS=(5001 5002 5003 5004 5005 5006 3000)
    for PORT in "${PORTS[@]}"; do
        PID=$(lsof -t -i:$PORT)
        if [ -n "$PID" ]; then
            echo "Killing process on port $PORT (PID: $PID)"
            kill -9 $PID 2>/dev/null
        fi
    done
    echo "Clean-up process completed."
fi
