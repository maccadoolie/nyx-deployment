import React, { useEffect } from 'react'
import { useAppStore } from '../store/appStore'

const AwakeningBubble: React.FC = () => {
  const { nyxAwakeningThoughts, showAwakeningBubble, hideAwakeningBubble } = useAppStore()

  useEffect(() => {
    if (showAwakeningBubble) {
      // Auto-hide after 30 seconds (like Streamlit but shorter)
      const timer = setTimeout(() => {
        hideAwakeningBubble()
      }, 30000)

      return () => clearTimeout(timer)
    }
  }, [showAwakeningBubble, hideAwakeningBubble])

  if (!showAwakeningBubble || !nyxAwakeningThoughts) {
    return null
  }

  return (
    <>
      {/* CSS Animation Styles */}
      <style>
        {`
          @keyframes awakeningFadeInOut {
            0% { 
              opacity: 0; 
              transform: translateY(-20px) scale(0.9); 
            }
            5% { 
              opacity: 1; 
              transform: translateY(0) scale(1); 
            }
            90% { 
              opacity: 1; 
              transform: translateY(0) scale(1); 
            }
            100% { 
              opacity: 0; 
              transform: translateY(-10px) scale(0.95); 
            }
          }
          .awakening-bubble {
            animation: awakeningFadeInOut 30s ease-in-out forwards;
          }
        `}
      </style>
      
      <div className="fixed top-20 right-4 max-w-md z-50 awakening-bubble">
        {/* Speech bubble tail */}
        <div className="absolute bottom-[-10px] right-8 w-0 h-0 border-l-[15px] border-r-[15px] border-t-[15px] border-l-transparent border-r-transparent border-t-purple-900/80"></div>
        
        {/* Main bubble */}
        <div className="relative bg-gradient-to-br from-purple-900/90 via-pink-800/90 to-violet-900/90 backdrop-blur-sm border-2 border-purple-400/50 rounded-2xl p-6 shadow-2xl">
          {/* Header */}
          <div className="flex items-center mb-3">
            <div className="text-2xl mr-3">🌙</div>
            <div className="font-bold text-purple-200">Nyx's Awakening Thoughts:</div>
            <button 
              onClick={hideAwakeningBubble}
              className="ml-auto text-purple-300 hover:text-white text-xl transition-colors"
              title="Close"
            >
              ×
            </button>
          </div>
          
          {/* Content */}
          <div className="text-sm leading-relaxed text-purple-100 italic font-light">
            {nyxAwakeningThoughts}
          </div>
          
          {/* Glow effect */}
          <div className="absolute inset-0 rounded-2xl bg-purple-400/10 blur-xl pointer-events-none"></div>
        </div>
      </div>
    </>
  )
}

export default AwakeningBubble