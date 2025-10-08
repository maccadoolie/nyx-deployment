// Memory import utility for Nyx Vision
import { MemoryItem } from './api'

export const importConversationsFromFile = async (file: File): Promise<MemoryItem[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string
        const data = JSON.parse(content)
        
        if (Array.isArray(data)) {
          resolve(data)
        } else {
          reject(new Error('Invalid JSON format: expected array'))
        }
      } catch (error) {
        reject(new Error('Failed to parse JSON file'))
      }
    }
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'))
    }
    
    reader.readAsText(file)
  })
}

export const downloadSampleConversations = () => {
  const sampleData = [
    {
      "timestamp": 1727000000,
      "role": "system",
      "message": "Conversation: Sample Chat",
      "title": "Sample Chat",
      "thread": "Sample Chat"
    },
    {
      "timestamp": 1727000060,
      "role": "user",
      "message": "{'content_type': 'audio_transcription', 'text': 'Hello Nyx!', 'direction': 'in'}"
    },
    {
      "timestamp": 1727000120,
      "role": "assistant", 
      "message": "{'content_type': 'audio_transcription', 'text': 'Hey Nathan! How are you doing?', 'direction': 'out'}"
    },
    {
      "timestamp": 1727000180,
      "role": "user",
      "message": "Simple text message format also works"
    },
    {
      "timestamp": 1727000240,
      "role": "assistant",
      "message": "Nyx: {'content_type': 'audio_transcription', 'text': 'All formats are automatically cleaned during import!', 'direction': 'out'}"
    },
    {
      "timestamp": 1727000300,
      "role": "user",
      "message": "Nathan: {'expiry_datetime': '2024-10-03T12:00:00Z', 'content_type': 'text_message', 'text': 'Even old timestamped formats work!'}"
    }
  ]
  
  const blob = new Blob([JSON.stringify(sampleData, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'sample_conversations.json'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}