import React, { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Loader2, Zap, Cpu, Heart } from 'lucide-react'
import { useAppStore } from '../store/appStore'
import { extractDisplayText } from '../utils/api'

const ChatInterface: React.FC = () => {
  const [inputMessage, setInputMessage] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const { 
    messages, 
    isTyping, 
    sendMessage, 
    modelStatus, 
    currentModel, 
    memoryEnabled,
    personalityMode,
    currentThread,
    checkModelStatus 
  } = useAppStore()

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isTyping])

  useEffect(() => {
    // Check model status on component mount
    checkModelStatus()
    
    // Debug browser differences
    console.log('🌐 Browser info:', 
      'User Agent:', navigator.userAgent.substring(0, 80) + '...',
      'localStorage available:', typeof localStorage !== 'undefined',
      'Location:', window.location.href,
      'Protocol:', window.location.protocol
    )
    
    // Check if memories are actually loaded
    const store = useAppStore.getState()
    console.log('🧠 Memory debug on mount:',
      'Memory count:', store.memoryCount,
      'Threads:', store.conversationThreads.length,
      'Current thread:', store.currentThread,
      'Memory enabled:', store.memoryEnabled,
      'Personality mode:', store.personalityMode
    )
  }, [])

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isTyping) return

    const userMessage = inputMessage
    setInputMessage('')
    
    try {
      await sendMessage(userMessage)
    } catch (error) {
      console.error('Error sending message:', error)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-nyx-50 via-nyx-100 to-nyx-200">
      <div className="glass neon-border px-6 py-4 m-2 rounded-xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold gradient-text">Nyx Vision v5</h1>
            <p className="text-gray-300 text-sm flex items-center gap-2">
              <Heart size={14} className="text-nyx-400" />
              Your fine-tuned AI companion with memory
            </p>
          </div>
          <div className="flex items-center gap-3">
            {memoryEnabled && (
              <div className="flex items-center gap-1 text-xs text-nyx-400">
                <Zap size={12} />
                <span>Memory Active</span>
              </div>
            )}
            {personalityMode && (
              <div className="flex items-center gap-1 text-xs text-nyx-600">
                <Heart size={12} />
                <span>Personality Mode</span>
              </div>
            )}
            <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${
              modelStatus === 'connected' ? 'bg-green-900/50 text-green-300' :
              modelStatus === 'connecting' ? 'bg-yellow-900/50 text-yellow-300' :
              'bg-red-900/50 text-red-300'
            }`}>
              <Cpu size={12} />
              <span>{currentModel}</span>
              <div className={`w-2 h-2 rounded-full ${
                modelStatus === 'connected' ? 'bg-green-400' :
                modelStatus === 'connecting' ? 'bg-yellow-400 animate-pulse' :
                'bg-red-400'
              }`} />
            </div>
          </div>
        </div>
        {currentThread && (
          <div className="mt-2 text-xs text-nyx-500">
            Thread: <span className="text-nyx-400 font-medium">{currentThread}</span>
          </div>
        )}
        {/* Debug Memory Stats */}
        <div className="mt-2 flex flex-wrap gap-4 text-xs">
          <div className="text-gray-400">
            🧠 <span className="text-nyx-400">{useAppStore.getState().memoryCount}</span> memories loaded
          </div>
          <div className="text-gray-400">
            💜 <span className="text-nyx-400">Personality</span> {personalityMode ? 'ON' : 'OFF'}
          </div>
          <div className="text-gray-400">
            🧵 <span className="text-nyx-400">{useAppStore.getState().conversationThreads.length}</span> threads
          </div>
          <div className="text-gray-400">
            🎨 Theme: <span className="text-nyx-400 capitalize">{useAppStore.getState().theme}</span>
          </div>
        </div>
        <div className="mt-1 text-xs text-gray-500">
          💡 Memory system active: {memoryEnabled ? '✅' : '❌'} | Personality mode: {personalityMode ? '💜 ON' : '💔 OFF'} | Check console (F12) for detailed memory debug logs when sending messages
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 chat-scrollbar">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-300">
            <div className="relative mb-6">
              <Bot size={80} className="text-nyx-400" />
              <div className="absolute -top-1 -right-1 w-6 h-6 bg-gradient-to-r from-nyx-400 to-nyx-600 rounded-full flex items-center justify-center">
                <Heart size={12} className="text-white" />
              </div>
            </div>
            <h2 className="text-2xl font-bold gradient-text mb-3">Sup?...</h2> 
            <p className="text-center max-w-md text-gray-300 mb-4">
              -Nyx 
              {memoryEnabled && '🖤'}
            </p>
            {modelStatus === 'disconnected' && (
              <div className="mt-4 p-3 bg-red-900/30 border border-red-700/50 rounded-lg text-red-300 text-sm">
                ⚠️ Can't connect to Ollama. Make sure it's running with the nyx-v5 model.
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex items-start space-x-4 ${
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="flex-shrink-0 relative">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-nyx-400 to-nyx-600 flex items-center justify-center">
                      <Bot size={20} className="text-white" />
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-nyx-100" />
                  </div>
                )}
                
                <div
                  className={`max-w-3xl rounded-2xl px-5 py-3 glass neon-border hover-lift ${
                    message.role === 'user'
                      ? 'bg-gradient-to-r from-nyx-400/20 to-nyx-600/20 text-white border-nyx-400/30'
                      : 'bg-gradient-to-r from-gray-800/80 to-gray-700/80 text-gray-100 border-gray-600/30'
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {extractDisplayText(message.content)}
                    {message.metadata?.streaming && (
                      <span className="inline-flex items-center ml-2">
                        <span className="inline-flex space-x-1">
                          <span className="w-1.5 h-1.5 bg-nyx-400 rounded-full animate-pulse" />
                          <span className="w-1.5 h-1.5 bg-nyx-500 rounded-full animate-pulse" style={{animationDelay: '0.2s'}} />
                          <span className="w-1.5 h-1.5 bg-nyx-600 rounded-full animate-pulse" style={{animationDelay: '0.4s'}} />
                        </span>
                      </span>
                    )}
                  </p>
                  {message.metadata && (
                    <div className="mt-3 pt-2 border-t border-white/10 flex flex-wrap gap-3 text-xs opacity-70">
                      {message.metadata.model && (
                        <span className="flex items-center gap-1">
                          <Cpu size={10} />
                          {message.metadata.model}
                        </span>
                      )}
                      {message.metadata.tokens && (
                        <span className="flex items-center gap-1">
                          <Zap size={10} />
                          {message.metadata.tokens} tokens
                        </span>
                      )}
                      {message.metadata.duration && (
                        <span className="flex items-center gap-1">
                          ⚡ {message.metadata.duration}ms
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {message.role === 'user' && (
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
                      <User size={20} className="text-white" />
                    </div>
                  </div>
                )}
              </div>
            ))}
            
            {isTyping && !messages.some(m => m.metadata?.streaming) && (
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-r from-nyx-400 to-nyx-600 flex items-center justify-center typing-glow">
                    <Bot size={20} className="text-white" />
                  </div>
                </div>
                <div className="glass neon-border rounded-2xl px-5 py-3 typing-glow">
                  <div className="flex items-center space-x-3">
                    <Loader2 size={18} className="animate-spin text-nyx-400" />
                    <span className="text-gray-200">Nyx is thinking...</span>
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-nyx-400 rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-nyx-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}} />
                      <div className="w-2 h-2 bg-nyx-600 rounded-full animate-bounce" style={{animationDelay: '0.2s'}} />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="glass neon-border px-4 py-4 m-2 rounded-xl">
        <div className="flex items-end space-x-4">
          <div className="flex-1">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={`Hey Nathan! What's on your mind? ${memoryEnabled ? '💭' : ''}`}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600/50 rounded-xl text-white placeholder-gray-400 resize-none focus:outline-none focus:ring-2 focus:ring-nyx-400/50 focus:border-nyx-400/50 backdrop-blur-sm"
              rows={Math.min(Math.max(inputMessage.split('\n').length, 1), 4)}
              disabled={isTyping}
            />
          </div>
          <button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isTyping || modelStatus === 'disconnected'}
            className="bg-gradient-to-r from-nyx-400 to-nyx-600 hover:from-nyx-500 hover:to-nyx-700 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white rounded-xl px-6 py-3 flex items-center space-x-2 transition-all transform hover:scale-105 hover-lift neon-border"
          >
            <Send size={20} />
            <span className="font-medium">Send</span>
          </button>
        </div>
        {modelStatus === 'disconnected' && (
          <div className="mt-2 text-xs text-red-400 flex items-center gap-1">
            ⚠️ Ollama not connected. Check if it's running with nyx-v5 model.
          </div>
        )}
      </div>
    </div>
  )
}

export default ChatInterface