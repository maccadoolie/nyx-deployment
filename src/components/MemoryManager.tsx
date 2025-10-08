import React, { useState, useEffect } from 'react'
import { Search, MessageSquare, Calendar, Plus, Heart, Zap, Database, Clock, User, Bot } from 'lucide-react'
import { useAppStore } from '../store/appStore'
import { extractDisplayText, formatTimestamp } from '../utils/api'

const MemoryManager: React.FC = () => {
  const { 
    conversationThreads, 
    memoryManager, 
    loadConversationThreads, 
    createNewThread,
    switchThread,
    currentThread,
    memoryCount 
  } = useAppStore()
  
  const [searchTerm, setSearchTerm] = useState('')
  const [viewType, setViewType] = useState<'threads' | 'search' | 'stats'>('threads')
  const [showNewThread, setShowNewThread] = useState(false)
  const [newThreadTitle, setNewThreadTitle] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [memoryStats, setMemoryStats] = useState<any>(null)

  useEffect(() => {
    loadConversationThreads()
    if (memoryManager) {
      setMemoryStats(memoryManager.getStats())
    }
  }, [loadConversationThreads, memoryManager])

  const handleSearch = async () => {
    if (!searchTerm.trim() || !memoryManager) return
    
    const results = memoryManager.filterMemories(searchTerm)
    setSearchResults(results)
    setViewType('search')
  }

  const handleCreateThread = () => {
    if (!newThreadTitle.trim()) return
    
    createNewThread(newThreadTitle)
    setNewThreadTitle('')
    setShowNewThread(false)
    loadConversationThreads() // Refresh the threads
  }

  const getPersonalityMemories = () => {
    if (!memoryManager) return []
    return memoryManager.getPersonalityMemories(15)
  }

  // const getRecentMemories = () => {
  //   if (!memoryManager) return []
  //   return memoryManager.getRecentMemories(20)
  // }

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-nyx-50 via-nyx-100 to-nyx-200">
      <div className="glass neon-border px-6 py-4 m-2 rounded-xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold gradient-text">Memory Palace</h1>
            <p className="text-gray-300 text-sm flex items-center gap-2">
              <Heart size={14} className="text-nyx-400" />
              Your conversation threads and memories
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-xs text-nyx-400">
              <Database size={12} />
              <span>{memoryCount || 0} memories</span>
            </div>
            <button
              onClick={() => setShowNewThread(true)}
              className="neon-button flex items-center gap-2 px-4 py-2 rounded-lg"
            >
              <Plus size={16} />
              <span>New Thread</span>
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 py-3 border-b border-nyx-800/30">
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-nyx-400" />
            <input
              type="text"
              placeholder="Search memories and conversations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-10 pr-4 py-2 glass rounded-lg text-white placeholder-nyx-300 focus:outline-none focus:ring-2 focus:ring-nyx-400"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setViewType('threads')}
              className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                viewType === 'threads' ? 'neon-button' : 'glass hover:bg-nyx-800/30'
              }`}
            >
              Threads
            </button>
            <button
              onClick={() => setViewType('search')}
              className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                viewType === 'search' ? 'neon-button' : 'glass hover:bg-nyx-800/30'
              }`}
            >
              Search
            </button>
            <button
              onClick={() => setViewType('stats')}
              className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                viewType === 'stats' ? 'neon-button' : 'glass hover:bg-nyx-800/30'
              }`}
            >
              Stats
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 chat-scrollbar">
        {viewType === 'threads' && (
          <div className="space-y-3">
            {conversationThreads.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-nyx-300">
                <MessageSquare size={64} className="mb-4 text-nyx-500" />
                <h2 className="text-xl font-semibold mb-2 gradient-text">No Conversation Threads</h2>
                <p className="text-center max-w-md">
                  Start a conversation or create a new thread to see your memory history here.
                </p>
              </div>
            ) : (
              conversationThreads.map((thread) => (
                <div
                  key={thread.title}
                  onClick={() => switchThread(thread.title)}
                  className={`glass neon-border p-4 rounded-xl cursor-pointer transition-all hover:bg-nyx-800/20 ${
                    currentThread === thread.title ? 'ring-2 ring-nyx-400' : ''
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-white text-lg">{thread.title}</h3>
                    <div className="flex items-center gap-2 text-xs text-nyx-400">
                      <Calendar size={12} />
                      <span>{formatTimestamp(thread.timestamp)}</span>
                    </div>
                  </div>
                  <p className="text-nyx-300 text-sm mb-3">
                    {thread.messages.length} messages
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {thread.messages.slice(-3).map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center gap-1 px-2 py-1 rounded text-xs ${
                          msg.role === 'user' ? 'bg-blue-900/50 text-blue-300' : 
                          msg.role === 'assistant' ? 'bg-nyx-900/50 text-nyx-300' :
                          'bg-gray-900/50 text-gray-400'
                        }`}
                      >
                        {msg.role === 'user' ? <User size={10} /> : <Bot size={10} />}
                        <span>{extractDisplayText(msg.message).slice(0, 30)}...</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {viewType === 'search' && (
          <div className="space-y-3">
            {searchResults.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-nyx-300">
                <Search size={64} className="mb-4 text-nyx-500" />
                <h2 className="text-xl font-semibold mb-2 gradient-text">Search Your Memories</h2>
                <p className="text-center max-w-md">
                  Enter keywords to find relevant conversations and memories.
                </p>
              </div>
            ) : (
              searchResults.map((memory, idx) => (
                <div key={idx} className="glass neon-border p-4 rounded-xl">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {memory.role === 'user' ? (
                        <User size={16} className="text-blue-400" />
                      ) : (
                        <Bot size={16} className="text-nyx-400" />
                      )}
                      <span className="text-sm text-nyx-400">{memory.role}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-nyx-400">
                      <Clock size={12} />
                      <span>{formatTimestamp(memory.timestamp)}</span>
                    </div>
                  </div>
                  <p className="text-white">
                    {extractDisplayText(memory.message)}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {viewType === 'stats' && (
          <div className="space-y-4">
            <div className="glass neon-border p-4 rounded-xl">
              <h3 className="text-lg font-semibold gradient-text mb-3">Memory Statistics</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="glass p-3 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <Database size={16} className="text-nyx-400" />
                    <span className="text-nyx-300 text-sm">Total Memories</span>
                  </div>
                  <p className="text-2xl font-bold text-white">{memoryCount || 0}</p>
                </div>
                <div className="glass p-3 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <MessageSquare size={16} className="text-nyx-400" />
                    <span className="text-nyx-300 text-sm">Conversation Threads</span>
                  </div>
                  <p className="text-2xl font-bold text-white">{conversationThreads.length}</p>
                </div>
                <div className="glass p-3 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <Zap size={16} className="text-nyx-400" />
                    <span className="text-nyx-300 text-sm">Index Tokens</span>
                  </div>
                  <p className="text-2xl font-bold text-white">{memoryStats?.index_tokens || 0}</p>
                </div>
                <div className="glass p-3 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <Clock size={16} className="text-nyx-400" />
                    <span className="text-nyx-300 text-sm">Last Index (ms)</span>
                  </div>
                  <p className="text-2xl font-bold text-white">{memoryStats?.build_ms?.toFixed(1) || 0}</p>
                </div>
              </div>
            </div>

            <div className="glass neon-border p-4 rounded-xl">
              <h3 className="text-lg font-semibold gradient-text mb-3">Recent Personality Memories</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto chat-scrollbar">
                {getPersonalityMemories().map((memory, idx) => (
                  <div key={idx} className="glass p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Heart size={12} className="text-nyx-400" />
                      <span className="text-xs text-nyx-400">{memory.role}</span>
                      <span className="text-xs text-nyx-500">
                        {formatTimestamp(memory.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm text-white">
                      {extractDisplayText(memory.message).slice(0, 100)}...
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {showNewThread && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="glass neon-border rounded-xl p-6 w-full max-w-md">
            <h3 className="text-xl font-semibold gradient-text mb-4">Create New Thread</h3>
            
            <input
              type="text"
              value={newThreadTitle}
              onChange={(e) => setNewThreadTitle(e.target.value)}
              placeholder="Enter thread title..."
              className="w-full px-4 py-3 glass rounded-lg text-white placeholder-nyx-300 focus:outline-none focus:ring-2 focus:ring-nyx-400 mb-4"
              onKeyPress={(e) => e.key === 'Enter' && handleCreateThread()}
              autoFocus
            />
            
            <div className="flex gap-3">
              <button
                onClick={() => setShowNewThread(false)}
                className="flex-1 glass hover:bg-nyx-800/30 text-white py-2 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateThread}
                className="flex-1 neon-button py-2 rounded-lg"
              >
                Create Thread
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MemoryManager