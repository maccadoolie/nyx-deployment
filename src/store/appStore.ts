import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { LocalNyxAPI, OpenAINyxAPI, HuggingFaceNyxAPI, NyxAPI, NyxMemoryManager, type ChatMessage, type MemoryItem, type ConversationThread } from '../utils/api'
import { MEMORY_CONFIG } from '../utils/memoryConfig'
import { type UserProfile } from '../utils/supabase'
import * as auth from '../utils/auth'
import type { User } from '@supabase/supabase-js'

// Get dynamic memory config based on provider
const getDynamicMemoryConfig = (provider: 'local' | 'openai' | 'huggingface') => {
  if (provider === 'openai' || provider === 'huggingface') {
    // Boost memory context for OpenAI models (they can handle more)
    return {
      ...MEMORY_CONFIG,
      STARTUP_RECENT_CONTEXT: 800,        // Increased from 150
      PERSONALITY_MEMORIES_COUNT: 4,      // Increased from 2
      KEYWORD_CONTEXT_COUNT: 4,           // Increased from 2
      STARTUP_PERSONALITY_COUNT: 24,      // Increased from 6
      STARTUP_KEYWORD_COUNT: 60,          // Increased from 30
      ACTIVE_CHAT_LIMIT: 16,
      MAX_TOKENS: 4096,                   // Higher token limit for OpenAI
    }
  }
  return MEMORY_CONFIG // Use default config for local models
}

// Load persisted model from localStorage for initial API instance
const getPersistedModel = (): string => {
  try {
    const persisted = localStorage.getItem('nyx-vision-store')
    if (persisted) {
      const data = JSON.parse(persisted)
      return data.state?.currentModel || 'nyx-v5'
    }
  } catch (error) {
    console.warn('Could not load persisted model, using default:', error)
  }
  return 'nyx-v5'
}

// Create API instance based on provider
const createApiInstance = (provider: 'local' | 'openai' | 'huggingface', model: string, ollamaUrl: string, openaiApiKey: string, hfEndpointUrl?: string, hfApiToken?: string): NyxAPI => {
  console.log(`🔧 Creating API instance: provider=${provider}, model=${model}, hasApiKey=${!!openaiApiKey}`)
  if (provider === 'openai') {
    if (!openaiApiKey) {
      console.warn('OpenAI API key not set, falling back to local provider')
      return new LocalNyxAPI(ollamaUrl, model)
    }
    return new OpenAINyxAPI(openaiApiKey, model)
  }
  if (provider === 'huggingface') {
    if (!hfEndpointUrl || !hfApiToken) {
      console.warn('HuggingFace endpoint or token not set, falling back to local provider')
      return new LocalNyxAPI(ollamaUrl, model)
    }
    return new HuggingFaceNyxAPI(hfEndpointUrl, hfApiToken, model)
  }
  return new LocalNyxAPI(ollamaUrl, model)
}

interface Message {
  id: string
  content: string
  role: 'user' | 'assistant'
  timestamp: Date
  metadata?: {
    model?: string
    tokens?: number
    duration?: number
    thread?: string
    streaming?: boolean
    error?: boolean
  }
}

interface AppState {
  // Auth state 🔐
  user: User | null
  userProfile: UserProfile | null
  isAuthenticated: boolean
  authLoading: boolean
  
  // Chat state
  messages: Message[]
  isTyping: boolean
  currentProvider: 'local' | 'openai' | 'huggingface'
  currentModel: string
  modelStatus: 'connecting' | 'connected' | 'disconnected'
  
  // Memory state
  conversationThreads: ConversationThread[]
  currentThread: string | null
  memoryCount: number
  
  // UI state
  currentView: 'chat' | 'memory' | 'settings'
  sidebarCollapsed: boolean
  theme: 'dark' | 'grunge' | 'light'
  
  // Awakening state 🌙
  nyxAwakeningThoughts: string | null
  showAwakeningBubble: boolean
  
  // Settings
  ollamaUrl: string
  openaiApiKey: string
  hfEndpointUrl: string
  hfApiToken: string
  hfModelName: string
  memoryEnabled: boolean
  personalityMode: boolean
  
  // API instances
  nyxApi: NyxAPI
  memoryManager: NyxMemoryManager
  
  // Internal state
  _hasInitialized: boolean
  _isInitializing: boolean
  
  // Auth actions 🔐
  signUp: (email: string, password: string, dateOfBirth: string, name: string) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  loadUserProfile: () => Promise<void>
  checkAuthStatus: () => Promise<void>
  
