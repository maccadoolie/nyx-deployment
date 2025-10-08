import React, { useState, useRef } from 'react'
import { Save, Bot, Upload, Download, Zap, Heart, Database, Palette, User, LogOut } from 'lucide-react'
import { useAppStore } from '../store/appStore'
import { importConversationsFromFile, downloadSampleConversations } from '../utils/memoryImport'

const Settings: React.FC = () => {
  const { 
    currentProvider,
    ollamaUrl, 
    openaiApiKey,
    currentModel, 
    memoryEnabled,
    personalityMode,
    theme,
    currentThread,
    modelStatus,
    user,
    userProfile,
    signOut,
    updateSettings,
    setTheme,
    importMemories,
    checkModelStatus 
  } = useAppStore()
  
  const [formData, setFormData] = useState({
    currentProvider: currentProvider,
    ollamaUrl: ollamaUrl,
    openaiApiKey: openaiApiKey,
    currentModel: currentModel,
    memoryEnabled: memoryEnabled,
    personalityMode: personalityMode,
    hfEndpointUrl: '',
    hfApiToken: '',
    hfModelName: 'nyx-gpt-oss-20b',
  })
  const [saved, setSaved] = useState(false)
  const [importing, setImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleSave = () => {
    updateSettings(formData)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
    checkModelStatus() // Check model status after saving
  }

  const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setImporting(true)
    try {
      const conversations = await importConversationsFromFile(file)
      await importMemories(conversations)
    } catch (error) {
      console.error('Import error:', error)
      alert('Failed to import conversations. Please check the file format.')
    } finally {
      setImporting(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const models = formData.currentProvider === 'openai' ? [
    'chatgpt-4o-latest',
    'gpt-5-chat-latest',
    'ft:gpt-4o-2024-08-06:macca-ai:nyx-v1:CMSbwaTg',
    'gpt-5-mini-2025-08-07'
  ] : formData.currentProvider === 'huggingface' ? [
    'nyx-gpt-oss-20b',
    'nyx-gpt-oss-120b'
  ] : [
    'nyx-v5', 
    'nyx-v6', 
    'custom-model'
  ]

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-nyx-50 via-nyx-100 to-nyx-200">
      <div className="glass neon-border px-6 py-4 m-2 rounded-xl">
        <h1 className="text-2xl font-bold gradient-text">Settings</h1>
        <p className="text-gray-300 text-sm flex items-center gap-2">
          <Zap size={14} className="text-nyx-400" />
          Configure your Nyx Vision experience
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-2xl space-y-6">
          {/* User Profile Section */}
          {user && (
            <div className="glass neon-border rounded-xl p-6 hover-lift">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <User size={24} className="text-nyx-400" />
                  <h2 className="text-xl font-semibold gradient-text">User Profile</h2>
                </div>
                {userProfile?.is_admin && (
                  <span className="px-3 py-1 rounded-full text-xs bg-purple-900/50 text-purple-300 border border-purple-500/30">
                    ✨ Admin
                  </span>
                )}
              </div>
              
              <div className="space-y-3">
                {userProfile && (
                  <div className="flex items-center justify-between py-2 border-b border-gray-700/30">
                    <span className="text-sm font-medium text-gray-300">Name</span>
                    <span className="text-sm text-nyx-400 font-medium">{userProfile.name}</span>
                  </div>
                )}
                <div className="flex items-center justify-between py-2 border-b border-gray-700/30">
                  <span className="text-sm font-medium text-gray-300">Email</span>
                  <span className="text-sm text-gray-400">{user.email}</span>
                </div>
                {userProfile && (
                  <>
                    <div className="flex items-center justify-between py-2 border-b border-gray-700/30">
                      <span className="text-sm font-medium text-gray-300">Age</span>
                      <span className="text-sm text-gray-400">{userProfile.age} years</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-gray-700/30">
                      <span className="text-sm font-medium text-gray-300">Account Status</span>
                      <span className={`text-sm ${userProfile.is_banned ? 'text-red-400' : 'text-green-400'}`}>
                        {userProfile.is_banned ? '🚫 Banned' : '✅ Active'}
                      </span>
                    </div>
                  </>
                )}
              </div>
              
              <button
                onClick={signOut}
                className="mt-6 w-full bg-red-900/30 hover:bg-red-900/50 text-red-300 border border-red-500/30 px-4 py-3 rounded-xl font-medium transition-all duration-300 flex items-center justify-center gap-2 group"
              >
                <LogOut size={18} className="group-hover:translate-x-[-4px] transition-transform" />
                Logout
              </button>
            </div>
          )}

          {/* AI Provider Configuration */}
          <div className="glass neon-border rounded-xl p-6 hover-lift">
            <div className="flex items-center space-x-3 mb-6">
              <Bot size={24} className="text-nyx-400" />
              <h2 className="text-xl font-semibold gradient-text">AI Provider</h2>
              <div className={`px-2 py-1 rounded-full text-xs ${
                modelStatus === 'connected' ? 'bg-green-900/50 text-green-300' :
                modelStatus === 'connecting' ? 'bg-yellow-900/50 text-yellow-300' :
                'bg-red-900/50 text-red-300'
              }`}>
                {modelStatus}
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  AI Provider
                </label>
                <select
                  value={formData.currentProvider}
                  onChange={(e) => {
                    const newProvider = e.target.value as 'local' | 'openai' | 'huggingface'
                    setFormData(prev => ({ 
                      ...prev, 
                      currentProvider: newProvider,
                      // Reset model when switching providers
                      currentModel: newProvider === 'openai' ? 'gpt-4o' : newProvider === 'huggingface' ? 'nyx-gpt-oss-20b' : 'nyx-v5'
                    }))
                  }}
                  className="w-full bg-gray-800/50 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-nyx-400/50 backdrop-blur-sm"
                >
                  <option value="local">🏠 Local (Ollama) - Free</option>
                  <option value="openai">🤖 OpenAI - Paid</option>
                  <option value="huggingface">🤗 HuggingFace - Your Endpoint</option>
                </select>
                <p className="text-xs text-gray-400 mt-2">
                  {formData.currentProvider === 'local' 
                    ? 'Run AI models locally on your machine (free, private)' 
                    : formData.currentProvider === 'huggingface'
                    ? 'Use your deployed HuggingFace inference endpoint (your models, your control)'
                    : 'Use OpenAI\'s cloud models (paid, fast, reliable)'}
                </p>
              </div>

              {formData.currentProvider === 'local' && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Ollama Server URL
                  </label>
                  <input
                    type="url"
                    value={formData.ollamaUrl}
                    onChange={(e) => setFormData(prev => ({ ...prev, ollamaUrl: e.target.value }))}
                    placeholder="http://localhost:11434"
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600/50 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-nyx-400/50 backdrop-blur-sm"
                  />
                  <p className="text-xs text-gray-400 mt-2">
                    URL where your Ollama server is running with the Nyx model
                  </p>
                </div>
              )}

              {formData.currentProvider === 'openai' && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    OpenAI API Key
                  </label>
                  <input
                    type="password"
                    value={formData.openaiApiKey}
                    onChange={(e) => setFormData(prev => ({ ...prev, openaiApiKey: e.target.value }))}
                    placeholder="sk-..."
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600/50 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-nyx-400/50 backdrop-blur-sm font-mono"
                  />
                  <p className="text-xs text-gray-400 mt-2">
                    Your OpenAI API key (stored locally, never sent to our servers)
                  </p>
                </div>
              )}

              {formData.currentProvider === 'huggingface' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      HuggingFace Endpoint URL
                    </label>
                    <input
                      type="url"
                      value={formData.hfEndpointUrl}
                      onChange={(e) => setFormData(prev => ({ ...prev, hfEndpointUrl: e.target.value }))}
                      placeholder="https://xxx.endpoints.huggingface.cloud"
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600/50 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-nyx-400/50 backdrop-blur-sm font-mono"
                    />
                    <p className="text-xs text-gray-400 mt-2">
                      Your HuggingFace inference endpoint URL
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      HuggingFace API Token
                    </label>
                    <input
                      type="password"
                      value={formData.hfApiToken}
                      onChange={(e) => setFormData(prev => ({ ...prev, hfApiToken: e.target.value }))}
                      placeholder="hf_..."
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600/50 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-nyx-400/50 backdrop-blur-sm font-mono"
                    />
                    <p className="text-xs text-gray-400 mt-2">
                      Your HuggingFace API token (stored locally, never sent to our servers)
                    </p>
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Model Selection
                </label>
                <select
                  value={formData.currentModel}
                  onChange={(e) => setFormData(prev => ({ ...prev, currentModel: e.target.value }))}
                  className="w-full bg-gray-800/50 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-nyx-400/50 backdrop-blur-sm"
                >
                  {models.map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-400 mt-2">
                  {formData.currentProvider === 'local' 
                    ? (formData.currentModel === 'nyx-v5' ? '🔥 Your fine-tuned Nyx model!' : 'Select your preferred local model')
                    : formData.currentProvider === 'huggingface'
                    ? '🔥 Your deployed Nyx models on HuggingFace!'
                    : 'Choose your OpenAI model (Responses API - costs vary by model)'}
                </p>
              </div>
            </div>
          </div>

          {/* Memory Configuration */}
          <div className="glass neon-border rounded-xl p-6 hover-lift">
            <div className="flex items-center space-x-3 mb-6">
              <Database size={24} className="text-nyx-500" />
              <h2 className="text-xl font-semibold gradient-text">Memory System</h2>
            </div>
            
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-xl backdrop-blur-sm">
                <div>
                  <h3 className="text-white font-medium flex items-center gap-2">
                    <Heart size={16} className="text-nyx-400" />
                    Memory Enabled
                  </h3>
                  <p className="text-gray-400 text-sm">
                    Remember our conversations and build context
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="sr-only peer" 
                    checked={formData.memoryEnabled}
                    onChange={(e) => setFormData(prev => ({ ...prev, memoryEnabled: e.target.checked }))}
                  />
                  <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-nyx-300/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-nyx-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-xl backdrop-blur-sm">
                <div>
                  <h3 className="text-white font-medium flex items-center gap-2">
                    <Heart size={16} className="text-pink-400" />
                    Personality Mode
                  </h3>
                  <p className="text-gray-400 text-sm">
                    Include personality and relationship memories
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="sr-only peer"
                    checked={formData.personalityMode}
                    onChange={(e) => setFormData(prev => ({ ...prev, personalityMode: e.target.checked }))}
                  />
                  <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-pink-300/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600"></div>
                </label>
              </div>

              <div className="p-4 bg-gray-800/50 rounded-xl backdrop-blur-sm">
                <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                  <Upload size={16} className="text-nyx-400" />
                  Import Conversations
                </h3>
                <p className="text-gray-400 text-sm mb-4">
                  Import your conversations.json file to restore memory
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileImport}
                  className="hidden"
                />
                <div className="flex gap-3">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={importing}
                    className="flex-1 bg-nyx-600 hover:bg-nyx-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors"
                  >
                    <Upload size={16} />
                    {importing ? 'Importing...' : 'Import Conversations'}
                  </button>
                  <button
                    onClick={downloadSampleConversations}
                    className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                  >
                    <Download size={16} />
                    Sample
                  </button>
                </div>
              </div>

              {/* localStorage Export/Import */}
              <div className="p-4 bg-blue-900/20 rounded-xl backdrop-blur-sm border border-blue-600/30">
                <h3 className="text-white font-medium mb-2 flex items-center gap-2">
                  <Database size={16} className="text-blue-400" />
                  Browser Data Transfer
                </h3>
                <p className="text-gray-400 text-sm mb-3">
                  Export/import localStorage data between VS Code and Chrome/Edge browsers.
                </p>
                <div className="flex gap-2 mb-3">
                  <button
                    onClick={() => {
                      try {
                        const data = {
                          memories: localStorage.getItem('nyx-memories'),
                          store: localStorage.getItem('nyx-vision-store'),
                          timestamp: Date.now(),
                          browser: navigator.userAgent.substring(0, 50)
                        }
                        
                        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
                        const url = URL.createObjectURL(blob)
                        const a = document.createElement('a')
                        a.href = url
                        a.download = `nyx-localStorage-${new Date().toISOString().split('T')[0]}.json`
                        document.body.appendChild(a)
                        a.click()
                        document.body.removeChild(a)
                        URL.revokeObjectURL(url)
                        
                        alert('localStorage data exported successfully!')
                      } catch (error) {
                        console.error('Export error:', error)
                        alert('Export failed - check console!')
                      }
                    }}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg flex items-center gap-2 transition-colors text-sm"
                  >
                    <Download size={14} />
                    Export Data
                  </button>
                  
                  <button
                    onClick={() => {
                      const input = document.createElement('input')
                      input.type = 'file'
                      input.accept = '.json'
                      input.onchange = (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0]
                        if (file) {
                          const reader = new FileReader()
                          reader.onload = (e) => {
                            try {
                              const data = JSON.parse(e.target?.result as string)
                              
                              if (data.memories) {
                                localStorage.setItem('nyx-memories', data.memories)
                                console.log('✅ Imported memories data')
                              }
                              
                              if (data.store) {
                                localStorage.setItem('nyx-vision-store', data.store)
                                console.log('✅ Imported store data')
                              }
                              
                              // Trigger store refresh
                              window.location.reload()
                              
                            } catch (error) {
                              console.error('Import error:', error)
                              alert('Import failed - invalid file format!')
                            }
                          }
                          reader.readAsText(file)
                        }
                      }
                      input.click()
                    }}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg flex items-center gap-2 transition-colors text-sm"
                  >
                    <Upload size={14} />
                    Import Data
                  </button>
                </div>
                <p className="text-xs text-gray-500">
                  💡 Export from VS Code Simple Browser, then import into Chrome/Edge
                </p>
              </div>

              {/* Thread Assignment Fix */}
              <div className="p-4 bg-red-900/20 rounded-xl backdrop-blur-sm border border-red-600/30">
                <h3 className="text-white font-medium mb-2 flex items-center gap-2">
                  <Database size={16} className="text-red-400" />
                  Fix Thread Assignment
                </h3>
                <p className="text-gray-400 text-sm mb-3">
                  If recent conversations aren't showing in the right thread, use this to reassign them.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      console.log('🔧 Fix Thread button clicked!')
                      console.log('🔧 Current thread:', currentThread)
                      
                      if (currentThread) {
                        try {
                          useAppStore.getState().assignRecentMemoriesToCurrentThread(30)
                          console.log('🔧 Fix function called successfully')
                          alert(`Attempting to assign recent memories to "${currentThread}" thread! Check console for details.`)
                        } catch (error) {
                          console.error('🔧 Error calling fix function:', error)
                          alert('Error occurred - check console!')
                        }
                      } else {
                        alert('Please select a thread first from the sidebar!')
                      }
                    }}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors text-sm"
                  >
                    <Database size={14} />
                    Fix Current Thread
                  </button>
                  
                  <button
                    onClick={() => {
                      console.log('🔄 Refreshing threads...')
                      useAppStore.getState().loadConversationThreads()
                      alert('Thread cache refreshed! Check if threads updated.')
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors text-sm"
                  >
                    <Zap size={14} />
                    Refresh
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Theme Configuration */}
          <div className="glass neon-border rounded-xl p-6 hover-lift">
            <div className="flex items-center space-x-3 mb-6">
              <Palette size={24} className="text-nyx-400" />
              <h2 className="text-xl font-semibold gradient-text">Theme & Appearance</h2>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Theme Selection
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as 'dark' | 'grunge' | 'light')}
                  className="w-full bg-gray-800/50 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-nyx-400/50 backdrop-blur-sm"
                >
                  <option value="dark">🌙 Dark (Default) - Deep space vibes with neon accents</option>
                  <option value="grunge">⚫ Grunge - Gun metal grey and charcoal tones</option>
                  <option value="light">☀️ Light - Clean blue on white design</option>
                </select>
                <p className="text-xs text-gray-400 mt-2">
                  Choose your preferred visual style for the interface
                </p>
              </div>

              <div className="p-4 bg-gray-800/30 rounded-xl backdrop-blur-sm border border-gray-600/30">
                <h3 className="text-white font-medium mb-2 flex items-center gap-2">
                  <Heart size={16} className="text-nyx-400" />
                  Theme Preview & Test
                </h3>
                <div className="flex gap-2 items-center mb-3">
                  <div className="w-4 h-4 bg-primary rounded-full border border-primary/30"></div>
                  <div className="w-4 h-4 bg-secondary rounded-full border border-secondary/30"></div>
                  <div className="w-4 h-4 bg-accent rounded-full border border-accent/30"></div>
                  <span className="text-sm text-gray-400 ml-2">Current theme colors</span>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setTheme('dark')}
                    className="px-2 py-1 text-xs bg-gray-800 hover:bg-gray-700 rounded border border-gray-600"
                  >
                    🌙 Test Dark
                  </button>
                  <button 
                    onClick={() => setTheme('grunge')}
                    className="px-2 py-1 text-xs bg-gray-800 hover:bg-gray-700 rounded border border-gray-600"
                  >
                    ⚫ Test Grunge
                  </button>
                  <button 
                    onClick={() => setTheme('light')}
                    className="px-2 py-1 text-xs bg-gray-800 hover:bg-gray-700 rounded border border-gray-600"
                  >
                    ☀️ Test Light
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Chat Configuration */}
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <div className="flex items-center space-x-2 mb-4">
              <Bot size={20} className="text-nyx-500" />
              <h2 className="text-lg font-semibold text-white">Chat Configuration</h2>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
                <div>
                  <h3 className="text-white font-medium">Auto-scroll</h3>
                  <p className="text-gray-400 text-sm">
                    Automatically scroll to new messages
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" defaultChecked />
                  <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-nyx-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-nyx-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
                <div>
                  <h3 className="text-white font-medium">Show Metadata</h3>
                  <p className="text-gray-400 text-sm">
                    Display token usage and response times
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" defaultChecked />
                  <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-nyx-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-nyx-600"></div>
                </label>
              </div>
            </div>
          </div>

          {/* About */}
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <h2 className="text-lg font-semibold text-white mb-4">About Nyx Vision</h2>
            <div className="space-y-2 text-gray-300">
              <p><strong>Version:</strong> 1.0.0</p>
              <p><strong>Build:</strong> Development</p>
              <p><strong>React:</strong> 18.2.0</p>
              <p><strong>Memory Integration:</strong> Streamlit Compatible</p>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              className={`flex items-center space-x-2 px-6 py-3 rounded-lg transition-colors ${
                saved 
                  ? 'bg-green-600 text-white' 
                  : 'bg-nyx-600 hover:bg-nyx-700 text-white'
              }`}
            >
              <Save size={16} />
              <span>{saved ? 'Saved!' : 'Save Settings'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Settings