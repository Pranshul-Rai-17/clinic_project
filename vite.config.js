import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    // The site and /api share one address, as they must in production.
    proxy: { '/api': 'http://localhost:5000' }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-forms': ['react-hook-form', 'react-datepicker'],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
})