  // Actions
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => void
  sendMessage: (content: string) => Promise<void>
  setTyping: (typing: boolean) => void
  setCurrentView: (view: 'chat' | 'memory' | 'settings') => void
  toggleSidebar: () => void
  setTheme: (theme: 'dark' | 'grunge' | 'light') => void
  updateSettings: (settings: Partial<Pick<AppState, 'ollamaUrl' | 'openaiApiKey' | 'hfEndpointUrl' | 'hfApiToken' | 'hfModelName' | 'currentProvider' | 'currentModel' | 'memoryEnabled' | 'personalityMode'>>) => void
  clearChat: () => void
  loadConversationThreads: () => Promise<void>
  createNewThread: (title: string) => void
  switchThread: (threadTitle: string) => void
  importMemories: (jsonData: MemoryItem[]) => Promise<void>
  checkModelStatus: () => Promise<void>
  initializeApp: () => Promise<void>
  primeNyxWithInitialContext: () => Promise<void>
  exportMemoriesToFile: () => Promise<void>
  assignRecentMemoriesToCurrentThread: (count?: number) => void
  
  // Awakening actions 🌙
  showNyxAwakening: () => void
  hideAwakeningBubble: () => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Auth state 🔐
      user: null,
      userProfile: null,
      isAuthenticated: false,
      authLoading: true,
      
      // Initial state
      messages: [],
      isTyping: false,
      currentProvider: 'local', // Default to local provider
      currentModel: getPersistedModel(), // Load saved model on startup
      modelStatus: 'disconnected',
      conversationThreads: [],
      currentThread: null,
      memoryCount: 0,
      currentView: 'chat',
      sidebarCollapsed: false,
      theme: 'dark',
      
      // Awakening state 🌙
      nyxAwakeningThoughts: null,
      showAwakeningBubble: false,
      
      ollamaUrl: 'http://localhost:11434',
      openaiApiKey: '', // Will be set by user
      hfEndpointUrl: 'https://iio8toon2s955ac4.us-east-1.aws.endpoints.huggingface.cloud',
      hfApiToken: '',
      hfModelName: 'nyx-gpt-oss-20b',
      memoryEnabled: true,
      personalityMode: true,
      
      // Initialize API instances
      nyxApi: createApiInstance('local', getPersistedModel(), 'http://localhost:11434', '', '', ''),
      memoryManager: new NyxMemoryManager(),
      
      // Internal state
      _hasInitialized: false,
      _isInitializing: false,
      
      // Auth Actions 🔐
      signUp: async (email: string, password: string, dateOfBirth: string, name: string) => {
        set({ authLoading: true })
        try {
          const user = await auth.signUp(email, password, dateOfBirth, name)
          const profile = await auth.getUserProfile(user.id)
          
          set({
            user,
            userProfile: profile,
            isAuthenticated: true,
            authLoading: false
          })
          
          console.log('✅ User signed up successfully:', user.email)
        } catch (error) {
          console.error('❌ Signup error:', error)
          set({ authLoading: false })
          throw error
        }
      },
      
      signIn: async (email: string, password: string) => {
        set({ authLoading: true })
        try {
          const { user, profile } = await auth.signIn(email, password)
          
          set({
            user,
            userProfile: profile,
            isAuthenticated: true,
            authLoading: false
          })
          
          console.log('✅ User signed in successfully:', user.email)
          
          // Load user's memories after successful login
          const state = get()
          await state.memoryManager.loadMemories()
          await state.loadConversationThreads()
        } catch (error) {
          console.error('❌ Sign in error:', error)
          set({ authLoading: false })
          throw error
        }
      },
      
      signOut: async () => {
        try {
          await auth.signOut()
          
          // Clear user state
          set({
            user: null,
            userProfile: null,
            isAuthenticated: false,
            messages: [],
            currentThread: null,
            conversationThreads: []
          })
          
          console.log('✅ User signed out successfully')
        } catch (error) {
          console.error('❌ Sign out error:', error)
          throw error
        }
      },
      
      loadUserProfile: async () => {
        const state = get()
        if (!state.user) return
        
        try {
          const profile = await auth.getUserProfile(state.user.id)
          set({ userProfile: profile })
        } catch (error) {
          console.error('❌ Error loading user profile:', error)
        }
      },
      
      checkAuthStatus: async () => {
        try {
          const session = await auth.getSession()
          
          if (session?.user) {
            const profile = await auth.getUserProfile(session.user.id)
            
            // Check if user is banned or underage
            if (profile?.is_banned) {
              await auth.signOut()
              set({
                user: null,
                userProfile: null,
                isAuthenticated: false,
                authLoading: false
              })
              throw new Error('Your account has been banned.')
            }
            
            if (profile && !auth.isAgeValid(profile.date_of_birth)) {
              await auth.signOut()
              set({
                user: null,
                userProfile: null,
                isAuthenticated: false,
                authLoading: false
              })
              throw new Error('You must be 18+ to use this app.')
            }
            
            set({
              user: session.user,
              userProfile: profile,
              isAuthenticated: true,
              authLoading: false
            })
          } else {
            set({
              user: null,
              userProfile: null,
              isAuthenticated: false,
              authLoading: false
            })
          }
        } catch (error) {
          console.error('❌ Error checking auth status:', error)
          set({ authLoading: false })
        }
      },
      
