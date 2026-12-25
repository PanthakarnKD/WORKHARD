import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname.replace(
        /^\/(?=[A-Za-z]:)/,
        '',
      ),
    },
  },
  server: { host: '0.0.0.0' },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-firebase',
              test: /node_modules[\\/]firebase/,
              priority: 30,
            },
            {
              name: 'vendor-react',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)/,
              priority: 20,
            },
            {
              name: 'vendor-libs',
              test: /node_modules[\\/](@tanstack|zod|lucide-react)/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
})
