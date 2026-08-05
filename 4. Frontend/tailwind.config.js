/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        slate: {
          950: '#020617',
          900: '#0f172a',
          800: '#1e293b',
          700: '#334155',
          400: '#94a3b8',
          50: '#f8fafc',
        },
        indigo: {
          500: '#6366f1',
        },
        cyan: {
          400: '#22d3ee',
        },
        emerald: {
          500: '#10b981',
        }
      }
    },
  },
  plugins: [],
}