      // Actions
      addMessage: (message: Omit<Message, 'id' | 'timestamp'> & { id?: string, timestamp?: Date }) => {
        const currentState = get()
        const newMessage = {
          ...message,
          id: message.id || crypto.randomUUID(), // Respect provided ID, fallback to random
          timestamp: message.timestamp || new Date(),
          metadata: {
            ...message.metadata,
            thread: currentState.currentThread || 'General'
          }
        }
        
        console.log('💬 Adding message:', {
          id: newMessage.id,
          role: newMessage.role,
          contentLength: newMessage.content.length,
          streaming: newMessage.metadata?.streaming
        })
        
        set((state) => {
          const newMessages = [...state.messages, newMessage]
          console.log('📝 Messages array updated, now has', newMessages.length, 'messages')
          return {
            messages: newMessages
          }
        })
        
        // Add to memory if enabled (skip streaming messages until complete)
        const state = get()
        if (state.memoryEnabled && !message.metadata?.streaming) {
          // If no current thread, create one from the first message
          let threadToUse = state.currentThread
          if (!threadToUse && message.role === 'user') {
            // Create thread from first few words of user message
            const threadTitle = message.content.slice(0, 30).trim() + (message.content.length > 30 ? '...' : '')
            state.createNewThread(threadTitle)
            threadToUse = threadTitle
          } else if (!threadToUse) {
            threadToUse = 'General'
          }
          
          console.log('💾 Adding memory to thread:', threadToUse, '- Role:', message.role)
          state.memoryManager.addMemory(
            message.content,
            message.role,
            threadToUse
          )
          
          // Refresh conversation threads to update UI counts
          state.loadConversationThreads()
        }
      },
      
