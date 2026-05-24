/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkBg: '#0b0f19',
        cardBg: '#151c2c',
        borderBg: '#222f47',
        primary: {
          50: '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
        cyberGreen: '#10b981',
        cyberRed: '#f43f5e',
        cyberOrange: '#f59e0b',
        cyberBlue: '#06b6d4'
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        neonGreen: '0 0 15px rgba(16, 185, 129, 0.4)',
        neonRed: '0 0 15px rgba(244, 63, 94, 0.4)',
        neonBlue: '0 0 15px rgba(6, 182, 212, 0.4)'
      }
    },
  },
  plugins: [],
}
