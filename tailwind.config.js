/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'primary': 'var(--bg-primary)',
        'secondary': 'var(--bg-secondary)',
        'tertiary': 'var(--bg-tertiary)',
        'accent': 'var(--text-accent)',
        'nyx': {
          50: 'var(--bg-primary)',
          100: 'var(--bg-secondary)',
          200: 'var(--bg-tertiary)',
          300: 'var(--text-secondary)',
          400: 'var(--neon-primary)',
          500: 'var(--neon-secondary)',
          600: 'var(--text-accent)',
        }
      }
    },
  },
  plugins: [],
}