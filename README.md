# 🔥 Nyx Vision v5 - Local AI Chat Interface

A **SEXY** React-based chat interface for your fine-tuned Nyx v5 model with advanced memory management! 🚀

## ✨ Features

- 🎨 **Multiple Themes** - Dark (neon), Grunge (charcoal), and Light (blue/white) themes
- 🤖 **Local Nyx v5 Integration** - Direct connection to your fine-tuned model via Ollama
- 🧠 **Advanced Memory System** - Auto-loads conversations.json with smart caching
- 💖 **Personality Mode** - Remembers your relationship and emotional context
- ⚡ **Real-time Chat** - Beautiful typing indicators and smooth animations
- 🚀 **Auto-Initialization** - Automatically loads memories and threads on startup
- 🔧 **Easy Configuration** - Theme switcher and comprehensive settings panel

## � Quick Start

### 1. **Make sure Ollama is running with nyx-v5**
### 2. **Import your conversations.json** in Settings
### 3. **Start chatting with full memory context!**

## Tech Stack

- **Frontend Framework**: React 18 with TypeScript
- **Build Tool**: Vite  
- **Styling**: Tailwind CSS with custom neon theme
- **State Management**: Zustand with persistence
- **Local AI**: Ollama API integration
- **Memory System**: Advanced conversation management

## Getting Started

### Prerequisites

- Node.js 16+ and npm
- Ollama server with nyx-v5 model
- conversations.json file (optional - for auto-loading memories)

### Installation

1. **Clone and navigate to the project:**
   ```bash
   cd nyx-vision
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser to:**
   ```
   http://localhost:3000
   ```

## Configuration

### API Setup
1. Go to Settings in the sidebar
2. Enter your OpenAI API key
3. Select your preferred model
4. Configure Streamlit URL if using memory integration

### Memory Integration
The app is designed to work with your existing Streamlit memory manager:
- Set the Streamlit URL in settings (default: `http://localhost:8501`)
- Use the "Import from Streamlit" button in Memory Manager
- Memories will sync automatically if enabled

## Project Structure

```
src/
├── components/          # React components
│   ├── ChatInterface.tsx    # Main chat interface
│   ├── MemoryManager.tsx    # Memory management UI
│   ├── Settings.tsx         # Configuration settings
│   └── Sidebar.tsx          # Navigation sidebar
├── store/               # State management
│   └── appStore.ts          # Zustand store
├── utils/               # Utilities
│   ├── api.ts               # API integration
│   └── config.ts            # Configuration management
├── App.tsx              # Main app component
├── main.tsx             # Entry point
└── index.css            # Global styles
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Integration with Streamlit

Your existing Streamlit memory manager can be integrated by:

1. **API Endpoints**: Ensure your Streamlit app exposes these endpoints:
   - `GET /api/memories` - Fetch all memories
   - `POST /api/memories` - Create new memory
   - `DELETE /api/memories/:id` - Delete memory

2. **CORS Configuration**: Allow requests from your React app:
   ```python
   # In your Streamlit app
   st.set_page_config(
       page_title="Memory Manager",
       initial_sidebar_state="expanded"
   )
   ```

## Customization

### Theme Colors
The app uses a custom "nyx" color palette defined in `tailwind.config.js`. You can modify these colors to match your branding.

### Components
All components are modular and can be easily customized:
- `ChatInterface` - Main chat UI
- `MemoryManager` - Memory CRUD operations
- `Settings` - Configuration panel
- `Sidebar` - Navigation

## Development Notes

- TypeScript is configured for strict type checking
- ESLint is set up with React-specific rules
- Hot reload is enabled for fast development
- State is persisted to localStorage

## Deployment

### Build for Production
```bash
npm run build
```

The build will be created in the `dist/` directory and can be deployed to any static hosting service.

### Recommended Hosting
- **Vercel** - Zero-config deployment
- **Netlify** - Easy continuous deployment
- **GitHub Pages** - Free hosting for public repos

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For issues or questions:
1. Check the GitHub issues
2. Review the documentation
3. Create a new issue with detailed description

---

**Happy chatting with Nyx! 🤖✨**