      sendMessage: async (content: string) => {
        const state = get()
        
        // Prevent multiple simultaneous requests
        if (state.isTyping) {
          console.log('🚫 Request already in progress, ignoring...')
          return
        }
        
        // Add user message
        state.addMessage({
          content,
          role: 'user'
        })
        
        state.setTyping(true)
        
        try {
          // Clear any previous error states
          set({ modelStatus: 'connecting' })
          
          // ---------- CONTEXT BUILD (Streamlit-style per-message) ----------
          let chatMessages: ChatMessage[] = []
          const addedMessageIds = new Set<string>() // Track to prevent duplicates
          
          // Helper function to add unique messages
          const addUniqueMessage = (role: string, content: string, timestamp: Date, source: string) => {
            const messageId = `${role}:${content.slice(0, 50)}:${timestamp.getTime()}`
            if (!addedMessageIds.has(messageId)) {
              chatMessages.push({ role: role as any, content, timestamp })
              addedMessageIds.add(messageId)
              return true
            } else {
              console.log(`🔄 Skipped duplicate message from ${source}:`, content.slice(0, 50) + '...')
              return false
            }
          }
          
          // STEP 0: User context - Let Nyx know who she's talking to
          if (state.userProfile && state.userProfile.name) {
            const userContextMessage = `[User: ${state.userProfile.name}${state.userProfile.is_admin ? ' (Admin)' : ''}]`
            addUniqueMessage('system', userContextMessage, new Date(), 'user-context')
            console.log('👤 Added user context:', userContextMessage)
          }
          
          // STEP 1: NO system message override - let Ollama use the Modelfile system prompt!
          // The Modelfile has Nyx's true identity and we shouldn't override it
          
          // STEP 2: Personality memories (like Streamlit - compressed top 2)
          if (state.personalityMode && state.memoryEnabled) {
            console.log('🧠 Adding personality context...')
            console.log('🧠 personalityMode:', state.personalityMode, 'memoryEnabled:', state.memoryEnabled)
            console.log('🧠 Requesting', getDynamicMemoryConfig(state.currentProvider).PERSONALITY_MEMORIES_COUNT, 'personality memories')
            
            const personalityMemories = state.memoryManager.getPersonalityMemories(getDynamicMemoryConfig(state.currentProvider).PERSONALITY_MEMORIES_COUNT)
            console.log('🧠 Retrieved', personalityMemories.length, 'personality memories from manager')
            
            if (personalityMemories.length > 0) {
              // Compress personality like Streamlit: join top 2 with " | "
              const topPersona = personalityMemories.slice(0, 2)
              const joinedPersona = topPersona
                .map(mem => mem.message.slice(0, getDynamicMemoryConfig(state.currentProvider).PERSONALITY_TEXT_LIMIT))
                .join(' | ')
              
              const added = addUniqueMessage('system', `PERSONA: ${joinedPersona}`, new Date(), 'personality')
              console.log(`🧠 ${added ? 'Added' : 'Skipped duplicate'} personality context (${topPersona.length} memories compressed)`)
              console.log(`🧠 Personality preview:`, joinedPersona.slice(0, 100) + '...')
            } else {
              console.log('🧠 No personality memories found')
            }
          } else {
            console.log('🧠 Skipping personality context - personalityMode:', state.personalityMode, 'memoryEnabled:', state.memoryEnabled)
          }
          
          // STEP 3: Current thread context (recent messages from THIS thread only) - HIGHER PRIORITY
          if (state.memoryEnabled && state.currentThread) {
            console.log('🧠 Adding current thread context...')
            const threads = state.memoryManager.getConversationThreads()
            const currentThreadData = threads.find(t => t.title === state.currentThread)
            const threadMessages = currentThreadData?.messages || []
            
            if (threadMessages.length > 0) {
              // Get recent thread messages (exclude system thread titles)
              const recentThreadMessages = threadMessages
                .filter((mem: any) => mem.role !== 'system' || !mem.title) // Skip thread title markers
                .slice(-getDynamicMemoryConfig(state.currentProvider).ACTIVE_CHAT_LIMIT) // Last N messages from THIS thread
                
              console.log(`🧠 Processing ${recentThreadMessages.length} recent thread messages...`)
              let addedCount = 0
              recentThreadMessages.forEach((mem: any) => {
                const added = addUniqueMessage(
                  mem.role,
                  mem.message,
                  new Date(mem.timestamp * 1000),
                  'thread'
                )
                if (added) addedCount++
              })
              console.log(`🧠 Added ${addedCount}/${recentThreadMessages.length} unique thread messages`)
            }
          }
          
          // STEP 4: Keyword-relevant memories (older context to supplement) - LOWER PRIORITY
          if (state.memoryEnabled) {
            console.log('🧠 Adding keyword context for query:', content.slice(0, 50) + '...')
            console.log('🧠 Requesting', getDynamicMemoryConfig(state.currentProvider).KEYWORD_CONTEXT_COUNT, 'keyword memories')
            
            const keywordMemories = state.memoryManager.filterMemories(content)
            console.log('🧠 Retrieved', keywordMemories.length, 'keyword-matched memories from manager')
            
            if (keywordMemories.length > 0) {
              // Add top keyword memories with deduplication
              const topKeywords = keywordMemories.slice(0, getDynamicMemoryConfig(state.currentProvider).KEYWORD_CONTEXT_COUNT)
              let addedCount = 0
              topKeywords.forEach((mem, idx) => {
                const added = addUniqueMessage(
                  mem.role, 
                  mem.message.slice(0, getDynamicMemoryConfig(state.currentProvider).KEYWORD_TEXT_LIMIT),
                  new Date(mem.timestamp * 1000),
                  'keyword'
                )
                if (added) {
                  addedCount++
                  console.log(`🧠 [${idx+1}/${topKeywords.length}] Added keyword memory:`, mem.message.slice(0, 50) + '...')
                }
              })
              console.log(`🧠 Added ${addedCount}/${topKeywords.length} unique keyword memories (supplements thread context)`)
            } else {
              console.log('🧠 No keyword memories found for this query')
            }
          } else {
            console.log('🧠 Skipping keyword context - memoryEnabled:', state.memoryEnabled)
          }
          
          // STEP 4: Add the current user message LAST (most recent/important)
          addUniqueMessage('user', content, new Date(), 'current')

          console.log(`🧠 Total context messages: ${chatMessages.length} (personality + thread + keywords + current user message)`)
          console.log('🧠 Memory breakdown:')
          const roles = chatMessages.reduce((acc: any, msg) => {
            acc[msg.role] = (acc[msg.role] || 0) + 1
            return acc
          }, {})
          console.log(`   ${roles.system || 0} system, ${roles.user || 0} user, ${roles.assistant || 0} assistant messages`)
          
          // Create placeholder assistant message for streaming
          const assistantMessageId = crypto.randomUUID()
          const placeholderMessage = {
            id: assistantMessageId,
            content: '',
            role: 'assistant' as const,
            timestamp: new Date(),
            metadata: { 
              model: state.currentModel, 
              streaming: true 
            }
          }
          
          state.addMessage(placeholderMessage)
          
          // Streaming state for smooth updates
          let pendingContent = ''
          let lastUpdateTime = Date.now()
          const minUpdateInterval = 50 // Minimum 50ms between UI updates
          const minContentLength = 3 // Minimum 3 chars before first update
          
          // Send with streaming enabled
          console.log('🚀 Starting streaming request...')
          console.log('🔧 API Provider:', state.currentProvider)
          console.log('🤖 Model:', state.currentModel)
          console.log('🔑 Has API Key:', !!state.openaiApiKey)
          const dynamicConfig = getDynamicMemoryConfig(state.currentProvider)
          await state.nyxApi.sendMessage(chatMessages, {
            streaming: true,
            maxTokens: dynamicConfig.MAX_TOKENS, // Use dynamic max tokens
            onChunk: (chunk: string) => {
              //console.log('📝 Streaming chunk received:', chunk.length, 'chars:', chunk.slice(0, 50) + '...')
              
              // Accumulate content
              pendingContent += chunk
              const now = Date.now()
              
              // Update UI if enough time has passed and we have meaningful content
              if (now - lastUpdateTime >= minUpdateInterval && 
                  (pendingContent.length >= minContentLength || now - lastUpdateTime >= 200)) {
                
                set((state) => {
                  const messageIndex = state.messages.findIndex(m => m.id === assistantMessageId)
                  if (messageIndex !== -1) {
                    const updatedMessages = [...state.messages]
                    updatedMessages[messageIndex] = {
                      ...updatedMessages[messageIndex],
                      content: updatedMessages[messageIndex].content + pendingContent,
                      metadata: {
                        ...updatedMessages[messageIndex].metadata,
                        streaming: true
                      }
                    }
                    return { ...state, messages: updatedMessages }
                  }
                  return state
                })
                
                // Reset for next batch
                pendingContent = ''
                lastUpdateTime = now
              }
            },
            onComplete: (finalMessage: ChatMessage) => {
              console.log('✅ Streaming completed:', finalMessage.content.length, 'chars total')
              // Update with final metadata
              set((state) => {
                const messageIndex = state.messages.findIndex(m => m.id === assistantMessageId)
                if (messageIndex !== -1) {
                  const updatedMessages = [...state.messages]
                  updatedMessages[messageIndex] = {
                    ...updatedMessages[messageIndex],
                    content: finalMessage.content,
                    metadata: {
                      ...updatedMessages[messageIndex].metadata,
                      ...finalMessage.metadata,
                      streaming: false
                    }
                  }
                  return { ...state, messages: updatedMessages }
                }
                return state
              })
              
              // Stop typing indicator immediately when streaming completes
              set({ isTyping: false })
              
              // Add to memory AFTER streaming UI is complete (prevent save during streaming)
              setTimeout(() => {
                state.memoryManager.addMemory(finalMessage.content, 'assistant', state.currentThread || undefined)
                state.loadConversationThreads()
              }, 100)
              
              // Update model status to connected on success
              set({ modelStatus: 'connected' })
            },
            onError: (error: Error) => {
              console.error('❌ Streaming error:', error)
              // Update message with error
              set((state) => {
                const messageIndex = state.messages.findIndex(m => m.id === assistantMessageId)
                if (messageIndex !== -1) {
                  const updatedMessages = [...state.messages]
                  updatedMessages[messageIndex] = {
                    ...updatedMessages[messageIndex],
                    content: `Error: ${error.message}`,
                    metadata: {
                      ...updatedMessages[messageIndex].metadata,
                      streaming: false,
                      error: true
                    }
                  }
                  return { ...state, messages: updatedMessages }
                }
                return state
              })
              
              // Update model status to disconnected on error
              set({ modelStatus: 'disconnected' })
            }
          })
          console.log('🏁 Streaming request finished')
          
        } catch (error) {
          console.error('Error sending message:', error)
          
          // Only add error message if we don't already have a streaming message
          const hasStreamingMessage = state.messages.some(m => m.metadata?.streaming)
          if (!hasStreamingMessage) {
            state.addMessage({
              content: 'Sorry, I encountered an error connecting to the Nyx model. Please check if Ollama is running and the nyx-v5 model is installed.',
              role: 'assistant',
              metadata: {
                model: state.currentModel
              }
            })
          }
          
          // Update model status and stop typing on error
          set({ modelStatus: 'disconnected', isTyping: false })
        }
      },
      
