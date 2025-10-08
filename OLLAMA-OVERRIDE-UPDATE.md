# Ollama Override Configuration Update

## Summary
Added conditional system prompt and Ollama-specific parameter overrides to the `LocalNyxAPI` class while maintaining complete separation from OpenAI and HuggingFace API implementations.

## Changes Made

### 1. System Prompt Override (`OVERRIDE_OLLAMA_PROMPT`)
**Location:** `src/utils/api.ts` - `loadSystemMessageOnce()` method

**Behavior:**
- ✅ When `OVERRIDE_OLLAMA_PROMPT: true` → Loads custom system prompt from `public/prompt.txt`
- ❌ When `OVERRIDE_OLLAMA_PROMPT: false` → Uses Modelfile's built-in system prompt (empty string)

**Console Output:**
```
🌙 System message loaded from public/prompt.txt (OVERRIDE_OLLAMA_PROMPT: true)
OR
🌙 Using Modelfile system prompt (OVERRIDE_OLLAMA_PROMPT: false)
```

### 2. Ollama Parameters Override (`OVERRIDE_OLLAMA_DEFAULTS`)
**Location:** `src/utils/api.ts` - `sendMessage()` method (both streaming and non-streaming)

**Parameters Added When Enabled:**
- `top_p` - From `MEMORY_CONFIG.TOP_P` (0.95)
- `top_k` - From `MEMORY_CONFIG.TOP_K` (40)
- `repeat_penalty` - From `MEMORY_CONFIG.REPEAT_PENALTY` (1.3)
- `presence_penalty` - From `MEMORY_CONFIG.PRESENCE_PENALTY` (0.2)
- `frequency_penalty` - From `MEMORY_CONFIG.FREQUENCY_PENALTY` (0.1)
- `stop` - From `MEMORY_CONFIG.STOP_TOKENS` (array of stop sequences)

**Stop Tokens Included:**
```typescript
[
  "<|end|>",
  "<|return|>", 
  "</s>",
  "</assistant>",
  "<|start|>user<|message|>",
  "<|start|>system<|message|>",
  "<|user|>",
  "<|system|>",
  "Nathan:",
  "User:"
]
```

**Console Output:**
```
🎯 Using custom Ollama parameters (OVERRIDE_OLLAMA_DEFAULTS: true)
🛑 Stop tokens: [...array of stop tokens...]
```

## Configuration in `memoryConfig.ts`

```typescript
// System prompt override
OVERRIDE_OLLAMA_PROMPT: true,      // Load public/prompt.txt
OVERRIDE_OLLAMA_DEFAULTS: true,    // Use custom Ollama parameters + stop tokens

// Parameters used when OVERRIDE_OLLAMA_DEFAULTS is true
TEMPERATURE: 0.7,
MAX_TOKENS: 2048,
TOP_P: 0.95,
TOP_K: 40,
REPEAT_LAST_N: 16384,
REPEAT_PENALTY: 1.3,
PRESENCE_PENALTY: 0.2,
FREQUENCY_PENALTY: 0.1,
NUM_CTX: 16384,

// Stop tokens array
STOP_TOKENS: [
  "<|end|>",
  "<|return|>", 
  "</s>",
  "</assistant>",
  "<|start|>user<|message|>",
  "<|start|>system<|message|>",
  "<|user|>",
  "<|system|>",
  "Nathan:",
  "User:"
]
```

## API Endpoint Segregation ✅

Each API implementation remains completely independent:

### 1. **LocalNyxAPI** (Ollama)
- ✅ Uses `OVERRIDE_OLLAMA_PROMPT` for system prompt
- ✅ Uses `OVERRIDE_OLLAMA_DEFAULTS` for Ollama-specific parameters
- ✅ Loads from `public/prompt.txt`
- ✅ Endpoint: `${baseUrl}/v1/chat/completions`

### 2. **OpenAINyxAPI** (OpenAI/GPT)
- ✅ Has its own system prompt loader
- ✅ Loads from `/gpt-5-prompt` (different file)
- ✅ Uses OpenAI-specific parameters
- ✅ Endpoint: `https://api.openai.com/v1`
- ✅ **NOT affected by OVERRIDE flags**

### 3. **HuggingFaceNyxAPI** (HuggingFace)
- ✅ Has its own implementation
- ✅ Uses HuggingFace Inference Endpoint format
- ✅ **NOT affected by OVERRIDE flags**

## Testing Checklist

- [ ] Test with `OVERRIDE_OLLAMA_PROMPT: true` - should load `public/prompt.txt`
- [ ] Test with `OVERRIDE_OLLAMA_PROMPT: false` - should use Modelfile prompt
- [ ] Test with `OVERRIDE_OLLAMA_DEFAULTS: true` - should include all parameters + stop tokens
- [ ] Test with `OVERRIDE_OLLAMA_DEFAULTS: false` - should use minimal parameters
- [ ] Verify OpenAI API still works independently
- [ ] Verify HuggingFace API still works independently
- [ ] Check console logs for override status messages
- [ ] Verify stop tokens are properly applied in generation

## Usage Example

### Enable Full Override (Recommended for Nyx)
```typescript
OVERRIDE_OLLAMA_PROMPT: true,      // Use your custom prompt.txt
OVERRIDE_OLLAMA_DEFAULTS: true,    // Use your custom parameters + stop tokens
```

### Use Modelfile Settings
```typescript
OVERRIDE_OLLAMA_PROMPT: false,     // Let Modelfile handle system prompt
OVERRIDE_OLLAMA_DEFAULTS: false,   // Let Modelfile handle all parameters
```

### Mixed Approach
```typescript
OVERRIDE_OLLAMA_PROMPT: true,      // Use custom prompt
OVERRIDE_OLLAMA_DEFAULTS: false,   // But use Modelfile parameters
```

## Benefits

1. ✅ **Centralized Control** - All Ollama settings in one place (`memoryConfig.ts`)
2. ✅ **Easy Toggle** - Switch between custom and Modelfile settings with boolean flags
3. ✅ **Complete Segregation** - Other API providers unaffected
4. ✅ **Debug Friendly** - Clear console logging for what's being used
5. ✅ **Stop Token Control** - Full control over generation stopping behavior
6. ✅ **Backward Compatible** - Can revert to Modelfile defaults anytime

## File Modified
- `src/utils/api.ts` (LocalNyxAPI class only)

## Files NOT Modified (Segregated)
- OpenAINyxAPI class - Still uses `/gpt-5-prompt`
- HuggingFaceNyxAPI class - Still uses its own implementation
- Other utility functions and memory management classes

---

**Status:** ✅ Complete - No TypeScript errors
**Date:** October 6, 2025
