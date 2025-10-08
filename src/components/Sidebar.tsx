import React from 'react'
import { NavLink } from 'react-router-dom'
import { MessageCircle, Brain, Settings, Menu } from 'lucide-react'
import { useAppStore } from '../store/appStore'

const Sidebar: React.FC = () => {
  const { sidebarCollapsed, toggleSidebar, messages } = useAppStore()

  const navItems = [
    { to: '/', icon: MessageCircle, label: 'Chat', count: messages.length },
    { to: '/memory', icon: Brain, label: 'Memory' },
    { to: '/settings', icon: Settings, label: 'Settings' },
  ]

  return (
    <div className={`bg-gray-800 border-r border-gray-700 transition-all duration-300 ${
      sidebarCollapsed ? 'w-16' : 'w-64'
    }`}>
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        {!sidebarCollapsed && (
          <h2 className="text-lg font-semibold text-white">Nyx Vision</h2>
        )}
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-lg hover:bg-gray-700 text-gray-400 hover:text-white transition-colors"
        >
          <Menu size={20} />
        </button>
      </div>

      <nav className="p-4 space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center space-x-3 p-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-nyx-600 text-white'
                  : 'text-gray-400 hover:bg-gray-700 hover:text-white'
              }`
            }
          >
            <item.icon size={20} />
            {!sidebarCollapsed && (
              <>
                <span className="flex-1">{item.label}</span>
                {item.count && item.count > 0 && (
                  <span className="bg-gray-600 text-xs px-2 py-1 rounded-full">
                    {item.count}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* 🌙 Wake Up Nyx Button (like Streamlit!) - COMMENTED OUT */}
      {/* {!sidebarCollapsed && (
        <div className="px-4 pb-4">
          <button
            onClick={() => {
              const { showNyxAwakening, primeNyxWithInitialContext } = useAppStore.getState()
              // Re-trigger awakening if we already have thoughts, otherwise prime first
              if (useAppStore.getState().nyxAwakeningThoughts) {
                showNyxAwakening()
              } else {
                primeNyxWithInitialContext()
              }
            }}
            className="w-full flex items-center justify-center space-x-2 p-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
            title="Show Nyx's raw initialization thoughts"
          >
            <span className="text-lg">🌙</span>
            <span className="text-sm font-medium">Wake Up Nyx</span>
          </button>
        </div>
      )} */}

      {/* Commented out Save & Clear buttons
      {!sidebarCollapsed && messages.length > 0 && (
        <div className="absolute bottom-4 left-4 right-4 space-y-2">
          <button
            onClick={exportMemoriesToFile}
            className="w-full flex items-center justify-center space-x-2 p-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
            title="Save memories directly to conversations.json"
          >
            <Download size={16} />
            <span>Save Memories</span>
          </button>
          <button
            onClick={clearChat}
            className="w-full flex items-center justify-center space-x-2 p-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
          >
            <Trash2 size={16} />
            <span>Clear Chat</span>
          </button>
        </div>
      )}
      */}
    </div>
  )
}

export default Sidebar