"""
RunPod Serverless Handler
Handles inference requests in serverless mode
"""

import os
import runpod
from vllm import LLM, SamplingParams

# Initialize model
MODEL_NAME = os.environ.get("MODEL_NAME", "maccadoolie/nyx-gpt-oss-120b")

print(f"🔥 Loading model: {MODEL_NAME}")
llm = LLM(
    model=MODEL_NAME,
    trust_remote_code=True,
    dtype="bfloat16",
    tensor_parallel_size=int(os.environ.get("TENSOR_PARALLEL_SIZE", "2")),
    max_model_len=int(os.environ.get("MAX_MODEL_LEN", "8192")),
    gpu_memory_utilization=float(os.environ.get("GPU_MEMORY_UTILIZATION", "0.90")),
)
print("✅ Model loaded successfully!")

def handler(event):
    """
    Handle inference request
    
    Expected input:
    {
        "input": {
            "messages": [{"role": "user", "content": "Hello!"}],
            "temperature": 0.7,
            "max_tokens": 500
        }
    }
    """
    try:
        # Extract parameters
        input_data = event["input"]
        messages = input_data.get("messages", [])
        temperature = input_data.get("temperature", 0.7)
        max_tokens = input_data.get("max_tokens", 500)
        
        # Convert messages to prompt
        # Simple format - you may want to use a proper chat template
        prompt = "\n".join([f"{msg['role']}: {msg['content']}" for msg in messages])
        prompt += "\nassistant:"
        
        # Sampling parameters
        sampling_params = SamplingParams(
            temperature=temperature,
            max_tokens=max_tokens,
            top_p=0.95,
        )
        
        # Generate
        outputs = llm.generate([prompt], sampling_params)
        response_text = outputs[0].outputs[0].text
        
        return {
            "output": {
                "response": response_text,
                "model": MODEL_NAME,
                "tokens_generated": len(outputs[0].outputs[0].token_ids)
            }
        }
        
    except Exception as e:
        return {
            "error": str(e)
        }

# Start RunPod serverless handler
runpod.serverless.start({"handler": handler})
