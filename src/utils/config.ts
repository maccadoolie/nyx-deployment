/**
 * Admin Configuration
 * Add emails that should automatically receive admin privileges
 */
export const ADMIN_EMAILS = [
  // Add your email here - this email will automatically become admin on signup
  'maccadoolie@live.com.au', // ⚠️ REPLACE THIS WITH YOUR ACTUAL EMAIL
]

/**
 * Check if an email should be granted admin privileges
 */
export const isAdminEmail = (email: string): boolean => {
  return ADMIN_EMAILS.includes(email.toLowerCase().trim())
}

/**
 * App Configuration Constants
 */
export const MIN_AGE_REQUIREMENT = 18

export interface AppConfig {
  apiKey: string
  streamlitUrl: string
  currentModel: string
  theme: 'dark' | 'light'
  autoScroll: boolean
  showMetadata: boolean
  memorySync: boolean
  // HuggingFace Endpoint settings
  hfEndpointUrl: string
  hfApiToken: string
  hfModelName: string
  provider: 'local' | 'openai' | 'huggingface'
}

export const defaultConfig: AppConfig = {
  apiKey: '',
  streamlitUrl: 'http://localhost:8501',
  currentModel: 'nyx-v5',
  theme: 'dark',
  autoScroll: true,
  showMetadata: true,
  memorySync: true,
  // HuggingFace defaults
  hfEndpointUrl: 'https://iio8toon2s955ac4.us-east-1.aws.endpoints.huggingface.cloud',
  hfApiToken: '',
  hfModelName: 'nyx-gpt-oss-20b',
  provider: 'local', // Default to local for backwards compatibility
}

export const loadConfig = (): AppConfig => {
  try {
    const stored = localStorage.getItem('nyx-vision-config')
    if (stored) {
      return { ...defaultConfig, ...JSON.parse(stored) }
    }
  } catch (error) {
    console.warn('Failed to load config from localStorage:', error)
  }
  return defaultConfig
}

export const saveConfig = (config: Partial<AppConfig>): void => {
  try {
    const current = loadConfig()
    const updated = { ...current, ...config }
    localStorage.setItem('nyx-vision-config', JSON.stringify(updated))
  } catch (error) {
    console.warn('Failed to save config to localStorage:', error)
  }
}