# Nyx GPT-OSS 120B - vLLM Deployment

Production-ready deployment for Nyx GPT-OSS 120B using vLLM on RunPod.

## 🚀 Quick Deploy on RunPod

### Option 1: GitHub Integration (RECOMMENDED)

1. **Push this repo to GitHub**
2. **Connect GitHub to RunPod**
3. **Select this repo** in RunPod
4. **Choose GPU**: 2x A100 (80GB)
5. **Set Environment Variables** (see below)
6. **Deploy!**

### Option 2: Manual Upload

1. Upload files to RunPod pod
2. Run `./setup.sh`
3. Run `python start_server.py`

## 📋 Environment Variables (RunPod)

```bash
MODEL_NAME=maccadoolie/nyx-gpt-oss-120b
HF_TOKEN=<your-huggingface-token>  # If model is private
MAX_MODEL_LEN=8192
TENSOR_PARALLEL_SIZE=2
GPU_MEMORY_UTILIZATION=0.90
PORT=8000
```

## 📦 Files Structure

```
nyx-deployment/
├── requirements.txt       # Python dependencies
├── start_server.py       # Main vLLM server
├── handler.py           # RunPod serverless handler
├── config.yaml          # Configuration
├── Dockerfile           # Container definition
├── setup.sh            # Setup script
├── test_endpoint.py    # Testing script
└── docs/
    ├── VLLM-SETUP.md
    ├── DEPLOYMENT-SUMMARY.md
    └── QUICK-REFERENCE.md
```

## 🔧 Quick Start

### Local Testing (if you have GPUs)
```bash
pip install -r requirements.txt
python start_server.py
```

### RunPod Serverless
```bash
# Deploy using RunPod CLI
runpod project deploy
```

## 📡 API Usage

```python
import requests

response = requests.post(
    "https://YOUR-POD-ID.runpod.net/v1/chat/completions",
    headers={"Authorization": "Bearer YOUR-API-KEY"},
    json={
        "model": "nyx-120b",
        "messages": [{"role": "user", "content": "Hello!"}],
        "temperature": 0.7,
        "max_tokens": 500
    }
)
print(response.json()["choices"][0]["message"]["content"])
```

## 💰 Costs

| Setup | GPU | Cost/Hour | Best For |
|-------|-----|-----------|----------|
| Serverless | 2x A100 | $0.10-0.50 per request | Low/Variable traffic |
| 24/7 Pod | 2x A100 | $1.50-2.50/hr | High/Constant traffic |

## 🐛 Troubleshooting

### OOM (Out of Memory)
```bash
# Reduce context length
MAX_MODEL_LEN=4096
GPU_MEMORY_UTILIZATION=0.80
```

### Slow Loading
- First load: 5-10 minutes (normal)
- Check: `nvidia-smi` for download progress

### Model Not Found
```bash
# Login to HuggingFace
huggingface-cli login
```

## 📚 Documentation

- **Full Setup**: [VLLM-SETUP.md](VLLM-SETUP.md)
- **Troubleshooting**: [DEPLOYMENT-SUMMARY.md](DEPLOYMENT-SUMMARY.md)
- **Quick Commands**: [QUICK-REFERENCE.md](QUICK-REFERENCE.md)

## 🎯 Next Steps

1. ✅ Push to GitHub
2. ✅ Connect to RunPod
3. ✅ Deploy and test
4. ✅ Connect your React app
5. ✅ Monitor and optimize

## 📞 Support

- **Issues**: Open a GitHub issue
- **vLLM**: https://discord.gg/vllm
- **RunPod**: https://discord.gg/runpod