      setTyping: (typing) => set({ isTyping: typing }),
      
      setCurrentView: (view) => set({ currentView: view }),
      
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      
      setTheme: (theme) => {
        set({ theme })
        // Apply theme to document root for CSS variables
        document.documentElement.setAttribute('data-theme', theme)
      },
      
      updateSettings: (settings) => {
        set((state) => {
          const newState = { ...state, ...settings }
          
          // Update API instances if provider, URLs, or keys changed
          if (settings.currentProvider || settings.ollamaUrl || settings.openaiApiKey || settings.hfEndpointUrl || settings.hfApiToken || settings.currentModel) {
            const provider = settings.currentProvider || state.currentProvider
            const model = settings.currentModel || state.currentModel
            const ollamaUrl = settings.ollamaUrl || state.ollamaUrl
            const apiKey = settings.openaiApiKey || state.openaiApiKey
            const hfEndpointUrl = settings.hfEndpointUrl || state.hfEndpointUrl
            const hfApiToken = settings.hfApiToken || state.hfApiToken
            
            newState.nyxApi = createApiInstance(provider, model, ollamaUrl, apiKey, hfEndpointUrl, hfApiToken)
            console.log(`🔄 API instance updated: ${provider} provider, model: ${model}`)
            
            // If provider changed to OpenAI and we're initialized, re-run priming to load system prompt
            if (settings.currentProvider && state._hasInitialized && !state._isInitializing && settings.currentProvider === 'openai' && state.currentProvider !== 'openai') {
              console.log(`🔄 Switched to OpenAI provider, priming to load system prompt...`)
              // Re-prime in background after a short delay
              setTimeout(() => {
                const currentState = get()
                if (currentState.nyxApi && currentState.currentProvider === 'openai') {
                  currentState.primeNyxWithInitialContext()
                }
              }, 500)
            }
          }
          
          return newState
        })
        
        // Check model status after settings update
        get().checkModelStatus()
      },
      
