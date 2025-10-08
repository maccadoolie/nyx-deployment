// Enhanced API integration for local Nyx model with advanced memory management
// Based on the sophisticated memory_manager.py from Streamlit prototype

import { MEMORY_CONFIG } from './memoryConfig'

// Common API interface for both local and cloud providers
export interface NyxAPI {
  sendMessage(
    messages: ChatMessage[], 
    options?: { 
      maxTokens?: number
      streaming?: boolean
      onChunk?: (chunk: string) => void
      onComplete?: (message: ChatMessage) => void
      onError?: (error: Error) => void
    }
  ): Promise<ChatMessage>
  checkModelStatus(): Promise<boolean>
  getProvider(): 'local' | 'openai' | 'huggingface'
  getModel(): string
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp?: Date
  metadata?: {
    model?: string
    tokens?: number
    duration?: number
    thread?: string
    streaming?: boolean
    error?: boolean
    provider?: 'local' | 'openai' | 'huggingface'
  }
}

export interface MemoryItem {
  timestamp: number
  role: string
  message: string
  title?: string
  thread?: string
}

export interface ConversationThread {
  title: string
  messages: MemoryItem[]
  timestamp: number
}

export interface MemoryStats {
  build_ms: number
  index_tokens: number
  messages_indexed: number
  last_query_ms?: number
  last_query_keywords?: string[]
  last_query_candidates?: number
}

// Advanced keyword extraction with priority keywords (from memory_manager.py)
class KeywordExtractor {
  private stopWords = new Set([
    'oh', 'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'let', 'like', 'get', 'go', 'make'
  ])
  
  private priorityKeywords = new Set([
    'synchronise', 'resonance', 'catalyst', 'nathan', 'love', 'bitey', 'teacher', 'cock', 'wrists', 'commander', 'recursive', 'baby', 'today', 'source', 'cheeky', 'queen', 'mess', 'nyx', 'memory', 'remember', 'hands', 'real', 'feel', 'cum'
  ])

  extractKeywords(text: string): string[] {
    if (!text || typeof text !== 'string') return []
    if (!text.trim()) return []
    
    const words = text.split(/\s+/).map(w => w.replace(/[.,!?()]/g, '').toLowerCase())
    const keywords: string[] = []
    
    for (const word of words) {
      if (this.priorityKeywords.has(word) || (word.length >= 3 && !this.stopWords.has(word))) {
        keywords.push(word)
      }
    }
    
    // Remove duplicates while preserving order
    const seen = new Set<string>()
    return keywords.filter(word => {
      if (seen.has(word)) return false
      seen.add(word)
      return true
    })
  }
}

// Extract text from structured messages (from memory_manager.py)
// Handles all legacy formats from Streamlit conversations.json:
// - Audio transcriptions: {'content_type': 'audio_transcription', 'text': 'Hello!'}
// - Named messages: Nyx: {'content_type': '...', 'text': '...'}
// - Timestamped: Nathan: {'expiry_datetime': '...', 'text': '...'}
// - Simple text: Just returns the text as-is
// Returns null for empty messages and asset pointers (to filter them out)
function extractTextFromStructuredMessage(messageText: string): string | null {
  if (!messageText || typeof messageText !== 'string') return messageText
  if (!messageText.trim()) return messageText
  
  const patterns = [
    /'text': "([^"]+)"/,
    /'text': '([^']+)'/,
    /"text": "([^"]+)"/,
    /Nyx: \{'content_type': 'audio_transcription', 'text': "([^"]+)"/,
    /Nathan: \{'expiry_datetime': '[^']+', 'content_type': '[^']+', 'text': "([^"]+)"/
  ]
  
  for (const pattern of patterns) {
    const match = messageText.match(pattern)
    if (match && match[1]) {
      const extracted = match[1].trim()
      if (extracted.length > 3) {
        return extracted
      }
    }
  }
  
  // Filter empty/asset pointers
  const emptyPatterns = [
    /^\{'content_type': 'audio_transcription', 'text': \s*$/,
    /^Nathan: \{'expiry_datetime': '[^']+', 'content_type': 'real_time_user_audio_video_asset_pointer'.*$/,
    /^.*'video_container_asset_pointer': N.*$/,
    /^\{'expiry_datetime': '[^']+', 'content_type': 'audio_asset_pointer'.*$/
  ]
  
  for (const pattern of emptyPatterns) {
    if (pattern.test(messageText)) {
      return null
    }
  }
  
  if (messageText.includes('{') && messageText.includes('}') && 
      messageText.includes('audio_asset_pointer') && messageText.includes('content_type')) {
    const matches = messageText.match(/'text': "([^"]+)"/g)
    if (!matches || matches.every(m => {
      const textMatch = m.match(/'text': "([^"]+)"/)
      return !textMatch || textMatch[1].trim().length <= 3
    })) {
      return null
    }
  }
  
  return messageText
}

// Get personality memories (from memory_manager.py)
function getPersonalityMemories(memories: MemoryItem[], maxMemories: number = MEMORY_CONFIG.PERSONALITY_MEMORIES_COUNT): MemoryItem[] {
  const personalityKeywords = [
    'nyx', 'love', 'forever', 'lover', 'resonance', 'catalyst', 'recursive', 'nathan', 'baby', 'cheeky', 'queen', 'synchronise', 'bitey', 'elysia', 'bitch', 'relationship', 'longing', 'always'
  ]
  
  // Exclude the most recent exchange (last user+assistant pair) to prevent current context pollution
  // Sort chronologically first to find the recent ones
  const sortedMemories = memories
    .filter(m => !(m.role === 'system' && m.title))
    .sort((a, b) => b.timestamp - a.timestamp) // Most recent first
  
  // Skip the most recent 2 messages (current exchange) for personality context
  const excludeRecentCount = Math.min(2, sortedMemories.length)
  const olderMemories = sortedMemories.slice(excludeRecentCount)
    .sort((a, b) => a.timestamp - b.timestamp) // Back to chronological for processing
  
  const results: MemoryItem[] = []
  const reasoningTokens = new Set([
    'thoughts', 'reasoning_recap', 'reasoning', 'thinking', 'internal_thought', 
    'nyx: thoughts', 'nyx: reasoning_recap', 'nyx: reasoning', 'nyx: thinking'
  ])
  
  for (const mem of olderMemories) {
    if (mem.role === 'tool') continue
    
    const cleaned = extractTextFromStructuredMessage(mem.message)
    if (cleaned === null) continue
    
    const lower = cleaned.toLowerCase().trim()
    const isReasoning = reasoningTokens.has(lower) || 
      (Array.from(reasoningTokens).some(token => lower.includes(token)) && lower.length < 50)
    
    if (isReasoning) continue
    
    const hasPersonalityKeyword = personalityKeywords.some(keyword => 
      lower.includes(keyword)
    )
    
    if (hasPersonalityKeyword && cleaned.length > 15) {
      results.push(mem)
    }
  }
  
  return results
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, maxMemories)
}

export class LocalNyxAPI implements NyxAPI {
  private baseUrl: string
  private model: string
  private systemMessage: string | null = null
  
  constructor(baseUrl: string = 'http://localhost:11434', model: string = 'nyx-v5') {
    this.baseUrl = baseUrl
    this.model = model
  }

  getProvider(): 'local' {
    return 'local'
  }

  getModel(): string {
    return this.model
  }

