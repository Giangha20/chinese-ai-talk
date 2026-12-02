import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { handleApiRequest } from './server.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'chinese-talk-api',
      configureServer(server) {
        server.middlewares.use(handleApiRequest)
      },
      configurePreviewServer(server) {
        server.middlewares.use(handleApiRequest)
      }
    },
  ],
  server: {
    port: 5173,
    host: true
  }
})
