# 🚀 RunPod GitHub Integration Deployment Guide

## ✅ What We Created

Your repo now has everything RunPod needs:

```
nyx-vision/
├── requirements.txt        # Python dependencies
├── start_server.py        # Main vLLM server
├── handler.py            # Serverless handler
├── Dockerfile            # Container definition
├── runpod.yaml           # RunPod configuration
├── setup.sh              # Manual setup script
├── test_endpoint.py      # Testing
├── .github/
│   └── workflows/
│       └── deploy.yml    # CI/CD pipeline
└── docs/
    ├── RUNPOD-README.md
    ├── VLLM-SETUP.md
    └── DEPLOYMENT-SUMMARY.md
```

---

## 📋 Step-by-Step: GitHub → RunPod

### **Step 1: Push to GitHub**

```bash
cd C:\Users\macca\Documents\Nyx-finetuned\nyx-vision

# Initialize git (if not already)
git init

# Add all files
git add .

# Commit
git commit -m "Initial vLLM deployment setup for Nyx 120B"

# Add your GitHub repo
git remote add origin https://github.com/YOUR-USERNAME/nyx-deployment.git

# Push
git push -u origin main
```

---

### **Step 2: Connect GitHub to RunPod**

1. **Go to RunPod**: https://www.runpod.io/
2. **Click "Serverless" or "Pods"**
3. **Click "Connect GitHub"**
4. **Authorize** RunPod to access your repos
5. **Select** your `nyx-deployment` repository

---

### **Step 3: Configure Deployment**

In RunPod's deployment settings:

#### **GPU Selection**
- **Type**: A100 (80GB)
- **Count**: 2
- **Alternative**: 1x H100 (80GB)

#### **Environment Variables**
```bash
MODEL_NAME=maccadoolie/nyx-gpt-oss-120b
HF_TOKEN=hf_xxxxxxxxxxxxx  # Your HuggingFace token (if model private)
MAX_MODEL_LEN=8192
TENSOR_PARALLEL_SIZE=2
GPU_MEMORY_UTILIZATION=0.90
PORT=8000
```

#### **Docker Settings** (if using custom Dockerfile)
- **Dockerfile Path**: `./Dockerfile`
- **Context**: `.`

#### **Startup Command**
```bash
python start_server.py
```

---

### **Step 4: Deploy**

Click **"Deploy"** and RunPod will:
1. ✅ Pull your GitHub repo
2. ✅ Build Docker image (if using Dockerfile)
3. ✅ Start the pod with 2x A100 GPUs
4. ✅ Run `start_server.py`
5. ✅ Expose port 8000

**Wait 5-10 minutes** for model loading...

---

### **Step 5: Get Your Endpoint**

RunPod will give you:
- **Pod ID**: `abc123-xyz789`
- **Endpoint**: `https://abc123-xyz789.runpod.net`
- **Port**: `8000`

Your API endpoint:
```
https://abc123-xyz789.runpod.net:8000/v1/chat/completions
```

---

### **Step 6: Test It**

Update `test_endpoint.py` with your endpoint:

```python
# test_endpoint.py
VLLM_URL = "https://abc123-xyz789.runpod.net:8000/v1/chat/completions"
```

Run:
```bash
python test_endpoint.py
```

---

## 🔧 Deployment Options

### **Option A: Serverless** (Pay Per Request)

**Best for:** Variable/Low traffic

```yaml
# In runpod.yaml
serverless:
  handler: "handler.py"
  max_workers: 1
  timeout: 300
```

**Pros:**
- ✅ Pay only when used
- ✅ Auto-scales
- ✅ $0.10-0.50 per request

**Cons:**
- ⚠️ Cold start (5-10s)
- ⚠️ Limited concurrent requests

---

### **Option B: 24/7 Pod** (Always On)

**Best for:** High/Constant traffic

```yaml
# In runpod.yaml
start_command: "python start_server.py"
```

**Pros:**
- ✅ No cold starts
- ✅ Unlimited requests
- ✅ Better performance

**Cons:**
- ⚠️ $1.50-2.50/hour (~$50/day)

---

## 🔄 Auto-Deploy on Git Push

Your `.github/workflows/deploy.yml` enables auto-deployment:

1. **Push changes** to GitHub
2. **GitHub Actions** validates
3. **RunPod** auto-pulls new code
4. **Pod** restarts with updates

Enable by:
1. Add `RUNPOD_API_KEY` to GitHub Secrets
2. Uncomment deploy step in `deploy.yml`

---

## 📡 Connecting Your React App

Update your React app's API configuration:

```typescript
// src/utils/api.ts
const VLLM_ENDPOINT = "https://YOUR-POD-ID.runpod.net:8000/v1/chat/completions";
const RUNPOD_API_KEY = "YOUR-RUNPOD-API-KEY";  // Optional

export async function sendMessage(messages: Message[]) {
  const response = await fetch(VLLM_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // "Authorization": `Bearer ${RUNPOD_API_KEY}`,  // If using auth
    },
    body: JSON.stringify({
      model: "nyx-120b",
      messages: messages,
      temperature: 0.7,
      max_tokens: 500,
    }),
  });
  
  return await response.json();
}
```

---

## 🐛 Troubleshooting

### **Pod Won't Start**
- Check GPU availability (2x A100 might be out of stock)
- Try different region (US-East, US-West, EU)
- Check logs in RunPod dashboard

### **OOM Errors**
Reduce memory usage in environment variables:
```bash
MAX_MODEL_LEN=4096
GPU_MEMORY_UTILIZATION=0.80
```

### **Slow Loading**
- First time: 5-10 minutes (downloading 240GB model)
- Subsequent: 2-5 minutes (cached)
- Check RunPod network speed

### **GitHub Connection Issues**
- Re-authorize RunPod in GitHub
- Check repo is public or RunPod has access
- Verify webhook is active

---

## 💰 Cost Optimization

### **Use Spot Instances**
- 50% cheaper
- Can be interrupted
- Good for development/testing

### **Scale Down When Not Used**
```bash
# Stop pod when not needed
runpod stop <pod-id>

# Resume when needed
runpod start <pod-id>
```

### **Use Smaller Context**
```bash
MAX_MODEL_LEN=2048  # Reduces VRAM usage
```

---

## 🎯 Next Steps

1. ✅ **Push to GitHub** (Step 1)
2. ✅ **Connect RunPod** (Step 2)
3. ✅ **Configure & Deploy** (Steps 3-4)
4. ✅ **Test Endpoint** (Steps 5-6)
5. ✅ **Connect React App**
6. ✅ **Monitor & Optimize**

---

## 📞 Support

- **RunPod Discord**: https://discord.gg/runpod
- **vLLM Discord**: https://discord.gg/vllm
- **GitHub Issues**: Open an issue in your repo

---

**You're all set! Push to GitHub and deploy! 🚀**
