import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Sentinel is a subfolder project inside the agentshield repo, so the
// built app is served from /sentinel/ when deployed as a sub-path, and
// from / when run locally with `npm run dev`.
export default defineConfig({
  plugins: [react()],
  base: './',
})
