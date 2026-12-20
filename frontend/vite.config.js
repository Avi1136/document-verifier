import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  build: {
    rolldownOptions: {
      output: {
        // ethers is large and rarely changes: give it its own long-cacheable chunk.
        codeSplitting: {
          groups: [{ name: 'ethers', test: /node_modules[\\/](ethers|@noble|@adraffy)[\\/]/ }],
        },
      },
    },
  },
})