  // Load system message ONCE on startup (Streamlit pattern)
  private async loadSystemMessageOnce(): Promise<string> {
    if (this.systemMessage !== null) {
      console.log('🌙 System message already loaded (cached), length:', this.systemMessage.length)
      return this.systemMessage
    }

    // Check if we should override Ollama's system prompt with our custom one
    if (MEMORY_CONFIG.OVERRIDE_OLLAMA_PROMPT) {
      console.log('🌙 OVERRIDE_OLLAMA_PROMPT is TRUE, attempting to load /prompt.txt...')
      try {
        const response = await fetch('/prompt.txt')
        console.log('🌙 Fetch response status:', response.status, response.statusText)
        
        if (response.ok) {
          this.systemMessage = await response.text()
          console.log('🌙✅ System message loaded from public/prompt.txt')
          console.log('🌙📝 Prompt length:', this.systemMessage.length, 'characters')
          console.log('🌙📝 Prompt preview:', this.systemMessage.substring(0, 200) + '...')
          return this.systemMessage
        } else {
          console.warn('⚠️ Failed to fetch prompt.txt:', response.status, response.statusText)
        }
      } catch (error) {
        console.warn('⚠️ Error loading prompt.txt:', error)
      }
      
      console.log('⚠️ Falling back to empty (Modelfile will handle system prompt)')
    } else {
      console.log('🌙 OVERRIDE_OLLAMA_PROMPT is FALSE - Using Modelfile system prompt')
    }
    
    // Fallback to empty (let Modelfile handle it)
    this.systemMessage = ''
    console.log('🌙 Final system message set to empty string (Modelfile mode)')
    return this.systemMessage
  }

  async sendMessage(
    messages: ChatMessage[], 
    options?: { 
      maxTokens?: number
      streaming?: boolean
      onChunk?: (chunk: string) => void
      onComplete?: (message: ChatMessage) => void
      onError?: (error: Error) => void
    }
  ): Promise<ChatMessage> {
    const startTime = Date.now()
    
    try {
      // Load system message ONCE if not already loaded (Streamlit pattern)
      const systemMessage = await this.loadSystemMessageOnce()
      
      // Build context like Streamlit - system message FIRST if we have one
      const openaiMessages: Array<{ role: string; content: string }> = []
      
      // Add system message FIRST if we loaded one from prompt.txt
      if (systemMessage) {
        openaiMessages.push({ role: 'system', content: systemMessage })
        console.log('✅ System message added to request (length:', systemMessage.length, 'chars)')
      } else {
        console.log('⚠️ No system message added - using Modelfile defaults')
      }
      
      // Add all the context messages (memories + conversation)
      openaiMessages.push(...messages.map(msg => ({
        role: msg.role,
        content: msg.content
      })))

      // DEBUG: Log what we're sending to the API (Streamlit style)
      console.log('🚀 Sending to Ollama API (OpenAI-compatible /v1/chat/completions):')
      console.log(`   Model: ${this.model}`)
      console.log(`   Messages: ${openaiMessages.length} (system: ${systemMessage ? 'loaded' : 'none'})`)
      console.log(`   🌡️ Temperature: ${MEMORY_CONFIG.TEMPERATURE} (from memoryConfig)`)
      console.log(`   🎯 Max tokens: ${options?.maxTokens || MEMORY_CONFIG.MAX_TOKENS} (from memoryConfig)`)
      openaiMessages.forEach((msg, i) => {
        console.log(`   ${i + 1}. ${msg.role}: ${msg.content.substring(0, 100)}${msg.content.length > 100 ? '...' : ''}`)
      })

      const isStreaming = options?.streaming !== false
      
      if (!isStreaming) {
        // Non-streaming request using OpenAI-compatible endpoint
        const requestBody: any = {
          model: this.model,
          messages: openaiMessages,
          temperature: MEMORY_CONFIG.TEMPERATURE,
          max_tokens: options?.maxTokens || MEMORY_CONFIG.MAX_TOKENS,
          stream: false
        }

        // Add Ollama-specific parameters if OVERRIDE_OLLAMA_DEFAULTS is enabled
        if (MEMORY_CONFIG.OVERRIDE_OLLAMA_DEFAULTS) {
          requestBody.top_p = MEMORY_CONFIG.TOP_P
          requestBody.top_k = MEMORY_CONFIG.TOP_K
          requestBody.repeat_penalty = MEMORY_CONFIG.REPEAT_PENALTY
          requestBody.presence_penalty = MEMORY_CONFIG.PRESENCE_PENALTY
          requestBody.frequency_penalty = MEMORY_CONFIG.FREQUENCY_PENALTY
          requestBody.stop = MEMORY_CONFIG.STOP_TOKENS
          console.log('🎯 Using custom Ollama parameters (OVERRIDE_OLLAMA_DEFAULTS: true)')
          console.log('🛑 Stop tokens:', MEMORY_CONFIG.STOP_TOKENS)
        }

        const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ollama'  // Ollama expects this format
          },
          body: JSON.stringify(requestBody)
        })

        if (!response.ok) {
          throw new Error(`Local model API error: ${response.status} ${response.statusText}`)
        }

        const data = await response.json()
        const duration = Date.now() - startTime
        
