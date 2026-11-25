import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: true },
  // Three.js va en un chunk aparte que solo se pide para la intro y el 3D del hero
  build: { chunkSizeWarningLimit: 1200 },
})