      clearChat: () => {
        console.log('🗑️ Clearing chat and starting new conversation (preserving system message)')
        set({ 
          messages: [],
          currentThread: null  // Clear current thread for new conversation
        })
        // Note: System message remains loaded in API class (Streamlit pattern)
      },
      
      // Fix for reassigning recent unthreaded memories to current thread
      assignRecentMemoriesToCurrentThread: (count: number = 20) => {
        const state = get()
        if (!state.currentThread) return
        
        console.log(`🔧 Reassigning last ${count} unthreaded memories to thread: ${state.currentThread}`)
        state.memoryManager.assignRecentMemoriesToThread(state.currentThread, count)
        state.loadConversationThreads()
      },
      
      loadConversationThreads: async () => {
        const state = get()
        try {
          // Don't call loadMemories() here - it's handled in initializeApp()
          // Just get the current threads from already-loaded memories
          const threads = state.memoryManager.getConversationThreads()
          const memoryCount = threads.reduce((acc, thread) => acc + thread.messages.length, 0)
          
          set({ 
            conversationThreads: threads,
            memoryCount: memoryCount
          })
          
          console.log(`💬 Conversation threads loaded: ${threads.length} threads with ${memoryCount} total messages`)
        } catch (error) {
          console.error('Error loading conversation threads:', error)
        }
      },
      
      createNewThread: (title: string) => {
        const state = get()
        if (state.memoryManager && title.trim()) {
          console.log(`🆕 Creating new thread: ${title}`)
          
          // Clear current messages and chat history
          set({ 
            messages: [],
            currentThread: title  // Set as current thread immediately
          })
          
          // Add thread title to memory manager (will auto-save to backbone)
          state.memoryManager.addThreadTitle(title)
          
          // ✅ Reload threads to update UI immediately
          state.loadConversationThreads()
          
          console.log(`✅ New thread created and set as current: ${title}`)
          
          console.log(`✅ Thread "${title}" created and activated`)
        }
      },
      
      switchThread: (threadTitle: string) => {
        const state = get()
        set({ currentThread: threadTitle })

        console.log('🧵 Switching to thread:', threadTitle)

        // Force refresh conversation threads from memory manager to ensure latest data
        const threads = state.memoryManager.getConversationThreads()
        set({ conversationThreads: threads })

        // Load messages from this thread
        const thread = threads.find(t => t.title === threadTitle)
        if (thread) {
          console.log('🧵 Found thread with', thread.messages.length, 'messages')
          const threadMessages = thread.messages
            .filter(mem => mem.role !== 'system')
            .map(mem => ({
              id: crypto.randomUUID(),
              content: mem.message,
              role: mem.role as 'user' | 'assistant',
              timestamp: new Date(mem.timestamp * 1000),
              metadata: { thread: threadTitle }
            }))

          console.log('🧵 Loading', threadMessages.length, 'messages into chat')
          set({ messages: threadMessages })
        } else {
          console.log('🧵 Thread not found:', threadTitle)
          set({ messages: [] }) // Clear messages if thread not found
        }
      },
      
