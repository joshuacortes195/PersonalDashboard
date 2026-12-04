import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// react plus tailwind, nothing fancy yet
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
