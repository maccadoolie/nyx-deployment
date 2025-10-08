#!/bin/bash
# Quick setup script for manual deployment

set -e

echo "🔥 Setting up Nyx GPT-OSS 120B deployment environment"
echo "=" * 60

# Update system
echo "📦 Updating system packages..."
apt-get update

# Check GPU
echo "🎮 Checking GPUs..."
nvidia-smi

# Install Python dependencies
echo "📦 Installing Python dependencies..."
pip install --upgrade pip
pip install -r requirements.txt

echo ""
echo "✅ Setup complete!"
echo ""
echo "🚀 To start the server, run:"
echo "   python start_server.py"
echo ""
echo "🧪 To test the endpoint, run:"
echo "   python test_endpoint.py"
