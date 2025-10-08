# Nyx Vision - React Chat Interface

This is a sophisticated React-based chat interface for the Nyx AI model with advanced memory management and multiple theme support.

## Project Structure

- **React 18** with TypeScript and Vite
- **Tailwind CSS** with custom theme system (Dark, Grunge, Light)
- **Zustand** for state management with persistence
- **Ollama API** integration for local AI model
- **Advanced Memory System** with auto-loading and caching

## Key Features Implemented

✅ **Complete React Chat Interface** - Modern UI with typing indicators and smooth animations
✅ **Multi-Theme System** - Dark (neon), Grunge (charcoal), Light (blue/white) themes with instant switching
✅ **Advanced Memory Integration** - Auto-loads conversations.json with sophisticated caching and keyword extraction
✅ **Local Model Support** - Full Ollama API integration with model status monitoring
✅ **Conversation Threading** - Create and manage multiple conversation threads
✅ **Auto-Initialization** - Automatically loads memories and sets up threads on startup
✅ **Comprehensive Settings** - Theme selector, model configuration, memory management
✅ **Launcher Scripts** - Easy-to-use batch and PowerShell launchers for Windows

## Development Guidelines

- Use TypeScript for all new components
- Follow the existing component structure in `src/components/`
- Maintain theme compatibility across all UI elements
- Use Zustand store for state management
- Keep API integrations in `src/utils/api.ts`
- Use Tailwind CSS with the custom theme variables system

## Current Status: Production Ready

The project is fully functional with:
- Beautiful multi-theme interface
- Working memory system with auto-loading
- Local model integration via Ollama
- Comprehensive settings and configuration
- Easy deployment with launcher scripts