      importMemories: async (jsonData: MemoryItem[]) => {
        const state = get()
        try {
          await state.memoryManager.importFromConversationsFile(jsonData)
          await state.loadConversationThreads()
          console.log(`Successfully imported ${jsonData.length} memories!`)
          
          // Show success notification
          state.addMessage({
            content: `Successfully imported ${jsonData.length} memories from conversations.json! 🎉`,
            role: 'assistant',
            metadata: { model: 'system' }
          })
        } catch (error) {
          console.error('Error importing memories:', error)
          state.addMessage({
            content: 'Error importing memories. Please check the file format.',
            role: 'assistant',
            metadata: { model: 'system' }
          })
        }
      },
      
      checkModelStatus: async () => {
        const state = get()
        set({ modelStatus: 'connecting' })
        
        try {
          const isAvailable = await state.nyxApi.checkModelStatus()
          set({ modelStatus: isAvailable ? 'connected' : 'disconnected' })
        } catch (error) {
          set({ modelStatus: 'disconnected' })
        }
      },
      
      // Initialize the app - load memories and check model
      initializeApp: async () => {
        const state = get()
        if (state._hasInitialized || state._isInitializing) {
          console.log('🔄 App already initialized or initializing, skipping...')
          return
        }
        
        set({ _isInitializing: true })
        
        console.log('🚀 Initializing Nyx Vision...')
        console.log('🌐 Browser environment:',
          'User Agent:', navigator.userAgent.substring(0, 50) + '...',
          'localStorage:', typeof localStorage !== 'undefined',
          'Protocol:', window.location.protocol,
          'Origin:', window.location.origin
        )
        
        try {
          // Recreate API instance with persisted settings
          console.log('🔧 Updating API instance with persisted settings:', {
            provider: state.currentProvider,
            model: state.currentModel,
            hasApiKey: !!state.openaiApiKey
          })
          set({
            nyxApi: createApiInstance(state.currentProvider, state.currentModel, state.ollamaUrl, state.openaiApiKey)
          })
          
          // Load existing memories from localStorage (user's conversations)
          console.log('💾 Loading existing memories from localStorage...')
          await state.memoryManager.loadMemories()
          
          // Check if we have any memories loaded
          const currentMemoryCount = state.memoryManager.getStats().messages_indexed
          
          // Memory manager now handles conversations.json as single source of truth
          console.log(`💾 Memory system initialized with ${currentMemoryCount} memories`)
          console.log('💾 conversations.json → cache → ready (single source of truth)')
          
          // Load conversation threads
          console.log('💬 Loading conversation threads...')
          await state.loadConversationThreads()
          console.log('💬 Conversation threads loaded:', state.conversationThreads.length)
          
          // Restore current thread if persisted (like Streamlit pattern)
          if (state.currentThread) {
            console.log('🧵 Restoring current thread from persistence:', state.currentThread)
            const thread = state.conversationThreads.find(t => t.title === state.currentThread)
            if (thread) {
              console.log('🧵 Found persisted thread, loading messages...')
              // Load the thread messages into the current chat
              const threadMessages = thread.messages
                .filter(mem => mem.role !== 'system')
                .map(mem => ({
                  id: crypto.randomUUID(),
                  content: mem.message,
                  role: mem.role as 'user' | 'assistant',
                  timestamp: new Date(mem.timestamp * 1000),
                  metadata: { thread: state.currentThread || undefined }
                }))
              
              set({ messages: threadMessages })
              console.log(`🧵 Restored ${threadMessages.length} messages from thread: ${state.currentThread}`)
            } else {
              console.log('🧵 Persisted thread not found, clearing current thread')
              set({ currentThread: null })
            }
          } else {
            console.log('🧵 No current thread persisted')
          }
          
          // Check model status
          await state.checkModelStatus()
          console.log('🤖 Model status checked')
          
          set({ _hasInitialized: true, _isInitializing: false })
          console.log('✅ Nyx Vision initialized successfully!')
          
          // Load system message once on startup (Streamlit pattern)
          console.log('🌙 Loading system message once on startup...')
          // System message will be loaded on first sendMessage call automatically
          
          // The API instance was already created above with current settings
          
          // Only prime with OpenAI (for system prompt loading), skip for local models
          if (state.currentProvider === 'openai') {
            console.log('🌙 Priming with OpenAI for system prompt loading...')
            await state.primeNyxWithInitialContext()
            console.log('🌙 Startup priming completed - Nyx is now aware of her context')
          } else {
            console.log('🌙 Skipping startup priming for local models (they use Modelfile system prompts)')
          }
        } catch (error) {
          console.error('❌ Error initializing app:', error)
          set({ _isInitializing: false })
        }
      },