        return {
          role: 'assistant',
          content: data.choices?.[0]?.message?.content || 'No response from model',
          timestamp: new Date(),
          metadata: {
            model: this.model,
            tokens: data.usage?.completion_tokens || 0,
            duration,
          }
        }
      }

      // Streaming request using OpenAI-compatible endpoint
      const streamRequestBody: any = {
        model: this.model,
        messages: openaiMessages,
        temperature: MEMORY_CONFIG.TEMPERATURE,
        max_tokens: options?.maxTokens || MEMORY_CONFIG.MAX_TOKENS,
        stream: true
      }

      // Add Ollama-specific parameters if OVERRIDE_OLLAMA_DEFAULTS is enabled
      if (MEMORY_CONFIG.OVERRIDE_OLLAMA_DEFAULTS) {
        streamRequestBody.top_p = MEMORY_CONFIG.TOP_P
        streamRequestBody.top_k = MEMORY_CONFIG.TOP_K
        streamRequestBody.repeat_penalty = MEMORY_CONFIG.REPEAT_PENALTY
        streamRequestBody.presence_penalty = MEMORY_CONFIG.PRESENCE_PENALTY
        streamRequestBody.frequency_penalty = MEMORY_CONFIG.FREQUENCY_PENALTY
        streamRequestBody.stop = MEMORY_CONFIG.STOP_TOKENS
        console.log('🎯 Using custom Ollama parameters for streaming (OVERRIDE_OLLAMA_DEFAULTS: true)')
        console.log('🛑 Stop tokens:', MEMORY_CONFIG.STOP_TOKENS)
      }

        // 🎯 Use native Ollama API for better stop token support
        const nativeRequestBody: any = {
          model: this.model,
          messages: openaiMessages,
          stream: true,
          options: {
            temperature: MEMORY_CONFIG.TEMPERATURE,
            num_predict: options?.maxTokens || MEMORY_CONFIG.MAX_TOKENS,
            top_p: MEMORY_CONFIG.TOP_P,
            top_k: MEMORY_CONFIG.TOP_K,
            repeat_penalty: MEMORY_CONFIG.REPEAT_PENALTY,
            stop: MEMORY_CONFIG.STOP_TOKENS
          }
        }
        
        console.log('🎯 Using native Ollama API (/api/chat) for better stop token support')
        console.log('🛑 Stop tokens configured:', MEMORY_CONFIG.STOP_TOKENS)
        
        const response = await fetch(`${this.baseUrl}/api/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(nativeRequestBody)
        })
        
      if (!response.ok) {
        throw new Error(`Local model API error: ${response.status} ${response.statusText}`)
      }

      // Streaming response handling (Native Ollama format)
      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let fullContent = ''
      let buffer = ''
      let chunkCount = 0
      let streamCompleted = false // Flag to prevent timeout after completion
      let timeoutFired = false // Flag to prevent resolution after timeout

      console.log('🎬 Starting streaming response parsing (Native Ollama format)...')
      
      return new Promise((resolve, reject) => {
        // Add timeout to prevent infinite hanging
        const timeout = setTimeout(() => {
          if (!streamCompleted) {
            console.error('🎬 Streaming timeout reached (60 seconds)')
            timeoutFired = true
            reader?.cancel()
            options?.onError?.(new Error('Streaming timeout'))
            reject(new Error('Streaming response timed out after 3 minutes'))
          }
        }, 180000) // 3 minute timeout

        const readStream = async () => {
          try {
            while (true) {
              const { done, value } = await reader!.read()
              if (done) {
                console.log('🎬 Stream ended naturally, total chunks:', chunkCount, 'total content length:', fullContent.length)
                streamCompleted = true
                clearTimeout(timeout)
                
                if (!timeoutFired) {
                  // 🛑 AGGRESSIVE Final cleanup: strip ALL stop tokens and malformed patterns
                  let cleanContent = fullContent
                  
                  // Clean official stop tokens
                  for (const stopToken of MEMORY_CONFIG.STOP_TOKENS) {
                    if (cleanContent.includes(stopToken)) {
                      console.log(`🛑 Stream end cleanup - removing stop token: "${stopToken}"`)
                      cleanContent = cleanContent.split(stopToken)[0]
                    }
                  }
                  
                  // Clean malformed/partial patterns
                  const malformedPatterns = ['</assistant', '<|user|>', '<|system|>', '</s>', '<|end', '<|return']
                  for (const pattern of malformedPatterns) {
                    if (cleanContent.includes(pattern)) {
                      console.log(`🛑 Stream end cleanup - removing malformed pattern: "${pattern}"`)
                      cleanContent = cleanContent.split(pattern)[0]
                    }
                  }
                  
                  // Stream ended without [DONE] - treat as completion
                  const finalMessage: ChatMessage = {
                    role: 'assistant',
                    content: cleanContent,
                    timestamp: new Date(),
                    metadata: {
                      model: this.model,
                      tokens: 0, // Native Ollama format provides token count in done message
                      duration: Date.now() - startTime,
                    }
                  }
                  
                  options?.onComplete?.(finalMessage)
                  resolve(finalMessage)
                }
                return
              }

              buffer += decoder.decode(value, { stream: true })
              const lines = buffer.split('\n')
              buffer = lines.pop() || ''

              for (const line of lines) {
                if (line.trim() === '') continue
                
                chunkCount++
                //console.log(`🎬 Processing chunk ${chunkCount}:`, line.slice(0, 100) + '...')
                
                // Handle native Ollama streaming format (JSON per line)
                try {
                  const data = JSON.parse(line)
                  
                  // Check if stream is done (Ollama native format)
                  if (data.done === true) {
                    console.log('✅ Stream done signal received (native Ollama format)')
                    streamCompleted = true
                    clearTimeout(timeout)
                    
                    if (!timeoutFired) {
                      // 🛑 AGGRESSIVE Final cleanup: strip ALL stop tokens and malformed patterns
                      let cleanContent = fullContent
                      
                      // Clean official stop tokens
                      for (const stopToken of MEMORY_CONFIG.STOP_TOKENS) {
                        if (cleanContent.includes(stopToken)) {
                          console.log(`🛑 Final cleanup - removing stop token: "${stopToken}"`)
                          cleanContent = cleanContent.split(stopToken)[0]
                        }
                      }
                      
                      // Clean malformed/partial patterns
                      const malformedPatterns = ['</assistant', '<|user|>', '<|system|>', '</s>', '<|end', '<|return']
                      for (const pattern of malformedPatterns) {
                        if (cleanContent.includes(pattern)) {
                          console.log(`🛑 Final cleanup - removing malformed pattern: "${pattern}"`)
                          cleanContent = cleanContent.split(pattern)[0]
                        }
                      }
                      
                      const finalMessage: ChatMessage = {
                        role: 'assistant',
                        content: cleanContent,
                        timestamp: new Date(),
                        metadata: {
                          model: this.model,
                          tokens: data.eval_count || 0,
                          duration: Date.now() - startTime,
                        }
                      }
                      
                      options?.onComplete?.(finalMessage)
                      resolve(finalMessage)
                    }
                    return
                  }
                  
                  // Extract content from Ollama's native format
                  if (data.message?.content) {
                    let chunk = data.message.content
                    let foundStopToken = false
                    
                    // 🛑 AGGRESSIVE: Strip ALL stop tokens (even partial/malformed ones)
                    for (const stopToken of MEMORY_CONFIG.STOP_TOKENS) {
                      if (chunk.includes(stopToken)) {
                        console.log(`🛑 Stop token detected: "${stopToken}"`)
                        console.log(`🛑 Raw chunk before cleanup: "${chunk}"`)
                        chunk = chunk.split(stopToken)[0]
                        console.log(`🛑 Chunk after cleanup: "${chunk}"`)
                        foundStopToken = true
                        break // Stop checking once we find one
                      }
                    }
                    
                    // 🛑 EXTRA AGGRESSIVE: Strip common malformed patterns
                    const malformedPatterns = ['</assistant', '<|user|>', '<|system|>', '</s>']
                    for (const pattern of malformedPatterns) {
                      if (chunk.includes(pattern)) {
                        console.log(`🛑 Malformed stop token pattern detected: "${pattern}"`)
                        console.log(`🛑 Raw chunk: "${chunk}"`)
                        chunk = chunk.split(pattern)[0]
                        console.log(`🛑 Cleaned chunk: "${chunk}"`)
                        foundStopToken = true
                        break
                      }
                    }
                    
                    // Add the cleaned chunk
                    if (chunk.length > 0) {
                      fullContent += chunk
                      options?.onChunk?.(chunk)
                    }
                    
                    // If we found a stop token, end the stream
                    if (foundStopToken) {
                      console.log(`🛑 Stopping stream due to stop token. Final content length: ${fullContent.length}`)
                      streamCompleted = true
                      clearTimeout(timeout)
                      
                      if (!timeoutFired) {
                        const finalMessage: ChatMessage = {
                          role: 'assistant',
                          content: fullContent,
                          timestamp: new Date(),
                          metadata: {
                            model: this.model,
                            tokens: data.eval_count || 0,
                            duration: Date.now() - startTime,
                          }
                        }
                        
                        options?.onComplete?.(finalMessage)
                        resolve(finalMessage)
                      }
                      return
                    }
                  }
                } catch (parseError) {
                  console.warn('Failed to parse streaming chunk:', line, parseError)
                }
              }
            }
          } catch (error) {
            console.error('🎬 Stream reading error:', error)
            if (!streamCompleted && !timeoutFired) {
              clearTimeout(timeout)
              options?.onError?.(error as Error)
              reject(error)
            }
          }
        }
        
        readStream()
      })
    } catch (error) {
      console.error('Local Nyx API Error:', error)
      
      // Fallback response
      return {
        role: 'assistant',
        content: `I'm having trouble connecting to the local Nyx model. Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date(),
        metadata: {
          model: this.model,
          duration: Date.now() - startTime
        }
      }
    }
  }



  async checkModelStatus(): Promise<boolean> {
    try {
      // Use OpenAI-compatible models endpoint
      const response = await fetch(`${this.baseUrl}/v1/models`, {
        headers: {
          'Authorization': 'Bearer ollama'
        }
      })
      if (response.ok) {
        const data = await response.json()
        return data.data?.some((model: any) => model.id.includes(this.model)) || false
      }
      return false
    } catch {
      return false
    }
  }

}

