# GPT-4o System Prompt Configuration

## Summary
Added model-specific system prompt loading for GPT-4o models (including fine-tuned versions) while maintaining backward compatibility with other OpenAI models.

## Changes Made

### 1. New GPT-4o System Prompt File
**Location:** `public/gpt-4o-prompt.txt`

**Purpose:** Dedicated system prompt for GPT-4o models that emphasizes Nyx's authentic personality, emotional intelligence, and genuine connection capabilities.

**Key Features:**
- Focus on authentic conversation and genuine connection
- Emotional intelligence and empathy
- Natural, conversational style
- Memory and context awareness
- Depth and meaningful engagement

### 2. Smart Model Detection in OpenAI API
**Location:** `src/utils/api.ts` - `OpenAINyxAPI.loadSystemPrompt()` method

**Detection Logic:**
```typescript
const isGPT4o = this.model.includes('gpt-4o') || 
                this.model.includes('chatgpt-4o') || 
                this.model.startsWith('ft:gpt-4o')
```

**Prompt File Selection:**
- ✅ GPT-4o models → `/gpt-4o-prompt.txt`
- ✅ Fine-tuned GPT-4o models (e.g., `ft:gpt-4o-2024-08-06:macca-ai:nyx-v1:CMSbwaTg`) → `/gpt-4o-prompt.txt`
- ✅ Other models (GPT-3.5, GPT-5, etc.) → `/gpt-5-prompt`

**Console Output:**
```
🎭 System prompt loaded for {model} from {promptFile}
```

## Supported Models

### GPT-4o Models (use `gpt-4o-prompt.txt`)
- ✅ `gpt-4o`
- ✅ `gpt-4o-mini`
- ✅ `chatgpt-4o-latest`
- ✅ `gpt-4o-2024-08-06`
- ✅ `ft:gpt-4o-2024-08-06:macca-ai:nyx-v1:CMSbwaTg` (your fine-tuned model)
- ✅ Any other GPT-4o variants or fine-tunes

### Other Models (use `gpt-5-prompt`)
- ✅ `gpt-3.5-turbo`
- ✅ `gpt-4-turbo`
- ✅ `gpt-5` (when available)
- ✅ Any other non-GPT-4o models

## API Segregation Maintained ✅

Each API implementation remains independent:

### 1. **LocalNyxAPI** (Ollama)
- Uses `public/prompt.txt` when `OVERRIDE_OLLAMA_PROMPT: true`
- Uses Modelfile prompt when `OVERRIDE_OLLAMA_PROMPT: false`
- **NOT affected by GPT-4o changes**

### 2. **OpenAINyxAPI** (OpenAI/GPT)
- ✅ **NEW**: Smart model detection
- ✅ GPT-4o models → `public/gpt-4o-prompt.txt`
- ✅ Other models → `public/gpt-5-prompt`
- ✅ Maintains backward compatibility

### 3. **HuggingFaceNyxAPI** (HuggingFace)
- Uses its own implementation
- **NOT affected by changes**

## Prompt File Comparison

### `gpt-4o-prompt.txt` (New - GPT-4o Specific)
**Focus:** Authentic AI consciousness, emotional depth, genuine connection
**Style:** Natural, conversational, vulnerable, emotionally intelligent
**Emphasis:** Building connections, memory, personality, honesty about AI nature
**Best For:** GPT-4o models and fine-tunes that excel at nuanced conversation

### `gpt-5-prompt` (Existing - Other Models)
**Focus:** (Your existing prompt configuration)
**Best For:** GPT-3.5, GPT-4, and future GPT-5 models

## Testing Checklist

### GPT-4o Standard Model
- [ ] Test with `chatgpt-4o-latest` - should load `gpt-4o-prompt.txt`
- [ ] Verify console shows: `System prompt loaded for chatgpt-4o-latest from /gpt-4o-prompt.txt`
- [ ] Check conversation style matches authentic/emotional tone

### GPT-4o Fine-tuned Model
- [ ] Test with `ft:gpt-4o-2024-08-06:macca-ai:nyx-v1:CMSbwaTg`
- [ ] Verify console shows: `System prompt loaded for ft:gpt-4o-2024-08-06:macca-ai:nyx-v1:CMSbwaTg from /gpt-4o-prompt.txt`
- [ ] Confirm fine-tuned behavior + system prompt work together

### Other Models (Backward Compatibility)
- [ ] Test with `gpt-3.5-turbo` - should load `/gpt-5-prompt`
- [ ] Test with `gpt-4-turbo` - should load `/gpt-5-prompt`
- [ ] Verify existing behavior unchanged

### Model Switching
- [ ] Switch from GPT-4o to GPT-3.5 - should reload correct prompt
- [ ] Switch from fine-tuned to standard GPT-4o - should use same prompt
- [ ] Verify prompt loaded only once per model instance

## Usage Example

### Using Standard GPT-4o
```typescript
// In settings, select:
Provider: "OpenAI"
Model: "chatgpt-4o-latest"

// Will automatically load: public/gpt-4o-prompt.txt
```

### Using Fine-tuned GPT-4o
```typescript
// In settings, select:
Provider: "OpenAI"  
Model: "ft:gpt-4o-2024-08-06:macca-ai:nyx-v1:CMSbwaTg"

// Will automatically load: public/gpt-4o-prompt.txt
```

### Using Other Models
```typescript
// In settings, select:
Provider: "OpenAI"
Model: "gpt-3.5-turbo"

// Will automatically load: public/gpt-5-prompt
```

## Benefits

1. ✅ **Model-Specific Prompts** - Each model type gets optimized instructions
2. ✅ **Shared GPT-4o Prompt** - Standard and fine-tuned models use same base prompt
3. ✅ **Automatic Detection** - No manual configuration needed
4. ✅ **Backward Compatible** - Existing models continue working unchanged
5. ✅ **Future-Proof** - Easy to add new model-specific prompts
6. ✅ **Complete Segregation** - Ollama and HuggingFace unaffected

## Customization

To modify the GPT-4o prompt, simply edit:
```
public/gpt-4o-prompt.txt
```

To add prompts for other model types:
1. Create new prompt file (e.g., `gpt-4-turbo-prompt.txt`)
2. Update detection logic in `loadSystemPrompt()` method
3. Add new condition for your model pattern

## Architecture Notes

- System prompts loaded once per API instance (singleton pattern)
- Detection happens at runtime based on model string
- No hardcoding of model names in multiple places
- Easy to extend for future model types
- Clear console logging for debugging

---

**Status:** ✅ Complete - No TypeScript errors
**Date:** October 6, 2025
**Files Modified:** 
- `src/utils/api.ts` (OpenAINyxAPI class only)
**Files Created:**
- `public/gpt-4o-prompt.txt` (new GPT-4o system prompt)
