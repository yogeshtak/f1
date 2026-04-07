/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        f1: {
          red: '#e10600',
          dark: '#0f0f0f',
          card: '#1a1a1a',
          border: '#2a2a2a',
          muted: '#6b7280',
        },
        compound: {
          soft: '#da291c',
          medium: '#ffd700',
          hard: '#f0f0f0',
          inter: '#39b54a',
          wet: '#0067ff',
        }
      },
      fontFamily: {
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
}