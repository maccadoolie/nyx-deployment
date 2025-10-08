"""
Main server startup script for vLLM
Optimized for RunPod deployment
"""

import os
import subprocess
import sys

# Configuration from environment variables
MODEL_NAME = os.environ.get("MODEL_NAME", "maccadoolie/nyx-gpt-oss-120b")
MAX_MODEL_LEN = int(os.environ.get("MAX_MODEL_LEN", "8192"))
TENSOR_PARALLEL_SIZE = int(os.environ.get("TENSOR_PARALLEL_SIZE", "2"))
GPU_MEMORY_UTILIZATION = float(os.environ.get("GPU_MEMORY_UTILIZATION", "0.90"))
PORT = int(os.environ.get("PORT", "8000"))
HOST = os.environ.get("HOST", "0.0.0.0")

def check_gpus():
    """Check available GPUs"""
    try:
        result = subprocess.run(['nvidia-smi', '--list-gpus'], 
                              capture_output=True, text=True)
        gpu_count = len(result.stdout.strip().split('\n'))
        print(f"🎮 Detected {gpu_count} GPU(s)")
        return gpu_count
    except Exception as e:
        print(f"⚠️ Could not detect GPUs: {e}")
        return 1

def start_vllm_server():
    """Start vLLM server with optimal settings"""
    
    print("🔥 Starting Nyx GPT-OSS 120B with vLLM")
    print("=" * 60)
    print(f"Model: {MODEL_NAME}")
    print(f"Port: {PORT}")
    print(f"Max Length: {MAX_MODEL_LEN}")
    print(f"Tensor Parallel: {TENSOR_PARALLEL_SIZE}")
    print(f"GPU Memory: {GPU_MEMORY_UTILIZATION}")
    print("=" * 60)
    
    # Build vLLM command
    cmd = [
        sys.executable, "-m", "vllm.entrypoints.openai.api_server",
        "--model", MODEL_NAME,
        "--trust-remote-code",
        "--dtype", "bfloat16",
        "--max-model-len", str(MAX_MODEL_LEN),
        "--tensor-parallel-size", str(TENSOR_PARALLEL_SIZE),
        "--gpu-memory-utilization", str(GPU_MEMORY_UTILIZATION),
        "--host", HOST,
        "--port", str(PORT),
        "--served-model-name", "nyx-120b",
        "--enable-chunked-prefill",
    ]
    
    print(f"\n🚀 Executing: {' '.join(cmd)}\n")
    
    try:
        # Start the server
        subprocess.run(cmd, check=True)
    except KeyboardInterrupt:
        print("\n⚠️ Server stopped by user")
    except subprocess.CalledProcessError as e:
        print(f"\n❌ Server failed with error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    # Check GPUs before starting
    gpu_count = check_gpus()
    
    # Adjust tensor parallel size if needed
    if TENSOR_PARALLEL_SIZE > gpu_count:
        print(f"⚠️ Warning: TENSOR_PARALLEL_SIZE ({TENSOR_PARALLEL_SIZE}) > GPU count ({gpu_count})")
        print(f"   Adjusting to {gpu_count}")
        TENSOR_PARALLEL_SIZE = gpu_count
    
    # Start server
    start_vllm_server()