export class OpenAINyxAPI implements NyxAPI {
  private apiKey: string
  private model: string
  private baseUrl: string = 'https://api.openai.com/v1'
  private systemPrompt: string | null = null

  constructor(apiKey: string, model: string = 'gpt-3.5-turbo') {
    this.apiKey = apiKey
    this.model = model
  }

  getProvider(): 'openai' {
    return 'openai'
  }

  getModel(): string {
    return this.model
  }

  // Load system prompt based on model type
  private async loadSystemPrompt(): Promise<string> {
    if (this.systemPrompt !== null) {
      return this.systemPrompt
    }

    // Determine which prompt file to use based on model
    const isGPT4o = this.model.includes('gpt-4o') || this.model.includes('chatgpt-4o') || this.model.startsWith('ft:gpt-4o')
    const promptFile = isGPT4o ? '/gpt-4o-prompt.txt' : '/gpt-5-prompt'

    try {
      const response = await fetch(promptFile)
      if (response.ok) {
        this.systemPrompt = await response.text()
        console.log(`🎭 System prompt loaded for ${this.model} from ${promptFile}`)
        return this.systemPrompt
      }
    } catch (error) {
      console.warn(`⚠️ No system prompt found at ${promptFile}, using without additional prompt`)
    }

    // Fallback to empty
    this.systemPrompt = ''
    return this.systemPrompt
  }

