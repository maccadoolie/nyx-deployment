// Simple Node.js server for saving conversations.json
// Run with: node server.js

import express from 'express'
import { promises as fs } from 'fs'
import path from 'path'
import cors from 'cors'
import { fileURLToPath } from 'url'

// ES module equivalents for __dirname
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = 3001 // Different from Vite dev server (3000)

// Middleware
app.use(cors())
app.use(express.json({ limit: '50mb' })) // Allow large conversation files
app.use(express.static('public')) // Serve public files

// Endpoint to save conversations.json
app.post('/api/save-conversations', async (req, res) => {
  try {
    const { conversations } = req.body
    
    if (!conversations || !Array.isArray(conversations)) {
      return res.status(400).json({ 
        error: 'Invalid conversations data - must be an array' 
      })
    }

    // Backup existing file first (safety measure)
    const conversationsPath = path.join(__dirname, 'public', 'conversations.json')
    const backupPath = path.join(__dirname, 'public', `conversations_backup_${Date.now()}.json`)
    
    try {
      await fs.access(conversationsPath)
      await fs.copyFile(conversationsPath, backupPath)
      console.log(`🔒 Created backup: ${backupPath}`)
    } catch (error) {
      console.log('📝 No existing conversations.json to backup')
    }

    // Write new conversations data
    const conversationsJson = JSON.stringify(conversations, null, 2)
    await fs.writeFile(conversationsPath, conversationsJson, 'utf8')
    
    console.log(`💾✅ Successfully saved ${conversations.length} memories to conversations.json`)
    
    res.json({ 
      success: true, 
      message: `Saved ${conversations.length} conversations`,
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('💾❌ Error saving conversations:', error)
    res.status(500).json({ 
      error: 'Failed to save conversations', 
      details: error.message 
    })
  }
})

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'Nyx Memory Persistence Server'
  })
})

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Nyx Memory Server running on http://localhost:${PORT}`)
  console.log(`💾 Ready to save conversations.json to: ${path.join(__dirname, 'public')}`)
  console.log(`🔍 Health check: http://localhost:${PORT}/api/health`)
})

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down Nyx Memory Server...')
  process.exit(0)
})