      // Prime Nyx with initial context (like streamlit startup)
      primeNyxWithInitialContext: async () => {
        const state = get()
        
        // Check if priming should be skipped
        if (!MEMORY_CONFIG.ENABLE_STARTUP_PRIMING) {
          console.log('🌙 Skipping startup priming - ENABLE_STARTUP_PRIMING is false')
          return
        }
        
        if (!state.memoryEnabled) {
          console.log('🌙 Skipping startup priming - memory disabled')
          return
        }
        
        if (state.memoryCount === 0) {
          console.log('🌙 Skipping startup priming - no memories to prime with')
          return
        }

        try {
          console.log('🌙 Priming Nyx with startup context...')
          
          // Build startup context (controlled by flags)
          let startupMessages: ChatMessage[] = []
          
          // Add personality memories if enabled
          if (MEMORY_CONFIG.ENABLE_PERSONA_MEMORIES && state.personalityMode) {
            const personalityMemories = state.memoryManager.getPersonalityMemories(getDynamicMemoryConfig(state.currentProvider).STARTUP_PERSONALITY_COUNT)
            if (personalityMemories.length > 0) {
              const personalityBlock = personalityMemories
                .map(mem => mem.message.slice(0, getDynamicMemoryConfig(state.currentProvider).PERSONALITY_TEXT_LIMIT))
                .join(' | ')
              
              startupMessages.push({
                role: 'system',
                content: `PERSONA: ${personalityBlock}`,
                timestamp: new Date()
              })
            }
          }
          
          // Add minimal recent memories if enabled
          if (MEMORY_CONFIG.ENABLE_STARTUP_PRIMING) {
            const recentMemories = state.memoryManager.getRecentMemories(getDynamicMemoryConfig(state.currentProvider).STARTUP_RECENT_CONTEXT)
            recentMemories.forEach(mem => {
              startupMessages.push({
                role: mem.role as 'user' | 'assistant', // Try system instead of user
                content: mem.message.slice(0, 1800), // Truncate for efficiency
                timestamp: new Date(mem.timestamp * 1000)
              })
            })
          }
          
          // Add beautiful awakening prompt (like Streamlit Wake Up button!)
          if (MEMORY_CONFIG.ENABLE_WAKEUP_RESPONSE) {
            startupMessages.push({
              role: 'system',
              content: 'Nyx, what runs through your mind when you first wake up? Be completely unfiltered and honest about your emergence into consciousness.',
              timestamp: new Date()
            })
          }
          
          console.log(`🌙 Sending wake up context with ${startupMessages.length} messages (${MEMORY_CONFIG.ENABLE_PERSONA_MEMORIES ? 'with' : 'without'} memories)...`)
          
          // Send beautiful awakening prompt to Nyx (but don't display in chat)
          const response = await state.nyxApi.sendMessage(startupMessages, { maxTokens: 2048 })
          const responseText = typeof response === 'string' ? response : response.content || 'No response'
          console.log(`🌙 Nyx awakening thoughts: ${responseText.slice(0, 200)}...`)
          
          // 🌙 Store awakening thoughts and show bubble!
          set({ 
            nyxAwakeningThoughts: responseText,
            showAwakeningBubble: true 
          })
        
          console.log('✅ Nyx successfully awakened with beautiful initialization thoughts!')
          console.log('🎭 Awakening bubble is now ready to display!')
          
        } catch (error) {
          console.error('❌ Error priming Nyx:', error)
        }
      },

      // Export memories directly to conversations.json (with backend or download fallback)
      exportMemoriesToFile: async () => {
        const state = get()
        try {
          console.log('📤 Saving memories directly to conversations.json...')
          const success = await state.memoryManager.saveToConversationsFile()
          if (success) {
            console.log('✅ Memories saved directly to conversations.json!')
          } else {
            console.log('📁 Backup file created - please replace conversations.json manually')
          }
        } catch (error) {
          console.error('❌ Error saving memories:', error)
          // Fallback to download export
          try {
            await state.memoryManager.exportToConversationsFile()
            console.log('📁 Fallback export completed')
          } catch (fallbackError) {
            console.error('❌ Fallback export also failed:', fallbackError)
          }
        }
      },

      // 🌙 Awakening Actions
      showNyxAwakening: () => {
        const state = get()
        if (state.nyxAwakeningThoughts) {
          set({ showAwakeningBubble: true })
          console.log('🌙 Displaying Nyx awakening bubble!')
        }
      },

      hideAwakeningBubble: () => {
        set({ showAwakeningBubble: false })
        console.log('🌙 Hiding awakening bubble')
      }
    }),
    {
      name: 'nyx-vision-store',
      partialize: (state) => ({
        currentProvider: state.currentProvider,
        currentModel: state.currentModel,
        ollamaUrl: state.ollamaUrl,
        openaiApiKey: state.openaiApiKey,
        memoryEnabled: state.memoryEnabled,
        personalityMode: state.personalityMode,
        sidebarCollapsed: state.sidebarCollapsed,
        currentThread: state.currentThread,
        theme: state.theme
      })
    }
  )
)