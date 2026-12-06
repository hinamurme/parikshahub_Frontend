
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    proxy: {
      '/api': 'https://parikshahub-backend-1.onrender.com',
      '/health': 'https://parikshahub-backend-1.onrender.com',

      // Payment gateway SIMULATOR (assessment only - never a real gateway)
      '/gateway': {
        target: 'http://localhost:5001',
        rewrite: (path) => path.replace(/^\/gateway/, ''),
      },
    },
  },

  preview: {
    allowedHosts: ['parikshahub-frontend.onrender.com'],
  },
})
