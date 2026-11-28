import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// needed for github pages
export default defineConfig({
  base: './',
  plugins: [react()],
})
