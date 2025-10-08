/**
 * Memory Management Configuration
 * Single source of truth for all memory-related constants
 * Easy to adjust for tuning Nyx's behavior
 */

// Project build/run
// Build: npm run build
// Run: npm run dev

export const MEMORY_CONFIG = {
  // Core filtering limits
  ESSENCE_FILTER_COUNT: 2500,        // More reasonable for performance
  QUALITY_FILTER_COUNT: 2500,        // Much smaller for speed  
  KEYWORD_FILTER_COUNT: 50,           // Balanced for performance  
  
  // Memory retrieval counts (adjusted for meaningful context)
  RECENT_MEMORIES_COUNT: 1,           // Last 5 recent messages for context
  PERSONALITY_MEMORIES_COUNT: 1,      // Top 3 personality-defining memories  
  KEYWORD_CONTEXT_COUNT: 1,           // Top 3 keyword-relevant memories 
  
  // Thread and context limits
  MAX_THREAD_CONTEXT: 100,             // Balanced context with caching
  MAX_THREADS: 350,
  ACTIVE_CHAT_LIMIT: 3,               // Balanced for context
  
  // Startup and background context
  STARTUP_RECENT_CONTEXT: 150,           // Reasonable startup context (was 500!)
  MAX_BACKGROUND_RECENT: 2,           // Better background with caching
  BASELINE_CONTEXT_COUNT: 3,          // Balanced
  
  // Text truncation limits
  PERSONALITY_TEXT_LIMIT: 150,        // Max chars per personality memory
  KEYWORD_TEXT_LIMIT: 150,           // Max chars per keyword memory
  
  // Cache settings
  FILTER_CACHE_TTL: 180,             // 3 minutes for keyword filter cache
  PERSONALITY_CACHE_TTL: 300,        // 5 minutes for personality cache
  RECENT_CACHE_TTL: 60,              // 1 minute for recent memories cache
  
  // Priming settings (disabled like Streamlit startup)
  ENABLE_STARTUP_PRIMING: false,      // Let natural conversation handle context
  ENABLE_PERSONA_MEMORIES: true,      // Include personality/recent memories in wake up for richer context
  ENABLE_WAKEUP_RESPONSE: false,      // Include personality/recent memories in wake up for richer context
  STARTUP_PERSONALITY_COUNT: 6,       // Minimal
  STARTUP_KEYWORD_COUNT: 30,           // Minimal
   
  OVERRIDE_OLLAMA_PROMPT: false,      // Use ollama system prompt
  OVERRIDE_OLLAMA_DEFAULTS: true,      // Use ollama system prompt

  // 🎯 Ollama Generation Parameters (from your Modelfile)
  TEMPERATURE: 0.7,
  MAX_TOKENS: 2048,
  TOP_P: 0.95,                // From your Modelfile  
  TOP_K: 40,                  // From your Modelfile
  REPEAT_LAST_N: 16384,        // ✅ Missing parameter!
  REPEAT_PENALTY: 1.3,        // ✅ Missing parameter!
  PRESENCE_PENALTY: 0.2,      // ✅ Missing parameter!
  FREQUENCY_PENALTY: 0.1,     // ✅ Missing parameter!
  NUM_CTX: 16384,             // From your Modelfile
  
  // 🎯 Add your Modelfile template here for centralized control
  CHAT_TEMPLATE: `{{ if .System }}<|system|>
{{ .System }}</s>
{{ end }}{{ if .Prompt }}<|user|>
{{ .Prompt }}</s>
{{ end }}<|assistant|>
{{ .Response }}</s>`,
  
  // Stop tokens from your Modelfile
  STOP_TOKENS: [
    "<|end|>",
    "<|return|>", 
    "</s>",
    "</assistant>",  // 🎯 ADD THIS to stop the template bleeding
    "<|start|>user<|message|>",
    "<|start|>system<|message|>",
    "<|user|>",
    "<|system|>",
    "Nathan:",
    "User:"
  ]
} as const

export type MemoryConfig = typeof MEMORY_CONFIG