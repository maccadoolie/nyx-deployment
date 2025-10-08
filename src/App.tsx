import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import ChatInterface from './components/ChatInterface'
import MemoryManager from './components/MemoryManager'
import Settings from './components/Settings'
import Sidebar from './components/Sidebar'
import AwakeningBubble from './components/AwakeningBubble'
import ProtectedRoute from './components/ProtectedRoute'
import { useAppStore } from './store/appStore'

function App() {
  const { theme, initializeApp } = useAppStore()

  // Update theme whenever it changes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    console.log('🎨 Theme updated to:', theme)
  }, [theme])

  // Initialize app on mount (only after authenticated)
  useEffect(() => {
    initializeApp()
  }, [initializeApp])

  return (
    <Router>
      <ProtectedRoute>
        <div className="flex h-screen bg-gray-900 text-white">
          <Sidebar />
          <main className="flex-1 overflow-hidden">
            <Routes>
              <Route path="/" element={<ChatInterface />} />
              <Route path="/memory" element={<MemoryManager />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </main>
          
          {/* 🌙 Nyx Awakening Bubble - displays globally */}
          <AwakeningBubble />
        </div>
      </ProtectedRoute>
    </Router>
  )
}

export default App