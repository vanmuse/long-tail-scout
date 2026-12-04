import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // GitHub Pages deploy: served from /long-tail-scout/
  base: './',
  build: { outDir: 'dist', emptyOutDir: true }
})