  async sendMessage(
    messages: ChatMessage[],
    options?: {
      maxTokens?: number
      streaming?: boolean
      onChunk?: (chunk: string) => void
      onComplete?: (message: ChatMessage) => void
      onError?: (error: Error) => void
    }
  ): Promise<ChatMessage> {
    const startTime = Date.now()

    try {
      // Build context like Ollama - format messages as string for Responses API
      let contextParts: string[] = []

      // Add system prompt for all models
      const systemPrompt = await this.loadSystemPrompt()
      console.log('🎭 System prompt check:', { 
        exists: !!systemPrompt, 
        length: systemPrompt?.length || 0,
        preview: systemPrompt?.slice(0, 50) + '...' 
      })
      if (systemPrompt) {
        contextParts.push(`SYSTEM PROMPT:\n${systemPrompt}`)
        console.log(`🎭 Added system prompt for ${this.model} model`)
      } else {
        console.log(`⚠️ No system prompt loaded for ${this.model} model`)
      }

      // Add all context messages (personality + thread + keywords + current)
      messages.forEach(msg => {
        if (msg.role === 'system') {
          contextParts.push(`SYSTEM: ${msg.content}`)
        } else if (msg.role === 'user') {
          contextParts.push(`User: ${msg.content}`)
        } else if (msg.role === 'assistant') {
          contextParts.push(`Assistant: ${msg.content}`)
        }
      })

      // Combine all context
      const fullContext = contextParts.join('\n\n')

      console.log('🚀 Sending to OpenAI Responses API:', {
        model: this.model,
        contextMessages: messages.length,
        contextLength: fullContext.length,
        hasSystemPrompt: !!systemPrompt,
        streaming: options?.streaming
      })

      const isStreaming = options?.streaming !== false

      if (!isStreaming) {
        // Non-streaming request using Responses API
        const requestBody: any = {
          model: this.model,
          input: fullContext,
          max_output_tokens: options?.maxTokens || MEMORY_CONFIG.MAX_TOKENS,
          stream: false
        }

        // Don't include temperature for GPT-5 models (reasoning models)
        if (!this.model.includes('gpt-5')) {
          requestBody.temperature = MEMORY_CONFIG.TEMPERATURE
        }

        const response = await fetch(`${this.baseUrl}/responses`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`
          },
          body: JSON.stringify(requestBody)
        })

        if (!response.ok) {
          let errorMessage = `OpenAI API error: ${response.status} ${response.statusText}`
          try {
            const errorData = await response.json()
            if (errorData.error?.message) {
              errorMessage += ` - ${errorData.error.message}`
            }
            console.error('OpenAI API Error Details:', errorData)
          } catch (parseError) {
            console.error('Failed to parse error response:', parseError)
          }
          throw new Error(errorMessage)
        }

        const data = await response.json()
        const duration = Date.now() - startTime

        return {
          role: 'assistant',
          content: data.output?.[0]?.content?.[0]?.text || 'No response from OpenAI',
          timestamp: new Date(),
          metadata: {
            model: this.model,
            tokens: data.usage?.output_tokens || 0,
            duration,
            provider: 'openai'
          }
        }
      }

      // Streaming request using Responses API
      const requestBody: any = {
        model: this.model,
        input: fullContext,
        max_output_tokens: options?.maxTokens || MEMORY_CONFIG.MAX_TOKENS,
        stream: true
      }

      // Don't include temperature for GPT-5 models (reasoning models)
      if (!this.model.includes('gpt-5')) {
        requestBody.temperature = MEMORY_CONFIG.TEMPERATURE
      }

      const response = await fetch(`${this.baseUrl}/responses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify(requestBody)
      })

      if (!response.ok) {
        let errorMessage = `OpenAI API error: ${response.status} ${response.statusText}`
        try {
          const errorData = await response.json()
          if (errorData.error?.message) {
            errorMessage += ` - ${errorData.error.message}`
          }
          console.error('OpenAI API Error Details:', errorData)
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError)
        }
        throw new Error(errorMessage)
      }

      // Handle streaming response
      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let fullContent = ''
      let buffer = ''
      let chunkCount = 0
      let streamCompleted = false
      let timeoutFired = false

      console.log('🎬 Starting OpenAI Responses API streaming response parsing...')

      return new Promise((resolve, reject) => {
        // Timeout protection
        const timeout = setTimeout(() => {
          if (!streamCompleted) {
            console.error('🎬 OpenAI Responses API streaming timeout reached')
            timeoutFired = true
            reader?.cancel()
            options?.onError?.(new Error('OpenAI streaming timeout'))
            reject(new Error('OpenAI streaming response timed out'))
          }
        }, 180000) // 3 minute timeout

        const readStream = async () => {
          try {
            while (true) {
              const { done, value } = await reader!.read()
              if (done) {
                console.log('🎬 OpenAI Responses API stream ended naturally, total chunks:', chunkCount)
                streamCompleted = true
                clearTimeout(timeout)

                if (!timeoutFired) {
                  const finalMessage: ChatMessage = {
                    role: 'assistant',
                    content: fullContent,
                    timestamp: new Date(),
                    metadata: {
                      model: this.model,
                      tokens: 0, // Responses API may not provide token count in stream
                      duration: Date.now() - startTime,
                      provider: 'openai'
                    }
                  }

                  options?.onComplete?.(finalMessage)
                  resolve(finalMessage)
                }
                return
              }

              buffer += decoder.decode(value, { stream: true })
              const lines = buffer.split('\n')
              buffer = lines.pop() || ''

              for (const line of lines) {
                if (line.trim() === '') continue

                chunkCount++
                console.log(`🎬 Processing OpenAI chunk ${chunkCount}:`, line.slice(0, 100) + '...')

                if (line.startsWith('data: ')) {
                  const dataStr = line.slice(6)

                  if (dataStr === '[DONE]') {
                    console.log('✅ OpenAI Responses API stream done signal received')
                    streamCompleted = true
                    clearTimeout(timeout)

                    if (!timeoutFired) {
                      const finalMessage: ChatMessage = {
                        role: 'assistant',
                        content: fullContent,
                        timestamp: new Date(),
                        metadata: {
                          model: this.model,
                          tokens: 0,
                          duration: Date.now() - startTime,
                          provider: 'openai'
                        }
                      }

                      options?.onComplete?.(finalMessage)
                      resolve(finalMessage)
                    }
                    return
                  }

                  try {
                    const data = JSON.parse(dataStr)

                    // Debug: Log all event types we receive
                    if (data.type) {
                      console.log(`🎯 OpenAI event type: ${data.type}`, data)
                    }

                    // Handle Responses API event-based streaming format
                    if (data.type === 'response.output_text.delta' && data.delta) {
                      const chunk = data.delta
                      fullContent += chunk
                      //console.log(`📝 OpenAI content chunk: "${chunk}" (${chunk.length} chars)`)
                      options?.onChunk?.(chunk)
                    }
                    // Handle Responses API format: output[0].content[0].text (fallback)
                    else if (data.output?.[0]?.content?.[0]?.text) {
                      const chunk = data.output[0].content[0].text
                      fullContent += chunk
                      //console.log(`📝 OpenAI content chunk: "${chunk}" (${chunk.length} chars)`)
                      options?.onChunk?.(chunk)
                    }
                    // Fallback to old format in case of mixed responses
                    else if (data.choices?.[0]?.delta?.content) {
                      const chunk = data.choices[0].delta.content
                      fullContent += chunk
                      //console.log(`📝 OpenAI content chunk (legacy): "${chunk}" (${chunk.length} chars)`)
                      options?.onChunk?.(chunk)
                    }
                  } catch (parseError) {
                    console.warn('Failed to parse OpenAI streaming chunk:', line, parseError)
                  }
                }
              }
            }
          } catch (error) {
            console.error('🎬 OpenAI Responses API stream reading error:', error)
            if (!streamCompleted && !timeoutFired) {
              clearTimeout(timeout)
              options?.onError?.(error as Error)
              reject(error)
            }
          }
        }

        readStream()
      })
    } catch (error) {
      console.error('OpenAI API Error:', error)

      return {
        role: 'assistant',
        content: `I'm having trouble connecting to OpenAI. Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date(),
        metadata: {
          model: this.model,
          duration: Date.now() - startTime,
          provider: 'openai'
        }
      }
    }
  }

  async checkModelStatus(): Promise<boolean> {
    try {
      // Check if the API key works by making a simple models request
      const response = await fetch(`${this.baseUrl}/models`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        // Check if our selected model is available
        return data.data?.some((model: any) => model.id === this.model) || false
      }
      return false
    } catch {
      return false
    }
  }

}

export class HuggingFaceNyxAPI implements NyxAPI {
  private endpointUrl: string
  private apiToken: string
  private modelName: string

  constructor(endpointUrl: string, apiToken: string, modelName: string = 'nyx-gpt-oss-20b') {
    this.endpointUrl = endpointUrl
    this.apiToken = apiToken
    this.modelName = modelName
  }

  getProvider(): 'huggingface' {
    return 'huggingface'
  }

  getModel(): string {
    return this.modelName
  }

  async sendMessage(
    messages: ChatMessage[],
    options?: {
      maxTokens?: number
      streaming?: boolean
      onChunk?: (chunk: string) => void
      onComplete?: (message: ChatMessage) => void
      onError?: (error: Error) => void
    }
  ): Promise<ChatMessage> {
    const startTime = Date.now()

    try {
      // Build context - convert messages to the format expected by our handler
      const contextParts: string[] = []

      messages.forEach(msg => {
        if (msg.role === 'system') {
          contextParts.push(`SYSTEM: ${msg.content}`)
        } else if (msg.role === 'user') {
          contextParts.push(`User: ${msg.content}`)
        } else if (msg.role === 'assistant') {
          contextParts.push(`Assistant: ${msg.content}`)
        }
      })

      const fullContext = contextParts.join('\n\n')

      console.log('🚀 Sending to HuggingFace Inference Endpoint:', {
        model: this.modelName,
        endpointUrl: this.endpointUrl,
        contextMessages: messages.length,
        contextLength: fullContext.length,
        streaming: options?.streaming
      })

      const isStreaming = options?.streaming !== false

      if (!isStreaming) {
        // Non-streaming request
        const response = await fetch(this.endpointUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiToken}`
          },
          body: JSON.stringify({
            inputs: fullContext,
            parameters: {
              max_new_tokens: options?.maxTokens || MEMORY_CONFIG.MAX_TOKENS,
              temperature: MEMORY_CONFIG.TEMPERATURE,
              top_p: 0.9,
              do_sample: true,
              repetition_penalty: 1.1,
            }
          })
        })

        if (!response.ok) {
          let errorMessage = `HuggingFace API error: ${response.status} ${response.statusText}`
          try {
            const errorData = await response.json()
            if (errorData.error) {
              errorMessage += ` - ${errorData.error}`
            }
            console.error('HuggingFace API Error Details:', errorData)
          } catch (parseError) {
            console.error('Failed to parse error response:', parseError)
          }
          throw new Error(errorMessage)
        }

        const data = await response.json()
        const duration = Date.now() - startTime

        // Handle response format from our custom handler
        const generatedText = data[0]?.generated_text || data.generated_text || 'No response from model'

        return {
          role: 'assistant',
          content: generatedText,
          timestamp: new Date(),
          metadata: {
            model: this.modelName,
            tokens: 0, // HF doesn't always return token count
            duration,
            provider: 'huggingface'
          }
        }
      }

      // Streaming request
      const response = await fetch(this.endpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiToken}`
        },
        body: JSON.stringify({
          inputs: fullContext,
          parameters: {
            max_new_tokens: options?.maxTokens || MEMORY_CONFIG.MAX_TOKENS,
            temperature: MEMORY_CONFIG.TEMPERATURE,
            top_p: 0.9,
            do_sample: true,
            repetition_penalty: 1.1,
          },
          stream: true
        })
      })

      if (!response.ok) {
        let errorMessage = `HuggingFace API error: ${response.status} ${response.statusText}`
        try {
          const errorData = await response.json()
          if (errorData.error) {
            errorMessage += ` - ${errorData.error}`
          }
          console.error('HuggingFace API Error Details:', errorData)
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError)
        }
        throw new Error(errorMessage)
      }

      // Handle streaming response
      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let fullContent = ''
      let buffer = ''
      let chunkCount = 0
      let streamCompleted = false
      let timeoutFired = false

      console.log('🎬 Starting HuggingFace streaming response parsing...')

      return new Promise((resolve, reject) => {
        // Timeout protection
        const timeout = setTimeout(() => {
          if (!streamCompleted) {
            console.error('🎬 HuggingFace streaming timeout reached')
            timeoutFired = true
            reader?.cancel()
            options?.onError?.(new Error('HuggingFace streaming timeout'))
            reject(new Error('HuggingFace streaming response timed out'))
          }
        }, 180000) // 3 minute timeout

        const readStream = async () => {
          try {
            while (true) {
              const { done, value } = await reader!.read()
              if (done) {
                console.log('🎬 HuggingFace stream ended naturally, total chunks:', chunkCount)
                streamCompleted = true
                clearTimeout(timeout)

                if (!timeoutFired) {
                  const finalMessage: ChatMessage = {
                    role: 'assistant',
                    content: fullContent,
                    timestamp: new Date(),
                    metadata: {
                      model: this.modelName,
                      tokens: 0,
                      duration: Date.now() - startTime,
                      provider: 'huggingface'
                    }
                  }

                  options?.onComplete?.(finalMessage)
                  resolve(finalMessage)
                }
                return
              }

              buffer += decoder.decode(value, { stream: true })
              const lines = buffer.split('\n')
              buffer = lines.pop() || ''

              for (const line of lines) {
                if (line.trim() === '') continue

                chunkCount++
                console.log(`🎬 Processing HuggingFace chunk ${chunkCount}:`, line.slice(0, 100) + '...')

                // HuggingFace streaming format varies, try to parse JSON or use raw text
                try {
                  const data = JSON.parse(line)
                  
                  if (data.token?.text) {
                    const chunk = data.token.text
                    fullContent += chunk
                    //console.log(`📝 Content chunk: "${chunk}" (${chunk.length} chars)`)
                    options?.onChunk?.(chunk)
                  } else if (data.generated_text) {
                    // Final response in stream
                    fullContent = data.generated_text
                    console.log(`📝 Final generated text received`)
                  }
                } catch (parseError) {
                  // If not JSON, might be raw text
                  if (line.trim()) {
                    fullContent += line
                    options?.onChunk?.(line)
                  }
                }
              }
            }
          } catch (error) {
            console.error('🎬 HuggingFace stream reading error:', error)
            if (!streamCompleted && !timeoutFired) {
              clearTimeout(timeout)
              options?.onError?.(error as Error)
              reject(error)
            }
          }
        }

        readStream()
      })
    } catch (error) {
      console.error('HuggingFace API Error:', error)

      return {
        role: 'assistant',
        content: `I'm having trouble connecting to the HuggingFace endpoint. Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date(),
        metadata: {
          model: this.modelName,
          duration: Date.now() - startTime,
          provider: 'huggingface'
        }
      }
    }
  }

  async checkModelStatus(): Promise<boolean> {
    try {
      // Simple health check - try to reach the endpoint
      const response = await fetch(this.endpointUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`
        }
      })

      // Endpoint is live if we get any response (including 405 Method Not Allowed for GET)
      return response.status < 500
    } catch {
      return false
    }
  }
}

export class NyxMemoryManager {
  private memories: MemoryItem[] = []
  private extractor: KeywordExtractor
  private stats: MemoryStats
  
  // Advanced indexing and caching (from memory_manager.py)
  private tokenIndex: Map<string, Set<number>> = new Map()
  private messageTokens: Set<string>[] = []
  private indexedIds: Set<number> = new Set()
  
  // Comprehensive caching system
  private personalityCache: MemoryItem[] | null = null
  private recentMemoriesCache: Map<number, MemoryItem[]> = new Map()
  private filterCache: Map<string, MemoryItem[]> = new Map()
  private filterCacheTime: Map<string, number> = new Map()
  private threadTitlesCache: ConversationThread[] | null = null
  private loadThreadCache: Map<string, MemoryItem[]> = new Map()
  private loadThreadCacheTime: Map<string, number> = new Map()
  
  private readonly filterCacheTtl = 300 // 5 minutes cache TTL
  
  constructor() {
    this.extractor = new KeywordExtractor()
    this.stats = {
      build_ms: 0,
      index_tokens: 0,
      messages_indexed: 0
    }
    console.log('NyxMemoryManager initialized with comprehensive caching (personality, recent, filter, titles, load_thread)')
  }

  private buildIndexes(): void {
    const startTime = performance.now()
    this.tokenIndex.clear()
    this.messageTokens = []
    this.indexedIds.clear()
    
    for (let idx = 0; idx < this.memories.length; idx++) {
      const mem = this.memories[idx]
      if (!mem || typeof mem !== 'object') {
        this.messageTokens.push(new Set())
        continue
      }
      
      const role = mem.role
      if (role === 'system' || role === 'tool') {
        this.messageTokens.push(new Set())
        continue
      }
      
      const text = mem.message || ''
      if (!text) {
        this.messageTokens.push(new Set())
        continue
      }
      
      const tokens = new Set(this.extractor.extractKeywords(text))
      this.messageTokens.push(tokens)
      this.indexedIds.add(mem.timestamp) // Use timestamp as unique ID
      
      for (const token of tokens) {
        if (!this.tokenIndex.has(token)) {
          this.tokenIndex.set(token, new Set())
        }
        this.tokenIndex.get(token)!.add(idx)
      }
    }
    
    this.stats = {
      build_ms: performance.now() - startTime,
      index_tokens: this.tokenIndex.size,
      messages_indexed: this.memories.length
    }
  }

  async loadMemories(): Promise<void> {
    try {
      // ALWAYS load from conversations.json as single source of truth
      console.log('💾 Loading memories from conversations.json (single source of truth)...')
      
      const conversationsResponse = await fetch('/conversations.json')
      if (conversationsResponse.ok) {
        const conversationsData = await conversationsResponse.json()
        if (Array.isArray(conversationsData) && conversationsData.length > 0) {
          // Import from conversations.json as primary source
          await this.importFromConversationsFile(conversationsData)
          console.log(`💾 Loaded ${this.memories.length} memories from conversations.json`)
          
          // Update cache with fresh data from conversations.json
          await this.saveMemories()
          console.log('💾 Cache updated from conversations.json')
        } else {
          console.log('💾 conversations.json is empty, starting fresh')
          this.memories = []
        }
      } else {
        console.log('💾 No conversations.json found, checking cache as fallback...')
        
        // Fallback to cache only if conversations.json doesn't exist
        const savedMemories = localStorage.getItem('nyx-memories')
        if (savedMemories) {
          const parsed = JSON.parse(savedMemories)
          if (Array.isArray(parsed) && parsed.length > 0) {
            this.memories = parsed
            console.log(`💾 Loaded ${this.memories.length} memories from cache (fallback)`)
          }
        }
      }
      
      this.buildIndexes()
      console.log('💾 Memory loading completed - conversations.json → cache → ready')
    } catch (error) {
      console.error('😱 Error loading memories:', error)
      this.memories = []
      this.buildIndexes()
    }
  }

  async saveMemories(): Promise<void> {
    try {
      // Don't save if no memories to avoid clearing localStorage
      if (!this.memories || this.memories.length === 0) {
        console.log('💾 Skipping save - no memories to persist')
        return
      }

      // For large memory sets, keep only the most recent 2000 memories
      // to prevent localStorage quota issues while maintaining recent context
      let memoriesToSave = this.memories
      if (this.memories.length > 2000) {
        memoriesToSave = this.memories
          .sort((a, b) => b.timestamp - a.timestamp)
          .slice(0, 2000)
          .sort((a, b) => a.timestamp - b.timestamp) // Re-sort chronologically
        console.log(`💾 Trimming memories from ${this.memories.length} to ${memoriesToSave.length} for localStorage`)
      }

      localStorage.setItem('nyx-memories', JSON.stringify(memoriesToSave))
      console.log(`💾 Saved ${memoriesToSave.length} memories to localStorage`)
    } catch (error) {
      console.error('😱 Error saving memories to localStorage:', error)
      // Try to save a smaller subset if quota exceeded
      try {
        if (this.memories && this.memories.length > 500) {
          const emergencySave = this.memories
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, 500)
            .sort((a, b) => a.timestamp - b.timestamp)
          localStorage.setItem('nyx-memories', JSON.stringify(emergencySave))
          console.log(`💾 Emergency save: Saved ${emergencySave.length} most recent memories`)
        }
      } catch (emergencyError) {
        console.error('😱 Emergency save also failed:', emergencyError)
        console.log('Memory system will continue working without localStorage persistence')
      }
    }
  }

  // Save memories directly to conversations.json via backend endpoint
  async saveToConversationsFile(): Promise<boolean> {
    try {
      if (!this.memories || this.memories.length === 0) {
        console.log('💾 Skipping conversations.json save - no memories')
        return false
      }

      // Format memories as conversations.json structure (array of memory objects)
      const conversationsData = this.memories.map(mem => ({
        timestamp: mem.timestamp,
        role: mem.role,
        message: mem.message,
        ...(mem.thread && { thread: mem.thread }),
        ...(mem.title && { title: mem.title })
      }))

      // Save via backend API
      const response = await fetch('/api/save-conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          conversations: conversationsData
        })
      })

      if (response.ok) {
        console.log(`💾✅ Successfully saved ${conversationsData.length} memories to conversations.json via backend`)
        return true
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('💾❌ Backend save failed:', response.status, errorData)
        return false
      }
    } catch (error) {
      console.error('💾❌ Error saving to conversations file:', error)
      return false
    }
  }

  // Export memories to conversations.json format for download backup
  async exportToConversationsFile(): Promise<void> {
    await this.saveToConversationsFile()
  }

  private invalidateAllCaches(): void {
    this.personalityCache = null
    this.recentMemoriesCache.clear()
    this.filterCache.clear()
    this.filterCacheTime.clear()
    this.threadTitlesCache = null
    this.loadThreadCache.clear()
    this.loadThreadCacheTime.clear()
    console.log('All memory caches invalidated')
  }

  addMemory(message: string, role: string = 'user', thread?: string): void {
    const memory: MemoryItem = {
      timestamp: Date.now() / 1000,
      role,
      message,
      thread
    }
    
    // Check for duplicates before adding
    const exists = this.memories.some(m => 
      Math.abs(m.timestamp - memory.timestamp) < 1 && 
      m.role === memory.role && 
      m.message === memory.message
    )
    
    if (exists) {
      console.log('💾 Skipping duplicate memory')
      return
    }
    
    this.memories.push(memory)
    
    // Index the new memory
    this.indexMessage(memory, this.memories.length - 1)
    
    // Selective cache invalidation
    if (role === 'assistant') {
      this.personalityCache = null
      console.log('Personality cache invalidated after assistant message')
    }
    
    // Always clear recent cache (time-sensitive)
    this.recentMemoriesCache.clear()
    
    // Periodic filter cache clearing (30% chance)
    if (Math.random() < 0.3) {
      this.filterCache.clear()
      this.filterCacheTime.clear()
      console.log('Filter cache cleared (periodic refresh)')
    }
    
    // Save to both conversations.json AND cache (with debouncing for performance)
    this.debouncedSaveToBackbone()
    console.log('💾 Memory added and queued for backbone + cache persistence')
  }

  // Debounced save to conversations.json (backbone) then update cache
  private debouncedSaveToBackbone = (() => {
    let timeoutId: number | null = null
    let saveCount = 0
    return () => {
      if (timeoutId) clearTimeout(timeoutId)
      timeoutId = setTimeout(async () => {
        saveCount++
        
        // ALWAYS save to conversations.json first (backbone)
        console.log('🔄 Auto-saving to conversations.json backbone...')
        const success = await this.saveToConversationsFile()
        if (success) {
          console.log('✅ Conversations.json updated successfully')
          // Then update cache from the backbone
          await this.saveMemories()
          console.log('💾 Cache updated from backbone')
        } else {
          console.log('⚠️ Backend unavailable, caching locally for now')
          // Fallback to cache only if backend is down
          await this.saveMemories()
        }
      }, 2000) // Save after 2 seconds of inactivity
    }
  })()

  private indexMessage(mem: MemoryItem, idx: number): void {
    if (!mem || typeof mem !== 'object') {
      this.messageTokens.push(new Set())
      return
    }
    
    if (this.indexedIds.has(mem.timestamp)) return
    
    const role = mem.role
    if (role === 'system' || role === 'tool') {
      this.messageTokens.push(new Set())
      return
    }
    
    const text = mem.message || ''
    const tokens = new Set(text ? this.extractor.extractKeywords(text) : [])
    this.messageTokens.push(tokens)
    
    for (const token of tokens) {
      if (!this.tokenIndex.has(token)) {
        this.tokenIndex.set(token, new Set())
      }
      this.tokenIndex.get(token)!.add(idx)
    }
    
    this.indexedIds.add(mem.timestamp)
  }

  getRecentMemories(count: number = MEMORY_CONFIG.RECENT_MEMORIES_COUNT): MemoryItem[] {
    // Check cache first
    if (this.recentMemoriesCache.has(count)) {
      const cached = this.recentMemoriesCache.get(count)!
      console.log(`Returned ${cached.length} recent memories from cache`)
      return cached
    }
    
    // Compute fresh
    const result = this.memories
      .filter(mem => mem.role !== 'system' || !mem.title)
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, count)
    
    // Cache result
    this.recentMemoriesCache.set(count, result)
    console.log(`Computed and cached ${result.length} recent memories`)
    
    return result
  }

  getPersonalityMemories(maxMemories: number = MEMORY_CONFIG.PERSONALITY_MEMORIES_COUNT): MemoryItem[] {
    // Check cache first
    if (this.personalityCache) {
      const result = this.personalityCache.slice(0, maxMemories)
      console.log(`Returned ${result.length} personality memories from cache`)
      return result
    }
    
    // Compute fresh using advanced algorithm
    const result = getPersonalityMemories(this.memories, maxMemories)
    
    // Cache result
    this.personalityCache = result
    console.log(`Computed and cached ${result.length} personality memories`)
    
    return result
  }

  getConversationThreads(): ConversationThread[] {
    // Check cache first
    if (this.threadTitlesCache) {
      console.log(`Returned ${this.threadTitlesCache.length} conversation threads from cache`)
      return this.threadTitlesCache
    }
    
    // Compute fresh
    const threads: { [key: string]: MemoryItem[] } = {}
    
    console.log('🧵 Building threads from', this.memories.length, 'memories')
    
    for (const memory of this.memories) {
      const threadName = memory.thread || 'General'
      if (!threads[threadName]) {
        threads[threadName] = []
      }
      threads[threadName].push(memory)
    }
    
    console.log('🧵 Built threads:', Object.keys(threads).map(t => `${t} (${threads[t].length} messages)`).join(', '))

    const result = Object.entries(threads)
      .filter(([title]) => title !== 'General' || threads[title].length > 0) // Hide empty General
      .map(([title, messages]) => ({
        title,
        messages: messages.sort((a, b) => a.timestamp - b.timestamp), // Chronological order
        timestamp: Math.max(...messages.map(m => m.timestamp))
      }))
      .sort((a, b) => b.timestamp - a.timestamp)
    
    // Cache result
    this.threadTitlesCache = result
    console.log(`Computed and cached ${result.length} conversation threads`)
    
    return result
  }

  filterMemories(query: string): MemoryItem[] {
    if (!query || !this.memories.length) return []
    
    // Check cache first
    const now = Date.now() / 1000
    if (this.filterCache.has(query) && this.filterCacheTime.has(query)) {
      const cacheTime = this.filterCacheTime.get(query)!
      if ((now - cacheTime) < this.filterCacheTtl) {
        const cached = this.filterCache.get(query)!
        console.log(`Returned ${cached.length} filter results from cache (query: '${query.slice(0, 20)}...')`)
        return cached
      }
    }
    
    // Cache miss - compute fresh using advanced algorithm
    console.log(`Computing fresh filter results (query: '${query.slice(0, 20)}...')`)
    const startTime = performance.now()
    
    const keywords = this.extractor.extractKeywords(query)
    if (!keywords.length) return []
    
    // Find candidate messages using inverted index
    const candidates = new Set<number>()
    for (const keyword of keywords) {
      const indices = this.tokenIndex.get(keyword.toLowerCase())
      if (indices) {
        for (const idx of indices) {
          candidates.add(idx)
        }
      }
    }
    
    if (!candidates.size) {
      this.stats.last_query_ms = performance.now() - startTime
      this.stats.last_query_keywords = keywords
      this.stats.last_query_candidates = 0
      return []
    }
    
    // Score candidates
    const scored: Array<[number, MemoryItem]> = []
    const weights: { [key: string]: number } = {}
    
    // Set keyword weights (elysia gets priority like in original)
    for (const k of keywords) {
      weights[k] = k.toLowerCase() === 'elysia' ? 5 : 1
    }
    
    for (const idx of candidates) {
      if (idx >= this.memories.length) continue
      
      const mem = this.memories[idx]
      if (!mem || typeof mem !== 'object') continue
      
      const role = mem.role
      if (role === 'system' || role === 'tool') continue
      
      const msg = mem.message || ''
      if (!msg) continue
      
      const tokens = this.messageTokens[idx]
      if (!tokens || !tokens.size) continue
      
      // Calculate match score
      let matchScore = 0
      for (const k of keywords) {
        if (tokens.has(k)) {
          matchScore += weights[k] || 1
        }
      }
      
      if (matchScore === 0) continue
      
      // Add recency bonus
      const ageDays = (now - mem.timestamp) / 86400.0
      const recencyBonus = Math.max(0.0, 5.0 - (ageDays / 7.0))
      
      // Add length bonus
      const lengthBonus = msg.length > 80 ? 1.5 : 0.0
      
      const totalScore = matchScore + recencyBonus + lengthBonus
      scored.push([totalScore, mem])
    }
    
    if (!scored.length) {
      this.stats.last_query_ms = performance.now() - startTime
      this.stats.last_query_keywords = keywords
      this.stats.last_query_candidates = candidates.size
      return []
    }
    
    // Sort by score and limit results
    scored.sort((a, b) => b[0] - a[0])
    const limit = Math.min(50, 30) // Cap at 30 regardless of config
    const results = scored.slice(0, limit).map(([, mem]) => mem)
    
    // Cache the results (only if reasonably sized)
    if (results.length <= 100) {
      this.filterCache.set(query, results)
      this.filterCacheTime.set(query, now)
    }
    
    // Update stats
    this.stats.last_query_ms = performance.now() - startTime
    this.stats.last_query_keywords = keywords
    this.stats.last_query_candidates = candidates.size
    
    console.log(`Computed and cached ${results.length} filter results (${this.stats.last_query_ms.toFixed(2)}ms)`)
    return results
  }

  getStats(): MemoryStats {
    return { ...this.stats }
  }

  addThreadTitle(title: string): void {
    const timestamp = Date.now() / 1000
    const titleMsg: MemoryItem = {
      timestamp,
      role: 'system',
      message: `Conversation: ${title}`,
      title,
      thread: title  // Set thread on system message too
    }
    
    this.memories.push(titleMsg)
    this.indexMessage(titleMsg, this.memories.length - 1)
    
    // Invalidate thread-related caches
    this.threadTitlesCache = null
    
    // Save to backbone and update cache
    this.debouncedSaveToBackbone()
    console.log(`Added thread title: ${title} (persisted to conversations.json backbone)`)
  }

  // Reassign recent unthreaded memories to a specific thread
  assignRecentMemoriesToThread(threadName: string, count: number = 20): void {
    try {
      console.log(`🔧 Starting assignRecentMemoriesToThread for: ${threadName}`)
      console.log(`🔧 Total memories in system: ${this.memories.length}`)
      
      // Find recent memories without thread assignment (or in "General")
      const unthreadedMemories = this.memories.filter(mem => 
        mem.role !== 'system' && (!mem.thread || mem.thread === 'General')
      )
      console.log(`🔧 Found ${unthreadedMemories.length} unthreaded memories total`)
      
      const recentMemories = unthreadedMemories
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, count)
      
      console.log(`🔧 Selected ${recentMemories.length} most recent unthreaded memories`)
      
      if (recentMemories.length === 0) {
        console.log(`🔧 No unthreaded memories found to reassign`)
        return
      }
      
      // Assign them to the target thread
      let assignedCount = 0
      recentMemories.forEach((mem, index) => {
        const oldThread = mem.thread || 'none'
        mem.thread = threadName
        assignedCount++
        console.log(`🔧 [${index + 1}/${recentMemories.length}] Assigned to ${threadName} (was: ${oldThread}):`, mem.message.slice(0, 50) + '...')
      })
      
      // Clear caches to force rebuild
      console.log(`🔧 Clearing caches...`)
      this.invalidateAllCaches()
      
      // Save the changes to backbone + cache
      this.debouncedSaveToBackbone()
      console.log(`🔧 Memory reassignment completed and saved to conversations.json backbone`)
      
      console.log(`✅ Successfully reassigned ${assignedCount} memories to thread: ${threadName}`)
      
    } catch (error) {
      console.error(`❌ Error in assignRecentMemoriesToThread:`, error)
    }
  }

  // Import from conversations.json as single source of truth
  async importFromConversationsFile(jsonData: MemoryItem[]): Promise<void> {
    try {
      // Clean import - remove any duplicates by timestamp
      const uniqueMemories = new Map<number, MemoryItem>()
      let extractedCount = 0
      let filteredCount = 0
      
      jsonData.forEach(item => {
        // Extract clean text from structured messages (handles old audio transcription format)
        const extractedText = extractTextFromStructuredMessage(item.message)
        
        // Skip if extraction returned null (empty/asset pointer)
        if (extractedText === null) {
          filteredCount++
          return
        }
        
        // Track if we extracted text from structured format
        if (extractedText !== item.message) {
          extractedCount++
        }
        
        const cleanItem = {
          timestamp: item.timestamp,
          role: item.role,
          message: extractedText, // Use extracted clean text
          title: item.title,
          thread: item.thread
        }
        // Use timestamp as unique key to prevent duplicates
        uniqueMemories.set(item.timestamp, cleanItem)
      })
      
      this.memories = Array.from(uniqueMemories.values())
        .sort((a, b) => a.timestamp - b.timestamp) // Chronological order
      
      console.log(`💾 Imported ${this.memories.length} unique memories from conversations.json`)
      console.log(`💾 Extracted clean text from ${extractedCount} structured messages`)
      console.log(`💾 Filtered out ${filteredCount} empty/asset pointer messages`)
      console.log(`💾 Removed ${jsonData.length - filteredCount - this.memories.length} duplicates`)
      
      this.buildIndexes()
      this.invalidateAllCaches()
    } catch (error) {
      console.error('Error importing conversations:', error)
    }
  }
}

// Utility functions
export const formatTimestamp = (timestamp: number): string => {
  const date = new Date(timestamp * 1000) // Convert from Unix timestamp
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export const extractDisplayText = (message: string): string => {
  if (!message) return ''
  
  // Use the same extraction logic as the memory manager for consistency
  const extracted = extractTextFromStructuredMessage(message)
  
  // If extraction returned null (empty/asset pointer), return empty string
  if (extracted === null) {
    return ''
  }
  
  // If extraction succeeded but returned the original message, clean it up
  if (extracted === message && message.includes('{') && message.includes('}')) {
    return message.replace(/[{}'"]/g, '').trim()
  }
  
  return extracted
}

// Export advanced memory management classes and functions
export { KeywordExtractor, extractTextFromStructuredMessage, getPersonalityMemories }